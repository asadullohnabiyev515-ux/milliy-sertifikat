import pg from 'pg';
import fs from 'node:fs';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query(fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
await c.end();
console.log('Migratsiya tayyor');
