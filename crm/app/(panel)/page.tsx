import Link from 'next/link';
import { q, one } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { money, today, fmtDateTime } from '@/lib/format';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: any) {
  await requireManager();
  const c = await one(`SELECT
    (SELECT count(*)::int FROM students WHERE status='active') students,
    (SELECT count(*)::int FROM groups WHERE active) groups,
    (SELECT count(*)::int FROM users WHERE role='teacher' AND active) teachers,
    (SELECT COALESCE(sum(amount),0) FROM payments WHERE voided_at IS NULL
       AND date_trunc('month', created_at AT TIME ZONE 'Asia/Tashkent') = date_trunc('month', now() AT TIME ZONE 'Asia/Tashkent')) income,
    (SELECT count(*)::int FROM attendance WHERE lesson_date=$1 AND status='present') present,
    (SELECT count(*)::int FROM attendance WHERE lesson_date=$1 AND status='absent') absent`, [today()]);
  const debtors = await q(`SELECT st.id, st.full_name, g.name group_name, b.balance
    FROM students st JOIN student_balance b ON b.student_id=st.id LEFT JOIN groups g ON g.id=st.group_id
    WHERE st.status='active' AND b.balance < 0 ORDER BY b.balance LIMIT 10`);
  const debt = await one(`SELECT COALESCE(-sum(b.balance),0) total, count(*)::int n FROM student_balance b
    JOIN students st ON st.id=b.student_id WHERE st.status='active' AND b.balance<0`);
  const recent = await q(`SELECT p.id, p.amount, p.method, p.created_at, s.full_name, s.id sid FROM payments p
    JOIN students s ON s.id=p.student_id WHERE p.voided_at IS NULL ORDER BY p.created_at DESC LIMIT 6`);
  return (<>
    <h1>Bosh sahifa</h1><Flash sp={searchParams} />
    <div className="grid">
      <div className="card stat"><b>{c.students}</b><span>Faol o‘quvchilar</span></div>
      <div className="card stat"><b>{c.groups}</b><span>Guruhlar</span></div>
      <div className="card stat"><b>{c.teachers}</b><span>Ustozlar</span></div>
      <div className="card stat"><b>{money(c.income)}</b><span>Shu oy tushum</span></div>
      <div className="card stat"><b>{c.present} / {c.present + c.absent}</b><span>Bugun kelganlar</span></div>
      <div className="card stat"><b className={debt.n ? 'neg' : ''}>{money(debt.total)}</b><span>Qarzdorlik ({debt.n} kishi)</span></div>
    </div>
    <div className="card"><h3>Qarzdor o‘quvchilar</h3>
      {debtors.length === 0 ? <p className="muted">Qarzdor yo‘q 🎉</p> :
      <table className="rt"><thead><tr><th>O‘quvchi</th><th>Guruh</th><th className="right">Balans</th></tr></thead><tbody>
        {debtors.map((d: any) => <tr key={d.id}><td className="title" data-l="O‘quvchi"><Link href={`/students/${d.id}`}>{d.full_name}</Link></td>
          <td data-l="Guruh">{d.group_name ?? '—'}</td><td data-l="Balans" className="neg right">{money(d.balance)}</td></tr>)}
      </tbody></table>}</div>
    <div className="card"><h3>So‘nggi to‘lovlar</h3>
      <table className="rt"><thead><tr><th>Sana</th><th>O‘quvchi</th><th>Usul</th><th className="right">Summa</th></tr></thead><tbody>
        {recent.map((p: any) => <tr key={p.id}><td data-l="Sana">{fmtDateTime(p.created_at)}</td>
          <td data-l="O‘quvchi"><Link href={`/students/${p.sid}`}>{p.full_name}</Link></td>
          <td data-l="Usul"><span className="badge">{p.method}</span></td><td data-l="Summa" className="pos right">{money(p.amount)}</td></tr>)}
      </tbody></table></div>
  </>);
}
