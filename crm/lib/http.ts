import { NextResponse } from 'next/server';
import { HttpError } from './errors';

export function api(fn: (req: Request, ctx: any) => Promise<unknown>) {
  return async (req: Request, ctx: any) => {
    try {
      const r = await fn(req, ctx);
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: 'Server xatosi' }, { status: 500 });
    }
  };
}
export const body = async (req: Request) => { try { return await req.json(); } catch { return {}; } };
export const ip = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
export const qs = (req: Request) => new URL(req.url).searchParams;
