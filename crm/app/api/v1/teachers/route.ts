export const dynamic = 'force-dynamic';
import { api, body } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { listTeachers, createTeacher } from '@/services/users';
export const GET = api(async () => { await authorize('manager'); return listTeachers(); });
export const POST = api(async (req) => { await authorize('manager'); return createTeacher(await body(req)); });
