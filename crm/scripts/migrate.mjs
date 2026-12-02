import pg from 'pg';
import fs from 'node:fs';
const dir = new URL('../db/migrations/', import.meta.url);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT now())');
const done = new Set((await c.query('SELECT name FROM schema_migrations')).rows.map(r => r.name));
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  if (done.has(f)) continue;
  await c.query('BEGIN');
  try {
    await c.query(fs.readFileSync(new URL(f, dir), 'utf8'));
    await c.query('INSERT INTO schema_migrations(name) VALUES($1)', [f]);
    await c.query('COMMIT'); console.log('Qo‘llandi:', f);
  } catch (e) { await c.query('ROLLBACK'); throw e; }
}
await c.end();
console.log('Migratsiyalar tayyor');
