export const dynamic = 'force-dynamic';
import { api, body, qs } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { sheet, saveAttendance } from '@/services/attendance';
import { dateStr, int } from '@/lib/validate';
import { today } from '@/lib/format';
export const GET = api(async (req) => {
  const s = await authorize('manager', 'teacher'); const p = qs(req);
  return sheet(s, int(p.get('group'), 'Guruh')!, p.get('date') ? dateStr(p.get('date')) : today());
});
// body: { group_id, date, marks: { "<studentId>": "present" | "absent" } }
export const PUT = api(async (req) => {
  const s = await authorize('manager', 'teacher'); const b = await body(req);
  return saveAttendance(s, b.group_id, b.date, b.marks ?? {});
});
