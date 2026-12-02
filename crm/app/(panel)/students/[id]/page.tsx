import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { getStudent, studentAttendance } from '@/services/students';
import { listPayments } from '@/services/payments';
import { editStudent, setStudentStatus, addPayment, voidPayment } from '../../../actions';
import { money, fmtDate, fmtDateTime, fmtPhone } from '@/lib/format';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function StudentPage({ params, searchParams }: any) {
  const me = await requireManager();
  const id = Number(params.id);
  const s = await getStudent(me, id);
  const [groups, att, pays] = await Promise.all([
    q('SELECT id, name FROM groups WHERE active ORDER BY name'), studentAttendance(id), listPayments({ studentId: id })]);
  const to = `/students/${id}`;
  return (<>
    <h1>{s.full_name}</h1><Flash sp={searchParams} />
    <div className="grid">
      <div className="card stat"><b className={Number(s.balance) < 0 ? 'neg' : 'pos'}>{money(s.balance)}</b><span>Balans</span></div>
      <div className="card stat"><b>{s.group_name ?? '—'}</b><span>Guruh{s.price_per_lesson ? ` · ${money(s.price_per_lesson)}/dars` : ''}</span></div>
      <div className="card stat"><b>{fmtPhone(s.phone) || '—'}</b><span>Ota-ona: {fmtPhone(s.parent_phone) || '—'}</span></div>
    </div>
    <div className="card"><h3>To‘lov qabul qilish</h3>
      <form action={addPayment} className="row"><input type="hidden" name="_to" value={to} /><input type="hidden" name="student_id" value={id} />
        <label>Summa (so‘m)<input name="amount" type="number" inputMode="numeric" min="1" required /></label>
        <label>Usul<select name="method"><option>naqd</option><option>karta</option><option>click</option><option>payme</option></select></label>
        <label>Izoh<input name="note" /></label>
        <div className="form-actions"><button className="ok">To‘lovni saqlash</button></div></form></div>
    <div className="card"><h3>Ma’lumotlar va guruh</h3>
      <form action={editStudent} className="row"><input type="hidden" name="_to" value={to} /><input type="hidden" name="id" value={id} />
        <label>Ism familiya<input name="full_name" defaultValue={s.full_name} required /></label>
        <label>Telefon<input name="phone" defaultValue={s.phone} inputMode="tel" /></label>
        <label>Ota-ona telefoni<input name="parent_phone" defaultValue={s.parent_phone} inputMode="tel" /></label>
        <label>Guruh<select name="group_id" defaultValue={s.group_id ?? ''}><option value="">— guruhsiz —</option>
          {groups.map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        <label style={{ flexBasis: '100%' }}>Izoh<input name="note" defaultValue={s.note} /></label>
        <div className="form-actions"><button>Saqlash</button></div></form>
      <form action={setStudentStatus} style={{ marginTop: 12 }}><input type="hidden" name="_to" value={to} /><input type="hidden" name="id" value={id} />
        <input type="hidden" name="status" value={s.status === 'active' ? 'archived' : 'active'} />
        <button className="ghost sm">{s.status === 'active' ? 'Arxivga olish' : 'Faollashtirish'}</button></form></div>
    <div className="card"><h3>To‘lovlar tarixi</h3>
      <table className="rt"><thead><tr><th>Sana</th><th>Usul</th><th>Izoh</th><th className="right">Summa</th><th></th></tr></thead><tbody>
        {pays.map((p: any) => <tr key={p.id} style={p.voided_at ? { opacity: .5 } : {}}>
          <td data-l="Sana">{fmtDateTime(p.created_at)}</td><td data-l="Usul"><span className="badge">{p.method}</span></td>
          <td data-l="Izoh">{p.note || '—'}</td>
          <td data-l="Summa" className={'right ' + (p.voided_at ? '' : 'pos')}>{p.voided_at ? <s>{money(p.amount)}</s> : money(p.amount)}</td>
          <td className="right">{p.voided_at ? <span className="badge r">bekor</span> :
            <form action={voidPayment}><input type="hidden" name="_to" value={to} /><input type="hidden" name="id" value={p.id} />
              <button className="ghost sm">Bekor qilish</button></form>}</td></tr>)}
      </tbody></table>{pays.length === 0 && <p className="muted">To‘lov yo‘q.</p>}</div>
    <div className="card"><h3>Davomat tarixi</h3>
      <table className="rt"><thead><tr><th>Sana</th><th>Guruh</th><th>Holat</th><th className="right">Yechildi</th></tr></thead><tbody>
        {att.map((a: any, i: number) => <tr key={i}><td data-l="Sana">{fmtDate(a.lesson_date)}</td><td data-l="Guruh">{a.group_name}</td>
          <td data-l="Holat"><span className={'badge ' + (a.status === 'present' ? 'g' : 'r')}>{a.status === 'present' ? 'Keldi' : 'Kelmadi'}</span></td>
          <td data-l="Yechildi" className="right">{Number(a.charge) ? money(a.charge) : '—'}</td></tr>)}
      </tbody></table>{att.length === 0 && <p className="muted">Davomat yo‘q.</p>}</div>
  </>);
}
