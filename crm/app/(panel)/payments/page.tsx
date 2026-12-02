import { q } from '@/lib/db';
import { requireManager } from '@/lib/auth';
import { money } from '@/lib/format';
export const dynamic = 'force-dynamic';

export default async function Payments() {
  await requireManager();
  const rows = await q(`SELECT p.*, s.full_name FROM payments p JOIN students s ON s.id=p.student_id
                        ORDER BY p.created_at DESC LIMIT 200`);
  return (<>
    <h1>To‘lovlar</h1>
    <div className="card"><table><thead><tr><th>Sana</th><th>O‘quvchi</th><th>Summa</th><th>Usul</th></tr></thead><tbody>
      {rows.map((p: any) => <tr key={p.id}><td>{new Date(p.created_at).toLocaleString('uz-UZ')}</td>
        <td>{p.full_name}</td><td className="pos">{money(p.amount)}</td><td><span className="badge">{p.method}</span></td></tr>)}
    </tbody></table></div>
  </>);
}
