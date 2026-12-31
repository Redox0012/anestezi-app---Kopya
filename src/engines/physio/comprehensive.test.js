import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhysio, giveDrug, setInputs, step, triggerReaction, resolveDrug, arrestSnapshot } from './index.js';
import { DRUGS } from './drugs.js';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { CLINICAL_SCENARIOS, SCENARIO_CLINICAL_CONTEXT } from '../../data/acilScenarios.js';
import { createAcilPhysio, acilGive, acilStep, relieveAcilPathology, acilArrestState } from '../../acilPhysio.js';
import { createAcuteVentSettings } from '../../utils/acilHelpers.js';

const drugById = (id) => ANESTHESIA_DRUG_CABINET.find((d) => d.id === id);

test('tüm 17 acil vaka doğru müdahale edildiğinde arreste girmez (hızlı ve gerçekçi 25 sn/adım)', () => {
  for (const mode of ['fast', 'realistic']) {
    for (const sc of CLINICAL_SCENARIOS) {
      const vent = createAcuteVentSettings(sc.patient);
      const acil = createAcilPhysio(sc, vent, 1, SCENARIO_CLINICAL_CONTEXT[sc.id], { seed: 3 });
      const reqs = sc.requiredActions.filter((r) => !r.optional);
      for (let t = 1; t <= 300; t += 1) {
        reqs.forEach((req, idx) => {
          const at = mode === 'fast' ? 5 : 20 + idx * 25;
          if (t !== at) return;
          relieveAcilPathology(acil, req.id);
          if (req.type === 'vent' && req.ventCheck) vent[req.ventCheck.field] = req.ventCheck.value;
          if (req.type === 'drug') {
            const id = req.drugId;
            const d = drugById(id);
            const min = req.minDoseByDrug?.[id] ?? req.minDose ?? 1;
            const cap = id === 'adrenaline' ? 0.1 : id === 'phenylephrine' ? 100 : id === 'atropine' ? 0.5 : id === 'esmolol' ? 40 : id === 'fentanyl' ? 100 : id === 'naloxone' ? 0.4 : id === 'dantrolene' ? sc.patient.weight * 2.5 : id === 'lipid_emulsion' ? sc.patient.weight * 1.5 : id === 'calcium_chloride' ? 1000 : id === 'sodium_bicarbonate' ? 50 : id === 'regular_insulin' ? 10 : id === 'furosemide' ? 40 : id === 'tranexamic_acid' ? 1000 : id === 'salbutamol' ? 2.5 : id === 'dexamethasone' ? 8 : id === 'midazolam' ? 3 : id === 'succinylcholine' ? sc.patient.weight * 0.5 : id === 'sugammadex' ? sc.patient.weight * 2 : (id === 'fluid_sf' || id === 'fluid_ringer') ? 1000 : min;
            acilGive(acil, d, Math.max(min, cap), d.defaultUnit, sc.patient.weight);
          }
        });
        acilStep(acil, 1, vent, 0);
      }
      assert.equal(acilArrestState(acil).occurred, false, `${sc.id} (${mode}) doğru tedavide arrest olmamalı`);
    }
  }
});

test('ilaç dolabındaki tüm farmakolojik ilaçlar fizyoloji motorunda tanımlı ve NaN üretmez', () => {
  const exempt = new Set(['sodium_bicarbonate', 'regular_insulin', 'dextrose', 'fluid_ringer', 'fluid_sf', 'plasmalyte', 'd5_half_ns', 'albumin']);
  for (const d of ANESTHESIA_DRUG_CABINET) {
    if (exempt.has(d.id)) continue;
    const key = resolveDrug(d.id) || resolveDrug(d.name);
    assert.ok(key && DRUGS[key], `eksik motor ilacı: ${d.id} (${d.name})`);
    if (DRUGS[key].cls === 'vol') continue;
    const s = createPhysio({ age: 40, weight: 70, height: 170 }, {}, { noVariability: true });
    giveDrug(s, key, Math.max(0.5, d.recPerKg ? d.recPerKg * 70 : 5));
    const snap = step(s, 30);
    for (const k of ['hr', 'sbp', 'dbp', 'map', 'spo2', 'etco2', 'pH', 'K', 'bis']) {
      assert.ok(Number.isFinite(snap[k]), `${d.id}.${k} sonlu değil: ${snap[k]}`);
    }
  }
});

test('yeni eklenen ilaçlar gerçek fizyolojik etki üretir', () => {
  // Dopamin: MAP ve HR artırır
  const sDop = createPhysio({ age: 45, weight: 70, height: 170 }, {}, { noVariability: true });
  const baseDop = step(sDop, 30);
  giveDrug(sDop, 'dopamine', 0, { infusion: true, rateMgPerMin: 0.7 }); // ~10 mcg/kg/dk
  const afterDop = step(sDop, 60);
  assert.ok(afterDop.map > baseDop.map + 5, `dopamin MAP: ${baseDop.map} -> ${afterDop.map}`);

  // Adenozin: kısa süreli belirgin HR düşüşü
  const sAdo = createPhysio({ age: 35, weight: 70, height: 170 }, {}, { noVariability: true });
  const baseAdo = step(sAdo, 20);
  giveDrug(sAdo, 'adenosine', 6, { sec: 2 });
  const peakAdo = step(sAdo, 4);
  assert.ok(peakAdo.hr < baseAdo.hr - 10, `adenozin HR: ${baseAdo.hr} -> ${peakAdo.hr}`);

  // Magnezyum sülfat: NMB'yi güçlendirir
  const runRoc = (withMg) => {
    const s = createPhysio({ age: 40, weight: 70, height: 170 }, {}, { noVariability: true });
    if (withMg) giveDrug(s, 'magnesium_sulfate', 3000, { sec: 60 });
    giveDrug(s, 'rocuronium', 28, { sec: 8 });
    return step(s, 180).tof.block;
  };
  assert.ok(runRoc(true) > runRoc(false), 'magnezyum rokuronyum bloğunu güçlendirmeli');

  // Lipid sink: Intralipid bupivakain düzeyini düşürür
  const runLip = (withLip) => {
    const s = createPhysio({ age: 40, weight: 70, height: 170 }, {}, { noVariability: true });
    giveDrug(s, 'bupivacaine_sys', 100, { sec: 10 });
    step(s, 20);
    if (withLip) giveDrug(s, 'lipid_emulsion', 20000, { sec: 30 });
    return step(s, 60).ce.bupivacaine_sys;
  };
  assert.ok(runLip(true) < runLip(false) * 0.7, 'lipid emülsiyonu bupivakain konsantrasyonunu düşürmeli');

  // Traneksamik asit: kan kaybını azaltır
  const runTxa = (withTxa) => {
    const s = createPhysio({ age: 50, weight: 75, height: 175 }, {}, { noVariability: true });
    setInputs(s, { bleedMlMin: 100 });
    if (withTxa) giveDrug(s, 'tranexamic_acid', 1500, { sec: 30 });
    return step(s, 240).bv;
  };
  assert.ok(runTxa(true) > runTxa(false) + 50, 'TXA kan hacmi kaybını azaltmalı');

  // Parasetamol: ateşli hastada sıcaklığı düşürür
  const runPara = (withPara) => {
    const s = createPhysio({ age: 40, weight: 70, height: 170 }, { temp: 38.8 }, { noVariability: true });
    if (withPara) giveDrug(s, 'acetaminophen', 1000, { sec: 30 });
    return step(s, 900).temp;
  };
  assert.ok(runPara(true) < runPara(false) - 0.08, 'parasetamol ateşi düşürmeli');

  // Feniramin: H1 blokajı aktif olur
  const sAnt = createPhysio({ age: 35, weight: 70, height: 170 }, {}, { noVariability: true });
  triggerReaction(sAnt, 'histamine', 0.6);
  giveDrug(sAnt, 'pheniramine', 45, { sec: 20 });
  step(sAnt, 60);
  assert.equal(sAnt.react.h1, true, 'feniramin H1 blokajı işaretlemeli');
});

test('arrestSnapshot pre-arrest risk nedenlerini üretir ve stabilizasyonda risk düşer', () => {
  const sc = CLINICAL_SCENARIOS.find((s) => s.id === 'severe_bradycardia');
  const vent = createAcuteVentSettings(sc.patient);
  const acil = createAcilPhysio(sc, vent, 1, SCENARIO_CLINICAL_CONTEXT[sc.id], { seed: 3 });
  acilStep(acil, 80, vent, 0);
  const warn = arrestSnapshot(acil.sim);
  assert.ok(warn.arrestRisk > 0.25 && warn.riskReasons.length > 0, 'düşük HR/OAB risk nedenlerini göstermeli');
  relieveAcilPathology(acil, 'stop_insufflation');
  acilGive(acil, drugById('atropine'), 1, 'mg', sc.patient.weight);
  vent.fio2 = 100;
  acilStep(acil, 60, vent, 0);
  const after = arrestSnapshot(acil.sim);
  assert.ok(after.arrestRisk < warn.arrestRisk, `stabilizasyonda arrest riski düşmeli: ${warn.arrestRisk} -> ${after.arrestRisk}`);
});

test('sevofluran vaporizatörü ve MAC fizyolojisi: dozla derinleşir, tansiyonu düşürür, yüksek FiO₂/O₂ flush atılımı hızlandırır', () => {
  const mkVent = () => {
    const s = createPhysio({ age: 40, weight: 70, height: 170 }, {}, { noVariability: true });
    setInputs(s, { mode: 'VCV', rate: 14, vt: 500, peep: 5, fio2: 0.5, device: 'ETT' });
    step(s, 30);
    return s;
  };
  const s = mkVent();
  const base = step(s, 1);
  giveDrug(s, 'sevoflurane', 3.0);
  const deep = step(s, 360);
  assert.ok(deep.mac > 0.8 && deep.sevo.et > 1.5, `MAC ve EtSevo yükselmeli: mac=${deep.mac}, et=${deep.sevo.et}`);
  assert.ok(deep.bis < 55 && deep.map < base.map * 0.88, `BIS ve MAP düşmeli: bis=${deep.bis}, map=${base.map}->${deep.map}`);

  // Yüksek FiO₂ + O₂ flush atılımı hızlandırır
  const runWashout = (fio2, o2Flush) => {
    const w = mkVent();
    giveDrug(w, 'sevoflurane', 3.0);
    step(w, 300);
    giveDrug(w, 'sevoflurane', 0);
    setInputs(w, { fio2, o2Flush });
    return step(w, 180).mac;
  };
  const lowO2Mac = runWashout(0.35, false);
  const highO2Mac = runWashout(1.0, true);
  assert.ok(highO2Mac < lowO2Mac * 0.85, `yüksek FiO₂/O₂ flush MAC atılımını hızlandırmalı: ${lowO2Mac.toFixed(2)} vs ${highO2Mac.toFixed(2)}`);
});

test('ventilasyon motoru: FGF, aşırı PEEP hemodinamisi, VCV vs PCV ve spontan apne gerçekçi çalışır', () => {
  // 1) Yüksek FGF atılımı hızlandırır
  const washWithFgf = (fgf) => {
    const s = createPhysio({ age: 40, weight: 70, height: 170 }, {}, { noVariability: true });
    setInputs(s, { mode: 'VCV', rate: 14, vt: 500, peep: 5, fio2: 0.6, fgf, device: 'ETT' });
    giveDrug(s, 'sevoflurane', 3.0);
    step(s, 240);
    giveDrug(s, 'sevoflurane', 0);
    return step(s, 120).mac;
  };
  assert.ok(washWithFgf(8) < washWithFgf(1) * 0.85, 'yüksek FGF sevo atılımını hızlandırmalı');

  // 2) Aşırı PEEP (>16) venöz dönüşü baskılayıp OAB'yi düşürür
  const sPeep = createPhysio({ age: 55, weight: 70, height: 170 }, {}, { noVariability: true });
  setInputs(sPeep, { mode: 'VCV', rate: 12, vt: 480, peep: 5, fio2: 0.5, device: 'ETT' });
  const normPeep = step(sPeep, 90);
  setInputs(sPeep, { peep: 18 });
  const hiPeep = step(sPeep, 90);
  assert.ok(hiPeep.map < normPeep.map - 3 && hiPeep.pplat > normPeep.pplat + 10, `aşırı PEEP MAP düşürmeli: ${normPeep.map} -> ${hiPeep.map}`);

  // 3) Bronkospazmda VCV Ppeak artırır, PCV VT düşürür
  const sMode = createPhysio({ age: 40, weight: 70, height: 170 }, {}, { noVariability: true });
  setInputs(sMode, { mode: 'VCV', rate: 14, vt: 500, peep: 5, fio2: 0.5, device: 'ETT', extraB: 1.5 });
  const vcv = step(sMode, 30);
  setInputs(sMode, { mode: 'PCV', pInsp: 14 });
  const pcv = step(sMode, 30);
  assert.ok(vcv.ppeak > pcv.ppeak + 5 && pcv.vt < vcv.vt - 40, `VCV Ppeak=${vcv.ppeak}, PCV VT=${pcv.vt}`);
});
