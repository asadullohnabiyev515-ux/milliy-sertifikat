import Link from 'next/link';
import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { listStudents } from '@/services/students';
import { addStudent } from '../../actions';
import { money, fmtPhone } from '@/lib/format';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function Students({ searchParams: sp }: any) {
  const me = await requireManager();
  const groups = await q('SELECT id, name FROM groups WHERE active ORDER BY name');
  const gid = Number(sp.group) || null;
  const rows = await listStudents(me, { search: sp.search, groupId: gid, status: sp.status });
  const archived = sp.status === 'archived';
  return (<>
    <h1>O‘quvchilar</h1><Flash sp={sp} />
    <details className="add" open={!!sp.e}>
      <summary><span className="btn">＋ O‘quvchi qo‘shish</span></summary>
      <form action={addStudent} className="card row">
        <input type="hidden" name="_to" value="/students" />
        <label>Ism familiya<input name="full_name" required /></label>
        <label>Telefon<input name="phone" inputMode="tel" placeholder="90 123 45 67" /></label>
        <label>Ota-ona telefoni<input name="parent_phone" inputMode="tel" /></label>
        <label>Guruh<select name="group_id"><option value="">— guruhsiz —</option>
          {groups.map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        <div className="form-actions"><button>Saqlash</button></div>
      </form>
    </details>
    <form className="filters" method="get">
      <input name="search" placeholder="Ism yoki telefon bo‘yicha qidirish" defaultValue={sp.search ?? ''} />
      <select name="group" defaultValue={gid ?? ''}><option value="">Barcha guruhlar</option>
        {groups.map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      <select name="status" defaultValue={archived ? 'archived' : 'active'}>
        <option value="active">Faol</option><option value="archived">Arxiv</option></select>
      <button>Qidirish</button>
    </form>
    <div className="card"><table className="rt"><thead><tr><th>O‘quvchi</th><th>Telefon</th><th>Guruh</th><th className="right">Balans</th></tr></thead><tbody>
      {rows.map((s: any) => <tr key={s.id}>
        <td className="title" data-l="O‘quvchi"><Link href={`/students/${s.id}`}>{s.full_name}</Link></td>
        <td data-l="Telefon">{fmtPhone(s.phone) || '—'}</td>
        <td data-l="Guruh">{s.group_name ?? <span className="muted">guruhsiz</span>}</td>
        <td data-l="Balans" className={'right ' + (Number(s.balance) < 0 ? 'neg' : 'pos')}>{money(s.balance)}</td></tr>)}
    </tbody></table>
    {rows.length === 0 && <p className="muted">Hech narsa topilmadi.</p>}</div>
  </>);
}
