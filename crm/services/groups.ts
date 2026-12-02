import { q, one } from '@/lib/db';
import { Session } from '@/lib/auth';
import { bad, forbidden, notFound } from '@/lib/errors';
import { text, money, int } from '@/lib/validate';

export const listGroups = (s: Session) =>
  q(`SELECT g.*, u.full_name teacher_name,
       (SELECT count(*)::int FROM students WHERE group_id=g.id AND status='active') students_count
     FROM groups g LEFT JOIN users u ON u.id=g.teacher_id
     WHERE g.active ${s.role === 'teacher' ? 'AND g.teacher_id=$1' : 'AND $1::int IS NOT NULL'}
     ORDER BY g.name`, [s.id]);

export async function getGroup(s: Session, id: number) {
  const g = await one(`SELECT g.*, u.full_name teacher_name FROM groups g
                       LEFT JOIN users u ON u.id=g.teacher_id WHERE g.id=$1`, [id]);
  if (!g) throw notFound('Guruh topilmadi');
  if (s.role === 'teacher' && g.teacher_id !== s.id) throw forbidden();
  return g;
}

async function checkTeacher(id: number | null) {
  if (id && !(await one("SELECT 1 FROM users WHERE id=$1 AND role='teacher' AND active", [id])))
    throw bad('Ustoz topilmadi');
}
export async function createGroup(i: any) {
  const t = int(i.teacher_id, 'Ustoz', false);
  await checkTeacher(t);
  return one(`INSERT INTO groups(name,teacher_id,price_per_lesson,schedule) VALUES($1,$2,$3,$4) RETURNING id`,
    [text(i.name, 'Guruh nomi'), t, money(i.price, 'Dars narxi', { allowZero: true }),
     text(i.schedule, 'Jadval', { required: false })]);
}
export async function updateGroup(id: number, i: any) {
  const t = int(i.teacher_id, 'Ustoz', false);
  await checkTeacher(t);
  const r = await one(`UPDATE groups SET name=$2, teacher_id=$3, price_per_lesson=$4, schedule=$5
                       WHERE id=$1 RETURNING id`,
    [id, text(i.name, 'Guruh nomi'), t, money(i.price, 'Dars narxi', { allowZero: true }),
     text(i.schedule, 'Jadval', { required: false })]);
  if (!r) throw notFound('Guruh topilmadi');
}
export async function archiveGroup(id: number) {
  if (await one("SELECT 1 FROM students WHERE group_id=$1 AND status='active'", [id]))
    throw bad("Guruhda o'quvchilar bor. Avval ularni boshqa guruhga o'tkazing");
  await q('UPDATE groups SET active=FALSE WHERE id=$1', [id]);
}
