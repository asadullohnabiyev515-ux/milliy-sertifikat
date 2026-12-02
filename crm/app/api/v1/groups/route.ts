export const dynamic = 'force-dynamic';
import { api, body } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { listGroups, createGroup } from '@/services/groups';
export const GET = api(async () => listGroups(await authorize('manager', 'teacher')));
export const POST = api(async (req) => { await authorize('manager'); return createGroup(await body(req)); });
