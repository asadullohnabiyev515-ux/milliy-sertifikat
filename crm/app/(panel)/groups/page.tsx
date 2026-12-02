import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { addGroup, setGroupTeacher } from '../../actions';
import { money } from '@/lib/format';
export const dynamic = 'force-dynamic';

export default async function Groups() {
  await requireManager();
  const teachers = await q("SELECT id, full_name FROM users WHERE role='teacher' AND active ORDER BY full_name");
  const rows = await q(`SELECT g.*, (SELECT count(*) FROM students WHERE group_id=g.id AND active) sc
                        FROM groups g ORDER BY g.id DESC`);
  const opts = (sel?: number) => <>
    <option value="">— ustoz yo‘q —</option>
    {teachers.map((t: any) => <option key={t.id} value={t.id} selected={t.id === sel}>{t.full_name}</option>)}
  </>;
  return (<>
    <h1>Guruhlar</h1>
    <form action={addGroup} className="card row">
      <label>Guruh nomi<input name="name" required /></label>
      <label>Ustoz<select name="teacher_id">{opts()}</select></label>
      <label>Bir dars narxi (so‘m)<input name="price" type="number" min="0" required /></label>
      <label>Jadval<input name="schedule" placeholder="Du-Chor-Ju 18:00" /></label>
      <button>Guruh qo‘shish</button>
    </form>
    <div className="card"><table><thead><tr><th>Guruh</th><th>Jadval</th><th>Dars narxi</th><th>O‘quvchi</th><th>Ustoz biriktirish</th></tr></thead><tbody>
      {rows.map((g: any) => <tr key={g.id}><td>{g.name}</td><td>{g.schedule}</td>
        <td>{money(g.price_per_lesson)}</td><td>{g.sc}</td>
        <td><form action={setGroupTeacher} className="row">
          <input type="hidden" name="group_id" value={g.id} />
          <select name="teacher_id">{opts(g.teacher_id)}</select><button className="ghost">Saqlash</button>
        </form></td></tr>)}
    </tbody></table></div>
  </>);
}
