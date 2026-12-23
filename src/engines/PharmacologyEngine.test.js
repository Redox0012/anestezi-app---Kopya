import test from 'node:test';
import assert from 'node:assert/strict';
import { doseResponse, effectEnvelope, getPharmacologyProfile, interactionFactor, patientSensitivity, deriveAnestheticPharmacodynamics } from './PharmacologyEngine.js';
import { calculateHemodynamics, calculateMap, deriveRespiratoryState, integrateVitals } from './PhysiologyEngine.js';
import { drugVitalShift, evaluateDose, medicationDoseUnit, scoreIdame } from '../DrugKnowledge.js';

test('relative exposure response is smooth and has no minimum effect floor', () => {
  assert.equal(doseResponse(0), 0);
  assert.ok(doseResponse(0.2) < doseResponse(0.6));
  assert.ok(doseResponse(0.6) < doseResponse(1.2));
});

test('effect rises after application and decays after its training window', () => {
  const profile = getPharmacologyProfile('propofol');
  assert.equal(effectEnvelope(1000, 1000, profile), 0);
  assert.ok(effectEnvelope(1000, 16000, profile) > 0);
  // Eğitim penceresi bittikten sonra etki sıfırlanır (süre profilden okunur, sabit değil).
  assert.equal(effectEnvelope(1000, 1000 + (profile.durationSec + 1) * 1000, profile), 0);
});

test('combined depressant exposure and respiratory risk increase simulated sensitivity', () => {
  assert.ok(interactionFactor(['hypnotic', 'opioid']) > 1);
  assert.ok(patientSensitivity({ ageYears: 74, history: 'OSA' }, 'opioid') > patientSensitivity({ ageYears: 35 }, 'opioid'));
  const now = 600_000;
  const opioid = { drugId: 'fentanyl', group: 'opioid', strength: 0.8, startedAt: 0 };
  const hypnotic = { drugId: 'propofol', group: 'hypnotic', strength: 0.8, startedAt: 0 };
  const naloxone = { drugId: 'naloxone', group: 'reversal', strength: 1, startedAt: 300_000 };
  const opioidOnly = deriveAnestheticPharmacodynamics([opioid], now);
  const combined = deriveAnestheticPharmacodynamics([opioid, hypnotic], now);
  const reversed = deriveAnestheticPharmacodynamics([opioid, hypnotic, naloxone], now);
  assert.ok(combined.respiratoryDepression > opioidOnly.respiratoryDepression);
  assert.ok(reversed.respiratoryDepression < combined.respiratoryDepression);
});

test('pharmacodynamics calculates vagal tone without runtime errors', () => {
  const result = deriveAnestheticPharmacodynamics([], 1000);
  assert.equal(result.vagalTone, 0);
});

test('rocuronium leaves simulated residual block unless a reversal drug is applied', () => {
  const patient = { weight: 76, age: '34 yaş', asa: 'ASA 1', history: '' };
  const rocuronium = {
    drug: 'Rokuronyum (Esmeron)', dose: '0.6', unit: 'mg/kg',
    phase: 'Kas gevşetici', confirmed: true, appliedAt: 0
  };
  const unreversed = drugVitalShift([rocuronium], patient, 3, 60_000);
  const reversed = drugVitalShift([
    rocuronium,
    { drug: 'Sugammadeks', dose: '2', unit: 'mg/kg', phase: 'Antagonizma', confirmed: true, appliedAt: 30_000 }
  ], patient, 3, 60_000);
  assert.ok(unreversed.tof < 90);
  assert.ok(reversed.tof > unreversed.tof);
  assert.ok(unreversed.respiratory > 0);
});

test('maintenance medicine form uses total-dose units and reviews planned versus applied drugs', () => {
  const patient = { weight: 76, age: '34 yaş', asa: 'ASA 1', history: '', airway: 'ETT', operation: 'Cerrahi' };
  assert.equal(medicationDoseUnit('Rokuronyum (Esmeron)', 'Kas gevşetici'), 'mg');
  assert.equal(medicationDoseUnit('Fentanil', 'İndüksiyon'), 'mcg');
  assert.equal(medicationDoseUnit('Ringer Laktat', 'İdame'), 'mL');
  assert.equal(medicationDoseUnit('Sevofluran', 'İndüksiyon'), '%');
  assert.equal(evaluateDose({
    drug: 'Rokuronyum (Esmeron)', dose: '45.6', unit: 'mg', phase: 'Kas gevşetici'
  }, patient).status, 'ok');

  const plannedSevoflurane = { drug: 'Sevofluran', dose: '2', unit: '%', phase: 'İndüksiyon', confirmed: false };
  const result = scoreIdame({ patient, medications: [plannedSevoflurane], state: {}, checks: [{ complete: true }] });
  assert.equal(result.rows[0].applied, false);
  assert.equal(result.rows[0].ev.status, 'ok');
  assert.equal(result.parts.find((part) => part.key === 'dose').value, 0);
  assert.equal(result.coverageNotes.find((note) => note.text.startsWith('İndüksiyon ajanı')).ok, false);

  const appliedResult = scoreIdame({
    patient, medications: [{ ...plannedSevoflurane, confirmed: true }],
    state: {}, checks: [{ complete: true }]
  });
  assert.equal(appliedResult.coverageNotes.find((note) => note.text.startsWith('İndüksiyon ajanı')).ok, true);
});

test('ventilator changes affect simulated ventilation, oxygenation and pressure', () => {
  const baseline = deriveRespiratoryState({ rate: 12, tidalVolume: 450, etco2: 36, spo2: 96, baselineRate: 12, baselineTidalVolume: 450, fio2: 50, peep: 5 });
  const changed = deriveRespiratoryState({ rate: 18, tidalVolume: 450, etco2: 36, spo2: 96, baselineRate: 12, baselineTidalVolume: 450, fio2: 70, peep: 8, obstruction: 0.4 });
  assert.ok(changed.etco2 < baseline.etco2);
  assert.ok(changed.spo2 > baseline.spo2);
  assert.ok(changed.peakPressure > baseline.peakPressure);
  const pressureMode = deriveRespiratoryState({ mode: 'PCV', rate: 12, tidalVolume: 450, inspiratoryPressure: 20, peep: 5, compliance: 30, baselineRate: 12, baselineTidalVolume: 450 });
  assert.equal(pressureMode.tidalVolume, 450);
});

test('shared physiology integration is deterministic and MAP is derived from pressure', () => {
  const current = { hr: 70, bis: 80 }, targets = { hr: 90, bis: 50 };
  assert.deepEqual(integrateVitals(current, targets, { dt: 0.5 }), integrateVitals(current, targets, { dt: 0.5 }));
  assert.equal(calculateMap(120, 60), 80);
  assert.ok(calculateHemodynamics({ heartRate: 70, systolic: 70, diastolic: 40, baselineMap: 80 }).heartRate > 70);
});
