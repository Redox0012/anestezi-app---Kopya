import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, evaluateDose } from './DrugKnowledge.js';
import { deriveAnestheticPharmacodynamics } from './engines/PharmacologyEngine.js';
import { buildPatient } from './engines/physio/patient.js';
import { parseTags } from './engines/physio/risk.js';
import { createPhysio, setInputs, setVolatile, step } from './engines/physio/engine.js';
import { createAcilPhysio, acilGive } from './acilPhysio.js';
import { infusionMgPerMin } from './useIdamePhysio.js';
import { createAcuteVentSettings, doseSimulationBand } from './utils/acilHelpers.js';

test('infusionMgPerMin handles all /dk and /sa infusion units accurately', () => {
  const wt = 70;
  assert.ok(Math.abs(infusionMgPerMin({ dose: 100, unit: 'mcg/kg/dk' }, wt) - 7) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 60, unit: 'mcg/kg/sa' }, wt) - 0.07) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 6, unit: 'mg/kg/sa' }, wt) - 7) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 0.1, unit: 'mg/kg/dk' }, wt) - 7) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 2, unit: 'mg/dk' }, wt) - 2) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 120, unit: 'mg/sa' }, wt) - 2) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 500, unit: 'mcg/dk' }, wt) - 0.5) < 1e-6);
  assert.ok(Math.abs(infusionMgPerMin({ dose: 3000, unit: 'mcg/sa' }, wt) - 0.05) < 1e-6);
});

test('convert supports grams and infusion rate conversions', () => {
  assert.equal(convert(1, 'g', 'mg', 70), 1000);
  assert.equal(convert(500, 'mcg', 'mg', 70), 0.5);
  assert.ok(Math.abs(convert(6, 'mg/kg/sa', 'mcg/kg/dk', 70) - 100) < 1e-6);
  assert.ok(Math.abs(convert(100, 'mcg/kg/dk', 'mg/kg/sa', 70) - 6) < 1e-6);
});

test('evaluateDose keeps toxic status for neostigmine overdose and avoids lethal label for non-lethal drugs', () => {
  const patient = { weight: 70, age: '35', asa: 'ASA 1' };
  const neo = evaluateDose({ drug: 'Neostigmin', dose: 20, unit: 'mg', phase: 'Antagonizma' }, patient);
  assert.equal(neo.status, 'toxic');
  const para = evaluateDose({ drug: 'Parasetamol', dose: 10000, unit: 'mg', phase: 'Analjezi' }, patient);
  assert.doesNotMatch(para.text, /ÖLÜMCÜL DÜZEYDE/);
});

test('PharmacologyEngine separates norepinephrine from epinephrine and does not double-count neostigmine', () => {
  const now = 60000;
  const nor = deriveAnestheticPharmacodynamics([{ drugId: 'norepinephrine', group: 'vaso', strength: 1, startedAt: 0 }], now);
  assert.ok(nor.alphaTone > 0);
  assert.equal(nor.betaAgonism, 0);
  assert.equal(nor.indirectSympathetic, 0);

  const neo = deriveAnestheticPharmacodynamics([{ drugId: 'neostigmine', group: 'reversal', strength: 1, startedAt: 0 }], now);
  const atr = deriveAnestheticPharmacodynamics([{ drugId: 'neostigmine', group: 'reversal', strength: 1, startedAt: 0 }, { drugId: 'atropine', group: 'antimus', strength: 1, startedAt: 0 }], now);
  assert.ok(neo.vagalTone > 0 && neo.vagalTone < 0.35);
  assert.ok(atr.vagalTone < neo.vagalTone);
});

test('doseSimulationBand converts compatible units and IBW distinguishes male vs female', () => {
  const drug = { id: 'adrenaline', defaultUnit: 'mg', recPerKg: 0.01 };
  const band = doseSimulationBand(drug, 700, 'mcg', 70);
  assert.equal(band?.band, 'reference');
  assert.ok(Math.abs(band.ratio - 1) < 1e-6);

  const maleVent = createAcuteVentSettings({ age: '40', sex: 'Erkek', weight: 75, height: 180 });
  const femaleVent = createAcuteVentSettings({ age: '40', sex: 'Kadın', weight: 75, height: 180 });
  assert.ok(maleVent.vt > femaleVent.vt);
  assert.equal(buildPatient({ sex: 'E', weight: 75, height: 180 }).male, true);
});

test('risk parseTags matches ASCII suksinilkolin and English NMB names', () => {
  assert.equal(parseTags({ allergy: 'suksinilkolin alerjisi' }).nmbAllergy, 'suksinilkolin');
  assert.equal(parseTags({ allergy: 'rocuronium anaphylaxis' }).nmbAllergy, 'rocuronium');
});

test('desflurane dial jump produces sustained sympathetic pulse', () => {
  const sim = createPhysio({ age: '35', sex: 'Erkek', weight: 70, height: 175, asa: 'ASA 1' }, { hr: 70, sbp: 120, dbp: 75 }, { noVariability: true });
  setInputs(sim, { device: 'ETT', mode: 'VCV', rate: 12, vt: 500, fio2: 0.5, peep: 5 });
  setVolatile(sim, 'desflurane', 6);
  step(sim, 600);
  const before = sim.cv.desSym;
  setVolatile(sim, 'desflurane', 9);
  step(sim, 5);
  assert.ok(sim.cv.desSym > before + 0.1);
});

test('acilGive uses real continuous infusion, restricts U conversion to vasopressin, and recognizes plasma/TDP', () => {
  const scenario = {
    id: 'test',
    title: 'Test',
    patient: { age: '40', sex: 'Erkek', weight: 70, height: 175, asa: 'ASA 2', history: '' },
    initialVitals: { hr: 80, bpSys: 120, bpDia: 80, spo2: 98, etco2: 36, ppeak: 18, temp: 36.6, bis: 45, tof: 100 },
  };
  const acil = createAcilPhysio(scenario, { mode: 'VCV', rate: 12, vt: 450, peep: 5, fio2: 50, ie: 2, inspiratoryPressure: 15 }, 1);
  assert.equal(acilGive(acil, { id: 'noradrenaline', name: 'Noradrenalin' }, 0.1, 'mcg/kg/dk', 70), true);
  assert.ok(acil.sim.drugs.norepinephrine.inf > 0);
  assert.equal(acilGive(acil, { id: 'propofol', name: 'Propofol' }, 10, 'U', 70), false);
  assert.equal(acilGive(acil, { id: 'vasopressin', name: 'Vazopressin' }, 1, 'U', 70), true);
  assert.equal(acilGive(acil, { id: 'ffp', name: 'TDP (Taze donmuş plazma)' }, 250, 'mL', 70), true);
});
