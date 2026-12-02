export const dynamic = 'force-dynamic';
import { api, body, qs } from '@/lib/http';
import { authorize } from '@/lib/auth';
import { listPayments, createPayment } from '@/services/payments';
export const GET = api(async (req) => { await authorize('manager'); return listPayments({ studentId: Number(qs(req).get('student')) || null }); });
export const POST = api(async (req) => createPayment(await authorize('manager'), await body(req)));
