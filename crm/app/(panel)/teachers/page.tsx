import { requireManager } from '@/lib/auth';
import { listTeachers } from '@/services/users';
import { addTeacher, toggleTeacher, resetTeacherPassword } from '../../actions';
import { fmtPhone } from '@/lib/format';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function Teachers({ searchParams }: any) {
  await requireManager();
  const rows = await listTeachers();
  return (<>
    <h1>Ustozlar</h1><Flash sp={searchParams} />
    <details className="add" open={!!searchParams.e}>
      <summary><span className="btn">＋ Ustoz qo‘shish</span></summary>
      <form action={addTeacher} className="card row">
        <input type="hidden" name="_to" value="/teachers" />
        <label>Ism familiya<input name="full_name" required /></label>
        <label>Telefon (login)<input name="phone" inputMode="tel" placeholder="90 123 45 67" required /></label>
        <label>Parol (kamida 6 belgi)<input name="password" minLength={6} required /></label>
        <div className="form-actions"><button>Saqlash</button></div>
      </form>
    </details>
    <div className="card"><table className="rt"><thead><tr><th>Ustoz</th><th>Telefon</th><th>Guruhlar</th><th>Holat</th><th></th></tr></thead><tbody>
      {rows.map((t: any) => <tr key={t.id}>
        <td className="title" data-l="Ustoz">{t.full_name}</td><td data-l="Telefon">{fmtPhone(t.phone)}</td>
        <td data-l="Guruhlar">{t.groups_count}</td>
        <td data-l="Holat"><span className={'badge ' + (t.active ? 'g' : 'r')}>{t.active ? 'Faol' : 'O‘chirilgan'}</span></td>
        <td className="full"><div className="cell-actions">
          <form action={toggleTeacher}><input type="hidden" name="_to" value="/teachers" /><input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="active" value={t.active ? '0' : '1'} />
            <button className={'sm ' + (t.active ? 'ghost' : 'ok')}>{t.active ? 'O‘chirish' : 'Yoqish'}</button></form>
          <details className="inline"><summary>Parolni yangilash</summary>
            <form action={resetTeacherPassword} className="row" style={{ marginTop: 8 }}>
              <input type="hidden" name="_to" value="/teachers" /><input type="hidden" name="id" value={t.id} />
              <input name="password" placeholder="Yangi parol" minLength={6} required style={{ width: 160 }} /><button className="sm">OK</button></form></details>
        </div></td></tr>)}
    </tbody></table></div>
  </>);
}
