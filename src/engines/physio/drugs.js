// İlaç kayıt defteri: farmakokinetik (PK) parametreleri ve farmakodinamik (PD) etkiler.
// Konsantrasyon birimleri ilaca göredir (conc: 'mcg' = mcg/mL, 'ng' = ng/mL).
// PK: 3 kompartmanlı model + etki-bölgesi (ke0). Parametreler literatürdeki tipik değerlere yakın,
// eğitim süreleri klinik zaman çizgilerine göre kalibre edilmiştir (klinik doz hesaplayıcı değildir).
import { clamp, hill } from './util.js';

const fromCl = ({ v1, v2 = 0, v3 = 0, cl1, cl2 = 0, cl3 = 0, ke0 }) => ({
  v1, k10: cl1 / v1, k12: v2 ? cl2 / v1 : 0, k21: v2 ? cl2 / v2 : 0, k13: v3 ? cl3 / v1 : 0, k31: v3 ? cl3 / v3 : 0, ke0,
});
const allo = (cl, w) => cl * (w / 70) ** 0.75;
const kg = (v, w) => v * w;

export const newFx = () => ({
  hyp: 0, anal: 0, vdOp: 0, vdHyp: 0, arDil: 0, venDil: 0, cDep: 0, cEnh: 0, alpha: 0, betaChr: 0, betaBlock: 0,
  vagalUp: 0, vagalDown: 0, symDep: 0, symAct: 0, bronchoD: 0, bronchoC: 0, hist: 0, rigid: 0, cnsTox: 0,
  nmbEq: 0, suxEq: 0, nmbPot: 0, antagOp: 0, antagBz: 0, neo: 0, condBlock: 0, hrMul: 1, antiMast: 0, antiMH: 0, antiK: 0,
  // Müdahale bedeli: aritmojenite (0..), potasyum kayması (mmol/L, hedef), antiaritmik koruma, ateş düşürme, lipid sink, antifibrinolitik
  irrit: 0, kShift: 0, antiArr: 0, antipyretic: 0, h1Block: 0, bleedMul: 0, lipidSink: 0,
});
const add = (o, k, x) => { o[k] += x; };
const dil = (o, k, x) => { o[k] = 1 - (1 - o[k]) * (1 - clamp(x, 0, 0.95)); };

export const DRUGS = {
  propofol: {
    cls: 'hyp', conc: 'mcg', injectSec: 25,
    pk: (p) => (p.age < 17
      ? { v1: 0.4584 * p.wt, k10: 0.1527 * p.wt ** -0.3, k12: 0.114, k21: 0.055, k13: 0.0419, k31: 0.0033, ke0: 0.26 }
      : fromCl({
        v1: 4.27, v2: Math.max(8, 18.9 - 0.391 * (Math.min(p.age, 100) - 53)), v3: 238,
        cl1: Math.max(0.6, 1.89 + 0.0456 * (p.wt - 77) - 0.0681 * (p.lbm - 59) + 0.0264 * (p.ht - 177)),
        cl2: Math.max(0.5, 1.29 - 0.024 * (Math.min(p.age, 100) - 53)), cl3: 0.836, ke0: 0.456,
      })),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 3.2);
      add(o, 'anal', 0.05 * ce / 3.2);
      o.vdHyp = Math.max(o.vdHyp, 0.97 * hill(ce, 2.4, 3));
      dil(o, 'arDil', 0.45 * hill(ce, 3.0, 1.6));
      dil(o, 'venDil', 0.26 * hill(ce, 3.0, 1.6));
      add(o, 'cDep', 0.20 * hill(ce, 6, 2));
      add(o, 'symDep', 0.85 * hill(ce, 3.2, 1.5));
      add(o, 'bronchoD', 0.25 * hill(ce, 2, 1.5));
    },
  },
  thiopental: {
    cls: 'hyp', conc: 'mcg', injectSec: 25,
    pk: (p) => fromCl({ v1: kg(0.075, p.wt), v2: kg(0.5, p.wt), v3: kg(1.5, p.wt), cl1: allo(0.22, p.wt), cl2: allo(1.4, p.wt), cl3: allo(0.4, p.wt), ke0: 0.55 }),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 16);
      o.vdHyp = Math.max(o.vdHyp, 0.98 * hill(ce, 14, 3));
      dil(o, 'arDil', 0.28 * hill(ce, 25, 1.5)); dil(o, 'venDil', 0.3 * hill(ce, 25, 1.5));
      add(o, 'cDep', 0.14 * hill(ce, 30, 2)); add(o, 'symDep', 0.5 * hill(ce, 16, 1.5));
      add(o, 'hist', 0.12 * hill(cp, 60, 2)); add(o, 'bronchoC', 0.1 * hill(ce, 15, 1.5));
    },
  },
  etomidate: {
    cls: 'hyp', conc: 'mcg', injectSec: 20,
    pk: (p) => fromCl({ v1: kg(0.25, p.wt), v2: kg(1.0, p.wt), cl1: allo(0.9, p.wt), cl2: allo(1.6, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 0.4);
      o.vdHyp = Math.max(o.vdHyp, 0.55 * hill(ce, 0.8, 3));
      dil(o, 'arDil', 0.06 * hill(ce, 0.6, 1.5));
      add(o, 'cDep', 0.03 * hill(ce, 0.8, 2));
      add(o, 'symDep', 0.1 * hill(ce, 0.6, 1.5));
      add(o, 'rigid', 0.0);
    },
  },
  ketamine: {
    cls: 'dissoc', conc: 'mcg', injectSec: 20,
    pk: (p) => fromCl({ v1: kg(0.25, p.wt), v2: kg(1.9, p.wt), cl1: allo(1.25, p.wt), cl2: allo(0.9, p.wt), ke0: 0.4 }),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 1.4);
      add(o, 'anal', ce / 0.7);
      o.vdHyp = Math.max(o.vdHyp, 0.25 * hill(ce, 3, 2));
      add(o, 'symAct', 0.9 * hill(ce, 0.9, 1.4)); // katekolamin salınımı
      add(o, 'cDep', 0.3 * hill(ce, 2.0, 1.5));   // doğrudan miyokard depresyonu (katekolamin rezervi yoksa ortaya çıkar)
      add(o, 'bronchoD', 0.45 * hill(ce, 0.6, 1.5));
    },
  },
  fentanyl: {
    cls: 'opioid', conc: 'ng', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.19, p.wt), v2: kg(0.75, p.wt), v3: kg(3.6, p.wt), cl1: allo(0.68, p.wt), cl2: allo(2.6, p.wt), cl3: allo(0.9, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) {
      add(o, 'anal', ce / 1.8);
      add(o, 'hyp', 0.08 * ce / 1.8);
      o.vdOp = Math.max(o.vdOp, 0.98 * hill(ce, 1.5, 2.5));
      add(o, 'vagalUp', 0.45 * hill(ce, 2.5, 1.5));
      add(o, 'symDep', 0.3 * hill(ce, 3, 1.5));
      dil(o, 'arDil', 0.06 * hill(ce, 4, 1.5));
      add(o, 'rigid', 0.7 * hill(cp, 45, 3));
    },
  },
  remifentanil: {
    cls: 'opioid', conc: 'ng', injectSec: 30,
    pk: (p) => {
      if (p.age < 12) return fromCl({ v1: 0.14 * p.wt, v2: 0.25 * p.wt, v3: 0.08 * p.wt, cl1: 0.08 * p.wt, cl2: 0.07 * p.wt, cl3: 0.002 * p.wt, ke0: 0.6 });
      const a = Math.min(p.age, 95) - 40; const l = p.lbm - 55;
      return fromCl({
        v1: Math.max(2, 5.1 - 0.0201 * a + 0.072 * l), v2: Math.max(4, 9.82 - 0.0811 * a + 0.108 * l), v3: 5.42,
        cl1: Math.max(1, 2.6 - 0.0162 * a + 0.0191 * l), cl2: Math.max(0.5, 2.05 - 0.0301 * a), cl3: Math.max(0.02, 0.076 - 0.00113 * a), ke0: Math.max(0.3, 0.595 - 0.007 * a),
      });
    },
    fx(ce, cp, o) {
      add(o, 'anal', ce / 2.0);
      add(o, 'hyp', 0.08 * ce / 2.0);
      o.vdOp = Math.max(o.vdOp, 0.99 * hill(ce, 1.3, 3));
      add(o, 'vagalUp', 0.6 * hill(ce, 3, 1.5));
      add(o, 'symDep', 0.35 * hill(ce, 4, 1.5));
      dil(o, 'arDil', 0.1 * hill(ce, 6, 1.5));
      add(o, 'rigid', 0.75 * hill(cp, 30, 3));
    },
  },
  morphine: {
    cls: 'opioid', conc: 'ng', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.6, p.wt), v3: kg(2.0, p.wt), cl1: allo(1.1, p.wt) * (p.flags.ckd ? 0.6 : 1), cl2: allo(3, p.wt), cl3: allo(1.2, p.wt), ke0: 0.04 }),
    fx(ce, cp, o) {
      add(o, 'anal', ce / 22);
      o.vdOp = Math.max(o.vdOp, 0.98 * hill(ce, 20, 2.5));
      add(o, 'vagalUp', 0.2 * hill(ce, 40, 1.5));
      add(o, 'symDep', 0.2 * hill(ce, 40, 1.5));
      add(o, 'hist', 0.3 * hill(cp, 120, 2)); // histamin salınımı (hızlı bolus)
    },
  },
  pethidine: {
    cls: 'opioid', conc: 'ng', injectSec: 40,
    pk: (p) => fromCl({ v1: kg(0.5, p.wt), v2: kg(2.5, p.wt), cl1: allo(0.9, p.wt), cl2: allo(2.0, p.wt), ke0: 0.1 }),
    fx(ce, cp, o) {
      add(o, 'anal', ce / 250);
      o.vdOp = Math.max(o.vdOp, 0.95 * hill(ce, 220, 2.5));
      add(o, 'vagalDown', 0.12 * hill(ce, 250, 1.5));
      add(o, 'symDep', 0.15 * hill(ce, 300, 1.5));
      add(o, 'hist', 0.2 * hill(cp, 1200, 2));
    },
  },
  midazolam: {
    cls: 'hyp', conc: 'ng', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.15, p.wt), v2: kg(0.45, p.wt), v3: kg(0.55, p.wt), cl1: allo(0.46, p.wt) * (p.flags.liver ? 0.6 : 1), cl2: allo(1.2, p.wt), cl3: allo(0.35, p.wt), ke0: 0.14 }),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 160);
      o.vdHyp = Math.max(o.vdHyp, 0.5 * hill(ce, 240, 2));
      dil(o, 'arDil', 0.12 * hill(ce, 260, 2));
      add(o, 'symDep', 0.15 * hill(ce, 250, 1.5));
      add(o, 'antagBz', 0);
    },
  },
  dexmedetomidine: {
    cls: 'hyp', conc: 'ng', injectSec: 600,
    pk: (p) => fromCl({ v1: 1.78 * (p.wt / 70), v2: 30.3 * (p.wt / 70), v3: 52 * (p.wt / 70), cl1: allo(0.686, p.wt), cl2: allo(2.98, p.wt), cl3: allo(0.602, p.wt), ke0: 0.05 }),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 2.4);
      add(o, 'anal', 0.5 * ce / 2.4);
      o.vdHyp = Math.max(o.vdHyp, 0.18 * hill(ce, 5, 2));
      add(o, 'symDep', 0.75 * hill(ce, 1.4, 1.5));
      add(o, 'vagalUp', 0.3 * hill(ce, 1.5, 1.5));
      add(o, 'alpha', 0.55 * hill(cp, 3.0, 1.5)); // periferik α2B vazokonstriksiyonu (hızlı yüklemede geçici hipertansiyon)
    },
  },
  rocuronium: {
    cls: 'nmb', conc: 'mcg', injectSec: 8, sugBind: true,
    pk: (p) => fromCl({ v1: kg(0.045, p.wt), v2: kg(0.1, p.wt), v3: kg(0.11, p.wt), cl1: allo(0.27, p.wt) * (p.flags.liver ? 0.7 : 1), cl2: allo(0.25, p.wt), cl3: allo(0.2, p.wt), ke0: 0.14 }),
    fx(ce, cp, o) { add(o, 'nmbEq', ce / 0.92); },
  },
  vecuronium: {
    cls: 'nmb', conc: 'mcg', injectSec: 8, sugBind: true,
    pk: (p) => fromCl({ v1: kg(0.05, p.wt), v2: kg(0.12, p.wt), v3: kg(0.15, p.wt), cl1: allo(0.28, p.wt) * (p.flags.liver || p.flags.ckd ? 0.6 : 1), cl2: allo(0.3, p.wt), cl3: allo(0.1, p.wt), ke0: 0.1 }),
    fx(ce, cp, o) { add(o, 'nmbEq', ce / 0.2); },
  },
  atracurium: {
    cls: 'nmb', conc: 'mcg', injectSec: 15,
    pk: (p) => fromCl({ v1: kg(0.07, p.wt), v2: kg(0.1, p.wt), cl1: allo(0.34, p.wt), cl2: allo(0.3, p.wt), ke0: 0.1 }),
    fx(ce, cp, o) { add(o, 'nmbEq', ce / 0.55); add(o, 'hist', 0.18 * hill(cp, 6, 2)); },
  },
  cisatracurium: {
    cls: 'nmb', conc: 'mcg', injectSec: 15,
    pk: (p) => fromCl({ v1: kg(0.05, p.wt), v2: kg(0.1, p.wt), cl1: allo(0.3, p.wt), cl2: allo(0.25, p.wt), ke0: 0.1 }),
    fx(ce, cp, o) { add(o, 'nmbEq', ce / 0.12); },
  },
  succinylcholine: {
    cls: 'sux', conc: 'mcg', injectSec: 6,
    pk: (p) => ({ v1: kg(0.05, p.wt), k10: 0.5 * (p.cholinesterase ?? 1) + 0.003, k12: 0.25, k21: 0.16, k13: 0, k31: 0, ke0: 1.6 }),
    fx(ce, cp, o, p) {
      add(o, 'suxEq', ce / 1.1);
      add(o, 'vagalUp', 0.35 * hill(cp, 12, 2));
      // Fasikülasyon/reseptör yukarı regülasyonu: sağlıklıda ~0.5–1 mmol/L, riskli hastada çok daha fazla K⁺ salınımı
      add(o, 'kShift', (p?.raw?.tags?.hyperKRisk ? 3.2 : 0.9) * hill(cp, 8, 2));
    },
  },
  sevoflurane: { cls: 'vol', vol: { key: 'sevo', mac40: 2.0, lambda: 0.65, tissue: [1.8, 3.1, 48], dep: 1.0, irritant: 0.1 } },
  desflurane: { cls: 'vol', vol: { key: 'des', mac40: 6.0, lambda: 0.42, tissue: [1.3, 2.0, 27], dep: 0.9, irritant: 0.6 } },
  isoflurane: { cls: 'vol', vol: { key: 'iso', mac40: 1.15, lambda: 1.4, tissue: [1.6, 2.9, 45], dep: 1.15, irritant: 0.5 } },
  nitrous_oxide: { cls: 'vol', vol: { key: 'n2o', mac40: 104, lambda: 0.47, tissue: [1.1, 1.2, 2.3], dep: 0.35, irritant: 0 } },
  sugammadex: {
    cls: 'binder', conc: 'mcg', injectSec: 10,
    pk: (p) => ({ v1: kg(0.16, p.wt), k10: 0.0035, k12: 0, k21: 0, k13: 0, k31: 0, ke0: 1 }),
    fx() {},
  },
  neostigmine: {
    cls: 'chol', conc: 'mcg', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.1, p.wt), v2: kg(0.5, p.wt), cl1: allo(0.5, p.wt), cl2: allo(0.6, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) {
      const e = hill(ce, 0.06, 1.2);
      add(o, 'neo', e);
      add(o, 'vagalUp', 0.65 * e + 0.35 * hill(ce, 0.25, 2)); // yüksek dozda belirgin bradikardi/asistoli riski
      add(o, 'bronchoC', 0.3 * e);
    },
  },
  atropine: {
    cls: 'antimus', conc: 'ng', injectSec: 8,
    pk: (p) => fromCl({ v1: kg(0.14, p.wt), v2: kg(1.4, p.wt), cl1: allo(0.9, p.wt), cl2: allo(0.7, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) { add(o, 'vagalDown', 1.0 * hill(ce, 7, 1.4)); add(o, 'bronchoD', 0.15 * hill(ce, 10, 1)); },
  },
  glycopyrrolate: {
    cls: 'antimus', conc: 'ng', injectSec: 10,
    pk: (p) => fromCl({ v1: kg(0.18, p.wt), v2: kg(1.2, p.wt), cl1: allo(0.75, p.wt), cl2: allo(0.5, p.wt), ke0: 0.25 }),
    fx(ce, cp, o) { add(o, 'vagalDown', 1.0 * hill(ce, 1.8, 1.4)); },
  },
  phenylephrine: {
    cls: 'vaso', conc: 'ng', injectSec: 10,
    pk: (p) => fromCl({ v1: kg(0.12, p.wt), v2: kg(0.8, p.wt), cl1: allo(1.4, p.wt), cl2: allo(2.4, p.wt), ke0: 2.5 }),
    fx(ce, cp, o) { add(o, 'alpha', 1.1 * hill(ce, 6, 1.1)); },
  },
  ephedrine: {
    cls: 'vaso', conc: 'ng', injectSec: 12,
    pk: (p) => fromCl({ v1: kg(0.35, p.wt), v2: kg(2.0, p.wt), cl1: allo(0.9, p.wt), cl2: allo(1.3, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) {
      add(o, 'symAct', 0.55 * hill(ce, 90, 1.3)); add(o, 'alpha', 0.2 * hill(ce, 150, 1.3));
      add(o, 'betaChr', 0.22 * hill(ce, 90, 1.3)); add(o, 'cEnh', 0.2 * hill(ce, 90, 1.3));
      add(o, 'irrit', 0.3 * hill(ce, 320, 1.5));
    },
  },
  epinephrine: {
    cls: 'vaso', conc: 'ng', injectSec: 8,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.6, p.wt), cl1: allo(8, p.wt), cl2: allo(3, p.wt), ke0: 2 }),
    fx(ce, cp, o) {
      add(o, 'betaChr', 0.9 * hill(ce, 0.9, 1.2)); add(o, 'cEnh', 0.6 * hill(ce, 0.9, 1.2));
      add(o, 'alpha', 0.9 * hill(ce, 5, 1.5)); add(o, 'bronchoD', 0.8 * hill(ce, 0.5, 1.2));
      dil(o, 'arDil', 0.25 * hill(ce, 0.5, 1.2) * (1 - hill(ce, 3, 2))); // düşük dozda β2 vazodilatasyon
      add(o, 'antiMast', 0.8 * hill(ce, 0.8, 1.2));
      add(o, 'irrit', 1.4 * hill(ce, 18, 1.6)); // yüksek konsantrasyonda VT/VF eşiğini düşürür
      add(o, 'kShift', -0.9 * hill(ce, 2, 1.2)); // β2 aracılı hücre içi K⁺ geçişi
    },
  },
  norepinephrine: {
    cls: 'vaso', conc: 'ng', injectSec: 8,
    pk: (p) => fromCl({ v1: kg(0.15, p.wt), v2: kg(0.5, p.wt), cl1: allo(2.5, p.wt), cl2: allo(1.5, p.wt), ke0: 2 }),
    fx(ce, cp, o) { add(o, 'alpha', 1.1 * hill(ce, 3.5, 1.3)); add(o, 'betaChr', 0.35 * hill(ce, 2, 1.2)); add(o, 'cEnh', 0.3 * hill(ce, 2, 1.2)); add(o, 'irrit', 0.4 * hill(ce, 15, 1.5)); },
  },
  vasopressin: {
    cls: 'vaso', conc: 'ng', injectSec: 20,
    pk: (p) => fromCl({ v1: kg(0.14, p.wt), v2: kg(0.3, p.wt), cl1: allo(0.8, p.wt), cl2: allo(0.5, p.wt), ke0: 0.4 }),
    fx(ce, cp, o) { add(o, 'alpha', 0.95 * hill(ce, 0.12, 1.4)); },
  },
  dobutamine: {
    cls: 'vaso', conc: 'ng', injectSec: 20,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.5, p.wt), cl1: allo(10, p.wt), cl2: allo(3, p.wt), ke0: 1.5 }),
    fx(ce, cp, o) { add(o, 'cEnh', 0.8 * hill(ce, 20, 1.2)); add(o, 'betaChr', 0.45 * hill(ce, 25, 1.2)); dil(o, 'arDil', 0.12 * hill(ce, 30, 1.2)); },
  },
  esmolol: {
    cls: 'bb', conc: 'mcg', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.1, p.wt), v2: kg(0.35, p.wt), cl1: allo(14, p.wt), cl2: allo(3, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) { add(o, 'betaBlock', 0.95 * hill(ce, 0.8, 1.5)); },
  },
  labetalol: {
    cls: 'bb', conc: 'ng', injectSec: 120,
    pk: (p) => fromCl({ v1: kg(0.5, p.wt), v2: kg(4, p.wt), cl1: allo(1.2, p.wt), cl2: allo(2, p.wt), ke0: 0.15 }),
    fx(ce, cp, o) { add(o, 'betaBlock', 0.7 * hill(ce, 60, 1.4)); dil(o, 'arDil', 0.25 * hill(ce, 80, 1.4)); },
  },
  metoprolol: {
    cls: 'bb', conc: 'ng', injectSec: 120,
    pk: (p) => fromCl({ v1: kg(0.8, p.wt), v2: kg(3, p.wt), cl1: allo(1.0, p.wt), cl2: allo(1.5, p.wt), ke0: 0.15 }),
    fx(ce, cp, o) { add(o, 'betaBlock', 0.85 * hill(ce, 35, 1.4)); },
  },
  nitroglycerin: {
    cls: 'vasodil', conc: 'ng', injectSec: 20,
    pk: (p) => fromCl({ v1: kg(0.15, p.wt), v2: kg(1.0, p.wt), cl1: allo(15, p.wt), cl2: allo(4, p.wt), ke0: 1.5 }),
    fx(ce, cp, o) { dil(o, 'venDil', 0.5 * hill(ce, 6, 1.2)); dil(o, 'arDil', 0.25 * hill(ce, 15, 1.2)); },
  },
  nitroprusside: {
    cls: 'vasodil', conc: 'ng', injectSec: 20,
    pk: (p) => fromCl({ v1: kg(0.15, p.wt), v2: kg(0.5, p.wt), cl1: allo(10, p.wt), cl2: allo(2, p.wt), ke0: 2 }),
    fx(ce, cp, o) { dil(o, 'arDil', 0.65 * hill(ce, 40, 1.3)); dil(o, 'venDil', 0.25 * hill(ce, 40, 1.3)); },
  },
  naloxone: {
    cls: 'antag', conc: 'ng', injectSec: 8,
    pk: (p) => fromCl({ v1: kg(0.3, p.wt), v2: kg(1.5, p.wt), cl1: allo(1.4, p.wt), cl2: allo(1.2, p.wt), ke0: 0.3 }),
    fx(ce, cp, o) { add(o, 'antagOp', 0.97 * hill(ce, 1.0, 1.5)); },
  },
  flumazenil: {
    cls: 'antag', conc: 'ng', injectSec: 15,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.8, p.wt), cl1: allo(0.9, p.wt), cl2: allo(0.8, p.wt), ke0: 0.3 }),
    fx(ce, cp, o) { add(o, 'antagBz', 0.95 * hill(ce, 6, 1.5)); },
  },
  salbutamol: {
    cls: 'bronchodil', conc: 'ng', injectSec: 300,
    pk: (p) => fromCl({ v1: kg(0.4, p.wt), v2: kg(1.2, p.wt), cl1: allo(0.5, p.wt), cl2: allo(0.6, p.wt), ke0: 0.15 }),
    fx(ce, cp, o) { add(o, 'bronchoD', 0.85 * hill(ce, 1.2, 1.3)); add(o, 'betaChr', 0.2 * hill(ce, 3, 1.3)); dil(o, 'arDil', 0.05 * hill(ce, 3, 1.3)); add(o, 'kShift', -0.8 * hill(ce, 3, 1.2)); add(o, 'irrit', 0.25 * hill(ce, 7, 1.5)); },
  },
  dantrolene: {
    cls: 'mh', conc: 'mcg', injectSec: 45,
    pk: (p) => fromCl({ v1: kg(0.24, p.wt), v2: kg(0.5, p.wt), cl1: allo(0.12, p.wt), cl2: allo(0.1, p.wt), ke0: 0.35 }),
    fx(ce, cp, o) { add(o, 'antiMH', 0.97 * hill(ce, 2.0, 1.6)); },
  },
  calcium: {
    cls: 'ca', conc: 'mcg', injectSec: 120,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.5, p.wt), cl1: allo(0.8, p.wt), cl2: allo(0.6, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) { add(o, 'antiK', 0.9 * hill(ce, 12, 1.2)); add(o, 'cEnh', 0.25 * hill(ce, 25, 1.2)); add(o, 'alpha', 0.12 * hill(ce, 35, 1.2)); add(o, 'vagalUp', 0.18 * hill(cp, 90, 2)); },
  },
  amiodarone: {
    cls: 'antiarr', conc: 'mcg', injectSec: 120,
    pk: (p) => fromCl({ v1: kg(0.45, p.wt), v2: kg(6, p.wt), cl1: allo(0.25, p.wt), cl2: allo(1.6, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) {
      add(o, 'antiArr', 0.85 * hill(ce, 0.9, 1.5));
      add(o, 'cDep', 0.14 * hill(cp, 7, 1.5)); // hızlı yüklemede negatif inotropi
      dil(o, 'arDil', 0.22 * hill(cp, 7, 1.5)); // polisorbat/vazodilatasyon hipotansiyonu
      add(o, 'condBlock', 0.15 * hill(ce, 1.5, 1.5));
    },
  },
  bupivacaine_sys: {
    cls: 'la', conc: 'mcg', injectSec: 120,
    pk: (p) => fromCl({ v1: kg(0.1, p.wt), v2: kg(0.6, p.wt), cl1: allo(0.4, p.wt), cl2: allo(0.8, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) {
      add(o, 'cnsTox', hill(ce, 3.0, 4));
      add(o, 'cDep', 0.85 * hill(ce, 6, 3)); add(o, 'condBlock', hill(ce, 5, 3)); dil(o, 'arDil', 0.3 * hill(ce, 6, 2));
      add(o, 'irrit', 1.15 * hill(ce, 6.5, 3)); // re-entran VT/VF (kardiyotoksisite)
    },
  },
  lidocaine_sys: {
    cls: 'la', conc: 'mcg', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.1, p.wt), v2: kg(1.0, p.wt), cl1: allo(0.9, p.wt), cl2: allo(0.9, p.wt), ke0: 0.5 }),
    fx(ce, cp, o) {
      add(o, 'cnsTox', hill(ce, 7.0, 4)); add(o, 'cDep', 0.7 * hill(ce, 14, 3)); add(o, 'condBlock', hill(ce, 12, 3));
      add(o, 'antiArr', 0.45 * hill(ce, 2.0, 2) * (1 - hill(ce, 12, 3))); add(o, 'irrit', 0.9 * hill(ce, 16, 3));
      add(o, 'hyp', 0.05 * ce / 3); add(o, 'anal', 0.2 * hill(ce, 3, 1));
    },
  },
  ropivacaine: {
    cls: 'la', conc: 'mcg', injectSec: 120,
    pk: (p) => fromCl({ v1: kg(0.12, p.wt), v2: kg(0.7, p.wt), cl1: allo(0.55, p.wt), cl2: allo(0.85, p.wt), ke0: 0.4 }),
    fx(ce, cp, o) {
      add(o, 'cnsTox', hill(ce, 4.5, 4));
      add(o, 'cDep', 0.55 * hill(ce, 9, 3)); add(o, 'condBlock', 0.7 * hill(ce, 8, 3)); dil(o, 'arDil', 0.22 * hill(ce, 9, 2));
      add(o, 'irrit', 0.8 * hill(ce, 10, 3));
    },
  },
  diazepam: {
    cls: 'hyp', conc: 'ng', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.8, p.wt), v3: kg(1.2, p.wt), cl1: allo(0.06, p.wt) * (p.flags.liver ? 0.6 : 1), cl2: allo(0.7, p.wt), cl3: allo(0.2, p.wt), ke0: 0.16 }),
    fx(ce, cp, o) {
      add(o, 'hyp', ce / 220);
      o.vdHyp = Math.max(o.vdHyp, 0.42 * hill(ce, 300, 2));
      dil(o, 'arDil', 0.1 * hill(ce, 320, 2));
      add(o, 'symDep', 0.14 * hill(ce, 300, 1.5));
    },
  },
  tramadol: {
    cls: 'opioid', conc: 'ng', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.5, p.wt), v2: kg(2.2, p.wt), cl1: allo(0.55, p.wt) * (p.flags.ckd ? 0.7 : 1), cl2: allo(1.6, p.wt), ke0: 0.08 }),
    fx(ce, cp, o) {
      add(o, 'anal', 0.45 * ce / 300);
      o.vdOp = Math.max(o.vdOp, 0.25 * hill(ce, 450, 2));
      add(o, 'symAct', 0.08 * hill(ce, 350, 1.5));
    },
  },
  dopamine: {
    cls: 'vaso', conc: 'ng', injectSec: 15,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.6, p.wt), cl1: allo(8, p.wt), cl2: allo(2.5, p.wt), ke0: 1.4 }),
    fx(ce, cp, o) {
      add(o, 'cEnh', 0.65 * hill(ce, 25, 1.3));
      add(o, 'betaChr', 0.5 * hill(ce, 30, 1.3));
      add(o, 'alpha', 0.85 * hill(ce, 70, 1.6));
      add(o, 'irrit', 0.65 * hill(ce, 80, 1.6));
    },
  },
  adenosine: {
    cls: 'antiarr', conc: 'mcg', injectSec: 2,
    pk: (p) => ({ v1: kg(0.12, p.wt), k10: 6.5, k12: 0.8, k21: 0.4, k13: 0, k31: 0, ke0: 5.5 }),
    fx(ce, cp, o) {
      add(o, 'condBlock', 0.9 * hill(ce, 0.08, 1.6));
      dil(o, 'arDil', 0.22 * hill(ce, 0.12, 1.5));
      add(o, 'bronchoC', 0.15 * hill(ce, 0.25, 1.6));
    },
  },
  magnesium_sulfate: {
    cls: 'adjunct', conc: 'mcg', injectSec: 300,
    pk: (p) => fromCl({ v1: kg(0.16, p.wt), v2: kg(0.45, p.wt), cl1: allo(0.14, p.wt) * (p.flags.ckd ? 0.45 : 1), cl2: allo(0.4, p.wt), ke0: 0.2 }),
    fx(ce, cp, o) {
      dil(o, 'arDil', 0.22 * hill(ce, 140, 1.5));
      add(o, 'bronchoD', 0.42 * hill(ce, 100, 1.4));
      add(o, 'antiArr', 0.45 * hill(ce, 90, 1.5));
      add(o, 'nmbPot', 0.85 * hill(ce, 110, 1.5));
      add(o, 'condBlock', 0.1 * hill(ce, 180, 1.6));
      add(o, 'anal', 0.18 * hill(ce, 120, 1.5));
    },
  },
  furosemide: {
    cls: 'diuretic', conc: 'mcg', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.09, p.wt), v2: kg(0.18, p.wt), cl1: allo(0.15, p.wt) * (p.flags.ckd ? 0.55 : 1), cl2: allo(0.25, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) {
      dil(o, 'venDil', 0.22 * hill(ce, 1.8, 1.4));
      add(o, 'kShift', -0.45 * hill(ce, 2.5, 1.4));
    },
  },
  mannitol: {
    cls: 'diuretic', conc: 'mcg', injectSec: 300,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.4, p.wt), cl1: allo(0.18, p.wt) * (p.flags.ckd ? 0.4 : 1), cl2: allo(0.3, p.wt), ke0: 0.15 }),
    fx(ce, cp, o) {
      add(o, 'cEnh', 0.06 * hill(ce, 500, 1.4));
    },
  },
  dexamethasone: {
    cls: 'steroid', conc: 'mcg', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.8, p.wt), cl1: allo(0.15, p.wt), cl2: allo(0.4, p.wt), ke0: 0.08 }),
    fx(ce, cp, o) {
      add(o, 'antiMast', 0.28 * hill(ce, 0.1, 1.4));
      add(o, 'bronchoD', 0.16 * hill(ce, 0.1, 1.4));
    },
  },
  hydrocortisone: {
    cls: 'steroid', conc: 'mcg', injectSec: 45,
    pk: (p) => fromCl({ v1: kg(0.22, p.wt), v2: kg(0.6, p.wt), cl1: allo(0.25, p.wt), cl2: allo(0.45, p.wt), ke0: 0.1 }),
    fx(ce, cp, o) {
      add(o, 'antiMast', 0.3 * hill(ce, 1.2, 1.4));
      add(o, 'bronchoD', 0.18 * hill(ce, 1.2, 1.4));
      add(o, 'alpha', 0.08 * hill(ce, 1.8, 1.5));
    },
  },
  pheniramine: {
    cls: 'antihist', conc: 'mcg', injectSec: 45,
    pk: (p) => fromCl({ v1: kg(0.3, p.wt), v2: kg(1.1, p.wt), cl1: allo(0.22, p.wt), cl2: allo(0.5, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) {
      add(o, 'h1Block', 0.85 * hill(ce, 0.2, 1.3));
      add(o, 'hyp', 0.12 * hill(ce, 0.5, 1.4));
      add(o, 'vagalDown', 0.14 * hill(ce, 0.6, 1.4));
      dil(o, 'arDil', 0.06 * hill(ce, 1.0, 1.5));
    },
  },
  ondansetron: {
    cls: 'adjunct', conc: 'ng', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.35, p.wt), v2: kg(1.6, p.wt), cl1: allo(0.45, p.wt), cl2: allo(0.9, p.wt), ke0: 0.14 }),
    fx(ce, cp, o) {
      add(o, 'irrit', 0.05 * hill(ce, 80, 2)); // yüksek dozda QT uzaması riski
    },
  },
  acetaminophen: {
    cls: 'analgesic', conc: 'mcg', injectSec: 300,
    pk: (p) => fromCl({ v1: kg(0.25, p.wt), v2: kg(0.7, p.wt), cl1: allo(0.28, p.wt) * (p.flags.liver ? 0.55 : 1), cl2: allo(0.5, p.wt), ke0: 0.08 }),
    fx(ce, cp, o) {
      add(o, 'anal', 0.24 * hill(ce, 12, 1.3));
      add(o, 'antipyretic', 0.65 * hill(ce, 10, 1.3));
    },
  },
  ketorolac: {
    cls: 'analgesic', conc: 'mcg', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.15, p.wt), v2: kg(0.25, p.wt), cl1: allo(0.05, p.wt) * (p.flags.ckd ? 0.6 : 1), cl2: allo(0.15, p.wt), ke0: 0.06 }),
    fx(ce, cp, o, p) {
      add(o, 'anal', 0.28 * hill(ce, 0.4, 1.3));
      if (p?.flags?.asthma) add(o, 'bronchoC', 0.18 * hill(ce, 0.6, 1.5));
    },
  },
  dexketoprofen: {
    cls: 'analgesic', conc: 'mcg', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.16, p.wt), v2: kg(0.28, p.wt), cl1: allo(0.09, p.wt) * (p.flags.ckd ? 0.6 : 1), cl2: allo(0.18, p.wt), ke0: 0.08 }),
    fx(ce, cp, o, p) {
      add(o, 'anal', 0.26 * hill(ce, 0.7, 1.3));
      if (p?.flags?.asthma) add(o, 'bronchoC', 0.15 * hill(ce, 1.0, 1.5));
    },
  },
  pantoprazole: {
    cls: 'adjunct', conc: 'mcg', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.15, p.wt), v2: kg(0.2, p.wt), cl1: allo(0.14, p.wt), cl2: allo(0.2, p.wt), ke0: 0.08 }),
    fx() {},
  },
  metoclopramide: {
    cls: 'adjunct', conc: 'ng', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.5, p.wt), v2: kg(2.2, p.wt), cl1: allo(0.45, p.wt), cl2: allo(0.9, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) { add(o, 'vagalDown', 0.04 * hill(ce, 80, 1.5)); },
  },
  tranexamic_acid: {
    cls: 'hemostatic', conc: 'mcg', injectSec: 300,
    pk: (p) => fromCl({ v1: kg(0.14, p.wt), v2: kg(0.22, p.wt), cl1: allo(0.12, p.wt) * (p.flags.ckd ? 0.5 : 1), cl2: allo(0.25, p.wt), ke0: 0.12 }),
    fx(ce, cp, o) {
      add(o, 'bleedMul', 0.55 * hill(ce, 18, 1.3));
      dil(o, 'arDil', 0.06 * hill(cp, 140, 2)); // hızlı bolusta hafif hipotansiyon
    },
  },
  oxytocin: {
    cls: 'obstetric', conc: 'ng', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.12, p.wt), v2: kg(0.25, p.wt), cl1: allo(1.4, p.wt), cl2: allo(0.7, p.wt), ke0: 0.6 }),
    fx(ce, cp, o) {
      dil(o, 'arDil', 0.34 * hill(cp, 400, 1.4));
      add(o, 'symAct', 0.28 * hill(cp, 400, 1.4));
    },
  },
  methylergonovine: {
    cls: 'obstetric', conc: 'ng', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.25, p.wt), v2: kg(0.8, p.wt), cl1: allo(0.45, p.wt), cl2: allo(0.7, p.wt), ke0: 0.25 }),
    fx(ce, cp, o) {
      add(o, 'alpha', 0.65 * hill(ce, 2.5, 1.4));
      add(o, 'vagalUp', 0.12 * hill(ce, 3.0, 1.4));
    },
  },
  carboprost: {
    cls: 'obstetric', conc: 'ng', injectSec: 60,
    pk: (p) => fromCl({ v1: kg(0.2, p.wt), v2: kg(0.6, p.wt), cl1: allo(0.8, p.wt), cl2: allo(0.5, p.wt), ke0: 0.2 }),
    fx(ce, cp, o, p) {
      add(o, 'bronchoC', (p?.flags?.asthma ? 0.95 : 0.45) * hill(ce, 2.0, 1.4));
      add(o, 'alpha', 0.18 * hill(ce, 2.5, 1.4));
    },
  },
  heparin: {
    cls: 'adjunct', conc: 'mcg', injectSec: 30,
    pk: (p) => fromCl({ v1: kg(0.06, p.wt), v2: kg(0.05, p.wt), cl1: allo(0.08, p.wt), cl2: allo(0.1, p.wt), ke0: 0.5 }),
    fx() {},
  },
  protamine: {
    cls: 'adjunct', conc: 'mcg', injectSec: 300,
    pk: (p) => fromCl({ v1: kg(0.12, p.wt), v2: kg(0.2, p.wt), cl1: allo(0.6, p.wt), cl2: allo(0.4, p.wt), ke0: 0.4 }),
    fx(ce, cp, o) {
      add(o, 'hist', 0.35 * hill(cp, 8, 1.6));
      dil(o, 'arDil', 0.28 * hill(cp, 6, 1.5));
      add(o, 'bronchoC', 0.25 * hill(cp, 7, 1.5));
    },
  },
  lipid_emulsion: {
    cls: 'antidote', conc: 'mcg', injectSec: 45,
    pk: (p) => ({ v1: kg(0.12, p.wt), k10: 0.02, k12: 0.04, k21: 0.02, k13: 0, k31: 0, ke0: 0.9 }),
    fx(ce, cp, o) {
      add(o, 'lipidSink', clamp(hill(ce, 800, 1.2), 0, 1));
    },
  },
};

const NAMES = [
  [/propofol/i, 'propofol'], [/etomidat|etomidate/i, 'etomidate'], [/tiyopental|thiopental|pentothal/i, 'thiopental'], [/ketamin/i, 'ketamine'],
  [/remifentanil|remifentanyl/i, 'remifentanil'], [/fentanil|fentanyl/i, 'fentanyl'], [/morfin|morphine/i, 'morphine'], [/petidin|pethidine|meperidin/i, 'pethidine'], [/tramadol/i, 'tramadol'],
  [/midazolam/i, 'midazolam'], [/diazepam/i, 'diazepam'], [/deksmedetomidin|dexmedetomidine/i, 'dexmedetomidine'],
  [/rokuronyum|rocuronium/i, 'rocuronium'], [/vekuronyum|vecuronium/i, 'vecuronium'], [/sisatrak|cisatracurium/i, 'cisatracurium'], [/atrakuryum|atracurium/i, 'atracurium'],
  [/süksinil|suksinil|succinylcholine|suxamethonium/i, 'succinylcholine'],
  [/sevofluran|sevoflurane/i, 'sevoflurane'], [/desfluran|desflurane/i, 'desflurane'], [/izofluran|isoflurane/i, 'isoflurane'], [/nitrous|azot protoksit|n2o/i, 'nitrous_oxide'],
  [/sugammadeks|sugammadex/i, 'sugammadex'], [/neostigmin|neostigmine/i, 'neostigmine'],
  [/atropin|atropine/i, 'atropine'], [/glikopirolat|glycopyrrolate/i, 'glycopyrrolate'],
  [/fenilefrin|phenylephrine/i, 'phenylephrine'], [/efedrin|ephedrine/i, 'ephedrine'],
  [/noradrenalin|norepinephrine|norepinefrin/i, 'norepinephrine'], [/adrenalin|epinephrine|epinefrin/i, 'epinephrine'],
  [/vazopressin|vasopressin/i, 'vasopressin'], [/dopamin|dopamine/i, 'dopamine'], [/dobutamin|dobutamine/i, 'dobutamine'],
  [/esmolol/i, 'esmolol'], [/labetalol/i, 'labetalol'], [/metoprolol/i, 'metoprolol'],
  [/nitrogliserin|nitroglycerin/i, 'nitroglycerin'], [/nitroprussid|nitroprusside/i, 'nitroprusside'],
  [/amiodaron|amiodarone/i, 'amiodarone'], [/adenozin|adenosine/i, 'adenosine'],
  [/ropivakain|ropivacaine/i, 'ropivacaine'], [/bupivakain|bupivacaine/i, 'bupivacaine_sys'], [/lidokain|lidocaine/i, 'lidocaine_sys'],
  [/dantrolen/i, 'dantrolene'], [/kalsiyum|calcium/i, 'calcium'], [/magnezyum|magnesium/i, 'magnesium_sulfate'],
  [/nalokson|naloxone/i, 'naloxone'], [/flumazenil/i, 'flumazenil'], [/salbutamol|albuterol/i, 'salbutamol'],
  [/furosemid|furosemide|lasix/i, 'furosemide'], [/mannitol/i, 'mannitol'],
  [/deksametazon|dexamethasone/i, 'dexamethasone'], [/hidrokortizon|hydrocortisone/i, 'hydrocortisone'],
  [/feniramin|pheniramine|avil/i, 'pheniramine'], [/ondansetron/i, 'ondansetron'],
  [/parasetamol|asetaminofen|acetaminophen/i, 'acetaminophen'], [/ketorolak|ketorolac/i, 'ketorolac'], [/deksketoprofen|dexketoprofen|arveles/i, 'dexketoprofen'],
  [/pantoprazol|pantoprazole/i, 'pantoprazole'], [/metoklopramid|metoclopramide/i, 'metoclopramide'],
  [/traneksamik|tranexamic|txa\b/i, 'tranexamic_acid'],
  [/oksitosin|oxytocin/i, 'oxytocin'], [/metilergonovin|methylergonovine|methergin/i, 'methylergonovine'], [/karboprost|carboprost|hemabate/i, 'carboprost'],
  [/heparin/i, 'heparin'], [/protamin|protamine/i, 'protamine'],
  [/intralipid|lipid[_\s]?emulsion/i, 'lipid_emulsion'],
];
export function resolveDrug(name = '') {
  const hit = NAMES.find(([re]) => re.test(String(name)));
  return hit ? hit[1] : null;
}
