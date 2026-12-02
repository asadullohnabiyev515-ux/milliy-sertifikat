import { Pool, PoolClient } from 'pg';

const g = globalThis as unknown as { pool?: Pool };
export const pool = g.pool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: process.env.VERCEL ? 3 : 10 });
if (process.env.NODE_ENV !== 'production') g.pool = pool;

export async function q<T = any>(text: string, params: any[] = [], c?: PoolClient): Promise<T[]> {
  return (await (c ?? pool).query(text, params)).rows as T[];
}
export async function one<T = any>(text: string, params: any[] = [], c?: PoolClient): Promise<T | null> {
  return (await q<T>(text, params, c))[0] ?? null;
}
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK'); throw e; }
  finally { c.release(); }
}
