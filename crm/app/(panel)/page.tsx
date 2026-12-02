import { q, one } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { money } from '@/lib/format';
export const dynamic = 'force-dynamic';

export default async function Home() {
  await requireManager();
  const c = await one(`SELECT
    (SELECT count(*) FROM students WHERE active) students,
    (SELECT count(*) FROM groups WHERE active) groups,
    (SELECT count(*) FROM users WHERE role='teacher' AND active) teachers,
    (SELECT COALESCE(sum(amount),0) FROM payments WHERE date_trunc('month',created_at)=date_trunc('month',now())) income`);
  const debtors = await q(`SELECT s.id, s.full_name, g.name gname,
      COALESCE((SELECT sum(amount) FROM payments WHERE student_id=s.id),0) -
      COALESCE((SELECT sum(charge) FROM attendance WHERE student_id=s.id),0) AS balance
    FROM students s LEFT JOIN groups g ON g.id=s.group_id WHERE s.active
    ORDER BY balance ASC LIMIT 10`);
  return (<>
    <h1>Bosh sahifa</h1>
    <div className="grid">
      <div className="card stat"><b>{c.students}</b><span>O‘quvchilar</span></div>
      <div className="card stat"><b>{c.groups}</b><span>Guruhlar</span></div>
      <div className="card stat"><b>{c.teachers}</b><span>Ustozlar</span></div>
      <div className="card stat"><b>{money(c.income)}</b><span>Shu oy tushum</span></div>
    </div>
    <div className="card"><h3>Eng past balansli o‘quvchilar</h3>
      <table><thead><tr><th>O‘quvchi</th><th>Guruh</th><th>Balans</th></tr></thead><tbody>
        {debtors.map((d: any) => <tr key={d.id}><td>{d.full_name}</td><td>{d.gname ?? '—'}</td>
          <td className={Number(d.balance) < 0 ? 'neg' : 'pos'}>{money(d.balance)}</td></tr>)}
      </tbody></table></div>
  </>);
}
