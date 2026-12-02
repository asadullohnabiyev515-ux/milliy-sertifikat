import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { addTeacher } from '../../actions';
export const dynamic = 'force-dynamic';

export default async function Teachers() {
  await requireManager();
  const rows = await q(`SELECT u.*, (SELECT count(*) FROM groups WHERE teacher_id=u.id) gc
                        FROM users u WHERE role='teacher' ORDER BY id DESC`);
  return (<>
    <h1>Ustozlar</h1>
    <form action={addTeacher} className="card row">
      <label>Ism familiya<input name="full_name" required /></label>
      <label>Telefon (login)<input name="phone" required placeholder="998901234567" /></label>
      <label>Parol<input name="password" placeholder="123456" /></label>
      <button>Ustoz qo‘shish</button>
    </form>
    <div className="card"><table><thead><tr><th>Ism</th><th>Telefon</th><th>Guruhlar</th></tr></thead><tbody>
      {rows.map((r: any) => <tr key={r.id}><td>{r.full_name}</td><td>{r.phone}</td><td>{r.gc}</td></tr>)}
    </tbody></table></div>
  </>);
}
