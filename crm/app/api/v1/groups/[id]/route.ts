export const dynamic = 'force-dynamic';
import { api, body } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { getGroup, updateGroup } from '@/services/groups';
export const GET = api(async (_r, { params }) => getGroup(await authorize('manager', 'teacher'), Number(params.id)));
export const PATCH = api(async (req, { params }) => { await authorize('manager'); await updateGroup(Number(params.id), await body(req)); });
