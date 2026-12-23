// Eğitim amaçlı ilaç profilleri ve göreli maruziyet yardımcıları.
const PROFILES = {
  propofol: { group: 'hypnotic', onsetSec: 35, halfLifeSec: 120, durationSec: 900 },
  Propofol: { group: 'hypnotic', onsetSec: 35, halfLifeSec: 120, durationSec: 900 },
  etomidate: { group: 'hypnotic', onsetSec: 30, halfLifeSec: 140, durationSec: 900 },
  thiopental: { group: 'hypnotic', onsetSec: 30, halfLifeSec: 180, durationSec: 1200 },
  fentanyl: { group: 'opioid', onsetSec: 180, halfLifeSec: 900, durationSec: 3600 },
  Fentanil: { group: 'opioid', onsetSec: 180, halfLifeSec: 900, durationSec: 3600 },
  remifentanil: { group: 'opioid', onsetSec: 60, halfLifeSec: 90, durationSec: 900 },
  Remifentanil: { group: 'opioid', onsetSec: 60, halfLifeSec: 90, durationSec: 900 },
  midazolam: { group: 'sedative', onsetSec: 120, halfLifeSec: 1200, durationSec: 7200 },
  Midazolam: { group: 'sedative', onsetSec: 120, halfLifeSec: 1200, durationSec: 7200 },
  dexmedetomidine: { group: 'sedative', onsetSec: 600, halfLifeSec: 2400, durationSec: 14400 },
  Deksmedetomidin: { group: 'sedative', onsetSec: 600, halfLifeSec: 2400, durationSec: 14400 },
  rocuronium: { group: 'neuromuscular', onsetSec: 45, halfLifeSec: 300, durationSec: 900 },
  vecuronium: { group: 'neuromuscular', onsetSec: 55, halfLifeSec: 360, durationSec: 1080 },
  atracurium: { group: 'neuromuscular', onsetSec: 55, halfLifeSec: 210, durationSec: 720 },
  'Rokuronyum (Esmeron)': { group: 'neuromuscular', onsetSec: 45, halfLifeSec: 300, durationSec: 900 },
  succinylcholine: { group: 'neuromuscular', onsetSec: 20, halfLifeSec: 70, durationSec: 240 },
  Süksinilkolin: { group: 'neuromuscular', onsetSec: 20, halfLifeSec: 70, durationSec: 240 },
  Sugammadeks: { group: 'reversal', onsetSec: 25, halfLifeSec: 180, durationSec: 600 },
  sugammadex: { group: 'reversal', onsetSec: 25, halfLifeSec: 180, durationSec: 600 },
  Neostigmin: { group: 'reversal', onsetSec: 70, halfLifeSec: 180, durationSec: 600 },
  neostigmine: { group: 'reversal', onsetSec: 70, halfLifeSec: 180, durationSec: 600 },
  ketamine: { group: 'dissociative', onsetSec: 10, halfLifeSec: 100, durationSec: 360 },
  Ketamin: { group: 'dissociative', onsetSec: 10, halfLifeSec: 100, durationSec: 360 },
  Sevofluran: { group: 'volatile', onsetSec: 40, halfLifeSec: 130, durationSec: 600 },
  Desfluran: { group: 'volatile', onsetSec: 25, halfLifeSec: 90, durationSec: 480 },
  sevoflurane: { group: 'volatile', onsetSec: 40, halfLifeSec: 130, durationSec: 600 },
  desflurane: { group: 'volatile', onsetSec: 25, halfLifeSec: 90, durationSec: 480 },
  nitrous_oxide: { group: 'volatile', onsetSec: 25, halfLifeSec: 45, durationSec: 240 },
  Etomidat: { group: 'hypnotic', onsetSec: 30, halfLifeSec: 140, durationSec: 900 },
  Morfin: { group: 'opioid', onsetSec: 240, halfLifeSec: 1800, durationSec: 7200 },
  morphine: { group: 'opioid', onsetSec: 240, halfLifeSec: 1800, durationSec: 7200 },
  meperidine: { group: 'opioid', onsetSec: 180, halfLifeSec: 900, durationSec: 3600 },
  pethidine: { group: 'opioid', onsetSec: 180, halfLifeSec: 900, durationSec: 3600 },
  Petidin: { group: 'opioid', onsetSec: 180, halfLifeSec: 900, durationSec: 3600 },
  Atropin: { group: 'other', onsetSec: 30, halfLifeSec: 240, durationSec: 720 },
  Efedrin: { group: 'other', onsetSec: 20, halfLifeSec: 120, durationSec: 360 },
  Fenilefrin: { group: 'other', onsetSec: 15, halfLifeSec: 90, durationSec: 240 },
  Glikopirolat: { group: 'other', onsetSec: 45, halfLifeSec: 300, durationSec: 900 },
  Nalokson: { group: 'reversal', onsetSec: 15, halfLifeSec: 45, durationSec: 180 },
  naloxone: { group: 'reversal', onsetSec: 15, halfLifeSec: 45, durationSec: 180 },
  Flumazenil: { group: 'reversal', onsetSec: 20, halfLifeSec: 60, durationSec: 240 },
  flumazenil: { group: 'reversal', onsetSec: 20, halfLifeSec: 60, durationSec: 240 },
  default: { group: 'other', onsetSec: 25, halfLifeSec: 150, durationSec: 480 }
};

export const getPharmacologyProfile = (drugId) => PROFILES[drugId] || PROFILES.default;

// Relative multi-compartment plasma washout plus an effect-site equilibration
// lag. This is a teaching PK shape, not a bedside concentration estimator.
const PK_SHAPES = {
  propofol: { weights: [0.5, 0.34, 0.16], halfLives: [45, 360, 14400] },
  Propofol: { weights: [0.5, 0.34, 0.16], halfLives: [45, 360, 14400] },
  etomidate: { weights: [0.55, 0.3, 0.15], halfLives: [60, 420, 1800] },
  Etomidat: { weights: [0.55, 0.3, 0.15], halfLives: [60, 420, 1800] },
  thiopental: { weights: [0.5, 0.3, 0.2], halfLives: [75, 480, 3600] },
  ketamine: { weights: [0.45, 0.35, 0.2], halfLives: [60, 420, 2400] },
  Ketamin: { weights: [0.45, 0.35, 0.2], halfLives: [60, 420, 2400] },
  Fentanil: { weights: [0.3, 0.45, 0.25], halfLives: [180, 1800, 10800] },
  fentanyl: { weights: [0.3, 0.45, 0.25], halfLives: [180, 1800, 10800] },
  Remifentanil: { weights: [0.6, 0.3, 0.1], halfLives: [45, 180, 600] },
  remifentanil: { weights: [0.6, 0.3, 0.1], halfLives: [45, 180, 600] },
  morphine: { weights: [0.25, 0.45, 0.3], halfLives: [300, 2400, 10800] },
  Morfin: { weights: [0.25, 0.45, 0.3], halfLives: [300, 2400, 10800] },
  pethidine: { weights: [0.3, 0.45, 0.25], halfLives: [240, 1800, 9000] },
  Petidin: { weights: [0.3, 0.45, 0.25], halfLives: [240, 1800, 9000] },
  Midazolam: { weights: [0.25, 0.45, 0.3], halfLives: [240, 2400, 14400] },
  midazolam: { weights: [0.25, 0.45, 0.3], halfLives: [240, 2400, 14400] },
  Deksmedetomidin: { weights: [0.2, 0.45, 0.35], halfLives: [300, 3600, 21600] },
  dexmedetomidine: { weights: [0.2, 0.45, 0.35], halfLives: [300, 3600, 21600] },
  Sevofluran: { weights: [0.65, 0.25, 0.1], halfLives: [90, 420, 1800] },
  Desfluran: { weights: [0.75, 0.18, 0.07], halfLives: [45, 240, 900] },
  sevoflurane: { weights: [0.65, 0.25, 0.1], halfLives: [90, 420, 1800] },
  desflurane: { weights: [0.75, 0.18, 0.07], halfLives: [45, 240, 900] },
  Süksinilkolin: { weights: [0.7, 0.23, 0.07], halfLives: [15, 55, 180] },
  succinylcholine: { weights: [0.7, 0.23, 0.07], halfLives: [15, 55, 180] },
  'Rokuronyum (Esmeron)': { weights: [0.35, 0.45, 0.2], halfLives: [180, 900, 3600] },
  rocuronium: { weights: [0.35, 0.45, 0.2], halfLives: [180, 900, 3600] },
  vecuronium: { weights: [0.35, 0.45, 0.2], halfLives: [180, 900, 3600] },
  atracurium: { weights: [0.45, 0.4, 0.15], halfLives: [120, 600, 1800] },
  neostigmine: { weights: [0.4, 0.45, 0.15], halfLives: [180, 900, 3600] },
  Neostigmin: { weights: [0.4, 0.45, 0.15], halfLives: [180, 900, 3600] },
  sugammadex: { weights: [0.5, 0.35, 0.15], halfLives: [180, 900, 7200] },
  Sugammadeks: { weights: [0.5, 0.35, 0.15], halfLives: [180, 900, 7200] },
  naloxone: { weights: [0.6, 0.3, 0.1], halfLives: [90, 420, 1800] },
  Nalokson: { weights: [0.6, 0.3, 0.1], halfLives: [90, 420, 1800] },
  flumazenil: { weights: [0.6, 0.3, 0.1], halfLives: [90, 360, 1500] },
  Flumazenil: { weights: [0.6, 0.3, 0.1], halfLives: [90, 360, 1500] },
  atropine: { weights: [0.4, 0.4, 0.2], halfLives: [150, 900, 3600] },
  Atropin: { weights: [0.4, 0.4, 0.2], halfLives: [150, 900, 3600] },
  Fenilefrin: { weights: [0.65, 0.28, 0.07], halfLives: [45, 180, 600] },
  Efedrin: { weights: [0.45, 0.4, 0.15], halfLives: [90, 420, 1800] }
};

// Smooth nonlinear dose-response avoids a minimum-effect floor and hard ceiling.
export function doseResponse(relativeExposure) {
  const x = Math.max(0, Number(relativeExposure) || 0);
  if (x === 0) return 0;
  const hill = (x ** 2) / ((0.55 ** 2) + (x ** 2));
  return Math.min(1.7, hill * (1 + Math.max(0, x - 1) * 0.28));
}

// Effect-site rise and offset. `durationSec` is only a cutoff for this training trace.
export function effectEnvelope(startedAt, now = Date.now(), profile = PROFILES.default) {
  if (!Number.isFinite(startedAt)) return 0;
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  if (elapsed >= profile.durationSec) return 0;
  const rise = 1 - Math.exp(-elapsed / Math.max(1, profile.onsetSec));
  const offsetTime = Math.max(0, elapsed - profile.onsetSec * 2);
  const decay = Math.exp((-Math.LN2 * offsetTime) / Math.max(1, profile.halfLifeSec));
  return Math.max(0, Math.min(1, rise * decay));
}

export function effectSiteExposure(startedAt, now = Date.now(), drugId = '') {
  if (!Number.isFinite(startedAt)) return 0;
  const profile = getPharmacologyProfile(drugId);
  const shape = PK_SHAPES[drugId] || { weights: [0.62, 0.28, 0.1], halfLives: [60, 360, 1800] };
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const plasma = shape.weights.reduce((sum, weight, index) => sum + weight * (2 ** (-elapsed / shape.halfLives[index])), 0);
  const peakPlasma = shape.weights.reduce((sum, weight, index) => sum + weight * (2 ** (-profile.onsetSec / shape.halfLives[index])), 0);
  const equilibration = 1 - Math.exp(-elapsed / Math.max(1, profile.onsetSec));
  return Math.max(0, Math.min(1, equilibration * plasma / peakPlasma));
}

export function interactionFactor(groups = []) {
  const counts = groups.reduce((all, group) => ({ ...all, [group]: (all[group] || 0) + 1 }), {});
  const central = (counts.hypnotic || 0) + (counts.opioid || 0) + (counts.sedative || 0) + (counts.volatile || 0);
  const opioidHypnoticPair = Math.min(counts.opioid || 0, (counts.hypnotic || 0) + (counts.volatile || 0));
  return Math.min(2.1, 1 + Math.max(0, central - 1) * 0.08 + opioidHypnoticPair * 0.18);
}

export function patientSensitivity(patient = {}, group = 'other') {
  const age = Number(patient.ageYears ?? patient.age) || 35;
  const frailty = Number(patient.frailty) || (/frail|kırılgan/i.test(patient.history || '') ? 0.12 : 0);
  const ageFactor = age >= 75 ? 1.22 : age >= 65 ? 1.12 : age < 1 ? 1.12 : age < 12 ? 1.06 : 1;
  const reserveFactor = Math.max(0.82, 1 + frailty);
  const respiratoryFactor = group === 'opioid' || group === 'sedative' || group === 'hypnotic'
    ? (/osa|uyku apnesi|koah|copd|obez/i.test(`${patient.history || ''} ${patient.comorbidities || ''}`) ? 1.2 : 1)
    : 1;
  const cardiacFactor = ['hypnotic', 'volatile', 'sedative'].includes(group)
    && /kalp yetersizliği|kalp yetmezliği|kardiyomiyopati|koroner|düşük ejeksiyon|kırılgan/i.test(`${patient.history || ''} ${patient.comorbidities || ''}`)
    ? 1.12 : 1;
  return ageFactor * reserveFactor * respiratoryFactor * cardiacFactor;
}
