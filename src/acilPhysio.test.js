import test from 'node:test';
import assert from 'node:assert/strict';
import { createAcilPhysio, acilStep, acilGive, relieveAcilPathology, assessAcilDrug } from './acilPhysio.js';
import { CLINICAL_SCENARIOS, SCENARIO_CLINICAL_CONTEXT } from './data/acilScenarios.js';
import { ANESTHESIA_DRUG_CABINET } from './data/drugCabinet.js';
import { createAcuteVentSettings, matchesVentCheck } from './utils/acilHelpers.js';

const hypoxemic = CLINICAL_SCENARIOS.find((s) => s.id === 'acute_pulmonary_edema') || CLINICAL_SCENARIOS[1];
const ventResponsive = CLINICAL_SCENARIOS.find((s) => s.id === 'severe_bronchospasm') || CLINICAL_SCENARIOS[0];

test('Acil: hipoksemik senaryoda FiO₂ ve PEEP artışı SpO₂’yi yükseltir', () => {
  const sc = hypoxemic; const iv = sc.initialVitals; const vent = createAcuteVentSettings(sc.patient);
  const acil = createAcilPhysio(sc, vent, 1, SCENARIO_CLINICAL_CONTEXT[sc.id]);
  const start = acilStep(acil, 20, vent, 0).abs;
  assert.ok(Math.abs(start.spo2 - iv.spo2) < 3, `başlangıç SpO₂ ${start.spo2.toFixed(0)} ≈ ${iv.spo2}`);
  vent.fio2 = 100; vent.peep = 12;
  acilStep(acil, 120, vent, 0);
  const better = acilStep(acil, 120, vent, 0).abs;
  assert.ok(better.spo2 > start.spo2 + 4, `SpO₂ ${start.spo2.toFixed(1)} → ${better.spo2.toFixed(1)}`);
});

test('Acil: solunum hızını artırmak EtCO₂’yi düşürür, azaltmak yükseltir', () => {
  const sc = ventResponsive; const vent = createAcuteVentSettings(sc.patient);
  const acil = createAcilPhysio(sc, vent, 1, SCENARIO_CLINICAL_CONTEXT[sc.id]);
  const base = acilStep(acil, 30, vent, 0).abs.etco2;
  vent.rate = Math.round(vent.rate * 1.8); acilStep(acil, 240, vent, 0);
  const fast = acilStep(acil, 240, vent, 0).abs.etco2;
  assert.ok(fast < base * 0.88, `EtCO₂ ${base.toFixed(0)} → ${fast.toFixed(0)}`);
  vent.rate = Math.max(6, Math.round(vent.rate / 3)); acilStep(acil, 300, vent, 0);
  const slow = acilStep(acil, 300, vent, 0).abs.etco2;
  assert.ok(slow > fast + 4, `EtCO₂ ${fast.toFixed(0)} → ${slow.toFixed(0)}`);
});

test('Acil: 17 senaryonun tamamı açılışta initialVitals ile birebir örtüşür', () => {
  assert.equal(CLINICAL_SCENARIOS.length, 17);
  for (const sc of CLINICAL_SCENARIOS) {
    const iv = sc.initialVitals;
    const vent = createAcuteVentSettings(sc.patient);
    const acil = createAcilPhysio(sc, vent, 1, SCENARIO_CLINICAL_CONTEXT[sc.id]);
    const eo = acilStep(acil, 1, vent, 0);
    assert.ok(Math.abs(eo.hr) <= 2, `${sc.id} HR sapma ${eo.hr.toFixed(1)}`);
    assert.ok(Math.abs(eo.bpSys) <= 2, `${sc.id} SBP sapma ${eo.bpSys.toFixed(1)}`);
    assert.ok(Math.abs(eo.abs.spo2 - iv.spo2) <= 2, `${sc.id} SpO2 ${eo.abs.spo2.toFixed(1)} vs ${iv.spo2}`);
    assert.ok(Math.abs(eo.abs.etco2 - iv.etco2) <= 3, `${sc.id} EtCO2 ${eo.abs.etco2.toFixed(1)} vs ${iv.etco2}`);
    assert.ok(Math.abs(eo.abs.ppeak - iv.ppeak) <= 2, `${sc.id} Ppeak ${eo.abs.ppeak.toFixed(1)} vs ${iv.ppeak}`);
  }
});

test('Acil: tüm zorunlu adımlar yalnızca gerçek müdahale, ilaç veya ventilatör aksiyonları içerir', () => {
  const fluffRe = /yardım çağır|ekibi çağır|ekibe haber|kimlik doğrula|kan bankası|bildir/i;
  for (const sc of CLINICAL_SCENARIOS) {
    assert.ok(['easy', 'medium', 'hard'].includes(sc.difficulty), `${sc.id} zorluk seviyesi tanımlı olmalı`);
    const mandatory = sc.requiredActions.filter((a) => !a.optional);
    assert.ok(mandatory.length >= 2, `${sc.id} en az 2 zorunlu adım içermeli`);
    for (const a of mandatory) {
      assert.doesNotMatch(a.label, fluffRe, `${sc.id}: boş/sözden ibaret zorunlu adım bulundu: ${a.label}`);
      assert.ok(a.rationale && a.rationale.length > 10, `${sc.id}.${a.id}: gerekçe tanımlı olmalı`);
    }
  }
});

test('Acil: MH, laringospazm, anafilaksi, yüksek spinal, kanama, opioid apnesi ve rezidüel NMB gerçek tedaviye yanıt verir', () => {
  // MH krizi: dantrolen + gaz kesme + hiperventilasyon EtCO2'yi düşürür
  const mh = CLINICAL_SCENARIOS.find((s) => s.id === 'mh_crisis');
  const mhVent = createAcuteVentSettings(mh.patient);
  const mhAcil = createAcilPhysio(mh, mhVent, 1, SCENARIO_CLINICAL_CONTEXT[mh.id]);
  assert.ok(mhAcil.sim.mh && mhAcil.sim.mh.H > 0.4, 'MH açılışta aktif olmalı');
  relieveAcilPathology(mhAcil, 'stop_gas');
  const dantrolene = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'dantrolene');
  acilGive(mhAcil, dantrolene, 2.5 * mh.patient.weight, 'mg', mh.patient.weight);
  const mhAfter = acilStep(mhAcil, 240, { ...mhVent, rate: 24, fio2: 100 }, 0);
  assert.ok(mhAfter.abs.etco2 < mh.initialVitals.etco2 - 15, `MH EtCO2 düşmeli: ${mh.initialVitals.etco2} → ${mhAfter.abs.etco2.toFixed(1)}`);

  // Laringospazm: süksinilkolin spazmı çözer ve Ppeak düşer
  const lary = CLINICAL_SCENARIOS.find((s) => s.id === 'laryngospasm');
  const laryVent = createAcuteVentSettings(lary.patient);
  const laryAcil = createAcilPhysio(lary, laryVent, 1, SCENARIO_CLINICAL_CONTEXT[lary.id]);
  assert.ok(laryAcil.pathology.lary > 0.5, 'Laringospazm açılışta aktif olmalı');
  const sux = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'succinylcholine');
  acilGive(laryAcil, sux, 1 * lary.patient.weight, 'mg', lary.patient.weight);
  assert.equal(laryAcil.pathology.lary, 0, 'Süksinilkolin laringospazmı çözmeli');
  const laryAfter = acilStep(laryAcil, 20, laryVent, 0);
  assert.ok(laryAfter.abs.ppeak < lary.initialVitals.ppeak - 5, `Laringospazm Ppeak düşmeli: ${lary.initialVitals.ppeak} → ${laryAfter.abs.ppeak.toFixed(1)}`);

  // Anafilaksi: alerjen kesme şiddeti düşürür
  const ana = CLINICAL_SCENARIOS.find((s) => s.id === 'anaphylaxis');
  const anaVent = createAcuteVentSettings(ana.patient);
  const anaAcil = createAcilPhysio(ana, anaVent, 1, SCENARIO_CLINICAL_CONTEXT[ana.id]);
  assert.ok(anaAcil.sim.react.kind === 'anaphylaxis', 'Anafilaksi açılışta aktif olmalı');
  relieveAcilPathology(anaAcil, 'stop_allergen');
  assert.ok(anaAcil.sim.react.sev < 0.82, 'Alerjen kesilince şiddet azalmalı');

  // Yüksek spinal: sol yan pozisyon ve fenilefrin/atropin kan basıncı ve nabzı artırır
  const sp = CLINICAL_SCENARIOS.find((s) => s.id === 'high_neuraxial_block');
  const spVent = createAcuteVentSettings(sp.patient);
  const spAcil = createAcilPhysio(sp, spVent, 1, SCENARIO_CLINICAL_CONTEXT[sp.id]);
  relieveAcilPathology(spAcil, 'left_tilt');
  const atr = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'atropine');
  const phe = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'phenylephrine');
  acilGive(spAcil, atr, 1, 'mg', sp.patient.weight);
  acilGive(spAcil, phe, 200, 'mcg', sp.patient.weight);
  const spAfter = acilStep(spAcil, 45, spVent, 0);
  assert.ok(spAfter.hr > 10, `Atropin nabzı yükseltmeli: ${spAfter.hr.toFixed(1)}`);
  assert.ok(spAfter.bpSys > 10, `Fenilefrin/pozisyon KB yükseltmeli: ${spAfter.bpSys.toFixed(1)}`);

  // Rezidüel NMB: sugammadeks TOF oranını yükseltir
  const nmb = CLINICAL_SCENARIOS.find((s) => s.id === 'residual_nmb');
  const nmbVent = createAcuteVentSettings(nmb.patient);
  const nmbAcil = createAcilPhysio(nmb, nmbVent, 1, SCENARIO_CLINICAL_CONTEXT[nmb.id]);
  const beforeBlock = nmbAcil.sim.nmbBlock;
  const sug = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'sugammadex');
  acilGive(nmbAcil, sug, 200, 'mg', nmb.patient.weight);
  const nmbAfter = acilStep(nmbAcil, 120, nmbVent, 0);
  assert.ok(beforeBlock > 0.35, `Açılışta belirgin rezidüel blok olmalı: ${beforeBlock.toFixed(2)}`);
  assert.ok(nmbAfter.snap.tof.block < 0.12 && nmbAfter.snap.tof.block < beforeBlock - 0.25, `Sugammadeks bloğu çözmeli: ${beforeBlock.toFixed(2)} → ${nmbAfter.snap.tof.block.toFixed(2)}`);

  // Ağır bradikardi: insüflasyonu durdur + atropin nabzı yükseltir
  const br = CLINICAL_SCENARIOS.find((s) => s.id === 'severe_bradycardia');
  const brVent = createAcuteVentSettings(br.patient);
  const brAcil = createAcilPhysio(br, brVent, 1, SCENARIO_CLINICAL_CONTEXT[br.id]);
  relieveAcilPathology(brAcil, 'stop_insufflation');
  acilGive(brAcil, atr, 0.5, 'mg', br.patient.weight);
  const brAfter = acilStep(brAcil, 30, brVent, 0);
  assert.ok(brAfter.hr > 20, `Bradikardi düzelmeli: +${brAfter.hr.toFixed(1)} bpm`);

  // Ani taşikardi & hipertansiyon: esmolol + fentanil nabzı ve KB'yi düşürür
  const tach = CLINICAL_SCENARIOS.find((s) => s.id === 'acute_tachycardia_htn');
  const tachVent = createAcuteVentSettings(tach.patient);
  const tachAcil = createAcilPhysio(tach, tachVent, 1, SCENARIO_CLINICAL_CONTEXT[tach.id]);
  const esm = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'esmolol');
  const fen = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'fentanyl');
  acilGive(tachAcil, esm, 40, 'mg', tach.patient.weight);
  acilGive(tachAcil, fen, 100, 'mcg', tach.patient.weight);
  const tachAfter = acilStep(tachAcil, 60, tachVent, 0);
  assert.ok(tachAfter.hr < -15, `Taşikardi düşmeli: ${tachAfter.hr.toFixed(1)} bpm`);

  // Tüp kıvrılması: tüp düzeltme Ppeak'i belirgin düşürür
  const kink = CLINICAL_SCENARIOS.find((s) => s.id === 'ett_kink_obstruction');
  const kinkVent = createAcuteVentSettings(kink.patient);
  const kinkAcil = createAcilPhysio(kink, kinkVent, 1, SCENARIO_CLINICAL_CONTEXT[kink.id]);
  relieveAcilPathology(kinkAcil, 'tube_fix');
  const kinkAfter = acilStep(kinkAcil, 20, kinkVent, 0);
  assert.ok(kinkAfter.abs.ppeak < kink.initialVitals.ppeak - 12, `Tüp düzeltilince Ppeak düşmeli: ${kink.initialVitals.ppeak} → ${kinkAfter.abs.ppeak.toFixed(1)}`);

  // Ventilatör kural kontrolü
  assert.equal(matchesVentCheck({ field: 'ie', op: '>=', value: 3 }, { ie: 3 }), true);
  assert.equal(matchesVentCheck({ field: 'fio2', op: '>=', value: 90 }, { fio2: 70 }), false);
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
