import pg from 'pg';
import bcrypt from 'bcryptjs';
const phone = process.env.ADMIN_PHONE || '998900000000';
const pass = process.env.ADMIN_PASSWORD || 'admin123';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query(
  `INSERT INTO users(full_name, phone, password_hash, role) VALUES('Menejer', $1, $2, 'manager')
   ON CONFLICT (phone) DO NOTHING`, [phone, await bcrypt.hash(pass, 10)]);
await c.end();
console.log(`Menejer: ${phone} / ${pass}`);
