import { tx, q, one } from '@/lib/db';
import { Session } from '@/lib/auth';
import { bad } from '@/lib/errors';
import { dateStr, int } from '@/lib/validate';
import { getGroup } from './groups';
import { today } from '@/lib/format';

export async function sheet(s: Session, groupId: number, date: string) {
  const group = await getGroup(s, groupId);
  const students = await q(`SELECT st.id, st.full_name, a.status, b.balance,
        COALESCE(-t.amount, 0) charge
     FROM students st JOIN student_balance b ON b.student_id=st.id
     LEFT JOIN attendance a ON a.student_id=st.id AND a.group_id=$1 AND a.lesson_date=$2
     LEFT JOIN transactions t ON t.attendance_id=a.id AND t.kind='lesson_charge'
     WHERE st.group_id=$1 AND st.status='active' ORDER BY st.full_name`, [groupId, date]);
  return { group, students };
}

/**
 * marks: { [studentId]: 'present' | 'absent' }. Faqat yuborilganlar saqlanadi.
 * present -> daftarga dars narxi (manfiy) yoziladi; absent -> yechim olib tashlanadi.
 * Qayta saqlash ikki marta yechmaydi (attendance_id bo'yicha unikal).
 */
export async function saveAttendance(s: Session, groupIdRaw: any, dateRaw: any, marks: Record<string, string>) {
  const groupId = int(groupIdRaw, 'Guruh')!;
  const date = dateStr(dateRaw);
  if (date > today()) throw bad("Kelajak sanasiga davomat qilib bo'lmaydi");
  const group = await getGroup(s, groupId);
  return tx(async (c) => {
    const ids = (await q('SELECT id FROM students WHERE group_id=$1 AND status=$2', [groupId, 'active'], c)).map(r => r.id);
    let present = 0, absent = 0;
    for (const id of ids) {
      const st = marks[String(id)];
      if (st !== 'present' && st !== 'absent') continue;
      const a = await one(`INSERT INTO attendance(student_id,group_id,lesson_date,status,marked_by)
        VALUES($1,$2,$3,$4,$5)
        ON CONFLICT (student_id,group_id,lesson_date)
        DO UPDATE SET status=EXCLUDED.status, marked_by=EXCLUDED.marked_by, updated_at=now()
        RETURNING id`, [id, groupId, date, st, s.id], c);
      if (st === 'present') {
        present++;
        await q(`INSERT INTO transactions(student_id,kind,amount,attendance_id) VALUES($1,'lesson_charge',$2,$3)
                 ON CONFLICT (attendance_id) WHERE kind='lesson_charge' DO NOTHING`,
          [id, -group.price_per_lesson, a.id], c);
      } else {
        absent++;
        await q(`DELETE FROM transactions WHERE attendance_id=$1 AND kind='lesson_charge'`, [a.id], c);
      }
    }
    return { present, absent };
  });
}

export const dayStats = (date: string) =>
  one(`SELECT count(*) FILTER (WHERE status='present')::int present,
              count(*) FILTER (WHERE status='absent')::int absent
       FROM attendance WHERE lesson_date=$1`, [date]);
