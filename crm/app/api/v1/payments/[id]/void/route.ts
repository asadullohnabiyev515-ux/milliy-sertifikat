export const dynamic = 'force-dynamic';
import { api } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { voidPayment } from '@/services/payments';
export const POST = api(async (_r, { params }) => { await voidPayment(await authorize('manager'), Number(params.id)); });
