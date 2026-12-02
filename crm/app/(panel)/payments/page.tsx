import Link from 'next/link';
import { requireManager } from '@/lib/auth';
import { listPayments } from '@/services/payments';
import { voidPayment } from '../../actions';
import { money, fmtDateTime } from '@/lib/format';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function Payments({ searchParams }: any) {
  await requireManager();
  const rows = await listPayments();
  return (<>
    <h1>To‘lovlar</h1><Flash sp={searchParams} />
    <p className="muted small">To‘lov kiritish uchun o‘quvchi sahifasiga o‘ting.</p>
    <div className="card"><table className="rt"><thead><tr><th>Sana</th><th>O‘quvchi</th><th>Usul</th><th>Qabul qildi</th><th className="right">Summa</th><th></th></tr></thead><tbody>
      {rows.map((p: any) => <tr key={p.id} style={p.voided_at ? { opacity: .5 } : {}}>
        <td data-l="Sana">{fmtDateTime(p.created_at)}</td>
        <td className="title" data-l="O‘quvchi"><Link href={`/students/${p.student_id}`}>{p.student_name}</Link></td>
        <td data-l="Usul"><span className="badge">{p.method}</span></td><td data-l="Qabul qildi">{p.created_by_name ?? '—'}</td>
        <td data-l="Summa" className={'right ' + (p.voided_at ? '' : 'pos')}>{p.voided_at ? <s>{money(p.amount)}</s> : money(p.amount)}</td>
        <td className="right">{p.voided_at ? <span className="badge r">bekor</span> :
          <form action={voidPayment}><input type="hidden" name="_to" value="/payments" /><input type="hidden" name="id" value={p.id} />
            <button className="ghost sm">Bekor qilish</button></form>}</td></tr>)}
    </tbody></table>{rows.length === 0 && <p className="muted">To‘lov yo‘q.</p>}</div>
  </>);
}
