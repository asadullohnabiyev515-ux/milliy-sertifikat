export const money = (n: number | string) =>
  new Intl.NumberFormat('uz-UZ').format(Math.round(Number(n))) + " so'm";
export const today = () => new Date().toISOString().slice(0, 10);
