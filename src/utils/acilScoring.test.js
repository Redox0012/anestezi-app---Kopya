import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAcilScore, computeStabilizationBreakdown, scoreToGrade } from './acilScoring.js';

const mockScenario = {
  id: 'mock',
  requiredActions: [
    { id: 'step1', type: 'drug', drugId: 'adrenaline', label: 'Adrenalin' },
    { id: 'step2', type: 'keyword', keywords: ['o2'], label: '%100 O2' },
    { id: 'opt1', type: 'keyword', keywords: ['opt'], label: 'Opsiyonel', optional: true },
  ],
};

test('computeAcilScore gives A+ for fast, accurate, stabilized management', () => {
  const res = computeAcilScore({
    scenario: mockScenario,
    appliedInterventions: mockScenario.requiredActions.filter((a) => !a.optional),
    rawActionLog: [
      { kind: 'drug', isCorrect: true, matchedReqId: 'step1', doseBand: 'reference', riskPenalty: 0 },
      { kind: 'action', isCorrect: true, matchedReqId: 'step2', doseBand: null, riskPenalty: 0 },
    ],
    realElapsedSec: 20,
    firstActionSec: 4,
    vitals: { hr: 84, bpSys: 118, bpDia: 72, spo2: 98, etco2: 36, ppeak: 19, temp: 36.6 },
  });
  assert.ok(res.finalScore >= 95, `expected ≥95, got ${res.finalScore}`);
  assert.equal(res.grade.letter, 'A+');
  assert.equal(res.stabilization.score, 20);
  assert.equal(res.medicationScore, 20);
});

test('computeAcilScore penalizes unstabilized vitals and wrong/overdose drugs', () => {
  const res = computeAcilScore({
    scenario: mockScenario,
    appliedInterventions: [mockScenario.requiredActions[1]],
    rawActionLog: [
      { kind: 'drug', isCorrect: false, matchedReqId: null, doseBand: 'high', riskPenalty: 35 },
      { kind: 'action', isCorrect: true, matchedReqId: 'step2', riskPenalty: 0 },
    ],
    realElapsedSec: 180,
    firstActionSec: 40,
    vitals: { hr: 158, bpSys: 48, bpDia: 26, spo2: 74, etco2: 66, ppeak: 44, temp: 39.2 },
  });
  assert.ok(res.finalScore < 40, `expected <40, got ${res.finalScore}`);
  assert.equal(res.grade.letter, 'F');
  assert.equal(res.stabilization.score, 0);
  assert.equal(res.riskPenaltyTotal, 35);
});

test('computeAcilScore deducts wrong drugs even when scenario has no required drug step', () => {
  const noDrugScenario = {
    id: 'nodrug',
    requiredActions: [{ id: 'a1', type: 'keyword', keywords: ['fix'], label: 'Fix' }],
  };
  const res = computeAcilScore({
    scenario: noDrugScenario,
    appliedInterventions: noDrugScenario.requiredActions,
    rawActionLog: [
      { kind: 'drug', isCorrect: false, matchedReqId: null, riskPenalty: 12 },
      { kind: 'action', isCorrect: true, matchedReqId: 'a1', riskPenalty: 0 },
    ],
    realElapsedSec: 30,
    firstActionSec: 5,
    vitals: { hr: 80, bpSys: 120, bpDia: 75, spo2: 98, etco2: 36, ppeak: 18, temp: 36.6 },
  });
  assert.equal(res.medicationScore, 15);
});

test('computeStabilizationBreakdown and scoreToGrade cover boundary values', () => {
  const stable = computeStabilizationBreakdown({ hr: 80, bpSys: 120, bpDia: 75, spo2: 98, etco2: 38, ppeak: 20, temp: 36.6 }, mockScenario);
  assert.equal(stable.score, 20);
  assert.equal(scoreToGrade(90).letter, 'A+');
  assert.equal(scoreToGrade(80).letter, 'A');
  assert.equal(scoreToGrade(68).letter, 'B');
  assert.equal(scoreToGrade(52).letter, 'C');
  assert.equal(scoreToGrade(40).letter, 'F');
});
