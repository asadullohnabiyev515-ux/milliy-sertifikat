import Link from 'next/link';
import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { listGroups } from '@/services/groups';
import { addGroup, editGroup, archiveGroup } from '../../actions';
import { money } from '@/lib/format';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function Groups({ searchParams }: any) {
  const me = await requireManager();
  const teachers = await q("SELECT id, full_name FROM users WHERE role='teacher' AND active ORDER BY full_name");
  const rows = await listGroups(me);
  const opts = (sel?: number | null) => <>
    <option value="">— ustoz biriktirilmagan —</option>
    {teachers.map((t: any) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
  </>;
  return (<>
    <h1>Guruhlar</h1><Flash sp={searchParams} />
    <details className="add" open={!!searchParams.e}>
      <summary><span className="btn">＋ Guruh qo‘shish</span></summary>
      <form action={addGroup} className="card row">
        <input type="hidden" name="_to" value="/groups" />
        <label>Guruh nomi<input name="name" required /></label>
        <label>Ustoz<select name="teacher_id">{opts()}</select></label>
        <label>Bir dars narxi (so‘m)<input name="price" type="number" inputMode="numeric" min="0" required /></label>
        <label>Jadval<input name="schedule" placeholder="Du-Chor-Ju 18:00" /></label>
        <div className="form-actions"><button>Saqlash</button></div>
      </form>
    </details>
    {rows.map((g: any) => (
      <div className="card" key={g.id}>
        <div className="row between">
          <div><h3 style={{ margin: 0 }}><Link href={`/students?group=${g.id}`}>{g.name}</Link></h3>
            <span className="muted small">{g.schedule || 'Jadval yo‘q'} · {g.students_count} o‘quvchi · {money(g.price_per_lesson)} / dars</span></div>
          <span className="badge">{g.teacher_name ?? 'Ustoz yo‘q'}</span>
        </div>
        <details className="inline" style={{ marginTop: 10 }}><summary>Tahrirlash / ustoz biriktirish</summary>
          <form action={editGroup} className="row" style={{ marginTop: 10 }}>
            <input type="hidden" name="_to" value="/groups" /><input type="hidden" name="id" value={g.id} />
            <label>Nomi<input name="name" defaultValue={g.name} required /></label>
            <label>Ustoz<select name="teacher_id" defaultValue={g.teacher_id ?? ''}>{opts()}</select></label>
            <label>Dars narxi<input name="price" type="number" min="0" defaultValue={Number(g.price_per_lesson)} required /></label>
            <label>Jadval<input name="schedule" defaultValue={g.schedule} /></label>
            <div className="form-actions"><button>Saqlash</button></div>
          </form>
          <form action={archiveGroup} style={{ marginTop: 10 }}><input type="hidden" name="_to" value="/groups" />
            <input type="hidden" name="id" value={g.id} /><button className="bad sm">Guruhni arxivlash</button></form>
        </details>
      </div>))}
    {rows.length === 0 && <div className="card muted">Hali guruh yo‘q. Avval ustoz qo‘shing, so‘ng guruh oching.</div>}
  </>);
}
