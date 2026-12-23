// İdame simülasyonunu fizyolojik hasta motoruna bağlar: ilaç/sıvı enjeksiyonu, ventilatör, uyaranlar,
// alerji ve kontrendikasyon reaksiyonları. Motor 1 sn'de bir (simülasyon hızı kadar sn) ilerletilir.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createPhysio, step as stepPhysio, snapshot, giveDrug, giveFluid, giveSpinal, setVolatile, setInputs,
  setStimulus, setAlveolarOxygen, triggerReaction, triggerMH,
} from './engines/physio/engine.js';
import { assessDrug, parseTags } from './engines/physio/risk.js';
import { resolveDrug } from './engines/physio/drugs.js';

const useLatest = (value) => {
  const ref = useRef(value);
  useEffect(() => { ref.current = value; });
  return ref;
};

let simCounter = 0;

function buildSim(patient, profile, hemoglobin, interview) {
  const raw = {
    ...patient,
    history: `${patient.history || ''} ${interview?.history || ''}`,
    medications: interview?.medications || '',
    family: interview?.anesthesia || '',
  };
  const tags = parseTags({ allergy: patient.allergy, history: raw.history, medications: raw.medications, family: raw.family });
  const sim = createPhysio({ ...raw, tags }, {
    hr: profile.hr, sbp: profile.systolic, dbp: profile.diastolic, temp: profile.temp, hb: hemoglobin || undefined,
  });
  sim.id = ++simCounter;
  sim.extra = { tags, safety: [], pending: [], given: new Set(), step: 'anamnesis', stepStart: 0, lary: false };
  return sim;
}

const isInfusionUnit = (unit) => /\/(dk|sa)$/.test(unit || '');
function toMg(row, wt) {
  const dose = Number(row.dose);
  switch (row.unit) {
    case 'mg': return dose;
    case 'g': return dose * 1000;
    case 'mcg': return dose / 1000;
    case 'mg/kg': return dose * wt;
    case 'mcg/kg': return (dose * wt) / 1000;
    default: return dose;
  }
}
export function infusionMgPerMin(row, wt) {
  const dose = Number(row.dose);
  if (!(dose > 0)) return 0;
  switch (row.unit) {
    case 'mcg/kg/dk': return (dose * wt) / 1000;
    case 'mcg/kg/sa': return (dose * wt) / 1000 / 60;
    case 'mg/kg/dk': return dose * wt;
    case 'mg/kg/sa': return (dose * wt) / 60;
    case 'mg/dk': return dose;
    case 'mg/sa': return dose / 60;
    case 'mcg/dk': return dose / 1000;
    case 'mcg/sa': return dose / 1000 / 60;
    default: return (dose * wt) / 1000;
  }
}

export function administer(sim, row, cfg = {}) {
  const wt = sim.p.wt;
  const name = row.drug;
  const key = resolveDrug(name);
  const dose = Number(row.dose);
  if (/Ringer|Salin|NaCl|İzotonik|Kristaloid/i.test(name)) { giveFluid(sim, dose, 'crystalloid'); return; }
  if (!key) return;
  if (row.unit === '%') { setVolatile(sim, key, dose); return; }
  if (/Bupivakain/i.test(name)) {
    const mg = toMg(row, wt);
    if (/Spinal/.test(cfg.airway || '') && mg <= 25) { giveSpinal(sim, mg); return; }
    const intravascular = mg / wt > 2.5;
    giveDrug(sim, 'bupivacaine_sys', mg * (intravascular ? 0.7 : 0.3), { sec: intravascular ? 120 : 900 });
    return;
  }
  if (/Lidokain/i.test(name)) {
    if (isInfusionUnit(row.unit)) giveDrug(sim, 'lidocaine_sys', 0, { infusion: true, rateMgPerMin: infusionMgPerMin(row, wt) });
    else giveDrug(sim, 'lidocaine_sys', toMg(row, wt), { sec: 60 });
    return;
  }
  if (isInfusionUnit(row.unit)) { giveDrug(sim, key, 0, { infusion: true, rateMgPerMin: infusionMgPerMin(row, wt) }); return; }
  const mg = toMg(row, wt) * (key === 'salbutamol' ? 0.12 : 1); // inhaler: sistemik emilim küçük
  giveDrug(sim, key, mg, key === 'salbutamol' ? { sec: 300 } : undefined);
}

function injectNew(sim, cfg) {
  (cfg.medications || []).forEach((row, index) => {
    if (!row.confirmed || !row.drug || !(Number(row.dose) > 0)) return;
    const id = `${index}|${row.drug}|${row.dose}|${row.unit}|${row.appliedAt ?? ''}`;
    if (sim.extra.given.has(id)) return;
    sim.extra.given.add(id);
    administer(sim, row, cfg);
    const issues = assessDrug(sim.extra.tags, row.drug, { age: sim.p.age, technique: /Spinal/.test(cfg.airway) ? 'spinal' : '' });
    issues.forEach((issue) => {
      sim.extra.safety.push({ drug: row.drug, level: issue.level, code: issue.code, text: issue.text, teach: issue.teach, reacted: Boolean(issue.reaction), at: sim.t });
      if (issue.reaction) sim.extra.pending.push({ at: sim.t + issue.reaction.delaySec, reaction: issue.reaction });
    });
  });
}

function applyContext(sim, c) {
  const device = c.airway === 'ETT' || c.airway === 'LMA' ? c.airway : 'none';
  const vs = c.ventSettings;
  const peep = Number(vs.peep) || 0;
  setInputs(sim, {
    mode: device === 'none' ? 'SPONT' : vs.mode, rate: Number(vs.rate) || 12, vt: Number(vs.vt) || 450,
    peep: device === 'none' ? 0 : peep, fio2: device === 'none' ? 0.35 : (Number(vs.fio2) || 50) / 100,
    pInsp: Math.max(0, (Number(vs.inspiratoryPressure) || 15) - peep), device, ie: Number(vs.ie) || 2,
    posFactor: /trendelenburg|prone|yüzüstü|litotomi/i.test(c.position || c.patient.position || '') ? 0.9 : 1,
    pneumo: /laparoskop|pneumoperitoneum/i.test(c.patient.operation || '') && c.step === 'maintenance',
    warming: /^Evet/.test(c.warm || ''), fluidMlH: Number(c.fluidRate) || 0,
    lossMlH: sim.p.wt * (2.5 + (/Tip|Çapraz/.test(c.patient.blood || '') ? 3 : 0)),
    exposure: c.step === 'maintenance' ? 0.8 : 0.5,
  });
  const ex = sim.extra;
  if (ex.step !== c.step) {
    ex.step = c.step; ex.stepStart = sim.t;
    if (c.step === 'induction') {
      const pre = c.preoxygenation || '';
      setAlveolarOxygen(sim, /^Evet — %100/.test(pre) ? 0.88 : /^Evet/.test(pre) ? 0.55 : 0.145);
    }
    if (c.step === 'emergence') {
      Object.values(sim.vol).forEach((v) => { v.dial = 0; });
      Object.values(sim.drugs).forEach((d) => { d.inf = 0; });
    }
  }
  const since = sim.t - ex.stepStart;
  if (c.step === 'induction' && !ex.lary && device !== 'none' && sim.U_H > 0.9) {
    ex.lary = true; setStimulus(sim, 'laryngoscopy', 90);
  }
  if (c.step === 'maintenance') setStimulus(sim, since < 150 ? 'incision' : 'surgery', 5);
  if (c.step === 'emergence') setStimulus(sim, since < 120 ? 'closure' : device === 'ETT' ? 'extubation' : 'none', 5);
  sim.stimAirway = c.step === 'emergence' && device === 'ETT';
  // gecikmeli reaksiyonlar (anafilaksi, MH, hiperkalemi…)
  ex.pending = ex.pending.filter((p) => {
    if (sim.t < p.at) return true;
    if (p.reaction.kind === 'mh') triggerMH(sim, p.reaction.severity);
    else triggerReaction(sim, p.reaction.kind, p.reaction.severity);
    return false;
  });
}

function describeFindings(snap) {
  const out = [];
  const r = snap.reaction;
  if (r && (r.kind === 'anaphylaxis' || r.kind === 'histamine') && r.M > 0.2) out.push('Yüzde, boyunda ve gövdede yaygın kızarıklık/ürtiker; dudak ve göz çevresinde şişlik.');
  if (snap.bronchospasm > 0.3) out.push('Akciğerlerde wheezing; havayolu basıncı yükseldi, kapnografide eğimli (“köpekbalığı yüzgeci”) dalga.');
  if (r && r.kind === 'anaphylaxis' && snap.map < 60) out.push('Cilt soğuk ve soluk; nabız zayıf, tansiyon hızla düşüyor.');
  if (snap.mh > 0.2) out.push('EtCO₂ açıklanamayan biçimde yükseliyor, taşikardi var; çene/masseter kası sert, ısı artıyor.');
  if (r && r.kind === 'hyperK' && r.M > 0.3) out.push('EKG’de sivri T dalgaları ve genişleyen QRS; nabız yavaşlıyor.');
  if (snap.rigid > 0.3) out.push('Göğüs duvarı sertleşti; maske/balonla ventilasyon zor, havayolu basıncı yüksek.');
  if (snap.mech?.obstruct > 0.3) out.push('Horlama ve obstrüktif solunum: çene itme veya CPAP/hava yolu aracı gerekebilir.');
  if (snap.spinal > 0.7 && snap.map < 62) out.push('Hasta bulantılı ve baş dönmesi tarif ediyor; yüksek spinal blok ve hipotansiyon düşündürüyor.');
  if (snap.arrest) out.push('Nabız alınamıyor; dolaşım çöküşü. Temel/ileri yaşam desteği başlatılmalı.');
  return out;
}

export function useIdamePhysio(cfg) {
  const { patient, profile, hemoglobin, interview, runKey, running } = cfg;
  const sim = useMemo(
    () => buildSim(patient, profile, hemoglobin, interview),
    // runKey: aynı vaka yeniden başlatıldığında yeni hasta oluşturulur
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patient.id, runKey],
  );
  const latest = useLatest(cfg);
  const [live, setLive] = useState({ id: null, snap: null, safety: [], findings: [] });

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const c = latest.current;
      injectNew(sim, c);
      applyContext(sim, c);
      const snap = stepPhysio(sim, c.speed || 1);
      setLive({ id: sim.id, snap, safety: [...sim.extra.safety], findings: describeFindings(snap) });
    }, 1000);
    return () => clearInterval(id);
  }, [running, sim, latest]);

  const current = live.id === sim.id ? live : { id: sim.id, snap: snapshot(sim), safety: [], findings: [] };
  const s = current.snap;
  const vitals = {
    hr: Math.round(s.hr), systolic: Math.round(s.sbp), diastolic: Math.round(s.dbp),
    spo2: Math.round(s.spo2), etco2: Math.round(s.etco2), temp: Math.round(s.temp * 10) / 10,
  };
  const peepTotal = (Number(cfg.ventSettings?.peep) || 0) + s.peepi;
  const respiratoryState = {
    rate: Math.max(0, Math.round(s.rr)), tidalVolume: Math.round(s.vt), minuteVentilation: s.mv,
    peakPressure: s.ppeak, plateauPressure: s.pplat, autoPeep: s.peepi, drivingPressure: Math.max(0, s.pplat - peepTotal),
    compliance: s.mech?.C, resistance: s.mech?.R, tau: s.mech?.tau, pmean: s.pmean, recruit: s.recruit, spo2: s.spo2, etco2: s.etco2,
  };
  return { snap: s, vitals, respiratoryState, safety: current.safety, findings: current.findings, sim };
}
