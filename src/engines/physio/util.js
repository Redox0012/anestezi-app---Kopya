export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Hill / sigmoid Emax: 0..1 */
export const hill = (c, c50, g = 1) => (c <= 0 ? 0 : (c ** g) / ((c50 ** g) + (c ** g)));
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const randn = (rand) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
/** Severinghaus: PO2 (mmHg) -> saturasyon (0-1) */
export const o2sat = (po2) => { const p = Math.max(0.5, po2); const x = (p ** 3) + 150 * p; return 1 / (23400 / x + 1); };
/** O2 içeriği (mL/dL) */
export const o2content = (po2, hb) => 1.34 * hb * o2sat(po2) + 0.003 * po2;
/** İçerikten PaO2'yi bul (bisection) */
export function po2FromContent(content, hb) {
  let lo = 3; let hi = 700;
  for (let i = 0; i < 28; i += 1) {
    const mid = (lo + hi) / 2;
    if (o2content(mid, hb) < content) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
