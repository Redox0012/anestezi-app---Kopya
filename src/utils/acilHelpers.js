import { EXTRA_EFFECTS, BIS_PATCH } from '../DrugEffects.js';
import { CLINICAL_SCENARIOS } from '../data/acilScenarios.js';
import { convert } from '../DrugKnowledge.js';
import { isMale } from './clinicalText.js';

export const normalizeClinicalText = (text) => text
  .toLocaleLowerCase('tr-TR')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/ı/g, 'i')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

export const containsClinicalPhrase = (text, phrase) => {
  const normalizedText = normalizeClinicalText(text);
  const normalizedPhrase = normalizeClinicalText(phrase);
  return normalizedPhrase.length > 0 && ` ${normalizedText} `.includes(` ${normalizedPhrase} `);
};

export const DANGEROUS_ACTION_PATTERNS = [
  'şok ver',
  'defibrilasyon yap',
  'iğne dekompresyonu yap',
  'torakostomi yap',
  'göğüs tüpü tak',
  'entübasyon yap',
  'ilaçları karıştır',
  'çift doz',
  'fazla doz',
  'yüksek doz',
  'yanlış doz'
].map(normalizeClinicalText);

// Offline, rule-based pharmacology layer for educational feedback only.
// Effects are deliberately simplified and are NOT clinical dose recommendations.
export const SIMULATED_DRUG_EFFECTS = {
  propofol: { bpSys: -18, bpDia: -10, hr: -5, spo2: -2, etco2: 5, note: 'Sedasyon/hipnoz derinliği artarken hipotansiyon ve ventilasyon baskılanması eğilimi simüle edildi.' },
  etomidate: { bpSys: -3, bpDia: -2, hr: 0, note: 'Bu eğitim modelinde görece sınırlı hemodinamik değişim gösterildi.' },
  ketamine: { bpSys: 10, bpDia: 6, hr: 8, note: 'Sempatik uyarı yönünde nabız ve basınç eğilimi simüle edildi; yanıt hastaya göre değişebilir.' },
  thiopental: { bpSys: -12, bpDia: -7, hr: 2, spo2: -2, etco2: 4, note: 'Hipnotik etkiyle dolaşım ve solunum baskılanması eğilimi simüle edildi.' },
  atropine: { hr: 18, note: 'Antimuskarinik etki yönünde kalp hızı artışı simüle edildi.' },
  adrenaline: { bpSys: 16, bpDia: 10, hr: 12, spo2: 2, ppeak: -2, note: 'Adrenerjik etki yönünde dolaşım desteği eğilimi simüle edildi.' },
  ephedrine: { bpSys: 12, bpDia: 7, hr: 8, note: 'Sempatomimetik etki yönünde kalp hızı ve basınç artışı simüle edildi.' },
  phenylephrine: { bpSys: 17, bpDia: 10, hr: -6, note: 'Vazokonstriktör etki yönünde basınç artışı ve refleks nabız yavaşlaması simüle edildi.' },
  esmolol: { hr: -12, bpSys: -5, note: 'Beta-1 blokajı yönünde nabız ve basınç azalması simüle edildi.' },
  fentanyl: { hr: -5, spo2: -3, etco2: 6, note: 'Opioid etkisine bağlı solunum baskılanması/EtCO₂ yükselme eğilimi simüle edildi.' },
  remifentanil: { hr: -6, bpSys: -5, spo2: -3, etco2: 7, note: 'Kısa etkili opioidin solunum ve hemodinami üzerindeki olası etkileri simüle edildi.' },
  morphine: { hr: -4, spo2: -3, etco2: 5, note: 'Opioid etkisine bağlı solunum baskılanması eğilimi simüle edildi.' },
  midazolam: { spo2: -2, etco2: 4, note: 'Sedatif etkiyle ventilasyon baskılanması eğilimi simüle edildi.' },
  dexmedetomidine: { hr: -10, bpSys: -7, note: 'Alfa-2 agonist etki yönünde bradikardi/hipotansiyon eğilimi simüle edildi.' },
  fluid_ringer: { bpSys: 4, bpDia: 2, note: 'Sıvı verilmesine bağlı sınırlı dolaşım desteği eğilimi simüle edildi.' },
  fluid_sf: { bpSys: 4, bpDia: 2, note: 'Sıvı verilmesine bağlı sınırlı dolaşım desteği eğilimi simüle edildi.' }
};
Object.entries(BIS_PATCH).forEach(([id, bis]) => { if (SIMULATED_DRUG_EFFECTS[id]) SIMULATED_DRUG_EFFECTS[id].bis = bis; });
Object.entries(EXTRA_EFFECTS).forEach(([id, eff]) => { SIMULATED_DRUG_EFFECTS[id] = SIMULATED_DRUG_EFFECTS[id] || eff; });


export const DRUG_SCENARIO_MAP = (() => {
  const map = {};
  CLINICAL_SCENARIOS.forEach((s) => s.requiredActions.forEach((a) => {
    const ids = [...(a.drugId ? [a.drugId] : []), ...(Array.isArray(a.drugIds) ? a.drugIds : [])];
    ids.forEach((id) => { (map[id] ||= new Set()).add(s.title); });
  }));
  return map;
})();

export const matchesVentCheck = (ventCheck, ventSettings) => {
  if (!ventCheck || !ventSettings) return false;
  const actual = Number(ventSettings[ventCheck.field]);
  const target = Number(ventCheck.value);
  if (!Number.isFinite(actual) || !Number.isFinite(target)) return false;
  switch (ventCheck.op) {
    case '>=': return actual >= target;
    case '<=': return actual <= target;
    case '>': return actual > target;
    case '<': return actual < target;
    case '==': return actual === target;
    default: return false;
  }
};

export const categoryIcon = (c = '') => (/İnhalasyon/.test(c) ? '🫁' : /İndüksiyon|Hipnotik/.test(c) ? '💉' : /Opioid/.test(c) ? '💊' : /Non-opioid/.test(c) ? '🩹' : /Kas Gevşetici/.test(c) ? '💪' : /Antidot|Antagonist|Antikoag/.test(c) ? '🛡️' : /Lokal/.test(c) ? '🧊' : /Vazoaktif|Kardiyo/.test(c) ? '❤️' : /Antiaritmik/.test(c) ? '⚡' : /Sıvı/.test(c) ? '💧' : /Elektrolit/.test(c) ? '🧂' : /Obstetrik/.test(c) ? '🤰' : /Bronko/.test(c) ? '🌬️' : /Diüretik/.test(c) ? '🚰' : /Kortiko/.test(c) ? '🧪' : /Antiemetik/.test(c) ? '🤢' : /Sedatif|Anksiyolitik/.test(c) ? '😴' : '💊');

// Arrest sırasında ACLS sabit dozları (kg'a göre değil): adrenalin 1 mg, amiodaron 300 mg, CaCl₂ 1 g, bikarbonat 50 mEq
export const ARREST_REFERENCE_DOSE = { adrenaline: 1, amiodarone: 300, lidocaine: 100, calcium_chloride: 1000, calcium_gluconate: 3000, sodium_bicarbonate: 50 };
export const ARREST_DRUG_IDS = new Set(['adrenaline', 'amiodarone', 'lidocaine', 'vasopressin', 'calcium_chloride', 'calcium_gluconate', 'sodium_bicarbonate', 'lipid_emulsion', 'noradrenaline', 'magnesium_sulfate', 'atropine', 'dextrose', 'regular_insulin', 'fluid_ringer', 'fluid_sf', 'plasmalyte', 'albumin']);

export const doseSimulationBand = (drug, dose, unit, weight, { arrest = false } = {}) => {
  if (arrest && drug && ARREST_REFERENCE_DOSE[drug.id] && weight && dose > 0) {
    const conv = unit === drug.defaultUnit ? dose : convert(dose, unit, drug.defaultUnit, weight);
    if (Number.isFinite(conv) && conv > 0) {
      const ratio = conv / ARREST_REFERENCE_DOSE[drug.id];
      return { ratio, band: ratio < 0.5 ? 'low' : ratio > 1.5 ? 'high' : 'reference', convertedDose: conv };
    }
  }
  if (!drug || !Number.isFinite(drug.recPerKg) || drug.recPerKg <= 0 || !weight || dose <= 0) return null;
  const converted = unit === drug.defaultUnit ? dose : convert(dose, unit, drug.defaultUnit, weight);
  if (!Number.isFinite(converted) || converted <= 0) return null;
  const reference = drug.recPerKg * weight;
  const ratio = converted / reference;
  return { ratio, band: ratio < 0.5 ? 'low' : ratio > 1.5 ? 'high' : 'reference', convertedDose: converted };
};

export const buildOfflineDebrief = ({ scenario, completed, missing, actions, riskPenalty, elapsed }) => {
  const lines = [];
  lines.push(completed.length
    ? `${completed.length} zorunlu senaryo adımını tamamladın. Önceliklendirme ve işlem sırasını vaka akışıyla karşılaştır.`
    : 'Henüz senaryonun zorunlu adımlarından hiçbiri eşleşmedi; önce vaka bulgularını ve hedefleri tekrar gözden geçir.');
  if (missing.length) lines.push(`Gözden geçirmen gerekenler: ${missing.map((item) => item.label).join('; ')}.`);
  const risky = actions.filter((item) => item.riskPenalty > 0);
  if (risky.length) lines.push(`Riskli/eşleşmeyen giriş: ${risky.map((item) => item.label).join('; ')}. İlaç adı, birim, senaryo bağlamı ve kayıtlı alerjileri yeniden kontrol et.`);
  const drugActions = actions.filter((item) => item.kind === 'drug');
  if (drugActions.length) lines.push(`${drugActions.length} ilaç kaydı uygulandı. Fizyolojik etkiler motor ve eğitim katsayılarıyla gerçek zamanlı hesaplandı.`);
  if (riskPenalty === 0) lines.push('Simülasyon içinde risk kesintisi oluşturan giriş kaydedilmedi.');
  lines.push(`Vaka süresi ${Math.floor(elapsed / 60)} dk ${elapsed % 60} sn. ${scenario.title} için eksik adımları ve hasta yanıtlarını vaka sonu raporuyla birlikte tekrar çalış.`);
  return lines;
};

export const createSimulatedBloodGas = (clinicalContext, scenario, currentVitals, transfusedRbcUnits, engineHb = null, engineLabs = null) => {
  const initialVitals = scenario.initialVitals;
  const getBaseline = (label, fallback) => {
    const item = clinicalContext.bloodGas.find((result) => result.label === label);
    const value = Number.parseFloat(item?.value);
    return Number.isFinite(value) ? value : fallback;
  };
  const initialPaCO2 = getBaseline('PaCO₂', currentVitals.etco2);
  const initialLactate = getBaseline('Laktat', 1);
  const paCO2 = Math.max(10, Math.min(120, initialPaCO2 + (currentVitals.etco2 - initialVitals.etco2) * 0.7));
  const lactate = Math.max(0.5, Math.min(20, initialLactate
    - (currentVitals.bpSys - initialVitals.bpSys) / 30
    - (currentVitals.spo2 - initialVitals.spo2) / 40));
  const pH = Math.max(6.8, Math.min(7.8,
    getBaseline('pH', 7.4)
    + (initialPaCO2 - paCO2) * 0.002
    + (initialLactate - lactate) * 0.012));
  const bicarbonate = Math.max(5, Math.min(50,
    getBaseline('HCO₃⁻', 24) + (initialLactate - lactate) * 0.5));
  const paO2 = Math.max(25, Math.min(500,
    getBaseline('PaO₂', 90) + (currentVitals.spo2 - initialVitals.spo2) * 2.2));

  const rows = clinicalContext.bloodGas.map((item) => {
    let value = item.value;
    if (item.label === 'pH') value = pH.toFixed(2);
    else if (item.label === 'PaCO₂') value = Math.round(paCO2).toString();
    else if (item.label === 'PaO₂') value = Math.round(paO2).toString();
    else if (item.label === 'HCO₃⁻') value = bicarbonate.toFixed(1);
    else if (item.label === 'Laktat') value = lactate.toFixed(1);
    else if (item.label === 'K⁺') {
      const baseK = Number.parseFloat(item.value);
      // Motor varsa K⁺ doğrudan hasta fizyolojisinden (ilaç/asidoz/insülin bedeli dahil) gelir
      const kShift = engineLabs ? engineLabs.K - engineLabs.K0 : (pH - getBaseline('pH', 7.4)) * -2.2;
      if (Number.isFinite(baseK)) value = Math.max(2.0, Math.min(9.5, baseK + kShift)).toFixed(1);
    }
    else if (item.label === 'Hb') {
      value = Number.isFinite(engineHb) && engineHb > 0
        ? engineHb.toFixed(1)
        : (getBaseline('Hb', 12) + transfusedRbcUnits).toFixed(1);
    }
    return { ...item, value };
  });
  if (engineLabs && Number.isFinite(engineLabs.glucose) && !rows.some((r) => r.label === 'Glukoz')) {
    rows.push({ label: 'Glukoz', value: Math.round(engineLabs.glucose).toString(), unit: 'mg/dL' });
  }
  return rows;
};

export const createAcuteVentSettings = (patient, scenario = null) => {
  const ageValue = Number.parseFloat(patient.age) || 35;
  const age = /ay/i.test(patient.age) ? ageValue / 12 : /hafta|gün/i.test(patient.age) ? ageValue / 52 : ageValue;
  const rate = age < 1 ? 32 : age < 5 ? 24 : age < 12 ? 18 : 14;
  const male = isMale(patient.sex);
  const predictedWeight = age < 12 ? patient.weight : Math.max(40, (male ? 50 : 45.5) + 0.91 * (patient.height - 152.4));
  const path = scenario?.pathology || {};
  const iv = scenario?.initialVitals || {};
  let sevo = 0;
  if (Number.isFinite(path.sevoDial)) sevo = path.sevoDial;
  else if (Number.isFinite(iv.bis) && iv.bis < 55) sevo = 2.0;
  else if (Number.isFinite(iv.bis) && iv.bis < 75 && path.kind !== 'opioid_apnea' && path.kind !== 'residual_nmb') sevo = 1.1;
  return { mode: 'VCV', rate, vt: Math.round(predictedWeight * 7), inspiratoryPressure: 15, peep: 5, fio2: 50, ie: 2, fgf: 3, sevo };
};

