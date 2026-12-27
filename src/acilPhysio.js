// Acil simülasyonu için gerçek fizyolojik ilaç, patoloji ve ventilatör katmanı.
// Başlangıç değerleri senaryoya göre kalibre edilir; sonrasında FiO₂, PEEP, RR, VT, İ:E,
// recruitment, ilaçlar, sıvılar ve fiziksel müdahaleler doğrudan hasta motorunu sürer.
import {
  createPhysio, step, giveDrug, giveFluid, setInputs, snapshot, setVolatile,
  solveExtraShunt, previewVentilation, resolveDrug, ventilatorInputs,
  parseTags, assessDrug, parseAge, triggerMH, triggerReaction, startRecruitment,
  callCode, startCpr, stopCpr, rotateCompressor, attachDefibrillator, rhythmCheck, defibrillate,
  noteArrestDrug, arrestSnapshot, arrestReport, drainEvents, scheduleReaction, enterArrest,
} from './engines/physio/index.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const FLUID = /ringer|plasmalyte|salin|nacl|kristaloid|izotonik/i;
const COLLOID = /albumin|jelatin|kolloid|hes\b/i;
const BLOOD = /eritrosit|kan ürün|suspansiyon|prbc|tam kan|\btdp\b|\bffp\b|taze donmuş plazma|plazma|trombosit/i;

function applyVent(sim, vent) {
  setInputs(sim, ventilatorInputs(vent));
}

export function previewAcilVentilation(acil, vent) {
  if (!acil) return null;
  return previewVentilation(acil.sim, {
    ...ventilatorInputs(vent),
    laryngospasm: (acil.pathology?.lary ?? 0) * 0.28,
    extraB: acil.extraBBase ?? 0,
  });
}

/** Hedef Ppeak'i mevcut ventilatör ayarlarında yakalayacak extraB değerini ikiye bölme ile bulur. */
function solveExtraB(sim, targetPpeak, vent, lary = 0) {
  const inp = { ...ventilatorInputs(vent), laryngospasm: lary * 0.28 };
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

export function createAcilPhysio(scenario, vent, run, clinicalContext = null, opts = {}) {
  const iv = scenario.initialVitals;
  const pt = scenario.patient;
  const path = scenario.pathology || {};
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
    opts,
  );
  sim.extra = { tags };
  sim.arrestDisabled = true; // kalibrasyon adımları sırasında arrest riski birikmez
  applyVent(sim, vent);

  // Senaryonun doğal volatil / nöromüsküler başlangıç düzeyi
  if (Number.isFinite(path.sevoDial)) setVolatile(sim, 'sevoflurane', path.sevoDial);
  else if (iv.bis < 55) setVolatile(sim, 'sevoflurane', 2.0);
  else if (iv.bis < 75 && path.kind !== 'opioid_apnea' && path.kind !== 'residual_nmb') setVolatile(sim, 'sevoflurane', 1.1);

  if (path.kind === 'residual_nmb') giveDrug(sim, 'rocuronium', path.rocuroniumMg ?? 0.4 * pt.weight, { sec: 10 });
  else if (iv.tof !== undefined && iv.tof < 60) giveDrug(sim, 'rocuronium', 0.6 * pt.weight);

  setInputs(sim, { refPeep: Number(vent.peep) || 0 });
  step(sim, path.nmbSettleSec ?? (path.kind === 'residual_nmb' || (iv.tof !== undefined && iv.tof < 60) ? 1650 : 600));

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
    extraBBase: 0,
    extraShuntBase: 0,
    vco2MultBase: 1,
    lastScen: { spo2: iv.spo2, etco2: iv.etco2, ppeak: iv.ppeak },
    pathology: {
      lary: 0,
      vagal: 0,
      lipidSink: 0,
      kind: path.kind || scenario.id,
      bleedMlMin: 0,
    },
  };

  // Gerçek patolojileri motor içine kalibrasyondan önce tanımla
  const kind = path.kind || scenario.id;
  if (kind === 'mh' || scenario.id === 'mh_crisis') {
    triggerMH(sim, path.severity ?? 0.85);
    sim.mh.H = path.initH ?? 0.65;
  } else if (kind === 'anaphylaxis' || scenario.id === 'anaphylaxis') {
    triggerReaction(sim, 'anaphylaxis', path.severity ?? 0.82);
    sim.react.M = path.initM ?? 0.68;
  } else if (kind === 'bronchospasm' || scenario.id === 'severe_bronchospasm') {
    triggerReaction(sim, 'bronchospasm', path.severity ?? 0.72);
    sim.react.M = path.initM ?? 0.65;
  } else if (kind === 'laryngospasm' || scenario.id === 'laryngospasm') {
    acil.pathology.lary = path.severity ?? 0.88;
  } else if (kind === 'pneumo' || scenario.id === 'tension_pneumo') {
    setInputs(sim, { pneumo: true });
  } else if (kind === 'last' || scenario.id === 'last_toxicity') {
    giveDrug(sim, 'bupivacaine_sys', path.bupivacaineMg ?? 120, { sec: 10 });
  } else if (kind === 'high_spinal' || scenario.id === 'high_neuraxial_block') {
    sim.spinal = { t0: sim.t - 180, target: path.target ?? 0.92, F: path.initF ?? 0.85, dur: 5400 };
  } else if (kind === 'hemorrhage' || scenario.id === 'massive_hemorrhage') {
    sim.p.hb = path.initHb ?? 7.4;
    const bleed = path.bleedMlMin ?? 120;
    acil.pathology.bleedMlMin = bleed;
    setInputs(sim, { bleedMlMin: bleed });
    sim.cv.bv = clamp(sim.p.bv0 * (1 - (path.volumeDeficit ?? 0.24)), 0.4 * sim.p.bv0, sim.p.bv0);
  } else if (kind === 'deep_hypotension' || scenario.id === 'sudden_hypotension_shock') {
    sim.cv.bv = clamp(sim.p.bv0 * (1 - (path.volumeDeficit ?? 0.22)), 0.45 * sim.p.bv0, sim.p.bv0);
  } else if (kind === 'vagal_bradycardia' || scenario.id === 'severe_bradycardia') {
    acil.pathology.vagal = path.vagal ?? 0.92;
    setInputs(sim, { vagalStim: acil.pathology.vagal });
  } else if (kind === 'tachycardia_htn' || scenario.id === 'acute_tachycardia_htn') {
    sim.cv.symPulse = path.symp ?? 0.85;
  } else if (kind === 'tube_obstruction' || scenario.id === 'ett_kink_obstruction') {
    // Yüksek direnç extraB üzerinden kalibre edilir; tüp düzeltme/suction ile düşer.
    acil.pathology.tubeKink = true;
  } else if (kind === 'aspiration' || scenario.id === 'perioperative_aspiration') {
    triggerReaction(sim, 'aspiration', path.severity ?? 0.78);
    sim.react.M = path.initM ?? 0.6;
  } else if (kind === 'opioid_apnea' || scenario.id === 'pacu_opioid_apnea') {
    giveDrug(sim, 'fentanyl', (path.fentanylMcg ?? 420) / 1000, { sec: 15 });
  } else if (kind === 'hyperK' || scenario.id === 'hyperkalemic_crisis') {
    triggerReaction(sim, 'hyperK', path.severity ?? 0.82);
    sim.react.M = path.initM ?? 0.7;
  } else if (kind === 'pulmonary_edema' || scenario.id === 'acute_pulmonary_edema') {
    acil.extraShuntBase = path.extraShunt ?? 0.34;
  }

  // Başlangıç patolojisini dengeye oturtup sabit referans katsayılarını kalibre et.
  // Kalibrasyondan sonra ventilatör ve ilaç değişiklikleri bu katsayılarla savaşmadan doğal etki üretir!
  const initVco2Mult = kind === 'mh'
    ? clamp(iv.etco2 / Math.max(5, acil.ref.etco2) * 0.42, 0.2, 1.25)
    : clamp(iv.etco2 / Math.max(5, acil.ref.etco2), 0.2, 4);
  const initialExtraB = solveExtraB(sim, iv.ppeak, vent, acil.pathology.lary);
  const sh0 = solveExtraShunt(sim, acil.ref, clamp(iv.spo2, 40, 100));
  acil.initSpo2 = iv.spo2;
  acil.initEtco2 = iv.etco2;
  acil.initVco2Mult = initVco2Mult;
  acil.vco2MultBase = initVco2Mult;
  acil.extraBBase = initialExtraB;
  acil.extraShuntBase = Math.max(sh0.extra, path.extraShunt ?? 0);
  acil.targetExtraB = initialExtraB;
  acil.lastSolvedPpeak = iv.ppeak;
  setInputs(sim, {
    vco2Mult: acil.vco2MultBase,
    extraB: acil.extraBBase,
    extraShunt: acil.extraShuntBase,
    laryngospasm: acil.pathology.lary * 0.28,
    vagalStim: acil.pathology.vagal,
    ie: Number(vent.ie) || 2,
    refPeep: acil.refPeep,
  });
  acil.spo2Bias = acil.extraShuntBase > sh0.extra ? 0 : sh0.bias;
  step(sim, kind === 'opioid_apnea' ? 90 : kind === 'last' ? 35 : kind === 'mh' ? 75 : kind === 'hyperK' ? 90 : 240);

  // Kan gazı bağlamıyla fizyolojik iç durumu (PaCO₂, pH, K⁺, baz açığı) senkronize et
  const readBg = (label) => {
    const row = clinicalContext?.bloodGas?.find((b) => b.label === label);
    const val = Number.parseFloat(row?.value);
    return Number.isFinite(val) ? val : null;
  };
  const bgPaco2 = readBg('PaCO₂');
  const bgK = readBg('K⁺');
  const bgPh = readBg('pH');
  if (kind === 'mh') {
    const targetP1 = bgPaco2 ?? 66;
    sim.resp.P1 = clamp(targetP1, 35, 95);
    sim.resp.B2 = clamp(targetP1 - 6, 35, 85);
    sim.cv.bd = bgPh !== null ? clamp((7.4 - 0.0085 * (sim.resp.P1 - 40) - bgPh) / 0.012, 0, 8) : 2.5;
    sim.pH = clamp(7.4 - 0.0085 * (sim.resp.P1 - 40) - 0.012 * sim.cv.bd, 6.95, 7.5);
    sim.K = clamp(bgK ?? 5.6, 4.0, 6.4);
    sim.mh.H = Math.min(sim.mh.H, 0.52);
    // Hipermetabolik durumu dengede tut: ventilasyon artırılınca EtCO₂ düşsün, azaltılınca yükselsin
    acil.vco2MultBase = clamp(acil.vco2MultBase * 0.85, 0.35, 1.15);
    setInputs(sim, { vco2Mult: acil.vco2MultBase });
  } else if (kind === 'hyperK') {
    sim.K = clamp(bgK ?? 7.1, 6.2, 7.6);
    if (bgPaco2 !== null) { sim.resp.P1 = clamp(bgPaco2, 30, 80); sim.resp.B2 = sim.resp.P1; }
    sim.cv.bd = bgPh !== null ? clamp((7.4 - 0.0085 * (sim.resp.P1 - 40) - bgPh) / 0.012, 0, 10) : 3.0;
    sim.pH = clamp(7.4 - 0.0085 * (sim.resp.P1 - 40) - 0.012 * sim.cv.bd, 7.0, 7.45);
  } else if (kind === 'opioid_apnea' && bgPaco2 !== null) {
    sim.resp.P1 = clamp(bgPaco2, 40, 85);
    sim.resp.B2 = clamp(bgPaco2 - 4, 38, 75);
  }
  sim.cv.bd = Math.min(sim.cv.bd, 6);
  const s0 = snapshot(sim);
  sim.arrestDisabled = false; sim.arrestRisk = 0; sim.irr = 0;
  acil.initK = sim.K;
  // Arrest riski ekranda görülen duruma göre hesaplanır: motor değeri -> senaryo değeri ofsetleri
  // Aşırı ofsetlerin (örn. HR -72 veya MAP +34) oluşmaması için güvenli sınırlar kullanılır
  sim.cal = {
    map: clamp((iv.bpDia * 2 + iv.bpSys) / 3 - s0.map, -25, 35),
    dbp: clamp(iv.bpDia - s0.dbp, -20, 25),
    hr: clamp(iv.hr - s0.hr, -45, 45),
    sa: clamp((acil.spo2Bias + (iv.spo2 - Math.min(100, s0.spo2 + acil.spo2Bias))) / 100, -0.2, 0.25),
  };
  acil.initEtco2Raw = s0.etco2;
  acil.etcoScale = clamp(iv.etco2 / Math.max(5, s0.etco2), 0.2, 2.5);
  acil.spo2Cal = iv.spo2 - Math.min(100, s0.spo2 + acil.spo2Bias);
  acil.ppeakCal = clamp(iv.ppeak - s0.ppeak, -10, 12);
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

/** Senaryoya özel havayolu/patoloji/fiziksel müdahaleleri doğrudan motora yansıtır. */
export function relieveAcilPathology(acil, actionId) {
  if (!acil) return;
  const { sim } = acil;
  if (actionId === 'stop_gas') {
    Object.keys(sim.vol || {}).forEach((k) => setVolatile(sim, k, 0));
  }
  if (actionId === 'stop_allergen' && sim.react?.kind === 'anaphylaxis') {
    sim.react.sev = Math.min(sim.react.sev, 0.42);
  }
  if (actionId === 'cpap_o2' || actionId === 'cpap_mask') {
    acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.35);
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.65);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.78);
  }
  if (actionId === 'larson' || actionId === 'jaw_thrust' || actionId === 'bvm_jaw' || actionId === 'bvm_o2') {
    acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.35);
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.72);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.85);
    sim.inputs.maneuver = 1;
  }
  if (actionId === 'propofol_deepen') {
    acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.6);
  }
  if (actionId === 'succinylcholine_break' || actionId === 'spasm_break') {
    acil.pathology.lary = 0;
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.3);
  }
  if (actionId === 'bronchodilator' || actionId === 'bronchodilator_plan') {
    if (sim.react?.kind === 'bronchospasm') {
      sim.react.sev = Math.min(sim.react.sev, 0.15);
      sim.react.M = Math.min(sim.react.M, 0.2);
    }
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.35);
  }
  if (actionId === 'needle_decomp') {
    setInputs(sim, { pneumo: false });
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.25);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.4);
  }
  if (actionId === 'stop_insufflation') {
    acil.pathology.vagal = 0;
    setInputs(sim, { vagalStim: 0 });
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.65);
  }
  if (actionId === 'suction') {
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.5);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.82);
  }
  if (actionId === 'intubate' || actionId === 'airway_o2' || actionId === 'airway_support' || actionId === 'bvm_vent') {
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.7);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.82);
    sim.inputs.maneuver = 1;
    if (actionId === 'bvm_vent') sim.inputs.fio2 = Math.max(sim.inputs.fio2, 0.8);
  }
  if (actionId === 'stop_allergen' && sim.react?.kind === 'anaphylaxis') {
    sim.react.sev = Math.min(sim.react.sev, 0.42);
  }
  if (actionId === 'rbc_unit' || actionId === 'rbc_transfusion') {
    giveFluid(sim, 300, 'blood');
  }
  if (actionId === 'tube_fix') {
    acil.pathology.tubeKink = false;
    acil.extraBBase = Math.max(0, acil.extraBBase * 0.15);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.45);
    acil.etcoScale = 1 + (acil.etcoScale - 1) * 0.2;
  }
  if (actionId === 'aspiration_pos' && sim.react?.kind === 'aspiration') {
    sim.react.sev = Math.min(sim.react.sev, 0.5);
  }
  if (actionId === 'surgical_control') {
    acil.pathology.bleedMlMin = 0;
    setInputs(sim, { bleedMlMin: 0 });
  }
  if (actionId === 'large_bore_iv') {
    giveFluid(sim, 250, 'crystalloid');
  }
  if (actionId === 'rbc_unit' || actionId === 'rbc_transfusion') {
    giveFluid(sim, 300, 'blood');
  }
  if (actionId === 'ffp_unit') {
    giveFluid(sim, 250, 'colloid');
  }
  if (actionId === 'stop_transfusion' && sim.react) {
    sim.react.sev = Math.min(sim.react.sev, 0.35);
  }
  if (actionId === 'active_warming') {
    setInputs(sim, { warming: true, exposure: 0.25 });
    sim.temp = Math.min(36.8, sim.temp + 0.8);
  }
  if (actionId === 'cooling' || actionId === 'active_cooling') {
    setInputs(sim, { warming: false, exposure: 1.0 });
    sim.temp = Math.max(36.6, sim.temp - 1.1);
  }
  if (actionId === 'trendelenburg' || actionId === 'left_tilt') {
    giveFluid(sim, 300, 'crystalloid');
    if (sim.spinal && actionId === 'left_tilt') {
      sim.spinal.target = Math.max(0.45, sim.spinal.target - 0.18);
    }
  }
  if (actionId === 'head_up') {
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.82);
  }
  if (actionId === 'recruit') {
    startRecruitment(sim, 30);
    acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.72);
  }
}

function perMinuteMg(dose, unit, wt) {
  switch (unit) {
    case 'mcg/kg/dk': return (dose * wt) / 1000;
    case 'mg/kg/dk': return dose * wt;
    case 'mcg/kg/sa': return (dose * wt) / 1000 / 60;
    case 'mg/kg/sa': return dose * wt / 60;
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

/** İlacı motora verir. true dönerse etkisi motor tarafından hesaplanır. */
export function acilGive(acil, drug, dose, unit, wt) {
  if (!acil || !(dose > 0)) return false;
  const { sim } = acil;
  const label = `${drug.id} ${drug.name || ''}`;
  if (unit === 'mL' || unit === 'mL/kg') {
    const ml = unit === 'mL/kg' ? dose * wt : dose;
    if (BLOOD.test(label)) { giveFluid(sim, ml, 'blood'); return true; }
    if (COLLOID.test(label)) { giveFluid(sim, ml, 'colloid'); return true; }
    if (FLUID.test(label)) { giveFluid(sim, ml, 'crystalloid'); return true; }
    if (/lipid|intralipid/i.test(label)) {
      // Lipid emülsiyonu (%20 = 200 mg/mL): fizyoloji motoruna verilir + akut lipid sink etkisi
      const ratio = clamp(ml / Math.max(40, wt * 1.5), 0.25, 1.5);
      giveDrug(sim, 'lipid_emulsion', ml * 200, { sec: 45 });
      ['bupivacaine_sys', 'ropivacaine', 'lidocaine_sys'].forEach((k) => {
        const d = sim.drugs[k];
        if (d) {
          d.a = d.a.map((v) => v * Math.max(0.18, 1 - 0.55 * ratio));
          d.ce *= Math.max(0.2, 1 - 0.5 * ratio);
          d.cp *= Math.max(0.2, 1 - 0.5 * ratio);
        }
      });
      acil.pathology.lipidSink = clamp(acil.pathology.lipidSink + ratio, 0, 1);
      return true;
    }
    return false;
  }

  // Özel metabolik acil ilaçlar (glukoz/K+/asidoz eksenleri doğrudan motorda)
  if (/dekstroz|dextrose/i.test(label) && (unit === 'g' || unit === 'mg')) {
    const g = unit === 'mg' ? dose / 1000 : dose;
    sim.gluBolus.push({ d: 3 * g, t0: sim.t, rise: 60, tau: 1800 });
    return true;
  }
  if (/bikarbonat|bicarbonate/i.test(label)) {
    // Bedel: HCO₃⁻ → CO₂ üretir (ventilasyon yetersizse PaCO₂ yükselir), K⁺ hücre içine geçer
    sim.resp.P1 = Math.min(160, sim.resp.P1 + dose * 0.12);
    sim.kBolus.push({ d: -0.5 * clamp(dose / 50, 0.2, 2), t0: sim.t, rise: 120, tau: 1500 });
    sim.cv.bd = Math.max(0, sim.cv.bd - dose * 0.12);
    if (sim.react?.kind === 'hyperK') {
      sim.react.sev = Math.max(0.1, sim.react.sev * 0.72);
      sim.react.M = Math.max(0.1, sim.react.M * 0.72);
    }
    return true;
  }
  if (/ins[üu]lin/i.test(label) && (unit === 'IU' || unit === 'U')) {
    // Bedel: K⁺ düşer ama glukoz da düşer (dekstroz verilmezse hipoglisemi)
    sim.kBolus.push({ d: -clamp(0.09 * dose, 0.2, 1.4), t0: sim.t, rise: 300, tau: 3600 });
    sim.gluBolus.push({ d: -6 * dose, t0: sim.t, rise: 300, tau: 3600 });
    if (sim.react?.kind === 'hyperK') {
      sim.react.sev = Math.max(0.05, sim.react.sev * 0.55);
      sim.react.M = Math.max(0.05, sim.react.M * 0.55);
    }
    return true;
  }

  const key = resolveDrug(drug.id) || resolveDrug(drug.name);
  if (!key) return false;
  if (unit === '%') { setVolatile(sim, key, dose); return true; }
  const perMin = perMinuteMg(dose, unit, wt);
  if (perMin !== null) { giveDrug(sim, key, 0, { infusion: true, rateMgPerMin: perMin }); return true; }
  const mg = bolusMg(dose, unit, wt, key);
  if (mg === null) return false;
  noteArrestDrug(sim, key, mg);
  if (sim.arrest?.active && !(sim.arrest.cprOn && sim.t >= sim.arrest.pauseUntil)) {
    (sim.events ||= []).push({ t: sim.t, type: 'drug_waiting', text: `${drug.name} verildi ancak KPR olmadığı için dolaşıma ulaşmıyor — KPR başlat!`, level: 'warning' });
  }
  const sal = key === 'salbutamol' ? 0.12 : 1;
  const injectOpts = key === 'salbutamol' ? { sec: 300 } : key === 'dantrolene' ? { sec: 45 } : undefined;
  giveDrug(sim, key, mg * sal, injectOpts);

  // Doğrudan patoloji-ilaç etkileşimleri (ek olarak fizyoloji motoru PK/PD'si çalışır)
  if (key === 'furosemide') acil.extraShuntBase = Math.max(0, acil.extraShuntBase * 0.72);
  if (acil.scenarioId === 'laryngospasm') {
    if (key === 'succinylcholine') acil.pathology.lary = 0;
    else if (key === 'propofol') acil.pathology.lary = Math.max(0, acil.pathology.lary - 0.6);
  }
  if (key === 'sugammadex' && acil.scenarioId === 'residual_nmb') {
    acil.etcoScale = 1 + (acil.etcoScale - 1) * 0.25;
  }
  if (key === 'salbutamol' || key === 'epinephrine' || key === 'ketamine' || key === 'magnesium_sulfate') {
    if (acil.scenarioId === 'severe_bronchospasm' || acil.scenarioId === 'anaphylaxis') {
      acil.extraBBase = Math.max(0, acil.extraBBase * (key === 'epinephrine' ? 0.35 : 0.45));
      acil.etcoScale = 1 + (acil.etcoScale - 1) * 0.35;
      if (sim.react && (sim.react.kind === 'bronchospasm' || sim.react.kind === 'anaphylaxis')) {
        sim.react.sev = Math.max(0.1, sim.react.sev * 0.45);
        sim.react.M = Math.max(0.1, sim.react.M * 0.5);
      }
    }
  }
  if (key === 'dantrolene' && acil.scenarioId === 'mh_crisis') {
    acil.vco2MultBase = Math.max(0.55, acil.vco2MultBase * 0.5);
    if (sim.mh) sim.mh.H = Math.min(sim.mh.H, 0.32);
  }
  if (['esmolol', 'labetalol', 'metoprolol', 'fentanyl', 'remifentanil', 'propofol', 'nitroglycerin', 'nitroprusside', 'dexmedetomidine'].includes(key) && acil.scenarioId === 'acute_tachycardia_htn') {
    sim.cv.symPulse = Math.max(0, sim.cv.symPulse * (['propofol', 'fentanyl', 'remifentanil', 'dexmedetomidine'].includes(key) ? 0.45 : 0.35));
  }
  return true;
}

/** Senaryo kaynaklı hacim açığı tahmini */
export function volumeDeficitEstimate(iv, scenarioHr, scenarioSys) {
  return clamp(0.5 * Math.max(0, (iv.bpSys - scenarioSys) / iv.bpSys) + 0.25 * Math.max(0, (scenarioHr - iv.hr) / iv.hr), 0, 0.3);
}

/**
 * Gerçek fizyolojik adım: ventilatör ayarları (FiO₂, PEEP, RR, VT, İ:E, recruitment),
 * laringospazm/vagal uyarı ve ilaçlar sabit senaryo değerleriyle savaşmadan doğrudan etki üretir.
 */
export function acilStep(acil, dtSec, vent, deficit = 0, scen = null) {
  const { sim, ref } = acil;
  applyVent(sim, vent);

  const diff = deficit - acil.appliedDeficit;
  if (Math.abs(diff) > 1e-4) {
    sim.cv.bv = clamp(sim.cv.bv - diff * sim.p.bv0, 0.2 * sim.p.bv0, 1.3 * sim.p.bv0);
    acil.appliedDeficit = deficit;
  }

  // Eğer çağıran açıkça farklı bir senaryo hedefi verdiyse (eski test/uyumluluk modu)
  // yalnızca büyük fark varsa patolojik direnci güncelle; ventilatör ayarlarıyla savaşma.
  if (scen) {
    const prevPpeak = acil.lastSolvedPpeak;
    if (Number.isFinite(scen.ppeak) && prevPpeak !== undefined && Math.abs(scen.ppeak - prevPpeak) > 2.5) {
      acil.extraBBase = solveExtraB(sim, scen.ppeak, vent, acil.pathology.lary);
      acil.lastSolvedPpeak = scen.ppeak;
      acil.ppeakCal = 0;
    }
  }

  setInputs(sim, {
    vco2Mult: acil.vco2MultBase,
    extraB: acil.extraBBase,
    extraShunt: acil.extraShuntBase,
    laryngospasm: acil.pathology.lary * 0.28,
    vagalStim: acil.pathology.vagal,
    ie: Number(vent.ie) || 2,
    refPeep: acil.refPeep ?? (Number(vent.peep) || 0),
  });

  const s = step(sim, dtSec);
  const hRef = acil.hemoRef || ref;
  const ppeak = clamp(s.ppeak + acil.ppeakCal, 5, 65);
  const rawSpo2 = s.spo2 + acil.spo2Bias;
  const effSpo2Cal = acil.spo2Cal < 0 && (acil.initSpo2 ?? 98) < 96 && rawSpo2 > (acil.initSpo2 ?? 98)
    ? acil.spo2Cal * clamp((96 - rawSpo2) / Math.max(1, 96 - acil.initSpo2), 0, 1)
    : acil.spo2Cal;

  // EtCO₂ ölçeği MH/hiperventilasyon düzelince 1'e yumuşakça yaklaşır (ham değere göre)
  const rawInitEtco = acil.initEtco2Raw ?? acil.initEtco2;
  const etcoRecover = acil.initEtco2 > 45 && rawInitEtco > 0 && s.etco2 < rawInitEtco * 0.92
    ? clamp((rawInitEtco - s.etco2) / Math.max(5, rawInitEtco * 0.38), 0, 1)
    : 0;
  const effEtcoScale = 1 + (acil.etcoScale - 1) * (1 - etcoRecover * 0.95);

  return {
    hr: s.hr - hRef.hr,
    bpSys: s.sbp - hRef.sbp,
    bpDia: s.dbp - hRef.dbp,
    bis: s.bis - hRef.bis,
    tof: -(s.tof.block - hRef.tof) * 100,
    abs: {
      spo2: clamp(rawSpo2 + effSpo2Cal, 0, 100),
      etco2: Math.max(0, s.etco2 * effEtcoScale),
      ppeak,
      rr: s.rr,
    },
    snap: s,
  };
}

// ---------------------------------------------------------------------------------------------
// Arrest protokolü (motor: engines/physio/arrest.js)
// ---------------------------------------------------------------------------------------------
export const acilArrestState = (acil) => (acil ? arrestSnapshot(acil.sim) : null);
export const acilArrestReport = (acil) => (acil ? arrestReport(acil.sim) : { occurred: false, episodes: [], count: 0, outcome: null });
export const drainAcilEvents = (acil) => (acil ? drainEvents(acil.sim) : []);
export const acilCallCode = (acil) => callCode(acil.sim);
export const acilStartCpr = (acil) => startCpr(acil.sim);
export const acilStopCpr = (acil) => stopCpr(acil.sim);
export const acilRotateCompressor = (acil) => rotateCompressor(acil.sim);
export const acilAttachDefib = (acil) => attachDefibrillator(acil.sim);
export const acilRhythmCheck = (acil) => rhythmCheck(acil.sim);
export const acilShock = (acil, joules = 200) => defibrillate(acil.sim, joules);
export const acilForceArrest = (acil, cause, rhythm) => enterArrest(acil.sim, cause, rhythm);

/** İlaç-hasta uyumsuzluğunun (kontrendikasyon/alerji) fizyolojik sonucunu gecikmeli olarak başlatır. */
export function scheduleAcilReactions(acil, issues = []) {
  if (!acil) return [];
  const fired = [];
  issues.forEach((issue) => {
    if (!issue.reaction) return;
    const key = `${issue.code}`;
    acil.firedReactions ||= new Set();
    if (acil.firedReactions.has(key)) return;
    acil.firedReactions.add(key);
    scheduleReaction(acil.sim, issue.reaction, 30);
    fired.push(issue);
  });
  return fired;
}

/** Kan gazı için motor laboratuvar değerleri (K⁺, glukoz). */
export const getAcilLabs = (acil) => (acil ? { K: acil.sim.K, K0: acil.initK ?? 4.2, glucose: acil.sim.glucose } : null);
