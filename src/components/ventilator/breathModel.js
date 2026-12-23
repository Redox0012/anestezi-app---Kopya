export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ───────────── Solunum döngüsünün analitik modeli (dalga formları ve döngüler için) ─────────────
// t: soluk başlangıcından beri geçen sn. Döner: p (cmH₂O), f (mL/sn), v (mL)
export function makeBreath(P) {
  const { mode, rr, ie, peepSet, peepTot, ppeak, pplat, vt, C, R, tau, ps } = P;
  const ttot = 60 / Math.max(2, rr);
  const spont = mode === 'SPONT';
  const ti = spont ? clamp(ttot * 0.38, 0.5, 1.4) : ttot / (1 + ie);
  const rf = Math.max(0, ppeak - pplat);
  const vEnd = mode === 'PCV' ? C * Math.max(0, ppeak - peepSet) * (1 - Math.exp(-ti / tau)) : vt;
  const vStartExp = spont ? Math.min(vt, C * ps * (1 - Math.exp(-ti / tau))) : vEnd;
  const sample = (t) => {
    if (t < ti) {
      if (mode === 'PCV') {
        const dp = Math.max(0, ppeak - peepSet);
        return { p: peepSet + dp * (1 - Math.exp(-t / 0.07)), f: ((dp / Math.max(1, R)) * 1000) * Math.exp(-t / tau), v: C * dp * (1 - Math.exp(-t / tau)) };
      }
      if (spont) {
        const dip = t < 0.2 ? -1.8 * Math.sin((Math.PI * t) / 0.2) : 0;
        const rise = 1 - Math.exp(-Math.max(0, t - 0.1) / 0.12);
        const flow0 = (ps / Math.max(1, R)) * 1000;
        return { p: peepSet + dip + ps * rise, f: flow0 * Math.exp(-t / tau) * (t < 0.1 ? t / 0.1 : 1), v: Math.min(vt, C * ps * (1 - Math.exp(-t / tau))) };
      }
      const tf = ti * 0.88;
      if (t < tf) { const f = vt / tf; const v = f * t; return { p: peepTot + rf + v / C, f, v }; }
      return { p: pplat + rf * Math.exp(-(t - tf) / 0.06), f: 0, v: vt };
    }
    const x = t - ti;
    const v = vStartExp * Math.exp(-x / tau);
    const pStart = spont ? peepSet + ps * 0.4 : pplat;
    return { p: peepSet + Math.max(0, pStart - peepSet) * Math.exp(-x / 0.09), f: -(vStartExp / tau) * Math.exp(-x / tau), v };
  };
  return { ttot, ti, sample };
}

