import { bad } from './errors';

export const text = (v: unknown, name: string, { max = 120, required = true } = {}) => {
  const s = String(v ?? '').trim();
  if (required && !s) throw bad(`${name} kiritilmagan`);
  if (s.length > max) throw bad(`${name} juda uzun`);
  return s;
};
export const int = (v: unknown, name: string, required = true): number | null => {
  if (v === '' || v == null) { if (required) throw bad(`${name} kiritilmagan`); return null; }
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw bad(`${name} noto'g'ri`);
  return n;
};
export const money = (v: unknown, name: string, { allowZero = false } = {}) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || (!allowZero && n === 0) || n > 1e10) throw bad(`${name} noto'g'ri`);
  return Math.round(n * 100) / 100;
};
// Telefonni faqat raqamlarga keltiradi: 90 123 45 67 -> 998901234567
export const phone = (v: unknown, name = 'Telefon', required = true) => {
  let d = String(v ?? '').replace(/\D/g, '');
  if (!d) { if (required) throw bad(`${name} kiritilmagan`); return ''; }
  if (d.length === 9) d = '998' + d;
  if (d.length !== 12 || !d.startsWith('998')) throw bad(`${name} noto'g'ri (masalan: 90 123 45 67)`);
  return d;
};
export const password = (v: unknown) => {
  const s = String(v ?? '');
  if (s.length < 6) throw bad("Parol kamida 6 belgi bo'lsin");
  return s;
};
export const dateStr = (v: unknown) => {
  const s = String(v ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s))) throw bad("Sana noto'g'ri");
  return s;
};
export const oneOf = <T extends string>(v: unknown, list: readonly T[], name: string): T => {
  if (!list.includes(v as T)) throw bad(`${name} noto'g'ri`);
  return v as T;
};
