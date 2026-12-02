import { q, one } from '@/lib/db';
import { Session } from '@/lib/auth';
import { bad, forbidden, notFound } from '@/lib/errors';
import { text, phone, int } from '@/lib/validate';

export async function listStudents(s: Session, f: { search?: string; groupId?: number | null; status?: string } = {}) {
  const status = f.status === 'archived' ? 'archived' : 'active';
  return q(`SELECT st.*, g.name group_name, b.balance
    FROM students st
    JOIN student_balance b ON b.student_id=st.id
    LEFT JOIN groups g ON g.id=st.group_id
    WHERE st.status=$1
      AND ($2::int IS NULL OR st.group_id=$2)
      AND ($3::text = '' OR st.full_name ILIKE '%'||$3||'%' OR st.phone LIKE '%'||$3||'%' OR st.parent_phone LIKE '%'||$3||'%')
      AND ($4::boolean OR g.teacher_id=$5)
    ORDER BY st.full_name LIMIT 500`,
    [status, f.groupId ?? null, (f.search ?? '').trim().slice(0, 60), s.role === 'manager', s.id]);
}

export async function getStudent(s: Session, id: number) {
  const st = await one(`SELECT st.*, g.name group_name, g.price_per_lesson, g.teacher_id, b.balance
    FROM students st JOIN student_balance b ON b.student_id=st.id
    LEFT JOIN groups g ON g.id=st.group_id WHERE st.id=$1`, [id]);
  if (!st) throw notFound("O'quvchi topilmadi");
  if (s.role === 'teacher' && st.teacher_id !== s.id) throw forbidden();
  return st;
}
export const studentAttendance = (id: number, limit = 60) =>
  q(`SELECT a.lesson_date, a.status, g.name group_name, COALESCE(-t.amount,0) charge
     FROM attendance a JOIN groups g ON g.id=a.group_id
     LEFT JOIN transactions t ON t.attendance_id=a.id AND t.kind='lesson_charge'
     WHERE a.student_id=$1 ORDER BY a.lesson_date DESC LIMIT $2`, [id, limit]);

async function checkGroup(id: number | null) {
  if (id && !(await one('SELECT 1 FROM groups WHERE id=$1 AND active', [id]))) throw bad('Guruh topilmadi');
}
export async function createStudent(i: any) {
  const g = int(i.group_id, 'Guruh', false);
  await checkGroup(g);
  return one(`INSERT INTO students(full_name,phone,parent_phone,group_id,note) VALUES($1,$2,$3,$4,$5) RETURNING id`,
    [text(i.full_name, 'Ism'), phone(i.phone, 'Telefon', false), phone(i.parent_phone, 'Ota-ona telefoni', false),
     g, text(i.note, 'Izoh', { required: false, max: 500 })]);
}
export async function updateStudent(id: number, i: any) {
  const g = int(i.group_id, 'Guruh', false);
  await checkGroup(g);
  const r = await one(`UPDATE students SET full_name=$2, phone=$3, parent_phone=$4, group_id=$5, note=$6
                       WHERE id=$1 RETURNING id`,
    [id, text(i.full_name, 'Ism'), phone(i.phone, 'Telefon', false), phone(i.parent_phone, 'Ota-ona telefoni', false),
     g, text(i.note, 'Izoh', { required: false, max: 500 })]);
  if (!r) throw notFound("O'quvchi topilmadi");
}
export async function setStudentGroup(id: number, groupId: number | null) {
  await checkGroup(groupId);
  await q('UPDATE students SET group_id=$2 WHERE id=$1', [id, groupId]);
}
export async function setStudentStatus(id: number, status: 'active' | 'archived') {
  await q('UPDATE students SET status=$2 WHERE id=$1', [id, status]);
}
