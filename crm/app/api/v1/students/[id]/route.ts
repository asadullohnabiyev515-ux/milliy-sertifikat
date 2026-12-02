export const dynamic = 'force-dynamic';
import { api, body } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { getStudent, updateStudent, studentAttendance } from '@/services/students';
import { listPayments } from '@/services/payments';
export const GET = api(async (_r, { params }) => {
  const s = await authorize('manager', 'teacher'); const id = Number(params.id);
  const student = await getStudent(s, id);
  return { student, attendance: await studentAttendance(id), payments: s.role === 'manager' ? await listPayments({ studentId: id }) : [] };
});
export const PATCH = api(async (req, { params }) => { await authorize('manager'); await updateStudent(Number(params.id), await body(req)); });
