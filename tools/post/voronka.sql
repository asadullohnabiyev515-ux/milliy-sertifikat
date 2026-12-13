-- Kun savoli takrorlanmasligi uchun (Supabase SQL editor'da bir marta ishga tushiring)
create table if not exists kun_savoli_yuborilgan (
  question_id text primary key,
  sana date not null
);
