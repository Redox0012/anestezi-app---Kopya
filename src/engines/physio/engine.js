// Fizyolojik hasta motoru: PK/PD + dolaşım + ventilasyon/gaz değişimi + uçucu ajan alımı + reaksiyonlar.
// Tüm hesaplar sn cinsindendir; step(dt) küçük alt adımlarla ilerler. Eğitim amaçlı kalibre edilmiş bir modeldir.
import { clamp, hill, mulberry32, randn, o2sat, o2content, po2FromContent } from './util.js';
import { buildPatient } from './patient.js';
import { DRUGS, newFx, resolveDrug } from './drugs.js';
import { arrestStep, pendingStep, irritabilityTarget, arrestSnapshot, pushEvent } from './arrest.js';
import { volMac, computeMechanics, computeRespiratoryDrive, volatileGasStep, ventilationGasStep } from './ventilation.js';

const H = 0.5; // alt adım (sn)
const PB = 760;
const SUG_RATIO = { rocuronium: 3.58, vecuronium: 3.9 };
const HYPNOTIC_STIM = { none: 0, laryngoscopy: 1.3, incision: 1.0, surgery: 0.95, closure: 0.6, extubation: 1.0 };
const STIM_LEVEL = { none: 0.05, laryngoscopy: 1, incision: 0.9, surgery: 0.6, closure: 0.35, extubation: 0.8 };

export function createPhysio(rawPatient, base = {}, opts = {}) {
  const p = buildPatient(rawPatient, base);
  const rand = mulberry32(opts.seed ?? Math.floor(Math.random() * 4294967295));
  const ln = (sd) => Math.exp(randn(rand) * sd);
  if (rawPatient?.tags?.pseudoChE) p.cholinesterase = 0.04;
  p.var = opts.noVariability ? { hyp: 1, op: 1, cv: 1, resp: 1 } : { hyp: ln(0.15), op: ln(0.2), cv: ln(0.12), resp: ln(0.1) };
  const v0 = 0.8 * p.vo2;
  const va0 = (0.863 * v0) / 40;
  const vdA0 = p.vdAnat + p.vdApp * 0.5;
  const ve0 = (va0 + (p.rr0 * vdA0) / 1000) / 0.95;
  const C1 = v0 / 6;
  const s = {
    t: 0, p, rand,
    drugs: {}, vol: {}, fluids: [], spinal: null, react: null, mh: null, stim: { type: 'none', until: 0 },
    cv: { hr: p.hr0, S: 1, map: p.map0, sv: p.sv0, svr: p.svr0, co: p.co0, bv: p.bv0 * (1 - p.volumeDeficit), sbp: p.sbp0, dbp: p.dbp0, vagalHyp: 0, symPulse: 0, bd: 0, desSym: 0 },
    resp: { P1: 40, B2: 40, fao2: 0.14, spo2: 0.98, sa: 0.98, v0, ve0, va0, C1, C2: 12 * C1, g: (4 * v0) / 200, rr: p.rr0, vt: ve0 / p.rr0 * 1000, ve: ve0, va: va0, fads: 0.05, ppeak: 0, pplat: 0, peepi: 0, pmean: 0, pao2: 95, etco2: 38, vdTot: p.vdAnat },
    temp: base.temp || 36.6, t0Temp: base.temp || 36.6, nmbBlock: 0, nmbCountReady: 0, bis: 96, sedation: 0, analgesia: 0,
    recruit: 0, fx: newFx(), U_H: 0, U_A: 0, vdTot: 0, bronchoSpasm: 0, rigid: 0, extra: {},
    inputs: { mode: 'SPONT', rate: p.rr0, vt: ve0 / p.rr0 * 1000, peep: 0, fio2: 0.21, fgf: 3, o2Flush: false, pInsp: 0, device: 'none', maneuver: 0, posFactor: 1, pneumo: false, warming: false, bleedMlMin: 0, fluidMlH: 0, lossMlH: 0, laryngospasm: 0, vagalStim: 0, exposure: 0.5, ie: 2, extraB: 0, extraShunt: 0, vco2Mult: 1, refPeep: 5, recruitUntil: 0, volatileAccel: 1 },
    log: [],
    // Müdahale bedeli / ventilatör etkileri durumları
    K: p.flags.ckd ? 4.7 : 4.2, irr: 0, glucose: p.flags.diabetes ? 150 : 95, kBolus: [], gluBolus: [],
    events: [], pending: [], arrest: null, arrestHistory: [], arrestRisk: 0, arrestCount: 0, postRosc: null,
    tension: 0, vili: 0, absAtel: 0, baro: 0, fluidOverload: 0,
  };
  for (let i = 0; i < 4; i += 1) { const up = (p.vo2 / 1000) * (s.resp.fao2 / (s.resp.fao2 + 0.03)); s.resp.fao2 = clamp(0.21 - (1.5 * up) / va0, 0.06, 0.21); }
  s.base = { ...base };
  return s;
}

export const setInputs = (s, patch) => { s.inputs = { ...s.inputs, ...patch }; };
export const setStimulus = (s, type, seconds) => { s.stim = { type, until: s.t + seconds }; };
export const setAlveolarOxygen = (s, fao2) => { s.resp.fao2 = clamp(fao2, 0.02, 0.95); };

function pkRates(par) {
  return { v1: par.v1, k10: par.k10 / 60, k12: par.k12 / 60, k21: par.k21 / 60, k13: par.k13 / 60, k31: par.k31 / 60, ke0: par.ke0 / 60 };
}

/** doseMg: mg olarak toplam doz. sec: enjeksiyon süresi. */
export function giveDrug(s, name, doseMg, { sec, rateMgPerMin, infusion = false } = {}) {
  const key = typeof name === 'string' && DRUGS[name] ? name : resolveDrug(name);
  if (!key) return null;
  const def = DRUGS[key];
  if (def.cls === 'vol') { setVolatile(s, key, doseMg); return key; }
  if (!s.drugs[key]) s.drugs[key] = { key, def, par: pkRates(def.pk(s.p)), a: [0, 0, 0], ce: 0, cp: 0, pending: [], inf: 0 };
  const d = s.drugs[key];
  if (infusion) { d.inf = Math.max(0, (rateMgPerMin || 0) / 60); return key; }
  const dur = Math.max(2, sec ?? def.injectSec ?? 10);
  d.pending.push({ rate: doseMg / dur, left: dur });
  d.lastDoseMg = doseMg; d.lastAt = s.t; d.totalMg = (d.totalMg || 0) + doseMg;
  return key;
}
export function setVolatile(s, key, percent) {
  const def = DRUGS[key].vol;
  if (!s.vol[key]) s.vol[key] = { key, def, dial: 0, FI: 0, FA: 0, Ft: [0, 0, 0], ce: 0 };
  s.vol[key].dial = Math.max(0, Number(percent) || 0);
}
export function giveFluid(s, mL, kind = 'crystalloid') {
  const retain = kind === 'colloid' ? 0.9 : kind === 'blood' ? 1 : 0.28;
  const tau = kind === 'crystalloid' ? 1500 : 6000;
  s.fluids.push({ mL, t0: s.t, retain, tau, applied: 0 });
  // Hemodilüsyon: eritrosit dışı sıvılar Hb'yi seyreltir (bedel: taşıma kapasitesi düşer)
  if (kind !== 'blood') s.p.hb = Math.max(3, s.p.hb * s.cv.bv / (s.cv.bv + mL * retain));
  if (kind === 'blood') s.p.hb = Math.min(16, s.p.hb + (mL / 300) * 0.9 * (70 / s.p.wt) * 0.9);
}
export function giveSpinal(s, doseMg) {
  const p = s.p;
  const spread = (p.flags.pregnant ? 1.35 : 1) * (p.age > 65 ? 1.2 : 1) * (p.bmi > 32 ? 1.15 : 1) * (p.ht < 160 ? 1.08 : 1);
  s.spinal = { t0: s.t, target: clamp(0.25 + 0.85 * hill(doseMg * spread, 8, 1.5), 0.2, 1), F: 0, dur: 5400 * clamp(doseMg / 12, 0.6, 1.6) };
}
export function triggerReaction(s, kind, severity = 0.8) {
  if (s.react && s.react.kind === kind && s.react.sev >= severity) return;
  s.react = { kind, sev: clamp(severity, 0, 1), t0: s.t, M: s.react?.M || 0, h1: false };
  s.log.push({ t: s.t, text: `reaction:${kind}` });
}
export function triggerMH(s, severity = 0.9) { if (!s.mh) s.mh = { sev: severity, t0: s.t, H: 0 }; }
export const giveAdjunct = (s, what) => { if (s.react) s.react[what] = true; };

function drugStep(s, h) {
  // Arrestte KPR yoksa dolaşım olmadığından ilaçlar merkezi kompartmana ulaşmaz / dağılmaz.
  const noFlow = s.arrest?.active && !(s.arrest.cprOn && s.t >= s.arrest.pauseUntil);
  Object.values(s.drugs).forEach((d) => {
    if (noFlow) return;
    let input = d.inf;
    d.pending = d.pending.filter((b) => {
      const use = Math.min(h, b.left);
      input += b.rate * (use / h);
      b.left -= use;
      return b.left > 0.001;
    });
    const { k10, k12, k21, k13, k31, ke0, v1 } = d.par;
    let [a1, a2, a3] = d.a;
    a1 += input * h;
    const d1 = -(k10 + k12 + k13) * a1 + k21 * a2 + k31 * a3;
    const d2 = k12 * a1 - k21 * a2;
    const d3 = k13 * a1 - k31 * a3;
    a1 = Math.max(0, a1 + d1 * h); a2 = Math.max(0, a2 + d2 * h); a3 = Math.max(0, a3 + d3 * h);
    d.a = [a1, a2, a3];
    const scale = d.def.conc === 'ng' ? 1000 : 1;
    d.cp = (a1 / v1) * scale;
    const boost = d.def.sugBind && s.drugs.sugammadex && s.drugs.sugammadex.a[0] > 0.5 ? 9 : 1; // sugammadeks varken NMJ konsantrasyonu hızla boşalır (2 mg/kg ile ~2-3 dk'da TOF toparlanır)
    d.ce += (d.cp - d.ce) * (1 - Math.exp(-ke0 * boost * h));
    if (d.ce < 1e-6) d.ce = 0;
  });
  // Sugammadeks: stokiyometrik bağlanma (rokuronyum/vekuronyum merkezi kompartmandan çekilir)
  const sug = s.drugs.sugammadex;
  if (sug && sug.a[0] > 0) {
    Object.entries(SUG_RATIO).forEach(([k, ratio]) => {
      const d = s.drugs[k];
      if (!d || d.a[0] <= 0) return;
      const bind = Math.min(d.a[0], sug.a[0] / ratio) * (1 - Math.exp(-1 * h));
      d.a[0] -= bind; sug.a[0] -= bind * ratio;
    });
  }
  // Lipid emülsiyonu (Intralipid): lipofilik lokal anestezikleri (bupivakain, ropivakain, lidokain) plazmadan süpürür (lipid sink)
  const lip = s.drugs.lipid_emulsion;
  if (lip && lip.ce > 100 && !noFlow) {
    const sinkRate = clamp(lip.ce / 1200, 0, 1.5) * 0.045;
    ['bupivacaine_sys', 'ropivacaine', 'lidocaine_sys'].forEach((k) => {
      const d = s.drugs[k];
      if (!d || d.a[0] <= 0) return;
      const keep = Math.exp(-sinkRate * h);
      d.a[0] *= keep;
      d.cp *= keep;
      d.ce *= Math.exp(-sinkRate * 0.65 * h);
    });
  }
}

function volatileStep(s, h) {
  // volatileAccel: eğitim modlarında uçucu ajan dengelenmesini oynanabilir tempoya hızlandırır (varsayılan 1 = gerçek zaman)
  volatileGasStep(s, h * Math.max(1, Number(s.inputs.volatileAccel) || 1));
}

function collect(s) {
  const o = newFx();
  const p = s.p; const sens = (1 + (p.ageFactor - 1) * 0.7) * (1 + p.frailty * 0.6);
  // 1. geçiş: antagonistler
  Object.values(s.drugs).forEach((d) => { if (d.def.cls === 'antag') d.def.fx(d.ce, d.cp, o, p); });
  const antagOp = o.antagOp; const antagBz = o.antagBz;
  const raw = newFx();
  Object.values(s.drugs).forEach((d) => {
    if (d.def.cls === 'antag' || d.ce <= 0) return;
    let pot = 1; let ce = d.ce;
    if (d.def.cls === 'hyp' || d.def.cls === 'dissoc') pot = sens * s.p.var.hyp;
    if (d.def.cls === 'opioid') { pot = sens * s.p.var.op; ce *= 1 - antagOp; }
    if (d.key === 'midazolam' || d.key === 'diazepam') ce *= 1 - antagBz;
    if (['vaso', 'bb', 'vasodil', 'antiarr', 'obstetric'].includes(d.def.cls)) pot = s.p.var.cv;
    d.def.fx(ce * pot, d.cp * pot, raw, p);
  });
  Object.values(s.vol).forEach((v) => {
    const m = v.ce * s.p.var.hyp * sens; const dd = v.def;
    if (m <= 0.001) return;
    raw.hyp += m / 0.7;
    raw.anal += m / 1.0;
    raw.vdHyp = Math.max(raw.vdHyp, 0.9 * hill(m, 1.6, 2.2));
    raw.arDil = 1 - (1 - raw.arDil) * (1 - clamp(0.72 * dd.dep * hill(m, 1.2, 1.4), 0, 0.9));
    raw.venDil = 1 - (1 - raw.venDil) * (1 - 0.12 * dd.dep * hill(m, 1.2, 1.4));
    raw.cDep += 0.22 * dd.dep * hill(m, 1.35, 1.5);
    raw.symDep += 0.48 * dd.dep * hill(m, 1.1, 1.4);
    raw.condBlock += 0.15 * dd.dep * hill(m, 2.0, 2.2); // yüksek MAC'ta barorefleks körelir ve nabız düşer
    raw.bronchoD += 0.55 * hill(m, 1.0, 1.5);
    raw.bronchoC += dd.irritant * (p.flags.smoker || p.flags.asthma ? 0.5 : 0.1) * hill(m, 0.5, 2) * (s.stimAirway ? 1 : 0);
    if (dd.key === 'des' && s.cv.desSym > 0) raw.symAct += s.cv.desSym;
  });
  // Beta blokaj bedeli: reaktif havayolunda bronkospazm, anafilakside adrenalin yanıtı körelir
  const bbk = clamp(raw.betaBlock, 0, 1);
  if (bbk > 0.1) {
    if (p.flags.asthma || p.flags.copd || s.bronchoSpasm > 0.2) raw.bronchoC += 0.7 * bbk;
    raw.bronchoD *= 1 - 0.4 * bbk;
    raw.antiMast *= 1 - 0.5 * bbk;
  }
  raw.antagOp = antagOp; raw.antagBz = antagBz;
  return raw;
}

function nmbBlock(s, o) {
  const eqBase = o.nmbEq * (1 + 0.35 * clamp(o.nmbPot || 0, 0, 1));
  const neoE = clamp(o.neo, 0, 1);
  let block = 0;
  if (eqBase > 0) {
    const raw = hill(eqBase, 1, 4);
    const gate = 1 - hill(raw, 0.97, 20);
    const eq = eqBase * (1 - 0.5 * neoE * gate);
    block = hill(eq, 1, 4);
  }
  if (o.suxEq > 0) block = Math.max(block, hill(o.suxEq, 1, 3));
  return clamp(block, 0, 0.995);
}

// Calculate breath mechanics from current settings without advancing patient time.
// Gas exchange and monitor values continue to evolve through step().
export function previewVentilation(s, patch = {}) {
  const preview = { ...s, resp: { ...s.resp }, inputs: { ...s.inputs, ...patch } };
  const m = computeMechanics(preview, s.fx, preview.inputs, computeRespiratoryDrive(preview), s.vdTot, s.nmbBlock);
  return {
    rr: m.rr, vt: m.vt, mv: m.rr * m.vt / 1000, ppeak: m.ppeak, pplat: m.pplat,
    peepi: m.peepi, pmean: preview.resp.pmean, mech: m, recruit: s.recruit,
  };
}

export function step(s, dtSec) {
  let left = dtSec;
  while (left > 1e-6) { const h = Math.min(H, left); sub(s, h); left -= h; }
  return snapshot(s);
}

function sub(s, h) {
  const p = s.p; const inp = s.inputs; const cv = s.cv; const r = s.resp;
  s.t += h;
  pendingStep(s, { triggerReaction, triggerMH });
  drugStep(s, h);
  volatileStep(s, h);
  const o = collect(s);
  s.fx = o;
  // hızlı yük ölçüleri
  const reactM = s.react ? s.react.M : 0;
  void reactM;
  // ---- uyaran ve anestezi derinliği
  s.U_H = Math.max(0, o.hyp); s.U_A = Math.max(0, o.anal);
  const stimType = s.t < s.stim.until ? s.stim.type : 'none';
  const A = s.U_H * 0.55 + s.U_A * 0.9;
  const cS = HYPNOTIC_STIM[stimType] || 0.8;
  const stimIntensity = STIM_LEVEL[stimType] ?? 0.2;
  const resp = stimType === 'none' ? 0 : stimIntensity * (1 - (A ** 3) / ((A ** 3) + (cS ** 3)));
  s.stimResp = resp;
  const uh = s.U_H * (1 + 0.15 * Math.min(s.U_A, 3));
  const bis = 97 - 97 * (uh ** 2.3) / (1 + uh ** 2.3);
  s.bis = clamp(bis + (s.nmbBlock > 0.9 ? 0 : 3 * hill(0.4 - uh, 0.2, 2)), 0, 98);
  s.sedation = clamp((97 - s.bis) / 97, 0, 1);
  s.analgesia = clamp(1 - 1 / (1 + (s.U_A + 0.3 * s.U_H) ** 1.8), 0, 0.99);
  s.vdTot = 1 - (1 - o.vdOp) * (1 - o.vdHyp);
  s.vdTot = clamp(s.vdTot + 0.25 * o.vdOp * o.vdHyp, 0, 0.995);
  s.fx.vdOp = o.vdOp;
  // ---- nöromüsküler blok
  const block = nmbBlock(s, o);
  s.nmbBlock = block;

  // ---- reaksiyon / MH / spinal / sıvı
  if (s.react) {
    const rc = s.react; const ageT = s.t - rc.t0;
    let target = ageT < 1800 ? rc.sev : 0;
    if (rc.kind !== 'hyperK') target *= 1 - 0.85 * o.antiMast; // mast hücre stabilizasyonu hiperkalemiyi düzeltmez
    if (o.h1Block > 0.3) rc.h1 = true;
    if (rc.h1 && ageT > 240) target *= 0.85;
    const tau = target > rc.M ? 40 : (o.antiMast > 0.3 ? 90 : 420);
    rc.M += (target - rc.M) * (1 - Math.exp(-h / tau));
    if (rc.kind === 'anaphylaxis' || rc.kind === 'histamine') {
      const leak = (rc.kind === 'anaphylaxis' ? 0.045 : 0.006) * rc.M * p.bv0 * (h / 60);
      if (cv.bv > 0.6 * p.bv0) cv.bv -= leak;
    }
    if (rc.kind === 'anaphylaxis') s.bronchoSpasm = clamp(0.81 * rc.M * (1 - 0.8 * clamp(o.bronchoD, 0, 1)), 0, 0.95);
    else if (rc.kind === 'bronchospasm') s.bronchoSpasm = clamp(rc.M * (1 - 0.8 * clamp(o.bronchoD, 0, 1)), 0, 0.95);
    if (rc.kind === 'hyperK') {
      // K⁺ etkisi doğrudan gerçek serum potasyumuna (5.2 mmol/L üstü) ve kalsiyum korumasına bağlıdır
      rc.K = clamp((s.K - 5.2) / 2.2, 0, 1.2) * (1 - 0.9 * clamp(o.antiK, 0, 1));
    }
  } else s.bronchoSpasm = clamp(s.bronchoSpasm - 0.01 * h, 0, 1);
  if (s.mh) {
    const m = s.mh; const targ = m.sev * (1 - o.antiMH);
    m.H += (targ - m.H) * (1 - Math.exp(-h / (targ > m.H ? 480 : (o.antiMH > 0.3 ? 45 : 240))));
  }
  let spinalF = 0;
  if (s.spinal) {
    const sp = s.spinal; const age = s.t - sp.t0;
    const tgt = age < sp.dur ? sp.target : 0;
    sp.F += (tgt - sp.F) * (1 - Math.exp(-h / (age < 90 ? 1e9 : tgt > sp.F ? 140 : 2400)));
    spinalF = age < 60 ? 0 : sp.F;
  }
  // sıvılar
  let volAdd = 0;
  s.fluids.forEach((f) => {
    const ret = f.retain;
    const cur = f.mL * (ret + (1 - ret) * Math.exp(-(s.t - f.t0) / f.tau));
    volAdd += cur - f.applied; f.applied = cur;
  });
  const effBleedMlMin = inp.bleedMlMin * (1 - clamp(o.bleedMul || 0, 0, 0.6));
  cv.bv += volAdd;
  cv.bv -= (effBleedMlMin * h) / 60;
  cv.bv += ((inp.fluidMlH * 0.3 - inp.lossMlH) * h) / 3600;
  if (effBleedMlMin > 0) p.hb = Math.max(3, p.hb - (effBleedMlMin * h / 60) / p.bv0 * p.hb * 0.8);
  // Diüretik etkisi: furosemid plazma hacmini kademeli olarak azaltır
  const furoCe = s.drugs.furosemide?.ce || 0;
  if (furoCe > 0.4 && cv.bv > 0.72 * p.bv0) cv.bv -= (Math.min(450, 90 * hill(furoCe, 1.5, 1.3)) / 3600) * h;
  cv.bv = clamp(cv.bv, 0.2 * p.bv0, 1.3 * p.bv0);

  // ---- ventilasyon ve gaz değişimi (ventilation.js motoru)
  const driveVE = computeRespiratoryDrive(s);
  const m = computeMechanics(s, o, inp, driveVE, s.vdTot, block);
  s.mech = m;
  const { vo2, pH } = ventilationGasStep(s, o, inp, m, h, pushEvent);

  // ---- hipoksi / hiperkapni / hipokapni / asidoz
  const sa = r.sa;
  const hypoxicDep = clamp((0.78 - sa) / 0.3, 0, 1);
  const hypoxicSym = clamp((0.93 - sa) / 0.1, 0, 1) * (1 - hypoxicDep);
  const hypercap = clamp((r.P1 - 45) / 35, 0, 1.2);
  const hypocap = clamp((32 - r.P1) / 14, 0, 1);
  const co2Narcosis = clamp((r.P1 - 85) / 45, 0, 0.5);
  const acid = clamp((7.2 - pH) / 0.25, 0, 1);
  // ---- potasyum, glukoz ve aritmojenite (müdahale bedeli)
  const hk = s.react?.kind === 'hyperK' ? 3.2 * (s.react.M ?? 0) : 0;
  const kIns = s.kBolus.reduce((acc, b) => acc + b.d * (1 - Math.exp(-(s.t - b.t0) / (b.rise || 300))) * Math.exp(-(s.t - b.t0) / b.tau), 0);
  const kTarget = clamp((p.flags.ckd ? 4.7 : 4.2) + hk + clamp(0.33 * (7.4 - pH) / 0.1, -1.5, 3) + o.kShift + kIns, 2, 9.5);
  s.K += (kTarget - s.K) * (1 - Math.exp(-h / 90));
  const gBase = p.flags.diabetes ? 150 : 95;
  s.glucose = clamp(gBase + s.gluBolus.reduce((acc, b) => acc + b.d * (1 - Math.exp(-(s.t - b.t0) / (b.rise || 60))) * Math.exp(-(s.t - b.t0) / b.tau), 0), 15, 600);
  if (s.glucose < 55 && !s.hypoGluFlag) { s.hypoGluFlag = true; cv.symPulse += 0.4; pushEvent(s, 'glucose', `Hipoglisemi (${Math.round(s.glucose)} mg/dL): insülin sonrası dekstroz/glukoz izlemi gerekir.`, 'warning'); }
  if (s.glucose > 70) s.hypoGluFlag = false;
  s.irr += (irritabilityTarget(s) - s.irr) * (1 - Math.exp(-h / 20));

  // ---- dolaşım
  const mhH = s.mh ? s.mh.H : 0;
  const vascReactM = (s.react && ['anaphylaxis', 'histamine'].includes(s.react.kind)) ? s.react.M : 0;
  cv.vagalHyp = hypoxicDep * (p.child ? 1 : 0.55);
  const spinalDilV = 0.4 * spinalF ** 1.2; const spinalDilA = 0.3 * spinalF;
  const arDil = 1 - (1 - o.arDil) * (1 - spinalDilA) * (1 - 0.78 * vascReactM) * (p.flags.sepsis ? 0.8 : 1);
  const venDil = 1 - (1 - o.venDil) * (1 - spinalDilV) * (1 - 0.35 * vascReactM);
  const symDepTot = clamp(o.symDep + 0.4 * spinalF, 0, 1);
  // sempatik ton
  const barosig = clamp((p.map0 - cv.map) / p.map0, -0.4, 0.8);
  const gBR = p.baroGain * (1 - 0.65 * symDepTot) * (1 - 0.45 * clamp(o.betaBlock, 0, 1)) * (1 - 0.5 * spinalF) * (p.catecholReserve ** 0.5);
  const stimSym = 0.7 * s.stimResp;
  const symAct = o.symAct * p.catecholReserve + cv.symPulse + (mhH ? 0.6 * mhH : 0) + (vascReactM ? 0.25 * vascReactM : 0) + 0.35 * hypoxicSym + 0.25 * hypercap - 0.12 * hypocap;
  const Sbase = 1 - 0.45 * symDepTot;
  const Stgt = clamp(Sbase + gBR * barosig * 2.2 + stimSym + symAct, 0.45, 2.6);
  cv.S += (Stgt - cv.S) * (1 - Math.exp(-h / (Stgt > cv.S ? 10 : 18)));
  cv.symPulse *= Math.exp(-h / 120);
  const reversedOp = o.antagOp;
  if (reversedOp > (s.prevAntagOp || 0)) cv.symPulse += 0.7 * (reversedOp - (s.prevAntagOp || 0)) * Math.min(1, s.U_A / 2);
  s.prevAntagOp = reversedOp;
  if (s.vol.desflurane) {
    const d = s.vol.desflurane;
    const dialStep = d.dial - (s.prevDes ?? d.dial);
    if (d.ce > 0.5 && dialStep > 0.2) cv.desSym = clamp(cv.desSym + 0.35 * Math.min(2, dialStep), 0, 0.8);
    cv.desSym *= Math.exp(-h / 90);
    s.prevDes = d.dial;
  }
  const bb = clamp(o.betaBlock, 0, 1);
  const S = cv.S;
  // preload (yüksek ortalama havayolu basıncı, PEEP veya akciğer açma manevrası venöz dönüşü baskılar)
  const pmeanPen = (0.013 * Math.max(0, r.pmean - 4) + 0.018 * Math.max(0, r.pmean - 16)) * (1 + 2.5 * Math.max(0, 1 - cv.bv / p.bv0));
  const vu = 0.7 * p.bv0 * (1 + 0.4 * venDil - 0.32 * (S - 1) * (1 - 0.6 * spinalF) - 0.1 * clamp(o.alpha, 0, 1));
  let P = (cv.bv - vu) / (0.3 * p.bv0);
  P = Math.max(0.02, (P - pmeanPen - 0.35 * r.peepi * 0.04 - 0.025 * Math.max(0, r.peepi - 8) * (1 + 2 * Math.max(0, 1 - cv.bv / p.bv0)) - 0.08 * hypocap) * (1 - 0.5 * s.tension));
  const starl = (1.45 * P) / (P + 0.45);
  const betaStim = o.betaChr;
  const contr = clamp((1 + 0.4 * (S - 1) * (1 - 0.7 * bb)) * (1 - clamp(o.cDep, 0, 0.95)) * (1 + o.cEnh * p.catecholReserve ** 0.4) * (1 - 0.25 * bb) * (1 - 0.55 * hypoxicDep) * (1 - 0.5 * acid) * (1 - co2Narcosis) * (1 - 0.35 * (vascReactM * 0.5)) * (1 - 0.55 * (s.react?.K || 0)) * (1 - 0.4 * (s.postRosc ? s.postRosc.stun * Math.exp(-(s.t - s.postRosc.t0) / 900) : 0)), 0.1, 2.2);
  const alphaTot = clamp(o.alpha, 0, 1.2);
  const svrNew = p.svr0 * (1 + 0.5 * (S - 1)) * (1 + alphaTot + 0.18 * hypocap) * (1 - arDil) * (1 - 0.2 * acid);
  // HR
  const vag = clamp(o.vagalUp + cv.vagalHyp + (inp.vagalStim || 0) + (0.55 * s.react?.K || 0) - o.vagalDown, -0.9, 1.5);
  const ageVag = clamp(1 - 0.012 * (p.age - 30), 0.45, 1.6);
  let hrT = p.hr0 * (1 + 0.6 * (S - 1) * (1 - 0.7 * bb)) * (1 + 0.35 * betaStim * (1 - 0.9 * bb)) * (1 - 0.3 * bb);
  hrT *= vag > 0 ? 1 - 0.5 * clamp(vag, 0, 1.2) : 1 + 0.55 * Math.min(0.9, -vag) * ageVag;
  hrT *= 1 - 0.6 * clamp(o.condBlock, 0, 1);
  if (spinalF > 0.75) hrT *= 1 - 0.22 * ((spinalF - 0.75) / 0.25);
  // Bezold–Jarisch: düşük dolum + spinal
  if (spinalF > 0.5 && P < 0.62) hrT *= 1 - 0.35 * clamp((0.62 - P) / 0.3, 0, 1);
  if (mhH) hrT *= 1 + 0.35 * mhH;
  hrT = clamp(hrT, p.child ? 35 : 20, p.infant ? 230 : 195);
  cv.hr += (hrT - cv.hr) * (1 - Math.exp(-h / 4));
  const hrF = clamp(cv.hr, 15, 230);
  const hrSV = 1 - 0.25 * clamp((hrF - 100) / 100, 0, 1.5) + clamp(0.003 * (p.hr0 - hrF), 0, 0.15);
  const afterload = clamp(1 - 0.08 * (svrNew / p.svr0 - 1), 0.75, 1.12);
  const sv = p.sv0 * starl * contr * hrSV * afterload;
  const co = (hrF * sv) / 1000;
  const cvp = 4 + 4 * (P - 1);
  const mapNew = (co * svrNew) / 80 + Math.max(0, cvp);
  cv.svr = svrNew; cv.sv = sv; cv.co = co;
  cv.map += (mapNew - cv.map) * (1 - Math.exp(-h / 2.5));
  cv.preload = P;
  const ca0 = p.ca0 * clamp(1 - 0.15 * (svrNew / p.svr0 - 1), 0.6, 1.2);
  const pp = clamp(sv / ca0, 6, 120);
  cv.dbp = cv.map - pp / 3; cv.sbp = cv.dbp + pp;
  cv.pp = pp;
  // ---- sıcaklık
  const antiPyreticCool = s.temp > 37.2 ? 1.8 * clamp(o.antipyretic || 0, 0, 1) : 0;
  const heatLoss = (uh > 0.25 ? 0.9 : 0.25) * inp.exposure * (inp.warming ? 0.1 : 1) + antiPyreticCool - (mhH ? 6 * mhH : 0);
  s.temp = clamp(s.temp - (heatLoss / 3600) * h + (inp.warming && s.temp < 36.2 ? 0.4 / 3600 * h : 0), 30, 43);
  // olaylar
  cv.collapse = cv.map < 30 || hrF < 20;
  arrestStep(s, h);
  cv.arrest = !!s.arrest?.active;
}

function snapshot(s) {
  const r = s.resp; const cv = s.cv;
  const o = s.fx;
  const block = s.nmbBlock;
  const ratio = clamp((0.62 - block) / 0.55, 0, 1);
  const count = block >= 0.95 ? 0 : block >= 0.85 ? 1 : block >= 0.75 ? 2 : block >= 0.65 ? 3 : 4;
  return {
    t: s.t, hr: cv.hr, sbp: cv.sbp, dbp: cv.dbp, map: cv.map, co: cv.co, sv: cv.sv, svr: cv.svr, preload: cv.preload, pp: cv.pp,
    spo2: clamp(r.spo2 * 100, 0, 100), sao2: r.sa * 100, etco2: Math.max(0, r.etco2), paco2: r.P1, pao2: r.pao2, pH: r.pH ?? 7.4,
    rr: r.rr, vt: r.vt, pmean: r.pmean, mv: r.ve, va: r.va, ppeak: r.ppeak, pplat: r.pplat, peepi: r.peepi, fao2: r.fao2,
    bis: s.bis, sedation: s.sedation, analgesia: s.analgesia, vd: s.vdTot, temp: s.temp,
    tof: { block, count, ratio }, bv: cv.bv, bleedPct: 1 - cv.bv / s.p.bv0, hb: s.p.hb,
    recruit: s.recruit, collapse: !!cv.collapse, arrest: !!cv.arrest, S: cv.S, mech: s.mech, bronchospasm: s.bronchoSpasm, rigid: o.rigid,
    reaction: s.react ? { kind: s.react.kind, M: s.react.M } : null, mh: s.mh ? s.mh.H : 0, spinal: s.spinal ? s.spinal.F : 0,
    stimResp: s.stimResp || 0, bd: cv.bd, volatileMac: Object.fromEntries(Object.values(s.vol).map((v) => [v.key, { fa: v.FA, fi: v.FI, dial: v.dial, ce: v.ce, mac: v.mac }])),
    mac: Object.values(s.vol).reduce((sum, v) => sum + (v.ce || 0), 0),
    sevo: s.vol.sevoflurane
      ? { dial: s.vol.sevoflurane.dial, fi: s.vol.sevoflurane.FI, et: s.vol.sevoflurane.FA, mac: s.vol.sevoflurane.ce, mac1: s.vol.sevoflurane.mac || volMac(s.p, DRUGS.sevoflurane.vol) }
      : { dial: 0, fi: 0, et: 0, mac: 0, mac1: volMac(s.p, DRUGS.sevoflurane.vol) },
    ce: Object.fromEntries(Object.values(s.drugs).map((d) => [d.key, d.ce])),
    K: s.K, glucose: s.glucose, irr: s.irr, arrestRisk: s.arrestRisk, tension: s.tension, vili: s.vili, absAtel: s.absAtel, fluidOverload: s.fluidOverload,
    arrestState: arrestSnapshot(s),
  };
}
export { snapshot };

/** Senaryo SpO₂ hedefini, referans ventilatör koşullarında sağlayacak ek şant (patolojik) oranını bulur. */
export function solveExtraShunt(s, ref, targetSpo2) {
  const p = s.p;
  const vo2 = p.vo2 * 0.85;
  const co = Math.max(0.5, ref.co);
  const pa = Math.max(5, ref.fao2 * (PB - 47) - p.vqGrad);
  const cc = o2content(pa, p.hb);
  const avD = vo2 / (co * 10);
  const base = clamp((p.shunt0 + 0.04) * (1 - 0.045 * Math.min(12, s.inputs.refPeep ?? 5)), 0.02, 0.7);
  const sat = (x) => { const sh = clamp(base + x, 0.02, 0.8); return o2sat(po2FromContent(Math.max(0.5, cc - (sh * avD) / (1 - sh)), p.hb)) * 100; };
  if (targetSpo2 >= sat(0)) return { extra: 0, bias: targetSpo2 - sat(0) };
  let lo = 0; let hi = 0.7;
  for (let i = 0; i < 24; i += 1) { const mid = (lo + hi) / 2; if (sat(mid) > targetSpo2) lo = mid; else hi = mid; }
  return { extra: (lo + hi) / 2, bias: 0 };
}
export const startRecruitment = (s, seconds = 30) => { s.inputs.recruitUntil = s.t + seconds; };
