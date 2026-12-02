export const dynamic = 'force-dynamic';
import { api, body, qs } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { listStudents, createStudent } from '@/services/students';
export const GET = api(async (req) => {
  const s = await authorize('manager', 'teacher'); const p = qs(req);
  return listStudents(s, { search: p.get('search') ?? '', groupId: Number(p.get('group')) || null, status: p.get('status') ?? 'active' });
});
export const POST = api(async (req) => { await authorize('manager'); return createStudent(await body(req)); });
