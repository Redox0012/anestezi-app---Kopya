// Ham hasta kaydından (İdame vakası ya da Acil senaryosu) fizyolojik hasta modeli üretir.
import { clamp } from './util.js';
import { isMale, withoutNegatedConditions } from '../../utils/clinicalText.js';

const has = (text, re) => re.test(text || '');

export function parseAge(age) {
  if (typeof age === 'number') return age;
  const t = String(age || '').toLowerCase();
  const parsed = parseFloat(t.replace(',', '.'));
  const n = Number.isFinite(parsed) && parsed >= 0 ? parsed : 35;
  if (/hafta/.test(t)) return n / 52;
  if (/ay/.test(t)) return n / 12;
  if (/gün/.test(t)) return n / 365;
  return n;
}

export function buildPatient(raw = {}, base = {}) {
  const age = parseAge(raw.age ?? raw.ageYears);
  const wt = Number(raw.weight) || 70;
  const ht = Number(raw.height) || 170;
  const male = isMale(raw.sex);
  const text = withoutNegatedConditions(`${raw.history || ''} ${raw.comorbidities || ''} ${raw.medications || ''} ${raw.operation || ''}`);
  const child = age < 12;
  const infant = age < 1;
  const bmi = wt / ((ht / 100) ** 2);
  const ibw = child ? wt : Math.max(30, (male ? 50 : 45.5) + 0.91 * (ht - 152.4));
  const lbm = child ? wt * 0.82 : Math.max(20, male ? 1.1 * wt - 128 * (wt / ht) ** 2 : 1.07 * wt - 148 * (wt / ht) ** 2);
  const bsa = Math.sqrt((ht * wt) / 3600);
  const flags = {
    copd: has(text, /koah|copd|amfizem|kronik bronşit/i),
    asthma: has(text, /astım|astim|asthma|reaktif hava/i),
    osa: has(text, /uyku apnesi|osa\b|horlama/i),
    chf: has(text, /kalp yetersizliği|kalp yetmezliği|kardiyomiyopati|düşük ejeksiyon|ef\s*%?\s*[1-3]\d/i),
    cad: has(text, /koroner|kah\b|miyokard|anjina/i),
    htn: has(text, /hipertansiyon/i),
    betaBlocker: has(text, /beta[- ]?bloker|metoprolol|bisoprolol|atenolol|karvedilol/i),
    acei: has(text, /ace\b|ramipril|enalapril|perindopril|lisinopril|valsartan|losartan|arb\b/i),
    ckd: has(text, /böbrek (hastalığı|yetmezliği|yetersizliği)|kronik böbrek|ckd|diyaliz/i),
    liver: has(text, /siroz|karaciğer (yetmezliği|hastalığı)/i),
    diabetes: has(text, /diyabet|şeker hastası/i),
    frail: has(text, /kırılgan|frail|düşkün/i),
    pregnant: has(text, /gebelik|gebe|hamile|38 haftalık/i) || /sezaryen/i.test(raw.operation || ''),
    smoker: has(text, /sigara (içiyor|kullanıyor)|sigara içen/i),
    sepsis: has(text, /sepsis|septik/i),
    anemia: has(text, /anemi|demir eksikliği/i),
    dehydration: has(text, /dehidrat|kusma|ishal|bağırsak hazırlığı/i),
  };
  const asaNum = parseInt(String(raw.asa || '').replace(/\D/g, ''), 10) || 2;
  const frailty = (flags.frail ? 0.12 : 0) + (age >= 75 ? 0.1 : age >= 65 ? 0.05 : 0) + Math.max(0, asaNum - 2) * 0.04;
  const ageFactor = age >= 75 ? 1.25 : age >= 65 ? 1.12 : age < 1 ? 1.15 : 1;

  // Taban hemodinami (vaka profili verilmişse onu kullan)
  const hr0 = base.hr || (infant ? 130 : child ? (age < 5 ? 105 : 88) : 76);
  const sbp0 = base.sbp || (infant ? 90 : child ? 100 : 122);
  const dbp0 = base.dbp || (infant ? 55 : child ? 62 : 76);
  const map0 = dbp0 + (sbp0 - dbp0) / 3;
  const ci = infant ? 3.8 : child ? 3.6 : age > 70 ? 2.5 : 3.0;
  const co0 = clamp(ci * bsa, 0.5, 9);
  const sv0 = (co0 * 1000) / hr0;
  const cvp0 = 5;
  const svr0 = ((map0 - cvp0) * 80) / co0;
  const ca0 = sv0 / Math.max(15, sbp0 - dbp0);

  const bvPerKg = infant ? 80 : child ? 75 : male ? 70 : 65;
  const bv0 = bmi > 32 ? bvPerKg * ibw * 1.3 : bvPerKg * wt;
  const vo2k = infant ? 160 : age < 6 ? 150 : child ? 140 : age > 70 ? 110 : 125;
  const vo2 = vo2k * bsa; // mL/dk
  const rr0 = infant ? 34 : age < 5 ? 24 : child ? 20 : 14;
  const obesityFrc = bmi >= 40 ? 0.55 : bmi >= 32 ? 0.75 : 1;
  const frcL = ((child ? 28 : 30) * ibw * obesityFrc * 0.82) / 1000 * (flags.copd ? 1.25 : 1); // GA, supin
  const vdAnat = (infant ? 3 : child ? 2.5 : 2.2) * ibw; // mL
  const vdApp = wt < 10 ? 6 : wt < 25 ? 12 : 22;
  const c0 = clamp((child ? 1.15 : 0.95) * ibw * (bmi >= 40 ? 0.62 : bmi >= 32 ? 0.8 : 1) * (flags.chf ? 0.9 : 1), 5, 100);
  const r0 = clamp(8 * (ibw / 70) ** -0.8 * (flags.copd ? 1.8 : flags.asthma ? 1.35 : 1), 5, 90);
  const hb = base.hb || (infant ? 11 : child ? 12.3 : male ? 14.5 : 13) - (flags.anemia ? 2.2 : 0);
  const shunt0 = (child ? 0.035 : 0.022) + (bmi >= 40 ? 0.1 : bmi >= 32 ? 0.05 : 0) + (age > 65 ? 0.02 : 0) + (flags.copd ? 0.03 : 0);
  const vqGrad = 2 + Math.max(0, 0.11 * (age - 20)) + (flags.copd ? 12 : 0) + (bmi >= 40 ? 8 : 0) + (flags.smoker ? 3 : 0);

  return {
    raw, age, wt, ht, male, bmi, ibw, lbm, bsa, child, infant, flags, asa: asaNum, frailty, ageFactor,
    hr0, sbp0, dbp0, map0, co0, sv0, svr0, ca0, cvp0, bv0, vo2, rr0, frcL, vdAnat, vdApp, c0, r0, hb, shunt0, vqGrad,
    // otonom ve rezerv
    baroGain: clamp(1.05 - 0.007 * Math.max(0, age - 30), 0.4, 1.2) * (flags.diabetes ? 0.8 : 1) * (flags.betaBlocker ? 0.85 : 1),
    catecholReserve: flags.sepsis ? 0.3 : 1,
    volumeDeficit: clamp((flags.dehydration ? 0.1 : 0.04) + (base.deficit || 0), 0, 0.4),
    cholinesterase: 1,
  };
}
