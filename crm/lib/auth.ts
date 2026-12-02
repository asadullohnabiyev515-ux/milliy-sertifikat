import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { HttpError, forbidden } from './errors';

export type Role = 'manager' | 'teacher' | 'student' | 'parent';
export type Session = { id: number; name: string; role: Role };

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET (kamida 32 belgi) kerak');
    return new TextEncoder().encode('dev-only-secret-dev-only-secret-0000');
  }
  return new TextEncoder().encode(s);
}

export async function signAccess(s: Session, ttl: string) {
  return new SignJWT({ name: s.name, role: s.role }).setSubject(String(s.id))
    .setProtectedHeader({ alg: 'HS256' }).setExpirationTime(ttl).sign(key());
}
async function verify(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    return { id: Number(payload.sub), name: String(payload.name), role: payload.role as Role };
  } catch { return null; }
}

// Sessiya: ilova uchun "Authorization: Bearer", sayt uchun cookie.
export async function getSession(): Promise<Session | null> {
  const auth = headers().get('authorization');
  if (auth?.startsWith('Bearer ')) return verify(auth.slice(7));
  const t = cookies().get('session')?.value;
  return t ? verify(t) : null;
}

export async function setWebSession(s: Session) {
  cookies().set('session', await signAccess(s, '7d'), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: 7 * 86400,
    secure: process.env.COOKIE_SECURE === '1',
  });
}
export const clearWebSession = () => cookies().delete('session');

// Sahifalar uchun (yo'naltiradi)
export async function requireUser(): Promise<Session> {
  const s = await getSession();
  if (!s || (s.role !== 'manager' && s.role !== 'teacher')) redirect('/login');
  return s;
}
export async function requireManager(): Promise<Session> {
  const s = await requireUser();
  if (s.role !== 'manager') redirect('/attendance');
  return s;
}
// API / servislar uchun (xato tashlaydi)
export async function authorize(...roles: Role[]): Promise<Session> {
  const s = await getSession();
  if (!s) throw new HttpError(401, 'Kirish kerak');
  if (roles.length && !roles.includes(s.role)) throw forbidden();
  return s;
}
