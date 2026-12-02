// Oddiy xotiradagi cheklov: bitta server uchun yetarli.
const hits = new Map<string, { n: number; reset: number }>();
export function tooMany(key: string, max = 8, windowMs = 15 * 60_000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return false; }
  h.n++;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  return h.n > max;
}
export const clearHits = (key: string) => hits.delete(key);
