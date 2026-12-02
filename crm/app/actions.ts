'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { pool, q, one } from '@/lib/db';
import { createSession, destroySession, requireManager, requireUser } from '@/lib/auth';

const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const n = (f: FormData, k: string) => Number(f.get(k) || 0);

export async function login(_: any, f: FormData) {
  const u = await one('SELECT * FROM users WHERE phone=$1 AND active', [s(f, 'phone')]);
  if (!u || !(await bcrypt.compare(s(f, 'password'), u.password_hash)))
    return { error: "Telefon yoki parol noto'g'ri" };
  await createSession({ id: u.id, name: u.full_name, role: u.role });
  redirect(u.role === 'manager' ? '/' : '/attendance');
}
export async function logout() { destroySession(); redirect('/login'); }

export async function addTeacher(f: FormData) {
  await requireManager();
  await q(`INSERT INTO users(full_name,phone,password_hash,role) VALUES($1,$2,$3,'teacher')
           ON CONFLICT (phone) DO NOTHING`,
    [s(f, 'full_name'), s(f, 'phone'), await bcrypt.hash(s(f, 'password') || '123456', 10)]);
  revalidatePath('/teachers');
}
export async function addGroup(f: FormData) {
  await requireManager();
  await q('INSERT INTO groups(name,teacher_id,price_per_lesson,schedule) VALUES($1,$2,$3,$4)',
    [s(f, 'name'), n(f, 'teacher_id') || null, n(f, 'price'), s(f, 'schedule')]);
  revalidatePath('/groups');
}
export async function setGroupTeacher(f: FormData) {
  await requireManager();
  await q('UPDATE groups SET teacher_id=$1 WHERE id=$2', [n(f, 'teacher_id') || null, n(f, 'group_id')]);
  revalidatePath('/groups');
}
export async function addStudent(f: FormData) {
  await requireManager();
  await q('INSERT INTO students(full_name,phone,parent_phone,group_id) VALUES($1,$2,$3,$4)',
    [s(f, 'full_name'), s(f, 'phone'), s(f, 'parent_phone'), n(f, 'group_id') || null]);
  revalidatePath('/students');
}
export async function setStudentGroup(f: FormData) {
  await requireManager();
  await q('UPDATE students SET group_id=$1 WHERE id=$2', [n(f, 'group_id') || null, n(f, 'student_id')]);
  revalidatePath('/students'); revalidatePath('/groups');
}
export async function addPayment(f: FormData) {
  const u = await requireManager();
  const amount = n(f, 'amount');
  if (amount <= 0) return;
  await q('INSERT INTO payments(student_id,amount,method,note,created_by) VALUES($1,$2,$3,$4,$5)',
    [n(f, 'student_id'), amount, s(f, 'method') || 'naqd', s(f, 'note'), u.id]);
  revalidatePath('/payments'); revalidatePath('/students'); revalidatePath('/');
}

// Davomatni saqlash: kelgan o'quvchidan dars narxi yechiladi (charge ustuni).
export async function saveAttendance(f: FormData) {
  const u = await requireUser();
  const groupId = n(f, 'group_id');
  const date = s(f, 'date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > new Date().toISOString().slice(0, 10)) return;
  const g = await one('SELECT * FROM groups WHERE id=$1', [groupId]);
  if (!g || (u.role === 'teacher' && g.teacher_id !== u.id)) return;
  const students = await q('SELECT id FROM students WHERE group_id=$1 AND active', [groupId]);
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    for (const st of students) {
      const present = f.get('s_' + st.id) === 'present';
      await c.query(
        `INSERT INTO attendance(student_id,group_id,lesson_date,status,charge,marked_by)
         VALUES($1,$2,$3,$4,$5,$6)
         ON CONFLICT (student_id,group_id,lesson_date)
         DO UPDATE SET status=EXCLUDED.status, charge=EXCLUDED.charge, marked_by=EXCLUDED.marked_by`,
        [st.id, groupId, date, present ? 'present' : 'absent', present ? g.price_per_lesson : 0, u.id]);
    }
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  revalidatePath('/attendance'); revalidatePath('/students'); revalidatePath('/');
}
