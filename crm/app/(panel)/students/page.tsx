import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { addStudent, setStudentGroup, addPayment } from '../../actions';
import { money } from '@/lib/format';
export const dynamic = 'force-dynamic';

export default async function Students() {
  await requireManager();
  const groups = await q('SELECT id, name FROM groups WHERE active ORDER BY name');
  const rows = await q(`SELECT s.*, g.name gname,
      COALESCE((SELECT sum(amount) FROM payments WHERE student_id=s.id),0) -
      COALESCE((SELECT sum(charge) FROM attendance WHERE student_id=s.id),0) AS balance
    FROM students s LEFT JOIN groups g ON g.id=s.group_id ORDER BY s.id DESC`);
  const opts = (sel?: number) => <>
    <option value="">— guruhsiz —</option>
    {groups.map((g: any) => <option key={g.id} value={g.id} selected={g.id === sel}>{g.name}</option>)}
  </>;
  return (<>
    <h1>O‘quvchilar</h1>
    <form action={addStudent} className="card row">
      <label>Ism familiya<input name="full_name" required /></label>
      <label>Telefon<input name="phone" /></label>
      <label>Ota-ona telefoni<input name="parent_phone" /></label>
      <label>Guruh<select name="group_id">{opts()}</select></label>
      <button>O‘quvchi qo‘shish</button>
    </form>
    <div className="card"><table><thead><tr><th>O‘quvchi</th><th>Telefon</th><th>Guruh (ustozga biriktirish)</th><th>Balans</th><th>To‘lov</th></tr></thead><tbody>
      {rows.map((s: any) => <tr key={s.id}><td>{s.full_name}</td><td>{s.phone}</td>
        <td><form action={setStudentGroup} className="row">
          <input type="hidden" name="student_id" value={s.id} />
          <select name="group_id">{opts(s.group_id)}</select><button className="ghost">OK</button></form></td>
        <td className={Number(s.balance) < 0 ? 'neg' : 'pos'}>{money(s.balance)}</td>
        <td><form action={addPayment} className="row">
          <input type="hidden" name="student_id" value={s.id} />
          <input name="amount" type="number" min="1" placeholder="summa" required style={{ minWidth: 90, width: 100 }} />
          <select name="method" style={{ minWidth: 80 }}><option>naqd</option><option>karta</option><option>click</option><option>payme</option></select>
          <button className="ok">+</button></form></td></tr>)}
    </tbody></table></div>
  </>);
}
