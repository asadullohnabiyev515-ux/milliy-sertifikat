import pg from 'pg';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
const phone = process.env.ADMIN_PHONE || '998900000000';
let pass = process.env.ADMIN_PASSWORD;
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const { rows } = await c.query("SELECT 1 FROM users WHERE role='manager' LIMIT 1");
if (!rows.length) {
  const generated = !pass;
  if (generated) pass = crypto.randomBytes(9).toString('base64url');
  await c.query("INSERT INTO users(full_name,phone,password_hash,role) VALUES('Menejer',$1,$2,'manager')",
    [phone, await bcrypt.hash(pass, 11)]);
  console.log(`Menejer yaratildi: ${phone}${generated ? ' / parol: ' + pass + ' (saqlab qo‘ying!)' : ''}`);
}
await c.end();
