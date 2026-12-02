import { requireUser } from '@/lib/auth';
import { listGroups } from '@/services/groups';
import { sheet } from '@/services/attendance';
import { saveAttendance } from '../../actions';
import { today } from '@/lib/format';
import AttendanceForm from '@/components/AttendanceForm';
import Flash from '@/components/Flash';
export const dynamic = 'force-dynamic';

export default async function Attendance({ searchParams: sp }: any) {
  const u = await requireUser();
  const groups = await listGroups(u);
  const gid = Number(sp.group) || groups[0]?.id;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? '') && sp.date <= today() ? sp.date : today();
  const data = gid && groups.some((g: any) => g.id === gid) ? await sheet(u, gid, date) : null;
  return (<>
    <h1>Kunlik davomat</h1><Flash sp={sp} />
    <form className="card row" method="get">
      <label>Guruh<select name="group" defaultValue={gid}>
        {groups.map((g: any) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <label>Sana<input type="date" name="date" defaultValue={date} max={today()} /></label>
      <div className="form-actions"><button className="ghost">Ko‘rish</button></div>
    </form>
    {data ? <div className="card">
      {data.students.length === 0 ? <p className="muted">Bu guruhda o‘quvchi yo‘q.</p> :
        <AttendanceForm key={`${gid}-${date}`} students={data.students} price={Number(data.group.price_per_lesson)}
          action={saveAttendance} groupId={gid} date={date} to={`/attendance?group=${gid}&date=${date}`} />}
    </div> : <div className="card muted">{u.role === 'teacher' ? 'Sizga guruh biriktirilmagan.' : 'Avval guruh yarating.'}</div>}
  </>);
}
