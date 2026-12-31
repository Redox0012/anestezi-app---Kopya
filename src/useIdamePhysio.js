// İdame simülasyonunu fizyolojik hasta motoruna bağlar: ilaç/sıvı enjeksiyonu, ventilatör, uyaranlar,
// alerji ve kontrendikasyon reaksiyonları. Motor 1 sn'de bir (simülasyon hızı kadar sn) ilerletilir.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createPhysio, step as stepPhysio, snapshot, giveDrug, giveFluid, giveSpinal, setVolatile, setInputs,
  setStimulus, setAlveolarOxygen, triggerReaction, triggerMH, previewVentilation,
  assessDrug, parseTags, medicationInput, ventilatorInputs, noteArrestDrug, drainEvents,
} from './engines/physio/index.js';
export { infusionMgPerMin } from './engines/physio/index.js';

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

export function administer(sim, row, cfg = {}) {
  const input = medicationInput(row, sim.p.wt);
  if (!input.valid) return false;
  const label = String(row.drug || '');
  if (input.kind === 'fluid') {
    const kind = /alb[üu]min|kolloid|jelatin/i.test(label) ? 'colloid' : 'crystalloid';
    giveFluid(sim, input.value, kind);
    return true;
  }
  if (/dekstroz|dextrose/i.test(label) && (row.unit === 'g' || row.unit === 'mg')) {
    const g = row.unit === 'mg' ? Number(row.dose) / 1000 : Number(row.dose);
    sim.gluBolus.push({ d: 3 * g, t0: sim.t, rise: 60, tau: 1800 });
    return true;
  }
  if (/bikarbonat|bicarbonate/i.test(label)) {
    const mEq = Number(row.dose) || 0;
    sim.resp.P1 = Math.min(160, sim.resp.P1 + mEq * 0.12);
    sim.kBolus.push({ d: -0.5 * Math.min(2, Math.max(0.2, mEq / 50)), t0: sim.t, rise: 120, tau: 1500 });
    sim.cv.bd = Math.max(0, sim.cv.bd - mEq * 0.12);
    return true;
  }
  if (/ins[üu]lin/i.test(label) && (row.unit === 'IU' || row.unit === 'U')) {
    const iu = Number(row.dose) || 0;
    sim.kBolus.push({ d: -Math.min(1.4, Math.max(0.2, 0.09 * iu)), t0: sim.t, rise: 300, tau: 3600 });
    sim.gluBolus.push({ d: -6 * iu, t0: sim.t, rise: 300, tau: 3600 });
    return true;
  }
  if (/lipid|intralipid/i.test(label) && (row.unit === 'mL' || row.unit === 'mL/kg')) {
    const ml = row.unit === 'mL/kg' ? Number(row.dose) * sim.p.wt : Number(row.dose);
    giveDrug(sim, 'lipid_emulsion', ml * 200, { sec: 45 });
    return true;
  }
  if (input.kind === 'record-only') return true;
  if (input.kind === 'volatile') { setVolatile(sim, input.key, input.value); return true; }
  if (input.kind === 'infusion') { giveDrug(sim, input.key, 0, { infusion: true, rateMgPerMin: input.value }); return true; }
  if (input.key === 'bupivacaine_sys') {
    if (/Spinal/.test(cfg.airway || '') && input.value <= 25) { giveSpinal(sim, input.value); return true; }
    const intravascular = input.value / sim.p.wt > 2.5;
    giveDrug(sim, input.key, input.value * (intravascular ? 0.7 : 0.3), { sec: intravascular ? 120 : 900 });
    return true;
  }
  if (input.key === 'lidocaine_sys') { noteArrestDrug(sim, 'lidocaine_sys', input.value); giveDrug(sim, input.key, input.value, { sec: 60 }); return true; }
  noteArrestDrug(sim, input.key, input.value);
  giveDrug(sim, input.key, input.value * (input.key === 'salbutamol' ? 0.12 : 1), input.key === 'salbutamol' ? { sec: 300 } : input.key === 'dantrolene' ? { sec: 45 } : undefined);
  return true;
}

export function applyRecordedMedication(sim, row, cfg) {
  if (!row.applicationId || sim.extra.given.has(row.applicationId)) return false;
  if (!administer(sim, row, cfg)) return false;
  sim.extra.given.add(row.applicationId);
  const issues = assessDrug(sim.extra.tags, row.drug, { age: sim.p.age, technique: /Spinal/.test(cfg.airway) ? 'spinal' : '' });
  issues.forEach((issue) => {
    sim.extra.safety.push({ drug: row.drug, level: issue.level, code: issue.code, text: issue.text, teach: issue.teach, reacted: Boolean(issue.reaction), at: sim.t });
    if (issue.reaction) sim.extra.pending.push({ at: sim.t + issue.reaction.delaySec, reaction: issue.reaction });
  });
  return true;
}

function applyContext(sim, c) {
  const device = c.airway === 'ETT' || c.airway === 'LMA' ? c.airway : 'none';
  if (Number.isFinite(Number(c.ventSettings?.sevo)) && c.step !== 'emergence') {
    setVolatile(sim, 'sevoflurane', Number(c.ventSettings.sevo));
  }
  setInputs(sim, {
    ...ventilatorInputs(c.ventSettings, device),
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
  const [live, setLive] = useState({ id: null, snap: null, safety: [], findings: [], events: [] });

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const c = latest.current;
      applyContext(sim, c);
      const snap = stepPhysio(sim, c.speed || 1);
      const events = drainEvents(sim);
      setLive({ id: sim.id, snap, safety: [...sim.extra.safety], findings: describeFindings(snap), events });
    }, 1000);
    return () => clearInterval(id);
  }, [running, sim, latest]);

  const current = live.id === sim.id ? live : { id: sim.id, snap: snapshot(sim), safety: [], findings: [] };
  const s = current.snap;
  const vitals = {
    hr: Math.round(s.hr), systolic: Math.round(s.sbp), diastolic: Math.round(s.dbp),
    spo2: Math.round(s.spo2), etco2: Math.round(s.etco2), temp: Math.round(s.temp * 10) / 10,
  };
  const mechanics = previewVentilation(sim, ventilatorInputs(cfg.ventSettings, cfg.airway));
  const peepTotal = (cfg.airway === 'ETT' || cfg.airway === 'LMA' ? Number(cfg.ventSettings?.peep) || 0 : 0) + mechanics.peepi;
  const respiratoryState = {
    rate: Math.max(0, Math.round(mechanics.rr)), tidalVolume: Math.round(mechanics.vt), minuteVentilation: mechanics.mv,
    peakPressure: mechanics.ppeak, plateauPressure: mechanics.pplat, autoPeep: mechanics.peepi, drivingPressure: Math.max(0, mechanics.pplat - peepTotal),
    compliance: mechanics.mech.C, resistance: mechanics.mech.R, tau: mechanics.mech.tau, pmean: mechanics.pmean, recruit: s.recruit, spo2: s.spo2, etco2: s.etco2,
  };
  const applyMedication = (row) => {
    const applied = applyRecordedMedication(sim, row, cfg);
    if (applied) {
      const snap = snapshot(sim);
      setLive({ id: sim.id, snap, safety: [...sim.extra.safety], findings: describeFindings(snap) });
    }
    return applied;
  };
  return { snap: s, vitals, respiratoryState, safety: current.safety, findings: current.findings, sim, applyMedication };
}
