import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { q, one } from '@/lib/db';
import { HttpError, bad, notFound } from '@/lib/errors';
import { signAccess, Session } from '@/lib/auth';
import { tooMany, clearHits } from '@/lib/ratelimit';
import { text, phone, password } from '@/lib/validate';

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export async function authenticate(rawPhone: string, pass: string, ip: string): Promise<Session> {
  const ph = String(rawPhone ?? '').replace(/\D/g, '');
  const key = `login:${ip}:${ph}`;
  if (tooMany(key)) throw new HttpError(429, "Juda ko'p urinish. 15 daqiqadan keyin qayta urining");
  const p = ph.length === 9 ? '998' + ph : ph;
  const u = await one('SELECT * FROM users WHERE phone=$1 AND active', [p]);
  if (!u || !(await bcrypt.compare(String(pass ?? ''), u.password_hash)))
    throw new HttpError(401, "Telefon yoki parol noto'g'ri");
  clearHits(key);
  return { id: u.id, name: u.full_name, role: u.role };
}

// Ilova uchun: qisqa access token + uzoq refresh token (bazada faqat hash saqlanadi)
export async function issueTokens(s: Session) {
  const refresh = crypto.randomBytes(32).toString('base64url');
  await q(`INSERT INTO refresh_tokens(user_id, token_hash, expires_at) VALUES($1,$2, now() + interval '30 days')`,
    [s.id, sha(refresh)]);
  return { access_token: await signAccess(s, '15m'), refresh_token: refresh, expires_in: 900 };
}
export async function refreshTokens(refresh: string) {
  const r = await one(`UPDATE refresh_tokens SET revoked_at=now()
    WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>now() RETURNING user_id`, [sha(String(refresh ?? ''))]);
  if (!r) throw new HttpError(401, 'Sessiya tugagan, qayta kiring');
  const u = await one('SELECT * FROM users WHERE id=$1 AND active', [r.user_id]);
  if (!u) throw new HttpError(401, 'Akkaunt faol emas');
  return issueTokens({ id: u.id, name: u.full_name, role: u.role });
}
export async function revokeRefresh(refresh: string) {
  await q('UPDATE refresh_tokens SET revoked_at=now() WHERE token_hash=$1', [sha(String(refresh ?? ''))]);
}

export const listTeachers = () =>
  q(`SELECT u.id, u.full_name, u.phone, u.active, u.created_at,
       (SELECT count(*)::int FROM groups WHERE teacher_id=u.id AND active) groups_count
     FROM users u WHERE role='teacher' ORDER BY active DESC, full_name`);

export async function createTeacher(i: Record<string, any>) {
  const ph = phone(i.phone);
  if (await one('SELECT 1 FROM users WHERE phone=$1', [ph])) throw bad('Bu telefon raqam band');
  return one(`INSERT INTO users(full_name,phone,password_hash,role) VALUES($1,$2,$3,'teacher') RETURNING id`,
    [text(i.full_name, 'Ism'), ph, await bcrypt.hash(password(i.password), 11)]);
}
export async function setTeacherActive(id: number, active: boolean) {
  const r = await one("UPDATE users SET active=$2 WHERE id=$1 AND role='teacher' RETURNING id", [id, active]);
  if (!r) throw notFound('Ustoz topilmadi');
  if (!active) await q('UPDATE refresh_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL', [id]);
}
export async function resetTeacherPassword(id: number, pass: any) {
  const r = await one("UPDATE users SET password_hash=$2 WHERE id=$1 AND role='teacher' RETURNING id",
    [id, await bcrypt.hash(password(pass), 11)]);
  if (!r) throw notFound('Ustoz topilmadi');
}
