// Tekniker Modu ortak veri ve yardımcıları: infüzyon kataloğu, sıvılar, bolus doz hesabı.
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';

/** Şırınga pompası kataloğu. rate birimi unit alanında; toMgPerMin(rate, kg) mg/dk döner. conc = mg/mL (50 mL şırınga). */
export const INFUSION_DRUGS = [
  { id: 'propofol', label: 'Propofol %1', unit: 'mg/saat', defaultRate: 300, min: 0, max: 1500, step: 25, conc: 10, color: '#f8fafc', toMgPerMin: (r) => r / 60 },
  { id: 'remifentanil', label: 'Remifentanil', unit: 'mcg/kg/dk', defaultRate: 0.15, min: 0, max: 1.0, step: 0.01, conc: 0.05, color: '#fb7185', toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'ketamine', label: 'Ketamin', unit: 'mg/saat', defaultRate: 40, min: 0, max: 300, step: 5, conc: 10, color: '#fbbf24', toMgPerMin: (r) => r / 60 },
  { id: 'dexmedetomidine', label: 'Deksmedetomidin', unit: 'mcg/kg/sa', defaultRate: 0.5, min: 0, max: 1.5, step: 0.1, conc: 0.004, color: '#a78bfa', toMgPerMin: (r, wt) => (r * wt) / 1000 / 60 },
  { id: 'norepinephrine', label: 'Noradrenalin', unit: 'mcg/kg/dk', defaultRate: 0.08, min: 0, max: 1.0, step: 0.01, conc: 0.16, color: '#f59e0b', toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'epinephrine', label: 'Adrenalin', unit: 'mcg/kg/dk', defaultRate: 0.05, min: 0, max: 0.5, step: 0.01, conc: 0.1, color: '#f97316', toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'dopamine', label: 'Dopamin', unit: 'mcg/kg/dk', defaultRate: 5, min: 0, max: 20, step: 1, conc: 1.6, color: '#facc15', toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'dobutamine', label: 'Dobutamin', unit: 'mcg/kg/dk', defaultRate: 5, min: 0, max: 20, step: 1, conc: 5, color: '#fde047', toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'esmolol', label: 'Esmolol', unit: 'mcg/kg/dk', defaultRate: 100, min: 0, max: 300, step: 25, conc: 10, color: '#34d399', toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'nitroglycerin', label: 'Nitrogliserin', unit: 'mcg/dk', defaultRate: 40, min: 0, max: 200, step: 5, conc: 0.1, color: '#38bdf8', toMgPerMin: (r) => r / 1000 },
  { id: 'nitroprusside', label: 'Nitroprussid', unit: 'mcg/kg/dk', defaultRate: 0.5, min: 0, max: 3, step: 0.1, conc: 0.2, color: '#60a5fa', toMgPerMin: (r, wt) => (r * wt) / 1000 },
];
export const SYRINGE_ML = 50;

export const FLUID_TYPES = [
  { id: 'crystalloid_rl', label: 'Ringer Laktat', kind: 'crystalloid', tint: '#7dd3fc' },
  { id: 'crystalloid_sf', label: '%0.9 NaCl', kind: 'crystalloid', tint: '#bae6fd' },
  { id: 'colloid', label: 'Kolloid (Gelofusine)', kind: 'colloid', tint: '#fde68a' },
  { id: 'dextrose5', label: '%5 Dekstroz', kind: 'dextrose', tint: '#fbcfe8' },
];

// Cabinet'te önerilen doz olmayan ilaçlar için erişkin başlangıç dozları (eğitim amaçlı, titre edilir)
const FALLBACK = {
  midazolam: { dose: 2, unit: 'mg' }, ondansetron: { dose: 4, unit: 'mg' }, glycopyrrolate: { dose: 0.2, unit: 'mg' },
  acetaminophen: { dose: 1000, unit: 'mg' }, lidocaine: { dose: 1, unit: 'mg/kg' }, bupivacaine: { dose: 1, unit: 'mg/kg' },
  dexmedetomidine: { dose: 0.5, unit: 'mcg/kg' }, naloxone: { dose: 0.04, unit: 'mg' }, flumazenil: { dose: 0.2, unit: 'mg' },
  tranexamic_acid: { dose: 1000, unit: 'mg' }, dextrose: { dose: 10, unit: 'g' }, regular_insulin: { dose: 5, unit: 'IU' },
  lipid_emulsion: { dose: 1.5, unit: 'mL/kg' }, fluid_ringer: { dose: 250, unit: 'mL' }, fluid_sf: { dose: 250, unit: 'mL' },
};

export const BOLUS_UNITS = ['mg', 'mcg', 'g', 'mL', 'mEq', 'IU', 'mg/kg', 'mcg/kg', 'mL/kg'];

/** Seçili ilaç için kilo bazlı varsayılan bolus (doz + birim). Önceki "1 mg" hatası burada giderildi. */
export function defaultBolus(drug, weight) {
  if (!drug) return { dose: 1, unit: 'mg' };
  const fb = FALLBACK[drug.id];
  if (fb && drug.id === 'lipid_emulsion') return { ...fb };
  const per = drug.recPerKg;
  let unit = drug.defaultUnit || 'mg';
  if (unit.includes('/')) unit = unit.split('/')[0]; // remifentanil: 'mcg/kg/dk' -> bolus için 'mcg'
  if (per && weight) {
    const raw = per * weight;
    const dose = raw >= 100 ? Math.round(raw / 5) * 5 : raw >= 10 ? Math.round(raw) : Math.round(raw * 10) / 10;
    return { dose: Math.max(dose, 0.01), unit };
  }
  if (fb) return { ...fb };
  return { dose: 1, unit };
}

export const cabinetById = Object.fromEntries(ANESTHESIA_DRUG_CABINET.map((d) => [d.id, d]));
// Motor anahtarı → kabin adı (etki yeri listesinde okunur isim için)
export const ENGINE_LABEL = {
  propofol: 'Propofol', etomidate: 'Etomidat', ketamine: 'Ketamin', thiopental: 'Tiyopental', fentanyl: 'Fentanil', remifentanil: 'Remifentanil',
  morphine: 'Morfin', midazolam: 'Midazolam', dexmedetomidine: 'Deksmedetomidin', rocuronium: 'Rokuronyum', vecuronium: 'Vekuronyum',
  atracurium: 'Atrakuryum', cisatracurium: 'Sisatrakuryum', succinylcholine: 'Süksinilkolin', sugammadex: 'Sugammadeks', neostigmine: 'Neostigmin',
  atropine: 'Atropin', glycopyrrolate: 'Glikopirolat', phenylephrine: 'Fenilefrin', ephedrine: 'Efedrin', epinephrine: 'Adrenalin',
  norepinephrine: 'Noradrenalin', dopamine: 'Dopamin', dobutamine: 'Dobutamin', esmolol: 'Esmolol', nitroglycerin: 'Nitrogliserin',
  nitroprusside: 'Nitroprussid', labetalol: 'Labetalol', ondansetron: 'Ondansetron', dexamethasone: 'Deksametazon', naloxone: 'Nalokson',
  flumazenil: 'Flumazenil', lidocaine_sys: 'Lidokain', bupivacaine_sys: 'Bupivakain', ropivacaine: 'Ropivakain', calcium: 'Kalsiyum',
  magnesium_sulfate: 'Magnezyum', ketorolac: 'Ketorolak', acetaminophen: 'Parasetamol', dantrolene: 'Dantrolen', furosemide: 'Furosemid',
};
// Etki yeri paneli sınıflandırması (renk + etki türü)
export const ENGINE_CLASS = {
  propofol: 'hyp', etomidate: 'hyp', ketamine: 'hyp', thiopental: 'hyp', midazolam: 'hyp', dexmedetomidine: 'hyp',
  fentanyl: 'opi', remifentanil: 'opi', morphine: 'opi',
  rocuronium: 'nmb', vecuronium: 'nmb', atracurium: 'nmb', cisatracurium: 'nmb', succinylcholine: 'nmb',
  sugammadex: 'rev', neostigmine: 'rev', atropine: 'rev', glycopyrrolate: 'rev', naloxone: 'rev', flumazenil: 'rev',
};
export const CLASS_COLOR = { hyp: '#22d3ee', opi: '#fb7185', nmb: '#a78bfa', rev: '#34d399', vaso: '#fbbf24' };

export const fmtTime = (sec) => {
  const t = Math.max(0, Math.round(sec || 0));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export const SURGERY_PHASES = [
  { id: 'prep', label: 'Hazırlık' }, { id: 'incision', label: 'İnsizyon' }, { id: 'exploration', label: 'Eksplorasyon' },
  { id: 'hemostasis', label: 'Hemostaz' }, { id: 'closure', label: 'Kapatma' },
];

export function extubationChecks(snap) {
  return [
    { label: 'MAC < 0.35', ok: snap.mac < 0.35 }, { label: 'BIS ≥ 68 (uyanık)', ok: snap.bis >= 68 },
    { label: 'TOF ≥ %75', ok: (snap.tof?.block ?? 0) < 0.25 }, { label: 'SS ≥ 8/dk', ok: snap.rr >= 8 }, { label: 'SpO₂ ≥ 92%', ok: snap.spo2 >= 92 },
  ];
}
