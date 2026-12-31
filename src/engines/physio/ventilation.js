// Ventilasyon ve İnhalasyon (Sevofluran / MAC) Fizyoloji Motoru:
//  1) Akciğer mekaniği (VCV / PCV / PSV-SPONT, kompliyans, direnç, oto-PEEP, plato/tepe/sürücü basınç)
//  2) Solunum dürtüsü (PaCO₂, hipoksik dürtü, opioid/hipnotik depresyonu, CO₂ narkozu)
//  3) Gaz değişimi (2 kompartmanlı CO₂, alveoler O₂, şant, Bohr etkisi, ölü boşluk, barotravma/VILI/atelektazi)
//  4) Volatil ajan alımı ve atılımı (FGF + FiO₂ + O₂ flush devre yıkaması, VA ve CO bağımlı alım, 3 kompartmanlı doku dağılımı)
import { clamp, hill, o2sat, o2content, po2FromContent } from './util.js';

const PB = 760;
const GAS_EXCHANGE_RESPONSE = 1.35;
const SPO2_DISPLAY_TAU_SECONDS = 4;

export const volMac = (p, def) => {
  const age = Math.max(0.1, p.age);
  let mac = def.mac40 * 10 ** (-0.00269 * (age - 40)) * (age < 1 ? 1.35 : 1);
  if (p.flags.pregnant) mac *= 0.75;
  return mac;
};

/**
 * Solunum mekaniği hesaplaması (hem canlı adımda hem ventilatör önizlemesinde kullanılır).
 */
export function computeMechanics(s, o, inp, driveVE, vdTot, block) {
  const p = s.p; const r = s.resp;
  const B = Math.max(s.bronchoSpasm, clamp(inp.extraB || 0, 0, 3));
  const lar = inp.laryngospasm || 0;
  const rigid = o.rigid;
  const peep = Math.max(0, inp.peep || 0);

  // PEEP kompliyansı: 5–10 cmH₂O arası alveol açarak kompliyansı iyileştirir; >14 cmH₂O aşırı gerilme (overdistension) ile düşürür
  const peepOptBoost = 1 + 0.014 * Math.min(10, peep) - 0.022 * Math.max(0, peep - 13);
  const edemaRecruit = ((inp.extraShunt || 0) > 0.15 || (s.fluidOverload || 0) > 0.2)
    ? (1 + 0.025 * Math.min(12, peep) - 0.02 * Math.max(0, peep - 14))
    : peepOptBoost;
  const posF = inp.posFactor * (inp.pneumo ? 0.72 : 1) * (1 + 0.12 * block) * (1 - 0.65 * rigid) * edemaRecruit;

  const C = Math.max(
    4,
    p.c0 * posF
      * (s.react ? 1 - 0.15 * s.react.M : 1)
      * (s.mh ? 1 - 0.25 * s.mh.H : 1)
      * (1 - 0.25 * (s.vili || 0))
      * (1 - 0.12 * (s.fluidOverload || 0)),
  );
  const R = p.r0 * (1 + 4.5 * B) * (1 + 3 * o.bronchoC) * (1 - 0.4 * clamp(o.bronchoD, 0, 1)) * (1 + 8 * lar);
  const tau = (R * C) / 1000;
  const supported = inp.device === 'ETT' || inp.device === 'LMA';
  const controlled = supported && inp.mode !== 'SPONT';
  const diaph = clamp(1 - (block / 0.95) ** 3, 0, 1);

  // Cihazsız üst hava yolu tıkanıklığı
  let obstruct = 0;
  if (!supported) {
    obstruct = clamp(
      ((p.flags.osa ? 0.55 : 0.12) * hill(s.U_H + 0.5 * o.vdOp * 2, 0.8, 2) + 0.55 * hill(block, 0.25, 2))
        * (1 - 0.9 * inp.maneuver),
      0,
      0.95,
    );
  }
  obstruct = Math.max(obstruct, lar * 0.97);

  let rr; let vt; let ppeak; let pplat; let peepi; let effort = 0; let ti = 0.4;
  const vdA = p.vdAnat + p.vdApp * (supported ? 1 : 0.5);

  if (controlled) {
    rr = Math.max(1, inp.rate);
    const patVE = Math.max(0, driveVE) * diaph;
    const awake = s.U_H < 0.5 && block < 0.6;
    const setVE = (inp.rate * inp.vt) / 1000;
    let patVt = 0;
    if (awake && patVE > setVE * 0.9) {
      rr = Math.max(rr, clamp(p.rr0 * (patVE / s.resp.ve0) ** 0.45, 6, 35));
      patVt = (patVE * 1000) / rr;
    }
    const ie = Math.max(0.5, inp.ie || 2);
    const ttot = 60 / rr;
    ti = ttot / (1 + ie);
    const te = ttot - ti;
    if (inp.mode === 'PCV') {
      const dp = Math.max(0, inp.pInsp);
      vt = C * dp * (1 - Math.exp(-ti / tau));
    } else vt = inp.vt;
    vt = Math.max(vt, patVt);
    vt *= 1 - 0.97 * lar;
    const ex = Math.exp(-te / tau);
    peepi = clamp((vt / C) * (ex / Math.max(0.02, 1 - ex)), 0, 18);
    if (inp.mode === 'PCV') vt = Math.max(0, vt - peepi * C * 0.35);
    const peepTot = peep + peepi;
    pplat = peepTot + vt / C;
    const flow = (vt / 1000) / ti;
    ppeak = inp.mode === 'PCV' ? peep + inp.pInsp + 1 : pplat + R * flow;
    r.pmean = peepTot + (pplat - peepTot) * (ti / ttot);
    if (s.t < (inp.recruitUntil || 0)) r.pmean = Math.max(r.pmean, 28);
  } else {
    const ve = Math.max(0, driveVE) * diaph;
    // Sevofluran spontan solunumda klasik hızlı-yüzeyel solunum paterni yapar (yüksek MAC'ta apneye girer)
    const sevoCe = s.vol.sevoflurane?.ce || 0;
    rr = ve < 0.12 * s.resp.ve0
      ? 0
      : clamp(p.rr0 * (ve / s.resp.ve0) ** 0.45 * (1 - 0.55 * s.fx.vdOp) * (1 + 0.25 * Math.min(1.2, sevoCe)), 3, 45);
    vt = rr > 0 ? ((ve * 1000) / rr) : 0;
    const ps = supported ? Math.max(0, inp.pInsp) : 0;
    if (supported && rr > 0) vt = Math.max(vt, C * ps * 0.5);
    vt *= 1 - obstruct;
    effort = clamp(1 - diaph, 0, 1);
    const exSpont = Math.exp(-(60 / Math.max(3, rr)) * 0.6 / Math.max(0.05, tau));
    peepi = clamp((vt / C) * (exSpont / Math.max(0.08, 1 - exSpont)), 0, 8) * (B > 0.2 ? 1 : 0);
    pplat = (supported ? peep : 0) + (supported ? ps * 0.5 : 0) + vt / C;
    ppeak = pplat + (R * (vt / 1000)) / 1.2;
    r.pmean = supported ? peep + ps * 0.25 : 0;
  }

  return {
    rr, vt: Math.max(0, vt), ppeak: Math.max(0, ppeak), pplat: Math.max(0, pplat), peepi,
    C, R, tau, ti, ie: inp.ie || 2, obstruct, vdA, controlled, supported, effort,
  };
}

/** Merkezi ve periferik kemoreseptör solunum dürtüsü */
export function computeRespiratoryDrive(s) {
  const p = s.p; const r = s.resp;
  const pco2 = r.P1;
  const paO2prev = r.pao2;
  const hypoxicDrive = 1 + clamp((65 - paO2prev) / 30, 0, 1.5) * (1 - 0.8 * s.vdTot);
  // Aşırı hiperkapni (>85 mmHg) CO₂ narkozu ile solunum dürtüsünü baskılar
  const co2Narcosis = pco2 > 85 ? clamp(1 - (pco2 - 85) / 80, 0.25, 1) : 1;
  const vdF = 1 - s.vdTot;
  const slope = 0.39 * r.ve0 * p.var.resp;
  return Math.max(0, (r.ve0 * (vdF ** 2) + slope * (vdF ** 2) * (pco2 - 40)))
    * hypoxicDrive * co2Narcosis * (1 - 0.15 * (p.age > 70 ? 1 : 0));
}

/**
 * Volatil ajan alımı ve atılımı:
 *  - Devre zaman sabiti: Taze Gaz Akışı (FGF), FiO₂ ve O₂ Flush ile hızlanır
 *  - Alveoler denge: Alveoler ventilasyon (VA) hızlandırır; yüksek kalp debisi (CO) başlangıcı yavaşlatır
 */
export function volatileGasStep(s, h) {
  const r = s.resp; const p = s.p; const inp = s.inputs;
  const fat = clamp(0.2 + 0.012 * (p.bmi - 25), 0.12, 0.45);
  const vols = [0.1 * p.wt, 0.45 * p.wt, fat * p.wt];
  const w = [0.75, 0.19, 0.06];
  const q = Math.max(0.3, s.cv.co);
  const hm = (h / 60) * GAS_EXCHANGE_RESPONSE;
  // FGF (L/dk, varsayılan 3 L/dk), yüksek FiO₂ ve O₂ flush devre yıkamasını belirler
  const fgf = clamp(Number(inp.fgf) || 3, 0.5, 12);
  const fgfFactor = fgf / 3;
  const o2WashBoost = fgfFactor * (1 + 1.4 * clamp(((inp.fio2 || 0.21) - 0.5) / 0.5, 0, 1)) + (inp.o2Flush ? 3.0 : 0);
  const tauCircuit = clamp(50 / Math.max(0.35, o2WashBoost), 8, 120);

  Object.values(s.vol).forEach((v) => {
    v.FI += (v.dial - v.FI) * (1 - Math.exp(-h / tauCircuit));
    const fv = w[0] * v.Ft[0] + w[1] * v.Ft[1] + w[2] * v.Ft[2];
    const lam = v.def.lambda;
    const dFA = (Math.max(0, r.va) * (v.FI - v.FA) - lam * q * (v.FA - fv)) / Math.max(0.4, p.frcL);
    v.FA = Math.max(0, v.FA + dFA * hm);
    for (let i = 0; i < 3; i += 1) {
      v.Ft[i] += ((w[i] * q * (v.FA - v.Ft[i])) / (vols[i] * v.def.tissue[i])) * hm;
    }
    const mac = volMac(p, v.def);
    const tauCe = v.dial === 0 ? 80 / (1 + 0.5 * clamp(((inp.fio2 || 0.21) - 0.5) / 0.5, 0, 1)) : 120;
    v.ce += (v.FA / mac - v.ce) * (1 - Math.exp(-h / tauCe));
    if (v.ce < 1e-4 && v.dial === 0 && v.FA < 0.01) v.ce = 0;
    v.mac = mac;
  });
}

/**
 * Gaz değişimi, ventilatör akciğer koruma/hasar mekaniği ve asit-baz adımı.
 */
export function ventilationGasStep(s, o, inp, m, h, pushEvent) {
  const p = s.p; const r = s.resp; const cv = s.cv;
  const mhH = s.mh ? s.mh.H : 0;
  const uh = s.U_H * (1 + 0.15 * Math.min(s.U_A, 3));

  // Metabolik hızlar
  const depthMeta = 1 - 0.22 * clamp(uh / 1.5, 0, 1);
  const tempMeta = 1 + 0.07 * (s.temp - 36.6);
  const shiver = inp.exposure > 0.7 && s.temp < 35.5 && uh < 0.3 ? 1.6 : 1;
  const vco2 = r.v0 * depthMeta * tempMeta * (1 + 2.4 * mhH) * (inp.pneumo && s.t > 0 ? 1.3 : 1) * shiver
    * (s.react ? 1 + 0.2 * s.react.M : 1) * (p.flags.sepsis ? 1.1 : 1) * (inp.vco2Mult || 1)
    * (s.arrest?.active ? clamp((cv.co / p.co0) ** 0.9, 0.08, 1) : 1);
  const vo2 = p.vo2 * depthMeta * tempMeta * (1 + 1.8 * mhH) * shiver
    * (0.5 + 0.5 * clamp((r.sa - 0.35) / 0.45, 0, 1))
    * (s.arrest?.active ? clamp(1.6 * (cv.co / p.co0), 0.08, 1) : 1);

  // Akciğer açma manevrası: düşük PEEP'te hızla yeniden kapanır
  if (s.t < (inp.recruitUntil || 0)) s.recruit = Math.min(1, s.recruit + h / 25);
  else s.recruit *= Math.exp(-h / (inp.peep >= 8 ? 3600 : inp.peep >= 5 ? 1500 : 420));

  // Pnömotoraks basıncı & sıvı yüklenmesi
  const tTarget = inp.pneumo ? 1 : 0;
  s.tension += (tTarget - s.tension) * (1 - Math.exp(-h / (inp.pneumo ? (r.pmean > 3 ? 70 : 220) : 25)));
  s.fluidOverload = clamp((cv.bv / p.bv0 - 1.12) / 0.2, 0, 1);

  // Barotravma, VILI ve absorpsiyon atelektazisi
  const barotrauma = Math.max(0, (m.pplat - 40) / 8) + Math.max(0, (m.ppeak - 70) / 20);
  if (barotrauma > 0 && !inp.pneumo) {
    s.baro += (barotrauma * h) / 150;
    if (s.baro >= 1) {
      inp.pneumo = true; s.baro = 0;
      pushEvent(s, 'barotrauma', 'Yüksek havayolu basıncı barotravmaya yol açtı: pnömotoraks gelişti (basınçlı ventilasyonla tansiyon pnömotoraksa ilerler).', 'critical');
    }
  } else s.baro = Math.max(0, s.baro - h / 600);

  const drivingP = m.pplat - (inp.peep + m.peepi);
  const viliExc = Math.max(0, (m.pplat - 30) / 10) + Math.max(0, (drivingP - 15) / 10) + Math.max(0, (m.vt / p.ibw - 9) / 6);
  s.vili = clamp(s.vili + (viliExc > 0 ? (viliExc * h) / 900 : -h / 3600), 0, 1);

  const absTarget = inp.fio2 > 0.8 && inp.peep < 6 ? 1 : 0;
  s.absAtel = clamp(s.absAtel + (absTarget - s.absAtel) * (1 - Math.exp(-h / (absTarget ? 1200 : 240))), 0, 1);

  // Alveoler ölü boşluk (düşük debi, PEEP aşırı gerilmesi >12, KOAH, bronkospazm)
  const coRel = clamp(cv.co / p.co0, 0.05, 1.5);
  const fads = clamp(
    0.05
      + 0.42 * Math.max(0, 1 - coRel) ** 1.2
      + (p.flags.copd ? 0.08 : 0)
      + (p.flags.asthma ? 0.03 : 0)
      + 0.012 * Math.max(0, inp.peep - 8)
      + 0.025 * Math.max(0, inp.peep - 14)
      + 0.2 * s.bronchoSpasm,
    0.03,
    0.85,
  );
  const vdTotMl = m.vdA + m.vt * fads;
  const vaL = (m.rr * Math.max(0, m.vt - vdTotMl)) / 1000;

  // CO₂ (iki kompartmanlı; hiperkapnide toparlanma hızı eğitim için akıcı)
  const g = r.g * clamp(cv.co / p.co0, 0.2, 2);
  const hm = (h / 60) * GAS_EXCHANGE_RESPONSE;
  const hmCo2 = (h / 60) * (r.P1 > 48 ? 1.85 : GAS_EXCHANGE_RESPONSE);
  const dP = (vco2 - (vaL / 0.863) * r.P1 - g * (r.P1 - r.B2)) / r.C1;
  const dB = (g * (r.P1 - r.B2)) / r.C2;
  r.P1 = clamp(r.P1 + dP * hmCo2, 5, 160);
  r.B2 = clamp(r.B2 + dB * hmCo2, 5, 160);

  // O₂ (alveoler gaz + intrapulmoner şant + Bohr pH/ısı kayması)
  const frcEff = Math.max(0.3, p.frcL * (1 + 0.035 * inp.peep));
  const uptake = (vo2 / 1000) * clamp((r.fao2 - 0.03) / 0.09, 0, 1);
  r.fao2 = clamp(r.fao2 + (((vaL / 1.5) * (inp.fio2 - r.fao2) - uptake) / frcEff) * hm, 0.01, 0.97);
  const pao2Alv = r.fao2 * (PB - 47) - Math.max(0, r.P1 - 40) * 0.25;
  const atel = (p.child ? 0.05 : 0.04) * clamp(uh / 0.8, 0, 1) * (p.bmi > 32 ? 1.8 : 1) * (1 - 0.65 * s.recruit);
  const extraSh = (inp.extraShunt || 0) * clamp(1 - 0.02 * (inp.peep - (inp.refPeep ?? inp.peep)), 0.75, 1.15);
  const shunt = clamp(
    extraSh
      + (p.shunt0 + atel) * (1 - 0.045 * Math.min(12, inp.peep))
      + (inp.fio2 > 0.8 ? 0.015 : 0)
      + 0.1 * s.bronchoSpasm
      + (s.react ? 0.08 * s.react.M : 0)
      + (s.react?.kind === 'aspiration' ? 0.25 * s.react.M : 0)
      + 0.07 * s.absAtel * (1 - 0.65 * s.recruit)
      + 0.1 * s.vili
      + 0.14 * s.fluidOverload * (p.flags.chf ? 1.6 : 1),
    0.02,
    0.7,
  );
  const pa = Math.max(5, pao2Alv - p.vqGrad);
  const cc = o2content(pa, p.hb);
  const avD = vo2 / (Math.max(0.3, cv.co) * 10);
  const ca = cc - (shunt * avD) / (1 - shunt);
  const paO2 = po2FromContent(Math.max(0.5, ca), p.hb);
  r.pao2 = paO2;

  // Asit-baz ve Bohr etkisi
  const dO2 = (cv.co * 10 * o2content(paO2, p.hb)) / Math.max(1, vo2);
  const dysox = clamp(1 - dO2 / 8, 0, 1);
  cv.bd = clamp(cv.bd + (dysox * 0.5 - 0.02 * (1 - dysox)) * (h / 60), 0, 25);
  const pH = clamp(7.4 - 0.0085 * (r.P1 - 40) - 0.012 * cv.bd, 6.65, 7.75);
  r.pH = pH;
  s.pH = pH;

  // Bohr etkisi: asidoz ve yüksek ateş O₂ ayrışma eğrisini sağa kaydırır (aynı PaO₂'de satürasyon biraz düşer)
  const bohrShift = clamp(1 + 0.15 * (7.4 - pH) + 0.03 * (s.temp - 36.6), 0.78, 1.3);
  r.sa = o2sat(paO2 / bohrShift);
  r.spo2 += (r.sa - r.spo2) * (1 - Math.exp(-h / SPO2_DISPLAY_TAU_SECONDS));

  // EtCO₂ ve monitör değerleri
  r.fads = fads;
  r.etco2 = m.rr > 0 && m.vt > vdTotMl * 0.6 ? r.P1 * (1 - fads) : r.etco2 * Math.exp(-h / 16);
  if (s.arrest?.active) r.etco2 *= clamp(cv.co / (0.3 * p.co0), 0.03, 1) ** 0.9;
  else if (s.postRosc) r.etco2 *= 1 + 0.6 * Math.exp(-(s.t - s.postRosc.t0) / 90);
  r.rr = m.rr; r.vt = m.vt; r.ve = (m.rr * m.vt) / 1000; r.va = vaL; r.ppeak = m.ppeak; r.pplat = m.pplat; r.peepi = m.peepi;
  s.vdTot2 = vdTotMl;

  return { vo2, vco2, pH };
}
