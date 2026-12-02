export const dynamic = 'force-dynamic';
import { api, body } from '@/lib/http';
import { refreshTokens } from '@/services/users';
export const POST = api(async (req) => refreshTokens((await body(req)).refresh_token));
