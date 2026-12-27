import test from 'node:test';
import assert from 'node:assert/strict';
import { createAcilPhysio, acilStep } from './acilPhysio.js';
import { CLINICAL_SCENARIOS } from './data/acilScenarios.js';
import { createAcuteVentSettings } from './utils/acilHelpers.js';

const hypoxemic = CLINICAL_SCENARIOS.find((s) => s.initialVitals.spo2 <= 94 && s.initialVitals.spo2 >= 80) || CLINICAL_SCENARIOS[1];

test('Acil: hipoksemik senaryoda FiO₂ ve PEEP artışı SpO₂’yi yükseltir, başlangıç değerleri senaryoyla uyuşur', () => {
  const sc = hypoxemic; const iv = sc.initialVitals; const vent = createAcuteVentSettings(sc.patient, sc);
  const acil = createAcilPhysio(sc, vent, 1); const scen = { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak };
  const start = acilStep(acil, 30, vent, 0, scen).abs;
  assert.ok(Math.abs(start.spo2 - iv.spo2) < 3, `başlangıç SpO₂ ${start.spo2.toFixed(0)} ≈ ${iv.spo2}`);
  vent.fio2 = 100; vent.peep = 10; acilStep(acil, 120, vent, 0, scen);
  const better = acilStep(acil, 120, vent, 0, scen).abs;
  assert.ok(better.spo2 > start.spo2 + 1.5, `SpO₂ ${start.spo2.toFixed(0)} → ${better.spo2.toFixed(0)}`);
});

test('Acil: solunum hızını artırmak EtCO₂’yi düşürür, azaltmak yükseltir', () => {
  // Stabil dolaşımlı (arrest riski olmayan) senaryo ile ventilatör CO₂ fiziğini doğrula
  const sc = CLINICAL_SCENARIOS.find((s) => s.id === 'acute_tachycardia_htn') || CLINICAL_SCENARIOS[0];
  const iv = sc.initialVitals; const vent = createAcuteVentSettings(sc.patient, sc);
  const acil = createAcilPhysio(sc, vent, 1); const scen = { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak };
  const base = acilStep(acil, 30, vent, 0, scen).abs.etco2;
  vent.rate = Math.round(vent.rate * 1.8); acilStep(acil, 240, vent, 0, scen); const fast = acilStep(acil, 240, vent, 0, scen).abs.etco2;
  assert.ok(fast < base * 0.88, `EtCO₂ ${base.toFixed(0)} → ${fast.toFixed(0)}`);
  vent.rate = Math.max(6, Math.round(vent.rate / 3)); acilStep(acil, 300, vent, 0, scen); const slow = acilStep(acil, 300, vent, 0, scen).abs.etco2;
  assert.ok(slow > fast + 4, `EtCO₂ ${fast.toFixed(0)} → ${slow.toFixed(0)}`);
});
