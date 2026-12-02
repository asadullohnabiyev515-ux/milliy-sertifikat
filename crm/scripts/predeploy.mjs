// Vercel build paytida bazani tayyorlaydi (migratsiya + menejer). Lokal buildda hech narsa qilmaydi.
import { spawnSync } from 'node:child_process';
if (process.env.VERCEL && process.env.DATABASE_URL) {
  for (const s of ['migrate', 'seed']) {
    const r = spawnSync('node', [new URL(`./${s}.mjs`, import.meta.url).pathname], { stdio: 'inherit' });
    if (r.status) process.exit(r.status);
  }
} else console.log('predeploy: o‘tkazib yuborildi (Vercel emas yoki DATABASE_URL yo‘q)');
