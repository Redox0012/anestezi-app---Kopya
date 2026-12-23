// Standart ders kitabı aralıkları (Morgan & Mikhail, Miller, Stoelting). Eğitim amaçlıdır;
// gerçek uygulamada ürün bilgisi, kurum protokolü ve hastaya göre doğrulayın.
import { doseResponse, effectSiteExposure, getPharmacologyProfile, interactionFactor, patientSensitivity, deriveAnestheticPharmacodynamics } from './engines/PharmacologyEngine.js';
export const DOSE_INFO = {
  propofol: 'İndüksiyon 1,5–2,5 mg/kg IV (çocuk 2,5–3,5; yaşlı/kırılgan 1–1,5). TIVA idame 100–200 mcg/kg/dk, sedasyon 25–75 mcg/kg/dk.',
  etomidate: 'İndüksiyon 0,2–0,3 mg/kg IV. Hemodinamik olarak stabil; tek dozda bile geçici adrenal supresyon yapabilir.',
  ketamine: 'İndüksiyon 1–2 mg/kg IV (IM 4–6 mg/kg). Analjezik doz 0,1–0,5 mg/kg IV.',
  thiopental: 'İndüksiyon 3–5 mg/kg IV (yaşlı, hipovolemik hastada azaltılır).',
  rocuronium: 'Entübasyon 0,6 mg/kg; hızlı seri indüksiyon (RSI) 1–1,2 mg/kg; idame 0,1–0,2 mg/kg.',
  succinylcholine: 'Entübasyon 1–1,5 mg/kg IV (bebek 2 mg/kg). Laringospazmda 0,1–0,5 mg/kg IV; damar yoksa IM 4 mg/kg.',
  vecuronium: 'Entübasyon 0,08–0,1 mg/kg; idame 0,01–0,02 mg/kg.',
  atracurium: 'Entübasyon 0,4–0,5 mg/kg; idame 0,08–0,1 mg/kg.',
  sugammadex: 'Orta derin blok (TOF ≥2) 2 mg/kg; derin blok (PTC 1–2) 4 mg/kg; acil geri çevirme 16 mg/kg.',
  neostigmine: '0,04–0,07 mg/kg IV (maks. 5 mg); mutlaka atropin veya glikopirolat ile birlikte verilir.',
  atropine: 'Bradikardi 0,5–1 mg IV (çocuk 0,02 mg/kg, min. 0,1 mg); neostigmin ile 0,015–0,02 mg/kg.',
  adrenaline: 'Anafilaksi: 10–100 mcg IV bolus titre (IM 0,3–0,5 mg). KPR: 1 mg IV her 3–5 dk. İnfüzyon 0,02–0,2 mcg/kg/dk.',
  noradrenaline: 'İnfüzyon 0,05–0,5 mcg/kg/dk, tansiyon hedefine göre titre edilir.',
  ephedrine: '5–10 mg IV bolus, gerekirse tekrar (çocuk 0,1–0,2 mg/kg).',
  phenylephrine: 'Bolus 50–100 mcg IV; infüzyon 0,25–1 mcg/kg/dk.',
  esmolol: 'Yükleme 0,5–1 mg/kg IV; infüzyon 50–300 mcg/kg/dk.',
  nitroglycerin: 'İnfüzyon 0,5–5 mcg/kg/dk titre; bolus 50–100 mcg.',
  fentanyl: 'İndüksiyon/analjezi 1–3 mcg/kg IV; idame 0,5–1 mcg/kg tekrar. Yüksek doz kardiyak anestezi 5–20 mcg/kg.',
  remifentanil: 'İnfüzyon 0,05–0,3 mcg/kg/dk; yavaş yükleme 0,5–1 mcg/kg. Bolusu yavaş verin (rijidite/bradikardi).',
  morphine: '0,05–0,1 mg/kg IV, titre ederek (solunum depresyonu, histamin salınımı).',
  dantrolene: '2,5 mg/kg IV hızlı bolus; yanıt yoksa tekrar, toplam 10 mg/kg’a kadar.',
  lipid_emulsion: 'LAST: %20 lipid 1,5 mL/kg bolus (1 dk), sonra 0,25 mL/kg/dk infüzyon; yanıt yoksa bolus tekrarlanır.',
  calcium_chloride: 'Erişkin 500–1000 mg (%10’dan 5–10 mL) yavaş IV; çocuk 10–20 mg/kg.',
  sodium_bicarbonate: '1 mEq/kg IV (%8,4); kan gazına göre tekrar.',
  dexamethasone: 'PONV profilaksisi 4–8 mg IV (çocuk 0,1–0,15 mg/kg, maks. 8 mg), indüksiyonda.',
  pheniramine: 'Erişkin 1 ampul (45,5 mg) yavaş IV; çocuk yaklaşık 0,5–1 mg/kg.',
  fluid_ringer: 'Bolus 10 mL/kg (erişkin 250–500 mL). İdame (4-2-1): ilk 10 kg 4, sonraki 10 kg 2, sonrası 1 mL/kg/sa.',
  fluid_sf: 'Bolus 10 mL/kg (erişkin 250–500 mL). İdame (4-2-1): ilk 10 kg 4, sonraki 10 kg 2, sonrası 1 mL/kg/sa.',
  midazolam: 'Premedikasyon/sedasyon 0,02–0,05 mg/kg IV titre; indüksiyon 0,1–0,2 mg/kg.',
  ondansetron: '4 mg IV (çocuk 0,1 mg/kg, maks. 4 mg), ameliyat sonuna doğru.',
  glycopyrrolate: '1 mg neostigmin başına 0,2 mg; 4–10 mcg/kg IV. Antisiyalog 0,2–0,4 mg.',
  acetaminophen: '15 mg/kg IV (erişkin 1 g), 6 saatte bir; erişkinde günlük maks. 4 g.',
  lidocaine: 'IV bolus 1–1,5 mg/kg; lokal maks. 4,5 mg/kg (adrenalinli 7 mg/kg); IV infüzyon 1–2 mg/kg/sa.',
  bupivacaine: 'Spinal 7,5–15 mg (hiperbarik %0,5); blok/infiltrasyon maks. 2 mg/kg (adrenalinli 3 mg/kg). Kardiyotoksisite riski yüksektir.',
  dexmedetomidine: 'Yükleme 0,5–1 mcg/kg (10 dk); infüzyon 0,2–0,7 mcg/kg/sa. Bradikardi/hipotansiyon yapabilir.',
  naloxone: 'Titre: 0,04–0,1 mg IV aralarla (çocuk 1–4 mcg/kg); etki kısa sürelidir, tekrar gerekebilir.',
  flumazenil: '0,2 mg IV, gerekirse 0,1–0,2 mg tekrar; toplam maks. 1 mg (çocuk 0,01 mg/kg).',
  tranexamic_acid: '10–15 mg/kg IV (maks. 1 g) yavaş; sonra 1 mg/kg/sa infüzyon.',
  dextrose: 'Hipoglisemi: erişkin %50 dekstroz 25 g (50 mL) IV; çocuk %10 dekstroz 2–5 mL/kg.',
  regular_insulin: 'Hiperglisemi 2–5 U IV titre (kurum protokolü); hiperkalemi: 10 U + 25 g dekstroz. Sık glukoz kontrolü.'
};

/* ---------- İDAME DOZ DEĞERLENDİRME ---------- */
// ranges: kabul bandı (lo–hi). guide: ders kitabı tipik değeri. unit: kontrol birimi.
const R = (phases, unit, lo, hi, guide, extra = {}) => ({ phases, unit, lo, hi, guide, ...extra });
const IND = ['İndüksiyon'], MNT = ['İdame'], ANL = ['Analjezi'], REG = ['Rejyonal'], NMB = ['Kas gevşetici'], REV = ['Antagonizma'], PRO = ['Postop profilaksi'];

export const DRUG_REF = {
  Propofol: { ageSens: true, pedsHi: 1.3, ranges: [R(IND, 'mg/kg', 1, 3, '1,5–2,5 mg/kg'), R(MNT, 'mcg/kg/dk', 50, 200, '100–200 mcg/kg/dk')] },
  Etomidat: { ranges: [R(IND, 'mg/kg', 0.15, 0.4, '0,2–0,3 mg/kg')] },
  Ketamin: { ranges: [R(IND, 'mg/kg', 0.8, 2.5, '1–2 mg/kg'), R([...ANL, ...MNT], 'mg/kg', 0.1, 0.6, '0,1–0,5 mg/kg')] },
  Fentanil: { ageSens: true, ranges: [R([...IND, ...ANL, ...MNT], 'mcg/kg', 0.5, 3.5, '1–3 mcg/kg')] },
  Remifentanil: { ageSens: true, ranges: [R([...MNT, ...ANL], 'mcg/kg/dk', 0.05, 0.5, '0,05–0,3 mcg/kg/dk'), R([...IND, ...ANL], 'mcg/kg', 0.25, 1.2, '0,5–1 mcg/kg yavaş')] },
  'Rokuronyum (Esmeron)': { ranges: [R([...NMB, ...IND], 'mg/kg', 0.1, 1.2, 'entübasyon 0,6; RSI 1–1,2 mg/kg')] },
  Süksinilkolin: { pedsHi: 1.5, ranges: [R([...NMB, ...IND], 'mg/kg', 0.5, 1.8, '1–1,5 mg/kg')] },
  Deksmedetomidin: { ageSens: true, ranges: [R([...MNT, ...ANL], 'mcg/kg', 0.3, 1.1, 'yükleme 0,5–1 mcg/kg'), R(MNT, 'mcg/kg/sa', 0.2, 1, '0,2–0,7 mcg/kg/sa')] },
  Midazolam: { ageSens: true, pedsHi: 2, ranges: [R([...IND, ...MNT], 'mg/kg', 0.02, 0.2, '0,02–0,1 mg/kg')] },
  Sevofluran: { ageSens: true, ranges: [R([...IND, ...MNT], '%', 0.8, 3.5, '1–3 %')] },
  Desfluran: { ageSens: true, ranges: [R(MNT, '%', 3, 9, '3–8 %')] },
  Bupivakain: { ranges: [R([...REG, ...ANL], 'mg/kg', 0.05, 2, 'spinal 7,5–15 mg; blok maks. 2 mg/kg', { toxHi: 3 })] },
  Lidokain: { ranges: [R([...REG, ...ANL], 'mg/kg', 0.5, 4.5, 'IV 1–1,5; lokal maks. 4,5 mg/kg', { toxHi: 7 })] },
  Sugammadeks: { ranges: [R(REV, 'mg/kg', 1.8, 4.5, '2 mg/kg (derin blokta 4)')] },
  Neostigmin: { maxAbsMg: 5, ranges: [R(REV, 'mg/kg', 0.02, 0.07, '0,04–0,07 mg/kg (maks. 5 mg)')] },
  Nalokson: { ranges: [R(REV, 'mcg/kg', 0.5, 10, 'titre; 1–4 mcg/kg')] },
  Flumazenil: { ranges: [R(REV, 'mg/kg', 0.002, 0.02, '0,2 mg, tekrar; maks. 1 mg')] },
  Ondansetron: { adultAbs: [2, 8, '4 mg'], ranges: [R([...PRO, ...REV], 'mg/kg', 0.05, 0.2, '4 mg (çocuk 0,1 mg/kg)')] },
  Deksametazon: { adultAbs: [4, 10, '4–8 mg'], ranges: [R([...PRO, ...IND], 'mg/kg', 0.1, 0.5, '4–8 mg (çocuk 0,1–0,15 mg/kg)')] },
  Efedrin: { ranges: [R([...IND, ...MNT, ...REV], 'mg/kg', 0.05, 0.25, '5–10 mg bolus')] },
  Fenilefrin: { ranges: [R([...IND, ...MNT, ...REV], 'mcg/kg', 0.5, 2.5, '50–100 mcg bolus')] },
  Atropin: { adultAbs: [0.4, 1.2, '0,5–1 mg'], ranges: [R([...IND, ...MNT, ...REV], 'mg/kg', 0.005, 0.025, '0,01–0,02 mg/kg')] },
  Glikopirolat: { ranges: [R(REV, 'mcg/kg', 2, 10, '0,2 mg / 1 mg neostigmin')] },
  Parasetamol: { adultAbs: [500, 1000, '1 g'], ranges: [R([...ANL, ...PRO, ...MNT, ...IND], 'mg/kg', 7.5, 15, '15 mg/kg')] },
  Morfin: { ageSens: true, ranges: [R([...ANL, ...PRO, ...MNT], 'mg/kg', 0.03, 0.15, '0,05–0,1 mg/kg')] },
  Esmolol: { ranges: [R([...IND, ...MNT, ...REV], 'mg/kg', 0.3, 1.5, '0,5–1 mg/kg')] },
  Salbutamol: { adultAbs: [1, 5.5, '2,5–5 mg'], ranges: [R([...MNT, ...REV], 'mg/kg', 0.02, 0.2, '2,5 mg nebül')] },
  Adrenalin: { ranges: [R([...IND, ...MNT, ...REV], 'mcg/kg', 0.05, 1, '10–100 mcg bolus')] },
  Dantrolen: { ranges: [R([...MNT, ...REV], 'mg/kg', 1, 10, 'MH: 2,5 mg/kg IV, yanıt yoksa tekrarla (maks. 10 mg/kg)')] },
  'Kalsiyum klorür': { ranges: [R([...MNT, ...REV], 'mg/kg', 5, 20, 'Hiperkalemi/LAST: 10–20 mg/kg (yetişkin 500–1000 mg) yavaş IV')] },
  'Ringer Laktat': { ranges: [R([...IND, ...MNT, ...REV], 'mL/kg', 5, 20, '10 mL/kg bolus')] },
  'Pantoprazol (mide koruyucu)': { adultAbs: [20, 80, '40 mg'], ranges: [R([...PRO, ...REV], 'mg/kg', 0.4, 1.6, '40 mg IV yavaş (çocuk 0,5–1 mg/kg)')] },
  Petidin: { ranges: [R([...ANL, ...PRO, ...REV], 'mg/kg', 0.15, 0.5, '12,5–25 mg (titreme)')] },
  'Traneksamik asit': { ranges: [R([...MNT, ...IND], 'mg/kg', 8, 20, '10–15 mg/kg')] }
};

export const doseInputUnit = (unit) => ({ 'mg/kg': 'mg', 'mcg/kg': 'mcg', 'mL/kg': 'mL' }[unit] || unit);

export function medicationDoseUnit(drug, phase) {
  const ranges = DRUG_REF[drug]?.ranges || [];
  const range = ranges.find((item) => item.phases.includes(phase)) || ranges[0];
  return range ? doseInputUnit(range.unit) : 'mg';
}

export const ROLE = {
  induction: ['Propofol', 'Etomidat', 'Ketamin', 'Sevofluran'],
  nmb: ['Rokuronyum (Esmeron)', 'Süksinilkolin'],
  maintenance: ['Sevofluran', 'Desfluran', 'Propofol', 'Remifentanil', 'Deksmedetomidin'],
  analgesia: ['Fentanil', 'Remifentanil', 'Morfin', 'Parasetamol', 'Bupivakain', 'Lidokain', 'Ketamin'],
  reversal: ['Sugammadeks', 'Neostigmin'],
  ponv: ['Ondansetron', 'Deksametazon'],
  sedation: ['Midazolam', 'Deksmedetomidin', 'Lidokain', 'Ketamin', 'Propofol']
};

export const ageYears = (text = '') => {
  const n = parseFloat(text);
  if (/ay/i.test(text)) return n / 12;
  if (/hafta|gün/i.test(text)) return n / 52;
  return Number.isFinite(n) ? n : 30;
};

export const convert = (dose, unit, target, w) => {
  if (unit === 'g') {
    if (target === 'mg') return dose * 1000;
    if (target === 'mcg') return dose * 1000000;
    if (target === 'mg/kg') return (dose * 1000) / w;
    if (target === 'mcg/kg') return (dose * 1000000) / w;
  }
  if (target === 'mg/kg') return unit === 'mg' ? dose / w : unit === 'mg/kg' ? dose : unit === 'mcg' ? dose / 1000 / w : unit === 'mcg/kg' ? dose / 1000 : null;
  if (target === 'mcg/kg') return unit === 'mcg' ? dose / w : unit === 'mcg/kg' ? dose : unit === 'mg' ? (dose * 1000) / w : unit === 'mg/kg' ? dose * 1000 : null;
  if (target === 'mg') return unit === 'mg' ? dose : unit === 'mcg' ? dose / 1000 : unit === 'mg/kg' ? dose * w : unit === 'mcg/kg' ? (dose * w) / 1000 : null;
  if (target === 'mL/kg') return unit === 'mL' ? dose / w : unit === 'mL/kg' ? dose : null;
  if (target === 'mcg/kg/dk') {
    if (unit === 'mcg/kg/dk') return dose;
    if (unit === 'mcg/kg/sa') return dose / 60;
    if (unit === 'mg/kg/dk') return dose * 1000;
    if (unit === 'mg/kg/sa') return (dose * 1000) / 60;
    if (unit === 'mcg/dk') return dose / w;
    if (unit === 'mg/dk') return (dose * 1000) / w;
    if (unit === 'mg/sa') return (dose * 1000) / 60 / w;
    return null;
  }
  if (target === 'mcg/kg/sa') {
    if (unit === 'mcg/kg/sa') return dose;
    if (unit === 'mcg/kg/dk') return dose * 60;
    if (unit === 'mg/kg/sa') return dose * 1000;
    if (unit === 'mg/kg/dk') return dose * 1000 * 60;
    if (unit === 'mcg/sa') return dose / w;
    if (unit === 'mg/sa') return (dose * 1000) / w;
    return null;
  }
  if (target === 'mg/kg/sa') {
    if (unit === 'mg/kg/sa') return dose;
    if (unit === 'mg/kg/dk') return dose * 60;
    if (unit === 'mcg/kg/sa') return dose / 1000;
    if (unit === 'mcg/kg/dk') return (dose * 60) / 1000;
    if (unit === 'mg/sa') return dose / w;
    if (unit === 'mcg/sa') return dose / 1000 / w;
    return null;
  }
  if (target === 'mg/kg/dk') {
    if (unit === 'mg/kg/dk') return dose;
    if (unit === 'mg/kg/sa') return dose / 60;
    if (unit === 'mcg/kg/dk') return dose / 1000;
    if (unit === 'mcg/kg/sa') return dose / 1000 / 60;
    if (unit === 'mg/dk') return dose / w;
    if (unit === 'mg/sa') return dose / 60 / w;
    return null;
  }
  return unit === target ? dose : null;
};
const fmt = (n) => (n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toFixed(2)).replace('.', ',');

/** Tek ilaç satırı: { status: ok|low|high|toxic|unit|phase|none, text, points(0-1) } */
export function evaluateDose(row, patient) {
  const ref = DRUG_REF[row.drug];
  const dose = Number(row.dose);
  if (!row.drug || row.drug === 'Diğer') return { status: 'none', points: null, text: `${row.drug || 'İlaç'}: bu ilaç için referans yok, doz değerlendirilmedi.` };
  if (!ref) return { status: 'none', points: null, text: `${row.drug}: referans aralığı tanımlı değil.` };
  if (!(dose > 0)) return { status: 'unit', points: 0, text: `${row.drug}: doz girilmedi.` };
  const w = patient.weight;
  const age = ageYears(patient.age);
  const fragile = age >= 65 || /ASA\s*[45]/.test(patient.asa);
  const phaseRanges = ref.ranges.filter((r) => r.phases.includes(row.phase));
  const phaseOk = phaseRanges.length > 0;
  const candidates = phaseOk ? phaseRanges : ref.ranges;
  for (const r of candidates) {
    if (ref.adultAbs && age >= 12) {
      const mg = convert(dose, row.unit, 'mg', w);
      if (mg !== null) {
        const [lo, hi, label] = ref.adultAbs;
        const abs = ref.adultAbs[2] === '1 g' ? mg * 1 : mg; // parasetamol mg cinsinden
        const st = abs < lo ? 'low' : abs > hi * 2 ? 'toxic' : abs > hi ? 'high' : 'ok';
        return finish(row, st, phaseOk, `${fmt(abs)} mg`, `tipik ${label}`, abs / hi);
      }
    }
    const value = convert(dose, row.unit, r.unit, w);
    if (value === null) continue;
    let lo = r.lo, hi = r.hi;
    if (ref.ageSens && fragile) { lo *= 0.5; hi *= 0.75; }
    if (ref.pedsHi && age < 12) hi *= ref.pedsHi;
    let st = value < lo ? 'low' : value > hi ? 'high' : 'ok';
    if (value > hi * (r.toxHi ? r.toxHi / r.hi : 2)) st = 'toxic';
    if (ref.maxAbsMg && convert(dose, row.unit, 'mg', w) > ref.maxAbsMg && st !== 'toxic') st = 'high';
    const note = fragile && ref.ageSens ? `${r.guide}; yaşlı/kırılgan hastada azaltılır` : r.guide;
    return finish(row, st, phaseOk, `${fmt(value)} ${r.unit}`, `kabul ${fmt(lo)}–${fmt(hi)}, tipik ${note}`, value / hi);
  }
  return { status: 'unit', points: 0.2, text: `${row.drug}: birim (${row.unit}) bu aşamada karşılaştırılamadı. Önerilen: ${candidates.map((r) => r.unit).join(' veya ')}.` };
}
function finish(row, st, phaseOk, shown, hint, ratio = 1) {
  const lethalEligible = Boolean(CLASS[row.drug]) && !['fluid', 'vago', 'beta'].includes(CLASS[row.drug]);
  const label = ratio >= 6 && lethalEligible ? 'ÖLÜMCÜL DÜZEYDE aşırı doz' : { ok: 'uygun', low: 'düşük', high: 'yüksek', toxic: 'tehlikeli derecede yüksek' }[st];
  const base = { ok: 1, low: 0.45, high: 0.35, toxic: 0 }[st];
  const points = phaseOk ? base : Math.min(base, 0.3);
  const phaseNote = phaseOk ? '' : ` Bu ilaç genelde "${row.phase}" aşamasında kullanılmaz.`;
  return { status: phaseOk ? st : 'phase', points, ratio, text: `${row.drug} (${row.phase}): ${shown} — ${label} (${hint}).${phaseNote}` };
}

const stepOf = { İndüksiyon: 1, 'Kas gevşetici': 1, İdame: 2, Analjezi: 2, Rejyonal: 2, Antagonizma: 3, 'Postop profilaksi': 3 };
export const phaseStep = (phase) => stepOf[phase] ?? 2;

/* Dozlara bağlı hemodinamik etki (eğitim katsayıları): idame monitörüne yansır */
const EFFECT = {
  Propofol: { hr: -4, sys: -18 }, Etomidat: { hr: 0, sys: -4 }, Ketamin: { hr: 12, sys: 12 },
  Fentanil: { hr: -6, sys: -6 }, Remifentanil: { hr: -8, sys: -14 }, Morfin: { hr: -3, sys: -6 },
  Deksmedetomidin: { hr: -10, sys: -7 }, Midazolam: { hr: 2, sys: -4 }, Sevofluran: { hr: 2, sys: -10 },
  Desfluran: { hr: 6, sys: -8 }, Süksinilkolin: { hr: -3, sys: 4 }, Efedrin: { hr: 10, sys: 16 },
  Fenilefrin: { hr: -7, sys: 18 }, Atropin: { hr: 24, sys: 4 }, Glikopirolat: { hr: 12, sys: 2 },
  Neostigmin: { hr: -10, sys: -3 }, Bupivakain: { hr: -4, sys: -12 },
  'Rokuronyum (Esmeron)': { hr: 2, sys: 0 }, Sugammadeks: { hr: -2, sys: 0 }, Nalokson: { hr: 10, sys: 12 }, Flumazenil: { hr: 5, sys: 5 },
  Ondansetron: { hr: 1, sys: 0 }, Deksametazon: { hr: 0, sys: 0 }, Esmolol: { hr: -14, sys: -10 }, Salbutamol: { hr: 14, sys: -4 },
  Adrenalin: { hr: 15, sys: 20 }, 'Ringer Laktat': { hr: -3, sys: 6 }, Petidin: { hr: 6, sys: -6 }, Lidokain: { hr: -3, sys: -4 },
  Parasetamol: { hr: 0, sys: 0 }, 'Traneksamik asit': { hr: 0, sys: -3 }, 'Pantoprazol (mide koruyucu)': { hr: 0, sys: 0 }
};
const CLASS = { Propofol: 'dep', Etomidat: 'dep', Ketamin: 'ket', Fentanil: 'dep', Remifentanil: 'dep', Morfin: 'dep', Petidin: 'dep', Midazolam: 'dep', Deksmedetomidin: 'dep', Sevofluran: 'dep', Desfluran: 'dep',
  Bupivakain: 'la', Lidokain: 'la', Efedrin: 'sym', Adrenalin: 'sym', Fenilefrin: 'alpha', Atropin: 'vago', Glikopirolat: 'vago', Salbutamol: 'beta', Neostigmin: 'chol', Esmolol: 'bb', Süksinilkolin: 'sux', 'Ringer Laktat': 'fluid' };
// Her profil: [hrÇarpanı, sysÇarpanı, diaÇarpanı, spo2Fark]; kırılma noktaları: oran 1, 2, 4, 7 (doz / kabul üst sınırı)
const I = [1, 1, 1, 0];
const CRASH = {
  dep: [I, [0.85, 0.7, 0.7, -6], [0.6, 0.42, 0.42, -22], [0.15, 0.14, 0.14, -55]],
  la: [I, [0.9, 0.8, 0.8, -3], [0.55, 0.5, 0.5, -15], [0.1, 0.12, 0.12, -50]],
  sym: [I, [1.25, 1.25, 1.2, -1], [1.55, 1.6, 1.5, -6], [0.2, 0.2, 0.2, -50]],
  alpha: [I, [0.85, 1.25, 1.25, 0], [0.6, 1.6, 1.6, -3], [0.25, 1.8, 1.8, -20]],
  vago: [I, [1.3, 1.05, 1, 0], [1.6, 1.12, 1.05, -2], [1.8, 1.2, 1.1, -6]],
  beta: [I, [1.25, 0.95, 0.9, 0], [1.55, 0.85, 0.8, -3], [1.8, 0.7, 0.6, -8]],
  chol: [I, [0.75, 0.85, 0.85, -3], [0.45, 0.6, 0.6, -12], [0.1, 0.2, 0.2, -40]],
  bb: [I, [0.75, 0.8, 0.8, 0], [0.5, 0.55, 0.55, -3], [0.15, 0.2, 0.2, -10]],
  sux: [I, [0.8, 0.9, 0.9, -3], [0.5, 0.7, 0.7, -10], [0.15, 0.3, 0.3, -30]],
  ket: [I, [1.25, 1.3, 1.25, -2], [1.5, 1.6, 1.5, -6], [1.7, 0.4, 0.4, -30]],
  fluid: [I, [1, 1.05, 1.05, -2], [1.1, 1.1, 1.1, -8], [1.2, 1.15, 1.15, -25]]
};
const BP = [1, 2, 4, 7];
const crashAt = (cls, r) => {
  const p = CRASH[cls];
  if (!p || r <= 1) return I;
  if (r >= BP[3]) return p[3];
  for (let i = 0; i < 3; i += 1) {
    if (r <= BP[i + 1]) { const t = (r - BP[i]) / (BP[i + 1] - BP[i]); return p[i].map((v, j) => v + (p[i + 1][j] - v) * t); }
  }
  return p[3];
};
export function drugVitalShift(medications, patient, stepIndex, now = Date.now()) {
  const out = { hr: 0, sys: 0, dia: 0, spo2: 0, etco2: 0, rr: 0, respiratory: 0, sedation: 0, analgesia: 0, baroreflexGain: 1, tof: 100, bis: 85, mulHr: 1, mulSys: 1, mulDia: 1, worst: 0, critical: 0, lethal: false, culprit: '' };
  const applicable = medications.filter((m) => m.confirmed && EFFECT[m.drug] && Number(m.dose) > 0 && phaseStep(m.phase) <= stepIndex);
  const groups = applicable.map((m) => getPharmacologyProfile(m.drug).group);
  const synergy = interactionFactor(groups);
  const mechanisms = deriveAnestheticPharmacodynamics(applicable.map((m) => {
    const profile = getPharmacologyProfile(m.drug);
    const ratio = Math.max(0, evaluateDose(m, patient).ratio || 0);
    const sensitivity = patientSensitivity({ ageYears: ageYears(patient.age), history: patient.history }, profile.group);
    return { drugId: m.drug, group: profile.group, startedAt: m.appliedAt ?? now, strength: doseResponse(ratio) * sensitivity };
  }), now);
  applicable.forEach((m) => {
    const eff = EFFECT[m.drug];
    const ev = evaluateDose(m, patient);
    const r = Math.max(0, ev.ratio || 0);
    const profile = getPharmacologyProfile(m.drug);
    const envelope = effectSiteExposure(m.appliedAt ?? now, now, m.drug);
    const sensitivity = patientSensitivity({ ageYears: ageYears(patient.age), history: patient.history }, profile.group);
    const scale = doseResponse(r) * envelope * sensitivity;
    const core = ['hypnotic', 'opioid', 'sedative', 'volatile', 'dissociative', 'neuromuscular', 'reversal'].includes(profile.group)
      || /atropin|glycopyrrolate|glikopirolat|neostigmin|fenilefrin|phenylephrine|efedrin|ephedrine|adrenalin|epinephrine|noradrenalin|norepinephrine|vasopressin|esmolol|metoprolol|labetalol|salbutamol|albuterol|ringer|plasmalyte|albumin/i.test(m.drug);
    if (!core) { out.hr += eff.hr * scale * synergy; out.sys += eff.sys * scale * synergy; out.dia += eff.sys * scale * synergy * 0.6; }
    const severity = Math.max(0, Math.min(1, (r - 1.5) / 5.5)) ** 2 * envelope;
    out.critical = Math.max(out.critical, severity);
    const c = crashAt(CLASS[m.drug], r);
    const blend = Math.max(0, Math.min(1, (r - 1.5) / 5.5)) ** 2 * envelope;
    out.mulHr *= 1 + (c[0] - 1) * blend; out.mulSys *= 1 + (c[1] - 1) * blend; out.mulDia *= 1 + (c[2] - 1) * blend; out.spo2 += c[3] * blend;
    if (r > out.worst) { out.worst = r; out.culprit = `${m.drug} (${ev.text.split('—')[0].trim()})`; }
    if (r >= 7 && envelope > 0.7 && CLASS[m.drug] && !['fluid', 'vago', 'beta'].includes(CLASS[m.drug])) out.lethal = true;
  });
  const opioidHypnoticSynergy = mechanisms.opioidHypnoticSynergy;
  const vasodilation = mechanisms.vascularRelaxation;
  const vagalLoad = Math.max(0, mechanisms.vagalTone);
  out.sedation = Math.round(mechanisms.sedation * 100);
  out.analgesia = mechanisms.analgesia;
  out.baroreflexGain = mechanisms.baroreflexGain;
  out.bis = Math.max(5, Math.round(85 - mechanisms.sedation * 68 + mechanisms.sympatheticTone * 10));
  out.respiratory = mechanisms.respiratoryDepression;
  out.rr -= mechanisms.respiratoryDepression * 8;
  out.etco2 += mechanisms.respiratoryDepression * 18;
  out.sys -= vasodilation * 28 + opioidHypnoticSynergy * 5 + mechanisms.myocardialDepression * 8;
  out.dia -= vasodilation * 17 + opioidHypnoticSynergy * 3 + mechanisms.myocardialDepression * 6;
  out.hr -= mechanisms.vagalTone * 24;
  out.hr += mechanisms.sympatheticTone * 26 + vasodilation * 10 * (1 - Math.min(0.8, vagalLoad));
  out.sys += mechanisms.sympatheticTone * 24;
  out.dia += mechanisms.sympatheticTone * 14;
  out.hr += mechanisms.indirectSympathetic * 13 + mechanisms.betaAgonism * 12 - mechanisms.betaBlockade * 18;
  out.sys += mechanisms.alphaTone * 22 + mechanisms.indirectSympathetic * 15 + mechanisms.volumeExpansion * 6 - mechanisms.betaBlockade * 8;
  out.dia += mechanisms.alphaTone * 15 + mechanisms.indirectSympathetic * 8 + mechanisms.volumeExpansion * 4 - mechanisms.betaAgonism * 4;
  out.tof = Math.round(100 * (1 - mechanisms.neuromuscularBlock));
  const lim = (v, a) => Math.max(-a, Math.min(a, v));
  return { ...out, hr: lim(out.hr, 45), sys: lim(out.sys, 55), dia: lim(out.dia, 35), spo2: Math.max(-60, out.spo2), etco2: Math.min(30, out.etco2), rr: Math.max(-10, out.rr) };
}

const HIST_RISK = /hiperkal|distrofi|miyopati|hipertermi|yanık|inme|kronik böbrek|spinal kord|nöromüsküler/i;

/** Tüm vakanın puanı (100): iş akışı 30 + plan 20 + ilaç kapsamı 20 + doz doğruluğu 20 + güvenlik 10 */
export const normalizeAirwayOptions = (airway) => {
  if (Array.isArray(airway)) return airway.filter((item) => typeof item === 'string' && item.trim());
  return typeof airway === 'string' && airway.trim() ? [airway] : [];
};

export function scoreIdame({ patient, medications, state, checks, events = [], safetyIssues = [] }) {
  const w = patient.weight;
  const age = ageYears(patient.age);
  const entered = medications.filter((m) => m.drug && m.confirmed);
  const used = new Set(entered.map((m) => m.drug));
  const has = (list) => list.some((d) => used.has(d));
  const expectedAirways = normalizeAirwayOptions(patient.airway);
  const flexible = expectedAirways.length !== 1;
  const chosenAirway = typeof state.airway === 'string' ? state.airway : '';
  const airway = chosenAirway || expectedAirways[0] || '';
  const isTube = /ETT/.test(airway), isLma = /LMA/.test(airway), isSpinal = /Spinal/.test(airway), isSed = /Spontan/.test(airway);
  const notes = [];

  const workflow = (checks.filter((c) => c.complete).length / checks.length) * 30;

  // ---- plan kalitesi (20)
  let plan = 0;
  const planNotes = [];
  const add = (pts, ok, okMsg, badMsg, half) => {
    if (ok === true) { plan += pts; planNotes.push({ ok: true, text: okMsg }); }
    else if (ok === 'half') { plan += pts / 2; planNotes.push({ ok: 'half', text: half || badMsg }); }
    else planNotes.push({ ok: false, text: badMsg });
  };
  const airwayMatches = expectedAirways.length === 0
    ? Boolean(chosenAirway)
    : expectedAirways.some((option) => chosenAirway === option || chosenAirway.startsWith(option.split(' ')[0]));
  add(4, chosenAirway && (flexible || airwayMatches), flexible ? 'Bu vakada birden fazla havayolu seçeneği bulunuyor; seçimini gerekçelendirebilmelisin.' : 'Havayolu planı vakaya uygun.', `Havayolu planı vakayla uyuşmuyor; bu vaka için beklenen: ${expectedAirways.join(' / ') || 'belirtilmemiş'}.`);
  const preoxOk = /^Evet/.test(state.preoxygenation || '');
  add(3, preoxOk || (!isTube && !isLma && /^Hayır/.test(state.preoxygenation || '')), 'Preoksijenasyon doğru değerlendirilmiş.', 'Havayolu araçlanacak vakalarda indüksiyondan önce %100 O₂ ile preoksijenasyon yapılmalı.');
  const rank = (t = '') => (/santral/i.test(t) ? 3 : /^Periferik damar yolu/i.test(t) ? 1 : /arteriyel|iki periferik|geniş/i.test(t) ? 2 : /^Yok/.test(t) ? 0 : 1);
  const diff = Math.abs(rank(state.access) - rank(patient.access));
  add(3, state.access && diff === 0, 'Damar erişimi vakanın riskine uygun.', `Damar erişimi vaka için yetersiz ya da fazla; beklenen: ${patient.access}`, 'Damar erişimi kısmen uygun.');
  if (state.access && diff === 1) { plan += 1.5; planNotes.pop(); planNotes.push({ ok: 'half', text: `Damar erişimi kısmen uygun; planlanan: ${patient.access}` }); }
  const wantWarm = patient.warm === 'Evet';
  add(3, state.warm && (wantWarm ? /^Evet/.test(state.warm) : /^Hayır/.test(state.warm)), 'Isıtma kararı vakaya uygun.', wantWarm ? 'Bu vakada (süre/yaş/risk) aktif ısıtma gerekir: hipotermi kanamayı, enfeksiyonu ve uyanmayı olumsuz etkiler.' : 'Kısa ve düşük riskli vakada aktif ısıtma şart değildir, sıcaklık izlemi yeterlidir.');
  const wantBlood = /istenmez/i.test(patient.blood);
  add(2, state.blood && (wantBlood ? /^Kan ürünü hazırlığı yok/.test(state.blood) : /Tip|Çapraz/.test(state.blood)), 'Kan ürünü kararı uygun.', wantBlood ? 'Kan kaybı beklenmeyen vakada kan hazırlığı gerekmez.' : 'Bu vakada kan kaybı riski var; en az tip tayini/tarama yapılmalı.');
  const posWord = (patient.position || '').split(/[\s/,]/)[0].toLowerCase();
  add(2, state.position && state.position.toLowerCase().includes(posWord.slice(0, 5)), 'Pozisyon uygun.', `Pozisyon vakayla uyumsuz; beklenen: ${patient.position}.`);
  const fr = Number(state.fluidRate);
  let frOk = false, frHint;
  if (fr > 0) {
    if (w <= 30) { const m = w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20); frOk = fr >= m * 0.7 && fr <= m * 2.5; frHint = `${Math.round(m * 0.7)}–${Math.round(m * 2.5)} mL/sa (4-2-1 kuralı: ${Math.round(m)} mL/sa)`; }
    else if (w > 100) { frOk = fr >= 250 && fr <= 1000; frHint = '250–1000 mL/sa'; }
    else { frOk = fr >= 2 * w && fr <= 10 * w; frHint = `${Math.round(2 * w)}–${Math.round(10 * w)} mL/sa (2–10 mL/kg/sa)`; }
  }
  add(3, frOk, 'Sıvı hızı makul aralıkta.', `Sıvı hızı makul aralığın dışında; bu hasta için yaklaşık ${frHint || 'hız girilmeli'}.`);

  // ---- ilaç kapsamı (20)
  const cov = [];
  const need = (pts, ok, okMsg, badMsg) => cov.push({ pts, ok, text: ok ? okMsg : badMsg });
  if (isTube || isLma) {
    need(4, entered.some((m) => ROLE.induction.includes(m.drug) && m.phase === 'İndüksiyon'), 'İndüksiyon ajanı seçildi.', 'İndüksiyon ajanı (propofol, etomidat, ketamin veya sevofluran) indüksiyon aşamasında kaydedilmedi.');
    need(4, entered.some((m) => ROLE.maintenance.includes(m.drug) && m.phase === 'İdame'), 'İdame ajanı kaydedildi.', 'İdame için volatil ajan veya TIVA kaydedilmedi.');
    need(4, has(ROLE.analgesia), 'Analjezi planı var.', 'Analjezi (opioid, rejyonal veya parasetamol) kaydedilmedi.');
  }
  if (isTube) {
    need(3, has(ROLE.nmb), 'Entübasyon için kas gevşetici verildi.', 'ETT için kas gevşetici (rokuronyum/süksinilkolin) kaydedilmedi.');
    const nonSux = used.has('Rokuronyum (Esmeron)');
    need(3, !nonSux || has(ROLE.reversal), 'Blok antagonizması planlandı.', 'Rokuronyum kullanıldı ama blok geri çevirme (sugammadeks/neostigmin) kaydedilmedi.');
  }
  if (isSpinal) {
    need(8, has(['Bupivakain']), 'Spinal/rejyonal için lokal anestezik kaydedildi.', 'Spinal/rejyonal vakada lokal anestezik (bupivakain) kaydedilmedi.');
    need(6, has(ROLE.sedation) || has(ROLE.analgesia), 'Sedasyon/analjezi desteği var.', 'Sedasyon veya postop analjezi planı yok.');
  }
  if (isSed) {
    need(10, has(ROLE.sedation), 'Hafif sedasyon/lokal destek seçildi.', 'Sedasyon veya lokal anestezik kaydedilmedi.');
  }
  const ponvRisk = /Kadın/.test(patient.sex) && age < 50 || /laparoskop|tiroid|sleeve|tonsil|sezaryen/i.test(patient.operation);
  if (ponvRisk) need(2, has(ROLE.ponv), 'PONV profilaksisi verildi.', 'Bu vakada bulantı-kusma riski yüksek; ondansetron/deksametazon düşünülmeli.');
  if (/sezaryen|sleeve|bariatrik|gastrik|obezite/i.test(`${patient.operation} ${patient.title || ''}`) || /Obezite|reflü|hiatal/i.test(patient.history || '')) need(2, has(['Pantoprazol (mide koruyucu)']), 'Aspirasyon riski için mide koruyucu verildi.', 'Aspirasyon riski yüksek vakada mide koruyucu (pantoprazol) uyandırmada/profilakside düşünülmeli.');
  const covMax = cov.reduce((a, c) => a + c.pts, 0) || 1;
  const coverage = (cov.filter((c) => c.ok).reduce((a, c) => a + c.pts, 0) / covMax) * 20;

  // ---- doz doğruluğu (20)
  const rows = medications.filter((m) => m.drug).map((m) => ({ m, ev: evaluateDose(m, patient), applied: Boolean(m.confirmed) }));
  const graded = rows.filter((r) => r.applied && r.ev.points !== null);
  const dose = graded.length ? (graded.reduce((a, r) => a + r.ev.points, 0) / graded.length) * 20 : 0;

  // ---- güvenlik (10)
  let safety = entered.length ? 10 : 0;
  const safe = [];
  const flag = (cost, text) => { if (entered.length) { safety = Math.max(0, safety - cost); safe.push(text); } };
  if (used.has('Süksinilkolin') && HIST_RISK.test(`${patient.history} ${patient.story}`)) flag(4, 'Süksinilkolin bu hastanın öyküsünde (böbrek/nöromüsküler risk) hiperkalemi riski nedeniyle sakıncalı olabilir; rokuronyum tercih edilir.');
  if (used.has('Neostigmin') && !has(['Atropin', 'Glikopirolat'])) flag(3, 'Neostigmin tek başına bradikardi yapar; atropin veya glikopirolat ile birlikte verilmeli.');
  if (used.has('Sugammadeks') && !used.has('Rokuronyum (Esmeron)')) flag(3, 'Sugammadeks yalnızca rokuronyum/vekuronyum bloğunu geri çevirir; kullanılan gevşetici buna uymuyor.');
  if ((used.has('Sugammadeks') || used.has('Neostigmin')) && !has(ROLE.nmb)) flag(2, 'Kas gevşetici verilmediği halde antagonist kaydedildi; gereksiz.');
  if ((isSpinal || isSed) && has(ROLE.nmb)) flag(4, 'Spinal/sedasyon vakasında kas gevşetici gerekmez.');
  if (used.has('Ketamin') && /ASA\s*4/.test(patient.asa) && /koroner|kardiyak/i.test(patient.history)) flag(1, 'İskemik kalp hastasında ketamin taşikardi/iskemi riski taşır; dikkatli titre edilmeli.');
  if (has(ROLE.nmb) && !/^Evet/.test(state.neuromuscularMonitoring || '')) flag(3, 'Kas gevşetici kullanıldı ama TOF ile nöromüsküler izlem planlanmadı.');
  if (/ASA\s*4/.test(patient.asa) && state.postopDestination && !/Yoğun/.test(state.postopDestination)) flag(2, 'ASA 4 hastada yoğun bakım/ileri izlem düşünülmeli.');
  rows.forEach(({ ev, applied }) => { if (applied && ev.status === 'toxic') flag(3, ev.text); });
  const seen = new Set();
  safetyIssues.forEach((issue) => { if (seen.has(issue.code)) return; seen.add(issue.code); flag(issue.level === 'contra' ? 6 : 1, `${issue.drug}: ${issue.text}${issue.teach ? ` ${issue.teach}` : ''}`); });

  const lethalRows = rows.filter(({ m, ev, applied }) => applied && (ev.ratio || 0) >= 6 && CLASS[m.drug] && !['fluid', 'vago', 'beta'].includes(CLASS[m.drug]));
  if (lethalRows.length) { safety = 0; lethalRows.forEach(({ ev }) => safe.unshift(`ÖLÜMCÜL DOZ HATASI → ${ev.text} Gerçekte bu doz dolaşım/solunum arrestine yol açar; puan en çok %30 ile sınırlandı.`)); }
  const base = workflow + plan + coverage + dose + safety;
  const evScores = events.map((e) => (e.success ? Math.max(0.3, 1 - e.penalty - (e.expert ? 0.15 : 0) - (e.seconds > 120 ? 0.1 : 0)) : 0.2));
  const evAvg = evScores.length ? evScores.reduce((a, b) => a + b, 0) / evScores.length : 0;
  const hasEv = events.length > 0;
  const f = hasEv ? 0.85 : 1;
  let total = Math.max(0, Math.min(100, Math.round(base * f + (hasEv ? 15 * evAvg : 0))));
  if (lethalRows.length) total = Math.min(total, 30);
  const parts = [
    { key: 'workflow', label: 'İş akışı', value: Math.round(workflow * f), max: hasEv ? 25 : 30 },
    { key: 'plan', label: 'Plan doğruluğu', value: Math.round(plan * f), max: hasEv ? 17 : 20 },
    { key: 'coverage', label: 'İlaç kapsamı', value: Math.round(coverage * f), max: hasEv ? 17 : 20 },
    { key: 'dose', label: 'Doz doğruluğu', value: Math.round(dose * f), max: hasEv ? 17 : 20 },
    { key: 'safety', label: 'Güvenlik', value: Math.round(safety * f), max: hasEv ? 9 : 10 }
  ];
  parts.forEach((x) => { x.value = Math.min(x.value, x.max); });
  if (hasEv) parts.push({ key: 'events', label: 'Olay yönetimi', value: Math.round(15 * evAvg), max: 15 });
  const eventNotes = events.map((e, i) => ({
    ok: e.success ? (evScores[i] >= 0.8 ? true : 'half') : false,
    text: e.success
      ? `${e.title}: ${e.seconds} sn’de yönetildi${e.expert ? ' (uzman görüşü alındı)' : ''}${e.penalty > 0.05 ? '; gereksiz/uygunsuz müdahaleler puan kırdı' : ''}.`
      : `${e.title}: süre içinde yönetilemedi, ekip desteğiyle stabilize edildi.`
  }));
  return { total, notes, parts, planNotes, coverageNotes: cov, rows, safetyNotes: safe, eventNotes };
}
