// Tekniker Modu simülasyon köprüsü: hasta kurulumu, havayolu/ventilatör eşlemesi, ilaç uygulama ve cerrahi uyaranlar.
import {
  assessDrug, createPhysio, drainEvents, giveDrug, medicationInput, noteArrestDrug, parseTags,
  setInputs, setVolatile, step as stepPhysio, triggerMH, triggerReaction, ventilatorInputs,
} from '../../engines/physio/index.js';
import { administer } from '../../useIdamePhysio.js';

/** Uçucu ajan dengelenmesi için eğitimsel hızlandırma (1 = gerçek zaman). */
export const VOLATILE_ACCEL = 4;
export const SLOW_INDUCTION_DRUGS = new Set(['propofol', 'thiopental', 'etomidate', 'midazolam', 'fentanyl', 'remifentanil', 'alfentanil', 'ketamine']);

export const AIRWAYS = {
  none: { label: 'Havayolu yok', short: 'Yok', device: 'none' },
  mask: { label: 'Yüz maskesi (spontan)', short: 'Maske', device: 'none' },
  bvm: { label: 'Maske + balon ventilasyonu', short: 'Balon-Maske', device: 'LMA' },
  lma: { label: 'Laringeal maske (LMA)', short: 'LMA', device: 'LMA' },
  ett: { label: 'Endotrakeal tüp (ETT)', short: 'ETT', device: 'ETT' },
};
export const hasCapno = (airway) => airway === 'ett' || airway === 'lma' || airway === 'bvm';
export const isSecured = (airway) => airway === 'ett' || airway === 'lma';

export function initSim(caseData) {
  const pt = caseData.patient;
  const iv = caseData.initialVitals;
  const tags = parseTags({ allergy: pt.allergy, history: pt.history, medications: pt.medications, family: pt.family });
  const sim = createPhysio({ ...pt, age: parseInt(pt.age, 10) || 45, sex: /kad/i.test(pt.sex) ? 'F' : 'M', tags }, { hr: iv.hr, sbp: iv.bpSys, dbp: iv.bpDia, temp: iv.temp });
  setInputs(sim, { ...ventilatorInputs(caseData.initialVent, 'none'), refPeep: caseData.initialVent.peep, volatileAccel: VOLATILE_ACCEL });
  setVolatile(sim, 'sevoflurane', 0);
  sim.extra = { tags, safety: [], pending: [], given: new Set() };
  stepPhysio(sim, 30);
  drainEvents(sim);
  return sim;
}

/** Havayolu + ventilatör ayarlarını motor girdisine çevirir. */
export function buildVentInputs(vent, airway, { preox = false, tube = 'normal' } = {}) {
  let device = AIRWAYS[airway]?.device || 'none';
  if (airway === 'ett' && tube === 'esophageal') device = 'none'; // tüp yemek borusunda: ventilasyon yok
  if (airway === 'bvm') {
    const base = ventilatorInputs({ ...vent, mode: 'VCV', rate: 10, vt: Math.min(Number(vent.vt) || 450, 500), peep: 0, fio2: 100 }, 'LMA');
    return { ...base, fio2: Math.max(base.fio2, Number(vent.fio2) / 100 || 0.5) };
  }
  const base = ventilatorInputs(vent, device);
  if (device === 'none') return { ...base, fio2: airway === 'mask' && preox ? 1 : 0.35 };
  return { ...base, extraShunt: airway === 'ett' && tube === 'right_mainstem' ? 0.2 : 0 };
}

/** Cerrahi aşamasına göre motor uyaranı. */
export function surgicalStimulus(phaseId) {
  return { prep: 'none', incision: 'incision', exploration: 'surgery', hemostasis: 'surgery', closure: 'closure' }[phaseId] || 'none';
}

const pushIssues = (sim, row, issues) => {
  issues.forEach((issue) => {
    sim.extra.safety.push({ drug: row.drug, level: issue.level, code: issue.code, text: issue.text, teach: issue.teach, reacted: Boolean(issue.reaction), at: sim.t });
    if (issue.reaction) sim.extra.pending.push({ at: sim.t + issue.reaction.delaySec, reaction: issue.reaction });
  });
};

/**
 * Bolus uygular. Birim dönüşümü (mg, mcg, g, mg/kg, mcg/kg, mL, mEq, IU) medicationInput ile yapılır;
 * asit-baz, potasyum, glukoz, lipid, sıvı yolları useIdamePhysio.administer içindedir.
 */
export function applyBolus(sim, drug, dose, unit) {
  const row = { drug: drug.name, dose, unit };
  if (drug.id === 'lipid_emulsion') {
    const ml = unit === 'mL/kg' ? dose * sim.p.wt : dose;
    giveDrug(sim, 'lipid_emulsion', ml * 200, { sec: 45 });
    return { ok: true, issues: [], mg: ml * 200, kind: 'bolus' };
  }
  const input = medicationInput(row, sim.p.wt);
  const issues = assessDrug(sim.extra.tags, drug.name, { age: sim.p.age });
  if (input.valid && input.kind === 'bolus' && SLOW_INDUCTION_DRUGS.has(input.key)) {
    // İndüksiyon ajanları yaklaşık 16 sn'de verilir: pupilla ve BIS aşamalı izlenebilir
    noteArrestDrug(sim, input.key, input.value);
    giveDrug(sim, input.key, input.value, { sec: 16 });
  } else if (!administer(sim, row, {})) {
    return { ok: false, reason: input.reason || 'Bu ilaç uygulanamadı.' };
  }
  pushIssues(sim, row, issues);
  return { ok: true, issues, mg: input.value, kind: input.kind };
}

/** Gecikmeli reaksiyonları (anafilaksi, MH, hiperkalemi…) zamanı gelince tetikler. */
export function processPending(sim) {
  const ex = sim.extra;
  if (!ex?.pending.length) return;
  ex.pending = ex.pending.filter((p) => {
    if (sim.t < p.at) return true;
    if (p.reaction.kind === 'mh') triggerMH(sim, p.reaction.severity);
    else triggerReaction(sim, p.reaction.kind, p.reaction.severity);
    return false;
  });
}

/** Aktif infüzyonları motora tek tek senkronize eder (aynı ilaç birden çok pompada toplanır). */
export function syncInfusions(sim, pumps, catalog, weight) {
  const totals = {};
  catalog.forEach((d) => { totals[d.id] = 0; });
  pumps.forEach((p) => {
    if (p.running && p.volLeft > 0 && p.rate > 0) totals[p.drugId] += catalog.find((d) => d.id === p.drugId).toMgPerMin(p.rate, weight);
  });
  Object.entries(totals).forEach(([id, mgMin]) => {
    if (mgMin > 0 || sim.drugs?.[id]?.inf > 0) giveDrug(sim, id, 0, { infusion: true, rateMgPerMin: mgMin });
  });
}
