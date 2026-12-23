// Acil simülasyonu için fizyolojik "ilaç ve ventilatör katmanı".
// Senaryonun yazılı patolojisi (hedef vitaller) aynen korunur; ilaçların ve ventilatör ayarlarının etkisi
// fizyoloji motorundan hesaplanır ve senaryo hedeflerine fark (ofset) olarak eklenir.
import { createPhysio, step, giveDrug, giveFluid, setInputs, snapshot, setVolatile, solveExtraShunt } from './engines/physio/engine.js';
import { resolveDrug } from './engines/physio/drugs.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const FLUID = /ringer|plasmalyte|salin|nacl|kristaloid|izotonik/i;
const COLLOID = /albumin|jelatin|kolloid|hes\b/i;
const BLOOD = /eritrosit|kan ürün|suspansiyon|prbc|tam kan|\btdp\b|\bffp\b|taze donmuş plazma|plazma|trombosit/i;

function applyVent(sim, vent) {
  const peep = Number(vent.peep) || 0;
  setInputs(sim, {
    mode: vent.mode, rate: Number(vent.rate) || 12, vt: Number(vent.vt) || 450, peep,
    fio2: (Number(vent.fio2) || 50) / 100, ie: Number(vent.ie) || 2, pInsp: Math.max(0, (Number(vent.inspiratoryPressure) || 15) - peep), device: 'ETT',
  });
}

export function createAcilPhysio(scenario, vent, run) {
  const iv = scenario.initialVitals;
  const pt = scenario.patient;
  const sim = createPhysio(
    { ...pt, operation: pt.operation || scenario.title, tags: {} },
    { hr: iv.hr, sbp: iv.bpSys, dbp: iv.bpDia, temp: iv.temp },
  );
  applyVent(sim, vent);
  if (iv.bis < 55) setVolatile(sim, 'sevoflurane', 2.0); else if (iv.bis < 75) setVolatile(sim, 'sevoflurane', 1.1);
  if (iv.tof !== undefined && iv.tof < 60) giveDrug(sim, 'rocuronium', 0.6 * pt.weight);
  setInputs(sim, { refPeep: Number(vent.peep) || 0 });
  step(sim, iv.tof !== undefined && iv.tof < 60 ? 180 : 900);
  const acil = { sim, ref: snapshot(sim), run, appliedDeficit: 0, scenarioId: scenario.id, refPeep: Number(vent.peep) || 0, bScale: 1, etcoScale: 1, spo2Cal: 0, spo2Bias: 0 };
  // Senaryonun başlangıç patolojisine oturt (CO₂ depoları ve oksijenasyon dengeye gelsin), sonra farkı kalibre et.
  const scen0 = { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak };
  acilStep(acil, 300, vent, 0, scen0);
  const s0 = snapshot(sim);
  acil.bScale = clamp((iv.ppeak - acil.ref.ppeak) / Math.max(1, s0.ppeak - acil.ref.ppeak), 0.3, 3);
  acil.etcoScale = clamp(iv.etco2 / Math.max(5, s0.etco2), 0.5, 2);
  acil.spo2Cal = iv.spo2 - Math.min(100, s0.spo2 + acil.spo2Bias);
  acilStep(acil, 60, vent, 0, scen0);
  return acil;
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
  if (Math.abs(diff) > 1e-4) { sim.cv.bv = clamp(sim.cv.bv - diff * sim.p.bv0, 0.2 * sim.p.bv0, 1.3 * sim.p.bv0); acil.appliedDeficit = deficit; }
  const sh = solveExtraShunt(sim, ref, clamp(scen.spo2, 40, 100));
  setInputs(sim, {
    vco2Mult: clamp(scen.etco2 / Math.max(5, ref.etco2), 0.25, 4),
    extraB: clamp(((scen.ppeak - ref.ppeak) / 22) * acil.bScale, 0, 0.95),
    extraShunt: sh.extra,
    ie: Number(vent.ie) || 2,
    refPeep: acil.refPeep ?? (Number(vent.peep) || 0),
  });
  acil.spo2Bias = sh.bias;
  const s = step(sim, dtSec);
  return {
    hr: s.hr - ref.hr, bpSys: s.sbp - ref.sbp, bpDia: s.dbp - ref.dbp, bis: s.bis - ref.bis,
    tof: -(s.tof.block - ref.tof.block) * 100,
    abs: { spo2: clamp(s.spo2 + sh.bias + acil.spo2Cal, 0, 100), etco2: Math.max(0, s.etco2 * acil.etcoScale), ppeak: s.ppeak, rr: s.rr },
    snap: s,
  };
}
