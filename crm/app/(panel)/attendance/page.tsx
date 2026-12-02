import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { saveAttendance } from '../../actions';
import { money, today } from '@/lib/format';
export const dynamic = 'force-dynamic';

export default async function Attendance({ searchParams }: { searchParams: { group?: string; date?: string } }) {
  const u = await requireUser();
  const groups = await q(
    `SELECT g.id, g.name, g.price_per_lesson FROM groups g WHERE g.active
     ${u.role === 'teacher' ? 'AND g.teacher_id=$1' : 'AND $1::int IS NOT NULL'} ORDER BY g.name`, [u.id]);
  const gid = Number(searchParams.group) || groups[0]?.id;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.date ?? '') ? searchParams.date! : today();
  const group = groups.find((g: any) => g.id === gid);
  const rows = group ? await q(
    `SELECT s.id, s.full_name, a.status,
       COALESCE((SELECT sum(amount) FROM payments WHERE student_id=s.id),0) -
       COALESCE((SELECT sum(charge) FROM attendance WHERE student_id=s.id),0) AS balance
     FROM students s LEFT JOIN attendance a ON a.student_id=s.id AND a.group_id=$1 AND a.lesson_date=$2
     WHERE s.group_id=$1 AND s.active ORDER BY s.full_name`, [gid, date]) : [];
  return (<>
    <h1>Kunlik davomat</h1>
    <form className="card row" method="get">
      <label>Guruh<select name="group" defaultValue={gid}>
        {groups.map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <label>Sana<input type="date" name="date" defaultValue={date} max={today()} /></label>
      <button className="ghost">Ko‘rish</button>
    </form>
    {group ? (
      <form action={saveAttendance} className="card">
        <input type="hidden" name="group_id" value={gid} /><input type="hidden" name="date" value={date} />
        <p>Kelgan o‘quvchidan <b>{money(group.price_per_lesson)}</b> yechiladi.</p>
        <table><thead><tr><th>O‘quvchi</th><th>Kelgan</th><th>Balans</th></tr></thead><tbody>
          {rows.map((s: any) => <tr key={s.id}><td>{s.full_name}</td>
            <td><input type="checkbox" name={'s_' + s.id} value="present" defaultChecked={s.status === 'present'}
              style={{ minWidth: 0, width: 20, height: 20 }} /></td>
            <td className={Number(s.balance) < 0 ? 'neg' : 'pos'}>{money(s.balance)}</td></tr>)}
        </tbody></table><br /><button>Davomatni saqlash</button>
      </form>
    ) : <div className="card">Guruh topilmadi.</div>}
  </>);
}
