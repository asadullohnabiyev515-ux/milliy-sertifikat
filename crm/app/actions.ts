'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { HttpError } from '@/lib/errors';
import { authorize, setWebSession, clearWebSession } from '@/lib/auth';
import * as users from '@/services/users';
import * as groups from '@/services/groups';
import * as students from '@/services/students';
import * as payments from '@/services/payments';
import * as att from '@/services/attendance';
import { int } from '@/lib/validate';

const back = (f: FormData) => {
  const t = String(f.get('_to') ?? '/');
  return t.startsWith('/') && !t.startsWith('//') ? t : '/';
};
const withQ = (to: string, k: string, v: string) => to + (to.includes('?') ? '&' : '?') + k + '=' + encodeURIComponent(v);

// Xatoni sahifada ko'rsatadi, muvaffaqiyatda qaytadi
async function run(f: FormData, fn: () => Promise<unknown>, okMsg?: string) {
  const to = back(f);
  try { await fn(); } catch (e) {
    if (e instanceof HttpError) redirect(withQ(to, 'e', e.message));
    throw e;
  }
  revalidatePath('/', 'layout');
  redirect(okMsg ? withQ(to, 'ok', okMsg) : to);
}
const obj = (f: FormData) => Object.fromEntries(f.entries());
const id = (f: FormData, k: string) => int(f.get(k), k)!;

export async function login(_: any, f: FormData) {
  try {
    const ip = headers().get('x-forwarded-for')?.split(',')[0].trim() || 'local';
    const s = await users.authenticate(String(f.get('phone')), String(f.get('password')), ip);
    if (s.role !== 'manager' && s.role !== 'teacher') return { error: 'Bu akkaunt saytga kira olmaydi' };
    await setWebSession(s);
    redirect(s.role === 'manager' ? '/' : '/attendance');
  } catch (e) {
    if (e instanceof HttpError) return { error: e.message };
    throw e;
  }
}
export async function logout() { clearWebSession(); redirect('/login'); }

export async function addTeacher(f: FormData) {
  await authorize('manager'); await run(f, () => users.createTeacher(obj(f)), "Ustoz qo'shildi");
}
export async function toggleTeacher(f: FormData) {
  await authorize('manager'); await run(f, () => users.setTeacherActive(id(f, 'id'), f.get('active') === '1'));
}
export async function resetTeacherPassword(f: FormData) {
  await authorize('manager'); await run(f, () => users.resetTeacherPassword(id(f, 'id'), f.get('password')), 'Parol yangilandi');
}
export async function addGroup(f: FormData) {
  await authorize('manager'); await run(f, () => groups.createGroup(obj(f)), "Guruh qo'shildi");
}
export async function editGroup(f: FormData) {
  await authorize('manager'); await run(f, () => groups.updateGroup(id(f, 'id'), obj(f)), 'Saqlandi');
}
export async function archiveGroup(f: FormData) {
  await authorize('manager'); await run(f, () => groups.archiveGroup(id(f, 'id')), 'Guruh arxivlandi');
}
export async function addStudent(f: FormData) {
  await authorize('manager'); await run(f, () => students.createStudent(obj(f)), "O'quvchi qo'shildi");
}
export async function editStudent(f: FormData) {
  await authorize('manager'); await run(f, () => students.updateStudent(id(f, 'id'), obj(f)), 'Saqlandi');
}
export async function setStudentStatus(f: FormData) {
  await authorize('manager');
  await run(f, () => students.setStudentStatus(id(f, 'id'), f.get('status') === 'archived' ? 'archived' : 'active'));
}
export async function addPayment(f: FormData) {
  const s = await authorize('manager'); await run(f, () => payments.createPayment(s, obj(f)), "To'lov qabul qilindi");
}
export async function voidPayment(f: FormData) {
  const s = await authorize('manager'); await run(f, () => payments.voidPayment(s, id(f, 'id')), "To'lov bekor qilindi");
}
export async function saveAttendance(f: FormData) {
  const s = await authorize('manager', 'teacher');
  const marks: Record<string, string> = {};
  for (const [k, v] of f.entries()) if (k.startsWith('s_')) marks[k.slice(2)] = String(v);
  await run(f, async () => {
    const r = await att.saveAttendance(s, f.get('group_id'), f.get('date'), marks);
    return r;
  }, 'Davomat saqlandi');
}
