export const dynamic = 'force-dynamic';
import { api } from '@/lib/http';
import { authorize } from '@/lib/auth';
export const GET = api(async () => authorize());
