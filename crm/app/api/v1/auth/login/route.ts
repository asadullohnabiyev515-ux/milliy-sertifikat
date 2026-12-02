export const dynamic = 'force-dynamic';
import { api, body, ip } from '@/lib/http';
import { authenticate, issueTokens } from '@/services/users';
export const POST = api(async (req) => {
  const b = await body(req);
  const s = await authenticate(b.phone, b.password, ip(req));
  return { user: s, ...(await issueTokens(s)) };
});
