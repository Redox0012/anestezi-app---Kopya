import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPatient, parseAge } from './patient.js';
import { parseTags, assessDrug } from './risk.js';
import { medicationInput, infusionMgPerMin, newAdministrationId } from './medicationInput.js';
import { createPhysio, previewVentilation, step } from './engine.js';
import { applyRecordedMedication } from '../../useIdamePhysio.js';
import { ventilatorInputs } from './ventilatorInputs.js';

test('patient fields distinguish female and zero-day age', () => {
  assert.equal(buildPatient({ sex: 'female', age: '0 gün' }).male, false);
  assert.equal(parseAge('0 gün'), 0);
  assert.equal(parseAge('4 hafta'), 4 / 52);
  assert.equal(parseTags({ history: 'Astım yok' }).asthma, false);
  assert.equal(buildPatient({ history: 'Astım yok' }).flags.asthma, false);
  assert.equal(parseTags({ history: 'Astım öyküsü var' }).asthma, true);
});

test('unsupported units never become mass doses', () => {
  assert.equal(medicationInput({ drug: 'Propofol', dose: 10, unit: 'mL' }, 70).valid, false);
  assert.equal(medicationInput({ drug: 'Propofol', dose: 10, unit: '%' }, 70).valid, false);
  assert.equal(medicationInput({ drug: 'Ringer Laktat', dose: 10, unit: 'mg' }, 70).valid, false);
  assert.equal(medicationInput({ drug: 'Ringer Laktat', dose: 10, unit: 'mL/kg' }, 70).value, 700);
  assert.ok(Number.isNaN(infusionMgPerMin({ dose: 1, unit: 'unknown' }, 70)));
});

test('each administration is applied once regardless of row position', () => {
  const sim = createPhysio({ age: 35, weight: 70, height: 170 }, {}, { noVariability: true });
  sim.extra = { given: new Set(), tags: {}, safety: [], pending: [] };
  const row = { drug: 'Propofol', dose: 10, unit: 'mg', applicationId: newAdministrationId() };
  assert.equal(applyRecordedMedication(sim, row, {}), true);
  assert.equal(applyRecordedMedication(sim, row, {}), false);
  const total = sim.drugs.propofol.totalMg;
  assert.equal(total, 10);
  assert.equal(applyRecordedMedication(sim, { ...row, applicationId: newAdministrationId() }, {}), true);
  assert.equal(sim.drugs.propofol.totalMg, 20);
});

test('food allergy caution does not automatically trigger a reaction', () => {
  const issues = assessDrug(parseTags({ allergy: 'Yumurta alerjisi' }), 'Propofol');
  assert.equal(issues[0].level, 'caution');
  assert.equal(issues[0].reaction, undefined);
});

test('ventilator preview updates mechanics without advancing or mutating the patient', () => {
  const sim = createPhysio({ age: 35, weight: 70, height: 170 }, {}, { noVariability: true });
  const settings = { mode: 'VCV', rate: 12, vt: 450, peep: 5, fio2: 50, ie: 2 };
  const before = JSON.stringify({ t: sim.t, resp: sim.resp, inputs: sim.inputs });
  const a = previewVentilation(sim, ventilatorInputs(settings));
  const b = previewVentilation(sim, ventilatorInputs({ ...settings, vt: 550 }));
  assert.ok(b.pplat > a.pplat);
  assert.ok(b.mv > a.mv);
  assert.equal(JSON.stringify({ t: sim.t, resp: sim.resp, inputs: sim.inputs }), before);
  step(sim, 1);
});
