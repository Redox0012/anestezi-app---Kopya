import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAcilScore, computeStabilizationBreakdown, scoreToGrade, scoreArrestEpisode } from './acilScoring.js';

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

test('hiç adım yapılmadan bitirilen vaka bedava puan almaz (ilaçsız senaryo dahil)', () => {
  const noDrug = { id: 'nd', requiredActions: [{ id: 'a1', type: 'keyword', keywords: ['x'], label: 'X' }, { id: 'a2', type: 'keyword', keywords: ['y'], label: 'Y' }] };
  const res = computeAcilScore({ scenario: noDrug, appliedInterventions: [], rawActionLog: [], elapsedSec: 1, vitals: { hr: 80, bpSys: 120, bpDia: 75, spo2: 98, etco2: 36, ppeak: 18, temp: 36.6 } });
  assert.equal(res.finalScore, 0);
  assert.equal(res.medicationScore, 0);
  assert.equal(res.stabilization.score, 0);
});

test('hız puanı, tüm gerekli adımların bittiği ana kadar geçen klinik süreyle ölçülür (vakayı sonlandırma anıyla değil)', () => {
  const base = {
    scenario: mockScenario,
    appliedInterventions: mockScenario.requiredActions.filter((a) => !a.optional),
    rawActionLog: [{ kind: 'drug', isCorrect: true, matchedReqId: 'step1', doseBand: 'reference' }, { kind: 'action', isCorrect: true, matchedReqId: 'step2' }],
    firstActionSec: 5,
    vitals: { hr: 84, bpSys: 118, bpDia: 72, spo2: 98, etco2: 36, ppeak: 19, temp: 36.6 },
  };
  const early = computeAcilScore({ ...base, completionSec: 30, elapsedSec: 600 });
  const late = computeAcilScore({ ...base, completionSec: 200, elapsedSec: 600 });
  assert.ok(early.totalTimeScore > late.totalTimeScore, 'erken tamamlama daha yüksek');
  assert.equal(early.totalTimeScore, computeAcilScore({ ...base, completionSec: 30, elapsedSec: 60 }).totalTimeScore, 'sonlandırma gecikmesi puanı etkilemez');
  assert.equal(computeAcilScore({ ...base, completionSec: null, elapsedSec: 90 }).totalTimeScore, 0, 'tamamlanmadıysa süre puanı yok');
});

const iyiEp = { cause: 'hyperK', causeLabel: 'Hiperkalemi', causeHint: 'x', initialRhythm: 'pea', rhythm: 'pea', outcome: 'rosc', codeCalledSec: 10, cprStartSec: 8, ccf: 0.92, maxPauseSec: 8, shocks: [], firstShockSec: null, inappropriateShocks: 0, epi: [{ t: 90, mg: 1 }], amio: [], ventTooFastFrac: 0, causeFixed: true };

test('arrest yönetimi: iyi protokol tam puan, KPR/kod/adrenalin eksikliği puan düşürür', () => {
  const ok = scoreArrestEpisode(iyiEp);
  assert.equal(ok.score, 20);
  const bad = scoreArrestEpisode({ ...iyiEp, codeCalledSec: null, cprStartSec: 150, epi: [], ccf: 0.3, causeFixed: false, ventTooFastFrac: 0.8 });
  assert.ok(bad.score <= 5, `kötü: ${bad.score}`);
  const shocked = scoreArrestEpisode({ ...iyiEp, inappropriateShocks: 2 });
  assert.ok(shocked.score < ok.score, 'şoklanamaz ritimde şok cezalandırılır');
  const last = scoreArrestEpisode({ ...iyiEp, cause: 'toxicity', epi: [{ t: 60, mg: 1 }] });
  assert.ok(last.items.find((i) => i.key === 'epi').got <= 1, 'LAST’ta 1 mg adrenalin cezalı');
});

test('arrest skoru: diğer bileşenler ×0.8, iyatrojenik arrest -8, exitus tavanı 35', () => {
  const full = {
    scenario: mockScenario,
    appliedInterventions: mockScenario.requiredActions.filter((a) => !a.optional),
    rawActionLog: [{ kind: 'drug', isCorrect: true, matchedReqId: 'step1', doseBand: 'reference' }, { kind: 'action', isCorrect: true, matchedReqId: 'step2' }],
    completionSec: 20, elapsedSec: 60, firstActionSec: 4,
    vitals: { hr: 84, bpSys: 118, bpDia: 72, spo2: 98, etco2: 36, ppeak: 19, temp: 36.6 },
  };
  const noArrest = computeAcilScore(full);
  const withArrest = computeAcilScore({ ...full, arrest: { occurred: true, count: 1, outcome: 'rosc', episodes: [iyiEp] } });
  assert.equal(withArrest.arrestPenalty, 8);
  assert.ok(withArrest.finalScore < noArrest.finalScore);
  const dead = computeAcilScore({ ...full, arrest: { occurred: true, count: 1, outcome: 'exitus', episodes: [{ ...iyiEp, outcome: 'exitus' }] } });
  assert.ok(dead.finalScore <= 35);
});
