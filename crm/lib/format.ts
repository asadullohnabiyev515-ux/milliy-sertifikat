const TZ = 'Asia/Tashkent';
export const money = (n: number | string) =>
  new Intl.NumberFormat('ru-RU').format(Math.round(Number(n))).replace(/ /g, ' ') + " so'm";
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date());
export const fmtDate = (d: string | Date) =>
  new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d));
export const fmtDateTime = (d: string | Date) =>
  new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const fmtPhone = (p: string) =>
  p && p.length === 12 ? `+${p.slice(0, 3)} ${p.slice(3, 5)} ${p.slice(5, 8)} ${p.slice(8, 10)} ${p.slice(10)}` : p;
