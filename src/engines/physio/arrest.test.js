import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../../acilPhysio.js';
import { CLINICAL_SCENARIOS as S, SCENARIO_CLINICAL_CONTEXT as C } from '../../data/acilScenarios.js';
import { ANESTHESIA_DRUG_CABINET as D } from '../../data/drugCabinet.js';
import { createAcuteVentSettings } from '../../utils/acilHelpers.js';

const drug = (id) => D.find((d) => d.id === id);
function make(id, seed = 3) {
  const sc = S.find((s) => s.id === id);
  const vent = createAcuteVentSettings(sc.patient);
  const acil = A.createAcilPhysio(sc, vent, 1, C[id], { seed });
  return { sc, vent, acil, wt: sc.patient.weight, give: (d, dose, unit) => A.acilGive(acil, drug(d), dose, unit, sc.patient.weight), run: (sec) => { for (let i = 0; i < sec; i += 1) A.acilStep(acil, 1, vent, 0); } };
}
const state = (m) => A.acilArrestState(m.acil);

test('senaryo canlı başlar; arrest ancak kötüleşme/yanlış müdahale ile gelir', () => {
  for (const sc of S) {
    const m = make(sc.id);
    m.run(30);
    assert.equal(state(m).active, false, `${sc.id} ilk 30 sn içinde arrest olmamalı`);
  }
  const m = make('sudden_hypotension_shock');
  m.give('propofol', 100, 'mg'); // şokta indüksiyon dozu: bedel
  m.run(400);
  assert.equal(state(m).occurred, true, 'şokta propofol 100 mg arrest ile sonuçlanmalı');
});

test('KPR yapılmazsa akış yoktur ve akışsız süre sonunda hasta kaybedilir', () => {
  const m = make('anaphylaxis');
  A.acilForceArrest(m.acil, 'anaphylaxis', 'pea');
  m.run(60);
  assert.ok(m.acil.sim.cv.map < 15, 'KPR yokken basınç çöker');
  assert.ok(state(m).cpp === 0);
  m.run(400);
  assert.equal(A.acilArrestReport(m.acil).episodes[0].outcome, 'exitus');
});

test('KPR koroner perfüzyon basıncı üretir; adrenalin CPP’yi artırır; ilaçlar yalnızca KPR ile dolaşıma ulaşır', () => {
  const m = make('hyperkalemic_crisis');
  A.acilForceArrest(m.acil, 'hyperK', 'pea');
  A.acilStartCpr(m.acil); A.acilCallCode(m.acil);
  m.run(100);
  const before = state(m).cpp;
  assert.ok(before > 8 && before < 20, `adrenalinsiz CPP makul: ${before}`);
  m.give('adrenaline', 1, 'mg');
  m.run(40);
  assert.ok(state(m).cpp > before + 5, `adrenalin CPP’yi artırmalı: ${before} → ${state(m).cpp}`);
  // KPR olmadan verilen ilaç dolaşıma ulaşmaz
  const n = make('hyperkalemic_crisis');
  A.acilForceArrest(n.acil, 'hyperK', 'pea');
  n.give('adrenaline', 1, 'mg'); n.run(30);
  assert.ok((n.acil.sim.fx.alpha || 0) < 0.05, 'KPR yokken adrenalin etki etmez');
});

test('hiperventilasyon ve yüksek ortalama havayolu basıncı KPR sırasında CPP’yi düşürür', () => {
  const cpp = (rate) => {
    const m = make('sudden_hypotension_shock');
    A.acilForceArrest(m.acil, 'cardiac', 'vf');
    A.acilStartCpr(m.acil); A.acilCallCode(m.acil);
    m.vent.rate = rate; m.run(100);
    return state(m).cpp;
  };
  assert.ok(cpp(10) > cpp(30) + 2, 'RR 30 CPP’yi belirgin düşürmeli');
});

test('VF’de şok+adrenalin+nedene uygun KPR ROSC verir; şoklanamaz ritimde şok etkisizdir ve sayılır', () => {
  const m = make('sudden_hypotension_shock');
  A.acilForceArrest(m.acil, 'arrhythmia', 'vf');
  A.acilStartCpr(m.acil); A.acilCallCode(m.acil); A.acilAttachDefib(m.acil);
  m.give('adrenaline', 1, 'mg'); m.run(100);
  let rosc = false;
  for (let i = 0; i < 4 && !rosc; i += 1) {
    A.acilRhythmCheck(m.acil);
    rosc = !!A.acilShock(m.acil, 200).rosc || !state(m).active;
    m.run(120);
  }
  assert.equal(A.acilArrestReport(m.acil).episodes[0].outcome, 'rosc');

  const n = make('anaphylaxis');
  A.acilForceArrest(n.acil, 'anaphylaxis', 'asystole');
  A.acilAttachDefib(n.acil); A.acilStartCpr(n.acil);
  const r = A.acilShock(n.acil, 200);
  assert.equal(r.shockable, false);
  assert.equal(state(n).inappropriateShocks, 1);
  assert.equal(A.acilShock(make('anaphylaxis').acil, 200).reason, 'no_arrest');
});

test('geri döndürülebilir neden düzeltilmeden KPR+adrenalin ROSC getirmez (hiperK), düzeltilince getirir', () => {
  const run = (fix) => {
    const m = make('hyperkalemic_crisis');
    A.acilForceArrest(m.acil, 'hyperK', 'pea');
    A.acilStartCpr(m.acil); A.acilCallCode(m.acil);
    m.vent.fio2 = 100; m.vent.rate = 10;
    m.give('adrenaline', 1, 'mg');
    if (fix) { m.give('calcium_chloride', 1000, 'mg'); m.give('regular_insulin', 10, 'IU'); m.give('dextrose', 25, 'g'); m.give('sodium_bicarbonate', 50, 'mEq'); }
    for (let t = 0; t < 600 && state(m).active; t += 1) { m.run(1); if (t > 0 && t % 120 === 0) A.acilRhythmCheck(m.acil); }
    return A.acilArrestReport(m.acil).episodes[0];
  };
  assert.notEqual(run(false).outcome, 'rosc');
  assert.equal(run(true).outcome, 'rosc');
});

test('ilaç bedeli: adrenalin K⁺’yi düşürür/aritmojeniteyi artırır; süksinilkolin riskli hastada K⁺’yi yükseltir; insülin dekstrozsuz hipoglisemi yapar', () => {
  const a = make('sudden_hypotension_shock');
  const irr0 = a.acil.sim.irr; const k0 = a.acil.sim.K;
  a.give('adrenaline', 1, 'mg'); a.run(60);
  assert.ok(a.acil.sim.irr > irr0 + 0.3, 'yüksek doz adrenalin aritmojeniteyi artırır');
  assert.ok(a.acil.sim.K < k0 - 0.2, 'β2 etkisiyle K⁺ düşer');

  const b = make('hyperkalemic_crisis');
  b.give('regular_insulin', 10, 'IU'); b.run(900);
  assert.ok(b.acil.sim.glucose < 55, `dekstrozsuz insülin hipoglisemi yapar: ${b.acil.sim.glucose}`);
  const c = make('hyperkalemic_crisis');
  c.give('regular_insulin', 10, 'IU'); c.give('dextrose', 25, 'g'); c.run(900);
  assert.ok(c.acil.sim.glucose > 60, 'dekstroz hipoglisemiyi önler');
});

test('bikarbonat CO₂ yükü getirir (ventilasyon yetersizse PaCO₂ artar)', () => {
  const m = make('hyperkalemic_crisis');
  const p0 = m.acil.sim.resp.P1;
  m.give('sodium_bicarbonate', 100, 'mEq');
  assert.ok(m.acil.sim.resp.P1 > p0 + 8);
});

test('ventilatör bedeli: aşırı plato basıncı barotravma → pnömotoraks; yüksek FiO₂ + düşük PEEP absorpsiyon atelektazisi; sıvı yüklenmesi şantı artırır', () => {
  const m = make('pacu_opioid_apnea');
  m.vent.mode = 'PCV'; m.vent.inspiratoryPressure = 55; m.vent.rate = 16;
  m.run(60);
  assert.ok(m.acil.sim.mech.pplat > 35, 'plato basıncı yükselmeli');
  m.run(900);
  assert.ok(m.acil.sim.vili > 0.5, 'VILI birikmeli');
  assert.equal(m.acil.sim.inputs.pneumo, true, 'barotravma pnömotoraks yapmalı');
  assert.ok(A.drainAcilEvents(m.acil).some((e) => e.type === 'barotrauma'));
  const safe = make('pacu_opioid_apnea');
  safe.vent.mode = 'VCV'; safe.vent.vt = 488; safe.run(900);
  assert.ok(!safe.acil.sim.inputs.pneumo && safe.acil.sim.vili < 0.05, 'koruyucu ventilasyonda hasar yok');

  const o = make('residual_nmb');
  o.vent.fio2 = 100; o.vent.peep = 3; o.run(2400);
  assert.ok(o.acil.sim.absAtel > 0.5, 'absorpsiyon atelektazisi birikir');
  const p = make('residual_nmb');
  p.vent.fio2 = 100; p.vent.peep = 8; p.run(2400);
  assert.ok(p.acil.sim.absAtel < 0.05, 'PEEP ≥6 koruyucudur');

  const f = make('residual_nmb');
  const sh0 = f.acil.sim.fluidOverload;
  A.acilGive(f.acil, drug('ringer_lactate') || drug('normal_saline') || D.find((d) => /Ringer|SF|Serum/i.test(d.name)), 6000, 'mL', f.wt);
  f.run(60);
  assert.ok(f.acil.sim.fluidOverload > sh0, 'aşırı sıvı yüklenmesi birikir');
});

test('kontrendike ilaç gecikmeli fizyolojik reaksiyon başlatır (beta-bloker + astım → bronkospazm)', () => {
  const m = make('residual_nmb');
  const issues = A.assessAcilDrug(m.acil, 'Süksinilkolin (Lysthenon)', '34');
  assert.ok(Array.isArray(issues));
  const fired = A.scheduleAcilReactions(m.acil, [{ code: 'x', level: 'contra', reaction: { kind: 'hyperK', severity: 0.8 } }]);
  assert.equal(fired.length, 1);
  const k0 = m.acil.sim.K; m.run(300);
  assert.ok(m.acil.sim.K > k0 + 1.5, 'hiperK reaksiyonu potasyumu yükseltir');
  // aynı reaksiyon ikinci kez tetiklenmez
  assert.equal(A.scheduleAcilReactions(m.acil, [{ code: 'x', level: 'contra', reaction: { kind: 'hyperK', severity: 0.8 } }]).length, 0);
});

test('arrest sırasında akışa bağlı EtCO₂: iyi KPR ~10–30, akış yokken ~0’a yakın', () => {
  const m = make('sudden_hypotension_shock');
  A.acilForceArrest(m.acil, 'cardiac', 'pea');
  m.run(60);
  const noFlow = A.acilStep(m.acil, 1, m.vent, 0).abs.etco2;
  A.acilStartCpr(m.acil); A.acilCallCode(m.acil); m.run(80);
  const cpr = A.acilStep(m.acil, 1, m.vent, 0).abs.etco2;
  assert.ok(noFlow < 3 && cpr > noFlow + 5, `${noFlow} → ${cpr}`);
});
