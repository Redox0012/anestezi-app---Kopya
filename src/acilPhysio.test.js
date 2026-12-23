import test from 'node:test';
import assert from 'node:assert/strict';
import { createAcilPhysio, acilStep, acilGive, relieveAcilPathology, assessAcilDrug } from './acilPhysio.js';
import { CLINICAL_SCENARIOS, SCENARIO_CLINICAL_CONTEXT } from './data/acilScenarios.js';
import { ANESTHESIA_DRUG_CABINET } from './data/drugCabinet.js';
import { createAcuteVentSettings } from './utils/acilHelpers.js';

const hypoxemic = CLINICAL_SCENARIOS.find((s) => s.initialVitals.spo2 <= 94 && s.initialVitals.spo2 >= 80) || CLINICAL_SCENARIOS[1];
const ventResponsive = CLINICAL_SCENARIOS.find((s) => s.id === 'severe_bronchospasm') || CLINICAL_SCENARIOS.find((s) => s.id !== 'mh_crisis');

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
  const sc = ventResponsive; const iv = sc.initialVitals; const vent = createAcuteVentSettings(sc.patient, sc);
  const acil = createAcilPhysio(sc, vent, 1); const scen = { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak };
  const base = acilStep(acil, 30, vent, 0, scen).abs.etco2;
  vent.rate = Math.round(vent.rate * 1.8); acilStep(acil, 240, vent, 0, scen); const fast = acilStep(acil, 240, vent, 0, scen).abs.etco2;
  assert.ok(fast < base * 0.88, `EtCO₂ ${base.toFixed(0)} → ${fast.toFixed(0)}`);
  vent.rate = Math.max(6, Math.round(vent.rate / 3)); acilStep(acil, 300, vent, 0, scen); const slow = acilStep(acil, 300, vent, 0, scen).abs.etco2;
  assert.ok(slow > fast + 4, `EtCO₂ ${fast.toFixed(0)} → ${slow.toFixed(0)}`);
});

test('Acil: 21 senaryonun tamamı açılışta initialVitals ile birebir örtüşür', () => {
  for (const sc of CLINICAL_SCENARIOS) {
    const iv = sc.initialVitals;
    const vent = createAcuteVentSettings(sc.patient);
    const acil = createAcilPhysio(sc, vent, 1, SCENARIO_CLINICAL_CONTEXT[sc.id]);
    const eo = acilStep(acil, 1, vent, 0, { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak });
    assert.ok(Math.abs(eo.hr) <= 2, `${sc.id} HR sapma ${eo.hr.toFixed(1)}`);
    assert.ok(Math.abs(eo.bpSys) <= 2, `${sc.id} SBP sapma ${eo.bpSys.toFixed(1)}`);
    assert.ok(Math.abs(eo.abs.spo2 - iv.spo2) <= 2, `${sc.id} SpO2 ${eo.abs.spo2.toFixed(1)} vs ${iv.spo2}`);
    assert.ok(Math.abs(eo.abs.etco2 - iv.etco2) <= 3, `${sc.id} EtCO2 ${eo.abs.etco2.toFixed(1)} vs ${iv.etco2}`);
    assert.ok(Math.abs(eo.abs.ppeak - iv.ppeak) <= 2, `${sc.id} Ppeak ${eo.abs.ppeak.toFixed(1)} vs ${iv.ppeak}`);
  }
});

test('Acil: MH, laringospazm ve anafilaksi gerçek patolojiyle başlar ve hedef tedaviye yanıt verir', () => {
  // MH krizi: dantrolen + gaz kesme EtCO2 ve MH aktivitesini düşürür
  const mh = CLINICAL_SCENARIOS.find((s) => s.id === 'mh_crisis');
  const mhVent = createAcuteVentSettings(mh.patient);
  const mhAcil = createAcilPhysio(mh, mhVent, 1, SCENARIO_CLINICAL_CONTEXT[mh.id]);
  assert.ok(mhAcil.sim.mh && mhAcil.sim.mh.H > 0.4, 'MH açılışta aktif olmalı');
  relieveAcilPathology(mhAcil, 'stop_gas');
  const dantrolene = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'dantrolene');
  acilGive(mhAcil, dantrolene, 2.5 * mh.patient.weight, 'mg', mh.patient.weight);
  let mhAfter = null;
  for (let t = 0; t < 120; t += 1) {
    mhAfter = acilStep(mhAcil, 1, { ...mhVent, rate: mhVent.rate * 2 }, 0, { spo2: 98, etco2: 37, ppeak: 20 });
  }
  assert.ok(mhAfter.abs.etco2 < mh.initialVitals.etco2 - 25, `MH EtCO2 düşmeli: ${mh.initialVitals.etco2} → ${mhAfter.abs.etco2.toFixed(1)}`);

  // Laringospazm: süksinilkolin spazmı çözer
  const lary = CLINICAL_SCENARIOS.find((s) => s.id === 'laryngospasm');
  const laryVent = createAcuteVentSettings(lary.patient);
  const laryAcil = createAcilPhysio(lary, laryVent, 1, SCENARIO_CLINICAL_CONTEXT[lary.id]);
  assert.ok(laryAcil.pathology.lary > 0.5, 'Laringospazm açılışta aktif olmalı');
  const sux = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'succinylcholine');
  acilGive(laryAcil, sux, 1 * lary.patient.weight, 'mg', lary.patient.weight);
  assert.equal(laryAcil.pathology.lary, 0, 'Süksinilkolin laringospazmı çözmeli');

  // Anafilaksi: adrenalin ve alerjen kesme sonrası hemodinami düzelir
  const ana = CLINICAL_SCENARIOS.find((s) => s.id === 'anaphylaxis');
  const anaVent = createAcuteVentSettings(ana.patient);
  const anaAcil = createAcilPhysio(ana, anaVent, 1, SCENARIO_CLINICAL_CONTEXT[ana.id]);
  assert.ok(anaAcil.sim.react.kind === 'anaphylaxis', 'Anafilaksi açılışta aktif olmalı');
  relieveAcilPathology(anaAcil, 'stop_allergen');
  assert.ok(anaAcil.sim.react.sev < 0.82, 'Alerjen kesilince şiddet azalmalı');
});

test('Acil: assessAcilDrug hasta öyküsüne göre risk ve kontrendikasyon yakalar', () => {
  const mh = CLINICAL_SCENARIOS.find((s) => s.id === 'mh_crisis');
  const acil = createAcilPhysio(mh, createAcuteVentSettings(mh.patient), 1, {
    allergies: 'Yumurta alerjisi',
    comorbidities: 'Ailede malign hipertermi öyküsü, psödokolinesteraz eksikliği',
    medications: '',
  });
  const suxIssues = assessAcilDrug(acil, 'Süksinilkolin', mh.patient.age);
  assert.ok(suxIssues.some((i) => i.code === 'sux-mh' && i.level === 'contra'), 'MH ailesinde süksinilkolin contra olmalı');
  assert.ok(suxIssues.some((i) => i.code === 'sux-pchE'), 'Psödokolinesteraz eksikliğinde süksinilkolin uyarısı olmalı');
  const propIssues = assessAcilDrug(acil, 'Propofol', mh.patient.age);
  assert.ok(propIssues.some((i) => i.code === 'propofol-food-allergy'), 'Yumurta alerjisinde propofol caution olmalı');
});
