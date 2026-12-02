# O‘quv markaz CRM

Next.js 14 + PostgreSQL. Telefon va kompyuter uchun moslashgan. Keyinchalik mobil ilova (Play Market / App Store)
va o‘quvchi/ota-ona profillari shu backend ustiga quriladi.

## Imkoniyatlar
- **Menejer:** ustoz qo‘shish, guruh ochish va ustoz biriktirish, o‘quvchi qo‘shish/guruhga biriktirish/arxivlash,
  to‘lov qabul qilish va bekor qilish, qarzdorlar, bosh sahifa statistikasi.
- **Ustoz:** faqat o‘z guruhlari uchun kunlik davomat.
- **Davomatdan yechim:** "Keldi" bo‘lsa guruhning bir dars narxi o‘quvchi balansidan yechiladi.
  Balans = pul daftari (`transactions`) yig‘indisi. Davomat qayta saqlansa ikki marta yechilmaydi,
  "Kelmadi"ga o‘zgartirsa pul qaytadi. To‘lov o‘chirilmaydi, bekor qilinadi (teskari yozuv bilan).

## Tuzilma (ilovaga tayyor)
```
services/   biznes mantiq (sayt ham, API ham shuni ishlatadi)
app/api/v1  JSON API: Bearer token (access 15 daq + refresh 30 kun)
app/(panel) veb sahifalar
db/migrations  versiyalangan SQL migratsiyalar
```
Rollar bazada tayyor: `manager, teacher, student, parent` (`students.user_id`, `parent_students`).

### API qisqacha
`POST /api/v1/auth/login {phone,password}` → `access_token`, `refresh_token` ·
`POST /auth/refresh` · `POST /auth/logout` · `GET /me` · `GET|POST /teachers` · `GET|POST /groups`, `PATCH /groups/:id` ·
`GET|POST /students`, `GET|PATCH /students/:id` · `GET|POST /payments`, `POST /payments/:id/void` ·
`GET /attendance?group=&date=`, `PUT /attendance {group_id,date,marks:{"<studentId>":"present|absent"}}`.
Header: `Authorization: Bearer <access_token>`.

## Serverda ishga tushirish (VPS)
```bash
cd crm
export SESSION_SECRET=$(openssl rand -hex 32) DB_PASSWORD='baza-paroli'
export ADMIN_PASSWORD='kuchli-parol'     # bo‘sh qoldirsangiz tasodifiy parol logda chiqadi: docker compose logs web
docker compose up -d --build             # http://SERVER_IP:3000
```
Birinchi ishga tushishda migratsiyalar va menejer (`ADMIN_PHONE`, default 998900000000) yaratiladi.
Domen + HTTPS (Caddy/nginx) ortida ishlatsangiz `COOKIE_SECURE=1` qo‘shing.
**Zaxira nusxa:** `docker compose exec db pg_dump -U crm crm > zaxira.sql` ni kunlik cron'ga qo‘ying.

## Lokal ishlab chiqish
```bash
cp .env.example .env && npm install
npm run db:migrate && npm run db:seed && npm run dev
```
