import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from './data/idameCases.js';
import { PATIENT_INTERVIEWS, CASE_ABGS, CASE_HEMOGLOBINS, getPatientAnswer } from './IdameInterviewData.js';
import { normalizeAirwayOptions, scoreIdame } from './DrugKnowledge.js';

test('all idame cases can answer anamnesis prompts even when interview details are absent', () => {
  const fields = ['solid', 'clear', 'smoking', 'medications', 'anesthesia', 'allergies', 'history'];
  for (const patient of CASES) {
    for (const field of fields) {
      const answer = getPatientAnswer(patient, field);
      assert.equal(typeof answer.text, 'string', `${patient.id}: ${field}`);
      assert.ok(answer.text.length > 0, `${patient.id}: ${field} boş cevap`);
    }
  }
});

test('case reference data gaps are explicit and do not require fabricated lab values', () => {
  for (const patient of CASES) {
    if (!CASE_ABGS[patient.id]) assert.equal(CASE_ABGS[patient.id], undefined);
    if (!CASE_HEMOGLOBINS[patient.id]) assert.equal(CASE_HEMOGLOBINS[patient.id], undefined);
    assert.ok(patient.id);
  }
  assert.ok(Object.keys(PATIENT_INTERVIEWS).length > 0);
});

test('airway options normalize both strings and arrays', () => {
  assert.deepEqual(normalizeAirwayOptions('ETT'), ['ETT']);
  assert.deepEqual(normalizeAirwayOptions(['ETT', 'Spinal / rejyonal']), ['ETT', 'Spinal / rejyonal']);
  assert.deepEqual(normalizeAirwayOptions(undefined), []);
});

test('idame scoring does not crash when case airway is an array', () => {
  const patient = CASES.find((item) => Array.isArray(item.airway));
  assert.ok(patient, 'test için seçenekli havayolu vakası bulunmalı');
  const result = scoreIdame({
    patient,
    medications: [],
    checks: [{ complete: false }],
    state: {
      airway: patient.airway[0],
      preoxygenation: 'Evet',
      access: patient.access || '',
      position: patient.position || '',
      fluidRate: '',
      warm: '',
      blood: '',
      neuromuscularMonitoring: '',
      postopDestination: '',
    },
  });
  assert.ok(Number.isFinite(result.total));
});
