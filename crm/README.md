# O‘quv markaz CRM

Next.js 14 + PostgreSQL. Rollar: **menejer** va **ustoz**.

- Menejer: ustoz qo‘shadi, guruh ochadi va ustozni biriktiradi, o‘quvchini guruhga biriktiradi, to‘lov kiritadi.
- Ustoz: faqat o‘z guruhlari uchun kunlik davomat belgilaydi.
- Kelgan o‘quvchidan guruhning bir dars narxi yechiladi. Balans = to‘lovlar − yechilgan darslar.
  Davomat qayta saqlansa, yechim qayta hisoblanadi (ikki marta yechilmaydi).

## Serverda ishga tushirish (VPS)
```bash
cd crm
export SESSION_SECRET=$(openssl rand -hex 32) ADMIN_PASSWORD='kuchli-parol' DB_PASSWORD='baza-paroli'
docker compose up -d --build        # http://SERVER_IP:3000
```
Birinchi ishga tushishda baza jadvallari va menejer (`ADMIN_PHONE`, default 998900000000) avtomatik yaratiladi.
HTTPS orqasida ishlatsangiz `COOKIE_SECURE=1` qo‘shing.

## Lokal ishlab chiqish
```bash
cp .env.example .env   # DATABASE_URL ni to‘g‘rilang
npm install && npm run db:migrate && npm run db:seed && npm run dev
```
