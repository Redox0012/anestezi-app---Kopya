// Acil simülasyonu için fizyolojik "ilaç ve ventilatör katmanı".
// Senaryonun yazılı patolojisi (hedef vitaller) korunur; ilaçların, patoloji çözülmesinin ve
// ventilatör ayarlarının etkisi fizyoloji motorundan hesaplanır ve senaryo hedeflerine yansıtılır.
import {
  createPhysio, step, giveDrug, giveFluid, setInputs, snapshot, setVolatile,
  solveExtraShunt, previewVentilation, resolveDrug, ventilatorInputs,
  parseTags, assessDrug, parseAge, triggerMH, triggerReaction,
} from './engines/physio/index.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const FLUID = /ringer|plasmalyte|salin|nacl|kristaloid|izotonik/i;
const COLLOID = /albumin|jelatin|kolloid|hes\b/i;
const BLOOD = /eritrosit|kan ürün|suspansiyon|prbc|tam kan|\btdp\b|\bffp\b|taze donmuş plazma|plazma|trombosit/i;

function applyVent(sim, vent) {
  setInputs(sim, ventilatorInputs(vent));
}

export function previewAcilVentilation(acil, vent) {
  return acil ? previewVentilation(acil.sim, ventilatorInputs(vent)) : null;
}

/** Hedef Ppeak'i mevcut ventilatör ayarlarında yakalayacak extraB değerini ikiye bölme ile bulur. */
function solveExtraB(sim, targetPpeak, vent) {
  const inp = ventilatorInputs(vent);
  const peakAt = (b) => previewVentilation(sim, { ...inp, extraB: b }).ppeak;
  const minPeak = peakAt(0);
  if (targetPpeak <= minPeak) return 0;
  let lo = 0;
  let hi = 3.0;
  if (targetPpeak >= peakAt(hi)) return hi;
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2;
    if (peakAt(mid) < targetPpeak) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function createAcilPhysio(scenario, vent, run, clinicalContext = null) {
  const iv = scenario.initialVitals;
  const pt = scenario.patient;
  const tags = parseTags({
    allergy: clinicalContext?.allergies || pt.allergy,
    history: pt.history,
    comorbidities: clinicalContext?.comorbidities,
    medications: clinicalContext?.medications || pt.medications,
    family: pt.family,
  });
  const sim = createPhysio(
    { ...pt, operation: pt.operation || scenario.title, tags },
    { hr: iv.hr, sbp: iv.bpSys, dbp: iv.bpDia, temp: iv.temp },
  );
  sim.extra = { tags };
  applyVent(sim, vent);
  if (iv.bis < 55) setVolatile(sim, 'sevoflurane', 2.0); else if (iv.bis < 75) setVolatile(sim, 'sevoflurane', 1.1);
  if (iv.tof !== undefined && iv.tof < 60) giveDrug(sim, 'rocuronium', 0.6 * pt.weight);
  setInputs(sim, { refPeep: Number(vent.peep) || 0 });
  step(sim, iv.tof !== undefined && iv.tof < 60 ? 180 : 900);

  const acil = {
    sim,
    ref: snapshot(sim),
    hemoRef: null,
    run,
    appliedDeficit: 0,
    scenarioId: scenario.id,
    refPeep: Number(vent.peep) || 0,
    etcoScale: 1,
    spo2Cal: 0,
    spo2Bias: 0,
    ppeakCal: 0,
    lastScen: { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak },
    pathology: { lary: 0 },
  };

  // Gerçek patolojileri motor içine kalibrasyondan önce tanımla ki hem açılış vitalleri birebir tutsun
  // hem de spesifik antidot/tedaviler (dantrolen, adrenalin vb.) fizyolojik olarak çalışsın.
  if (scenario.id === 'mh_crisis') {
    triggerMH(sim, 0.85);
    sim.mh.H = 0.65;
  } else if (scenario.id === 'anaphylaxis') {
    triggerReaction(sim, 'anaphylaxis', 0.82);
    sim.react.M = 0.68;
  } else if (scenario.id === 'severe_bronchospasm') {
    triggerReaction(sim, 'bronchospasm', 0.72);
    sim.react.M = 0.65;
  } else if (scenario.id === 'laryngospasm') {
    acil.pathology.lary = 0.85;
  }

  // Senaryonun başlangıç patolojisine oturt (CO₂ depoları ve oksijenasyon dengeye gelsin), sonra kalibre et.
  const initVco2Mult = clamp(iv.etco2 / Math.max(5, acil.ref.etco2), 0.2, 4);
  const initialExtraB = solveExtraB(sim, iv.ppeak, vent);
  const sh0 = solveExtraShunt(sim, acil.ref, clamp(iv.spo2, 40, 100));
  acil.initSpo2 = iv.spo2;
  acil.initEtco2 = iv.etco2;
  acil.initVco2Mult = initVco2Mult;
  acil.targetExtraB = initialExtraB;
  acil.lastSolvedPpeak = iv.ppeak;
  setInputs(sim, {
    vco2Mult: initVco2Mult,
    extraB: initialExtraB,
    extraShunt: sh0.extra,
    ie: Number(vent.ie) || 2,
    refPeep: acil.refPeep,
  });
  acil.spo2Bias = sh0.bias;
  step(sim, 300);

  const s0 = snapshot(sim);
  acil.etcoScale = clamp(iv.etco2 / Math.max(5, s0.etco2), 0.2, 2.5);
  acil.spo2Cal = iv.spo2 - Math.min(100, s0.spo2 + acil.spo2Bias);
  acil.ppeakCal = clamp(iv.ppeak - s0.ppeak, -5, 10);
  acil.hemoRef = {
    hr: s0.hr,
    sbp: s0.sbp,
    dbp: s0.dbp,
    bis: s0.bis,
    tof: s0.tof.block,
  };
  return acil;
}

export function getAcilHb(acil) {
  return acil?.sim?.p?.hb;
}

export function assessAcilDrug(acil, drugName, age) {
  if (!acil?.sim?.extra?.tags) return [];
  return assessDrug(acil.sim.extra.tags, drugName, { age: parseAge(age) });
}

/** Senaryoya özel havayolu/patoloji rahatlamasını motora yansıtır. */
export function relieveAcilPathology(acil, actionId) {
  if (!acil) return;
  const { sim } = acil;
  if (actionId === 'stop_gas' && sim.vol?.sevoflurane) {
    setVolatile(sim, 'sevoflurane', 0);
  }
  if (actionId === 'stop_allergen' && sim.react?.kind === 'anaphylaxis') {
    sim.react.sev = Math.min(sim.react.sev, 0.45);
  }
  if (actionId === 'larson' || actionId === 'cpap_o2') {
    acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.35);
  }
  if (actionId === 'propofol_deepen') {
    acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.6);
  }
  if (actionId === 'succinylcholine_break') {
    acil.pathology.lary = 0;
  }
  if (actionId === 'bronchodilator_plan' && sim.react?.kind === 'bronchospasm') {
    sim.react.sev = Math.min(sim.react.sev, 0.15);
    sim.react.M = Math.min(sim.react.M, 0.2);
  }
  if (actionId === 'needle_decomp') {
    setInputs(sim, { pneumo: false });
  }
}

function perMinuteMg(dose, unit, wt) {
  switch (unit) {
    case 'mcg/kg/dk': return (dose * wt) / 1000;
    case 'mg/kg/dk': return dose * wt;
    case 'mcg/kg/sa': return (dose * wt) / 1000 / 60;
    case 'mg/kg/sa': return (dose * wt) / 60;
    case 'mg/sa': return dose / 60;
    case 'mg/dk': return dose;
    case 'mcg/dk': return dose / 1000;
    default: return null;
  }
}

function bolusMg(dose, unit, wt, key) {
  switch (unit) {
    case 'mg': return dose;
    case 'mcg': return dose / 1000;
    case 'g': return dose * 1000;
    case 'mg/kg': return dose * wt;
    case 'mcg/kg': return (dose * wt) / 1000;
    case 'U': case 'IU': return key === 'vasopressin' ? dose * 0.0021 : null;
    default: return null;
  }
}

/** İlacı motora verir. true dönerse etkisi motor tarafından hesaplanır (eski sınıf-tabanlı etki atlanır). */
export function acilGive(acil, drug, dose, unit, wt) {
  if (!acil || !(dose > 0)) return false;
  const label = `${drug.id} ${drug.name || ''}`;
  if (unit === 'mL' || unit === 'mL/kg') {
    const ml = unit === 'mL/kg' ? dose * wt : dose;
    if (BLOOD.test(label)) { giveFluid(acil.sim, ml, 'blood'); return true; }
    if (COLLOID.test(label)) { giveFluid(acil.sim, ml, 'colloid'); return true; }
    if (FLUID.test(label)) { giveFluid(acil.sim, ml, 'crystalloid'); return true; }
    return false;
  }
  const key = resolveDrug(drug.id) || resolveDrug(drug.name);
  if (!key) return false;
  if (unit === '%') { setVolatile(acil.sim, key, dose); return true; }
  const perMin = perMinuteMg(dose, unit, wt);
  if (perMin !== null) { giveDrug(acil.sim, key, 0, { infusion: true, rateMgPerMin: perMin }); return true; }
  const mg = bolusMg(dose, unit, wt, key);
  if (mg === null) return false;
  const sal = key === 'salbutamol' ? 0.12 : 1;
  giveDrug(acil.sim, key, mg * sal, key === 'salbutamol' ? { sec: 300 } : undefined);
  // Laringospazm senaryosunda yeterli propofol/süksinilkolin spazmı doğrudan çözer.
  if (acil.scenarioId === 'laryngospasm') {
    if (key === 'succinylcholine') acil.pathology.lary = 0;
    else if (key === 'propofol') acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.6);
  }
  return true;
}

/** Senaryo kaynaklı hacim açığı tahmini (hipotansif/taşikardik hasta anesteziklere daha duyarlıdır). */
export function volumeDeficitEstimate(iv, scenarioHr, scenarioSys) {
  return clamp(0.5 * Math.max(0, (iv.bpSys - scenarioSys) / iv.bpSys) + 0.25 * Math.max(0, (scenarioHr - iv.hr) / iv.hr), 0, 0.3);
}

/**
 * Senaryo hedeflerini (EtCO₂, SpO₂, tepe basıncı) patolojik parametrelere çevirir; böylece ventilatör
 * ayarları (FiO₂, PEEP, RR, VT, İ:E) bu patolojik zemin üzerinde fizyolojik olarak yanıt verir.
 * scen: { spo2, etco2, ppeak } senaryonun kendi (ilaç/ventilatörden bağımsız) hedefleri.
 */
export function acilStep(acil, dtSec, vent, deficit, scen) {
  const { sim, ref } = acil;
  applyVent(sim, vent);
  const diff = deficit - acil.appliedDeficit;
  if (Math.abs(diff) > 1e-4) {
    sim.cv.bv = clamp(sim.cv.bv - diff * sim.p.bv0, 0.2 * sim.p.bv0, 1.3 * sim.p.bv0);
    acil.appliedDeficit = deficit;
  }

  const targetSpo2 = clamp(scen.spo2, 40, 100);
  const targetEtco2 = clamp(scen.etco2, 10, 95);
  const targetPpeak = clamp(scen.ppeak, 5, 60);

  // Senaryo hedefi belirgin şekilde düzeldiyse (müdahale/antidot sonrası), kompartmanları
  // makul hızda yeni dengeye yaklaştır ki kullanıcı monitörde dakikalarca beklemek zorunda kalmasın.
  const prev = acil.lastScen || { spo2: targetSpo2, etco2: targetEtco2, ppeak: targetPpeak };
  const alpha = 1 - Math.exp(-dtSec / 14);
  const sh = solveExtraShunt(sim, ref, targetSpo2);
  const effSpo2Cal = acil.spo2Cal < 0 && (acil.initSpo2 ?? 98) < 96 && targetSpo2 > (acil.initSpo2 ?? 98)
    ? acil.spo2Cal * clamp((96 - targetSpo2) / Math.max(1, 96 - acil.initSpo2), 0, 1)
    : acil.spo2Cal;
  const initEtco = acil.initEtco2 ?? targetEtco2;
  const etcoRecoveryFrac = Math.abs(targetEtco2 - initEtco) < 0.2
    ? 0
    : clamp(Math.abs(targetEtco2 - initEtco) / Math.max(8, Math.abs(35 - initEtco)), 0, 1);
  const effEtcoScale = 1 + (acil.etcoScale - 1) * (1 - etcoRecoveryFrac);
  const baseVco2 = acil.initVco2Mult ?? clamp(initEtco / Math.max(5, ref.etco2), 0.2, 4);
  const recoveredVco2 = targetEtco2 / Math.max(5, ref.etco2 * effEtcoScale);
  const effVco2Mult = clamp(
    baseVco2 + (recoveredVco2 - baseVco2) * etcoRecoveryFrac,
    0.2,
    4,
  );
  const diffSpo2 = targetSpo2 - prev.spo2;
  const diffEtco2 = targetEtco2 - prev.etco2;
  if (Math.abs(diffSpo2) > 0.25) {
    const desiredSa = clamp((targetSpo2 - effSpo2Cal - sh.bias) / 100, 0.4, 0.995);
    sim.resp.spo2 += (desiredSa - sim.resp.spo2) * alpha * 0.6;
  }
  if (Math.abs(diffEtco2) > 0.25) {
    const targetP1 = clamp(targetEtco2 / Math.max(0.2, effEtcoScale * Math.max(0.3, 1 - sim.resp.fads)), 10, 130);
    sim.resp.P1 += (targetP1 - sim.resp.P1) * alpha * 0.55;
    sim.resp.B2 += (targetP1 - sim.resp.B2) * alpha * 0.35;
  }
  acil.lastScen = {
    spo2: Math.abs(diffSpo2) > 0.25 ? prev.spo2 + diffSpo2 * alpha : targetSpo2,
    etco2: Math.abs(diffEtco2) > 0.25 ? prev.etco2 + diffEtco2 * alpha : targetEtco2,
    ppeak: targetPpeak,
  };
  if (Math.abs(targetPpeak - (acil.lastSolvedPpeak ?? targetPpeak)) > 0.2) {
    acil.targetExtraB = solveExtraB(sim, targetPpeak, vent);
    acil.lastSolvedPpeak = targetPpeak;
    acil.ppeakCal = 0;
  }
  setInputs(sim, {
    vco2Mult: effVco2Mult,
    extraB: acil.targetExtraB ?? 0,
    extraShunt: sh.extra,
    ie: Number(vent.ie) || 2,
    refPeep: acil.refPeep ?? (Number(vent.peep) || 0),
  });
  acil.spo2Bias = sh.bias;

  const s = step(sim, dtSec);
  const hRef = acil.hemoRef || ref;
  const ppeak = clamp(s.ppeak + acil.ppeakCal, 5, 65);
  return {
    hr: s.hr - hRef.hr,
    bpSys: s.sbp - hRef.sbp,
    bpDia: s.dbp - hRef.dbp,
    bis: s.bis - hRef.bis,
    tof: -(s.tof.block - hRef.tof) * 100,
    abs: {
      spo2: clamp(s.spo2 + sh.bias + effSpo2Cal, 0, 100),
      etco2: Math.max(0, s.etco2 * effEtcoScale),
      ppeak,
      rr: s.rr,
    },
    snap: s,
  };
}
