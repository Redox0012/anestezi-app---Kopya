import { doseResponse, effectSiteExposure, getPharmacologyProfile, interactionFactor, patientSensitivity } from './exposure.js';
import { deriveAnestheticPharmacodynamics } from './teachingResponse.js';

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
export const TEACHING_DRUG_CLASSES = { Propofol: 'dep', Etomidat: 'dep', Ketamin: 'ket', Fentanil: 'dep', Remifentanil: 'dep', Morfin: 'dep', Petidin: 'dep', Midazolam: 'dep', Deksmedetomidin: 'dep', Sevofluran: 'dep', Desfluran: 'dep',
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
export function teachingDrugVitalShift(medications, patient, stepIndex, now, { evaluateDose, phaseStep, ageYears }) {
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
    const c = crashAt(TEACHING_DRUG_CLASSES[m.drug], r);
    const blend = Math.max(0, Math.min(1, (r - 1.5) / 5.5)) ** 2 * envelope;
    out.mulHr *= 1 + (c[0] - 1) * blend; out.mulSys *= 1 + (c[1] - 1) * blend; out.mulDia *= 1 + (c[2] - 1) * blend; out.spo2 += c[3] * blend;
    if (r > out.worst) { out.worst = r; out.culprit = `${m.drug} (${ev.text.split('—')[0].trim()})`; }
    if (r >= 7 && envelope > 0.7 && TEACHING_DRUG_CLASSES[m.drug] && !['fluid', 'vago', 'beta'].includes(TEACHING_DRUG_CLASSES[m.drug])) out.lethal = true;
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

