import { DRUGS, resolveDrug } from './drugs.js';

const FLUID = /ringer|salin|nacl|izotonik|kristaloid|plasmalyte|isolyte|alb[üu]min|jelatin|kolloid|d5|dekstroz\s*\+\s*%/i;
const BOLUS = { mg: 1, g: 1000, mcg: 0.001, 'mg/kg': 1, 'mcg/kg': 0.001, mEq: 1, IU: 1, U: 1 };
const RATES = { 'mg/dk': 1, 'mg/sa': 1 / 60, 'mcg/dk': 0.001, 'mcg/sa': 0.001 / 60,
  'mg/kg/dk': 1, 'mg/kg/sa': 1 / 60, 'mcg/kg/dk': 0.001, 'mcg/kg/sa': 0.001 / 60 };

export function infusionMgPerMin(row, weight) {
  const factor = RATES[row.unit];
  const dose = Number(row.dose);
  if (!factor || !Number.isFinite(dose) || dose <= 0 || !Number.isFinite(weight) || weight <= 0) return NaN;
  return dose * factor * (row.unit.includes('/kg') ? weight : 1);
}

export function medicationInput(row, weight) {
  const dose = Number(row?.dose);
  if (!row?.drug || !Number.isFinite(dose) || dose <= 0 || !Number.isFinite(weight) || weight <= 0)
    return { valid: false, reason: 'İlaç, pozitif miktar ve geçerli hasta ağırlığı gerekli.' };
  if (FLUID.test(row.drug)) {
    if (!['mL', 'mL/kg'].includes(row.unit)) return { valid: false, reason: 'Sıvı için mL veya mL/kg seç.' };
    return { valid: true, kind: 'fluid', value: dose * (row.unit === 'mL/kg' ? weight : 1) };
  }
  const key = resolveDrug(row.drug);
  if (row.unit === '%') {
    if (!key || DRUGS[key]?.cls !== 'vol') return { valid: false, reason: 'Yüzde birimi yalnızca modellenen uçucu ajanlar için kullanılabilir.' };
    return { valid: true, kind: 'volatile', key, value: dose };
  }
  if (RATES[row.unit]) {
    if (!key || DRUGS[key]?.cls === 'vol') return { valid: false, reason: 'Bu ilaç için infüzyon modeli bulunmuyor.' };
    return { valid: true, kind: 'infusion', key, value: infusionMgPerMin(row, weight) };
  }
  if (!Object.hasOwn(BOLUS, row.unit)) return { valid: false, reason: 'Bu birim için doğrulanmış dönüşüm yok. Uygun miktar birimini seç.' };
  if (key && DRUGS[key]?.cls === 'vol') return { valid: false, reason: 'Uçucu ajan için % birimini seç.' };
  const value = dose * BOLUS[row.unit] * (row.unit.includes('/kg') ? weight : 1);
  return { valid: true, kind: key ? 'bolus' : 'record-only', key, value };
}

let administrationSequence = 0;
export const newAdministrationId = () => `administration-${++administrationSequence}`;
