import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';

export type Session = { id: number; name: string; role: 'manager' | 'teacher' };
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET || 'dev-secret-change-me-please-32chars!!');

export async function createSession(s: Session) {
  const token = await new SignJWT({ ...s }).setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d').sign(key());
  cookies().set('session', token, { httpOnly: true, sameSite: 'lax', path: '/',
    secure: process.env.COOKIE_SECURE === '1', maxAge: 7 * 86400 });
}
export function destroySession() { cookies().delete('session'); }

export async function getSession(): Promise<Session | null> {
  const t = cookies().get('session')?.value;
  if (!t) return null;
  try { return (await jwtVerify(t, key())).payload as unknown as Session; } catch { return null; }
}
export async function requireUser(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect('/login');
  return s;
}
export async function requireManager(): Promise<Session> {
  const s = await requireUser();
  if (s.role !== 'manager') redirect('/attendance');
  return s;
}
