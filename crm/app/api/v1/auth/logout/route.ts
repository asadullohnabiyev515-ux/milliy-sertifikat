export const dynamic = 'force-dynamic';
import { api, body } from '@/lib/http';
import { revokeRefresh } from '@/services/users';
export const POST = api(async (req) => { await revokeRefresh((await body(req)).refresh_token); });
