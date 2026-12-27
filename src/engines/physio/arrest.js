// Perioperatif kardiyak arrest modeli (eğitim amaçlı, AHA ACLS mantığına göre sadeleştirilmiş).
//
// Akış:
//  1) Hasta durumu kötüleşirken "arrest riski" birikir (perfüzyon, hipoksi, bradikardi, aritmojenite).
//     Risk 1'e ulaşınca arrest başlar; ritim (VF / nabızsız VT / NEA / asistoli) nedene göre seçilir.
//  2) Arrest sırasında dolaşım KPR'ye bağlıdır: koroner perfüzyon basıncı (CPP) kompresyon kalitesine,
//     adrenaline, preload'a (hipovolemi) ve ventilasyon şekline (hiperventilasyon / yüksek ortalama
//     havayolu basıncı venöz dönüşü düşürür) göre hesaplanır. KPR yokken akış yoktur.
//  3) Şok yalnızca VF / nabızsız VT'de işe yarar. ROSC; CPP, geri döndürülebilir nedenin düzelmesi,
//     adrenalin, ritim, asidoz, potasyum ve geçen süreye bağlı bir skorla belirlenir.
//  4) Akışsız süre (no-flow) veya toplam süre sınırı aşılırsa hasta kaybedilir (eğitim için kısaltılmış süreler).
//
// Süre sınırları ve olasılıklar eğitim amaçlı kalibre edilmiştir; klinik karar desteği değildir.
import { clamp, hill } from './util.js';

export const SHOCKABLE = ['vf', 'pvt'];
export const isShockable = (rhythm) => SHOCKABLE.includes(rhythm);
export const RHYTHM_LABEL = {
  vf: 'Ventriküler fibrilasyon (VF)',
  pvt: 'Nabızsız ventriküler taşikardi (pVT)',
  pea: 'Nabızsız elektriksel aktivite (NEA/PEA)',
  asystole: 'Asistoli',
};

// Eğitim süreleri (simülasyon saniyesi)
export const ARREST_LIMITS = { noFlowDeathSec: 420, totalDeathSec: 1500, cycleSec: 120, teamArrivalSec: 90, shockPauseSec: 6, checkPauseSec: 8 };

const CPP_REF = 15; // mmHg; AHA: ROSC için ≥15 mmHg koroner perfüzyon basıncı hedefi

/** Geri döndürülebilir nedenler: çözülme durumu doğrudan hasta fizyolojisinden okunur. */
export const CAUSES = {
  hypoxia: { label: 'Hipoksi', hint: 'Havayolunu aç, oksijenli ventilasyon sağla (%100 O₂).', resolved: (s) => s.inputs.fio2 >= 0.5 && (s.inputs.laryngospasm || 0) < 0.18 && (s.inputs.extraB || 0) < 1.8 && (s.resp.rr * s.resp.vt) / 1000 >= 1.2 },
  hypovolemia: { label: 'Hipovolemi / kanama', hint: 'Kanamayı kontrol et, hızlı sıvı/kan ver.', resolved: (s) => s.cv.bv / s.p.bv0 >= 0.78 && (s.inputs.bleedMlMin || 0) <= 0 },
  hyperK: { label: 'Hiperkalemi', hint: 'Kalsiyum, insülin+dekstroz, bikarbonat, hiperventilasyon.', resolved: (s) => (s.K ?? 4.2) < 6.0 },
  toxicity: { label: 'Lokal anestezik toksisitesi (LAST)', hint: 'Lipid emülsiyonu; adrenalin dozunu küçük tut.', resolved: (s) => (s.drugs.bupivacaine_sys?.ce ?? 0) < 2.8 && (s.drugs.lidocaine_sys?.ce ?? 0) < 8 },
  obstruction: { label: 'Obstrüktif neden (pnömotoraks / hava hapsi / tüp)', hint: 'İğne dekompresyonu, bronkodilatasyon/ayırma, tüp kontrolü.', resolved: (s) => !s.inputs.pneumo && s.bronchoSpasm < 0.4 && s.resp.peepi < 6 && (s.inputs.extraB || 0) < 1.8 },
  anaphylaxis: { label: 'Anafilaksi', hint: 'Alerjeni kes, adrenalin, sıvı.', resolved: (s) => (s.react?.M ?? 0) < 0.42 },
  mh: { label: 'Malign hipertermi', hint: 'Uçucuyu kapat, dantrolen, soğutma, hiperventilasyon.', resolved: (s) => (s.mh?.H ?? 0) < 0.42 },
  arrhythmia: { label: 'Primer aritmi / aritmojenik tetikleyici', hint: 'Defibrilasyon, antiaritmik.', resolved: () => true },
  cardiac: { label: 'Kardiyak (iskemi / yetersizlik)', hint: 'Yüksek kaliteli KPR, ritme uygun tedavi.', resolved: () => true },
};

export function pushEvent(s, type, text, level = 'info') {
  (s.events ||= []).push({ t: s.t, type, text, level });
}
export function drainEvents(s) {
  const e = s.events || [];
  s.events = [];
  return e;
}

/** Zamanlanmış reaksiyon (ilaç-hasta uyumsuzluğunun gecikmeli sonucu). */
export function scheduleReaction(s, reaction, delaySec = 30) {
  if (!reaction) return;
  (s.pending ||= []).push({ at: s.t + (reaction.delaySec ?? delaySec), reaction });
}
export function pendingStep(s, { triggerReaction, triggerMH }) {
  if (!s.pending?.length) return;
  const due = s.pending.filter((x) => x.at <= s.t);
  if (!due.length) return;
  s.pending = s.pending.filter((x) => x.at > s.t);
  due.forEach(({ reaction }) => {
    if (reaction.kind === 'mh') triggerMH(s, reaction.severity);
    else triggerReaction(s, reaction.kind, reaction.severity);
    pushEvent(s, 'reaction', `İlaç-hasta uyumsuzluğunun sonucu başladı: ${reaction.kind}.`, 'warning');
  });
}

/** Aritmojenite (0..1.6): VT/VF'ye yatkınlık. */
export function irritabilityTarget(s) {
  const r = s.resp; const o = s.fx || {};
  const K = s.K ?? 4.2;
  const kDev = K > 5.5 ? (K - 5.5) / 2.5 : K < 3.5 ? (3.5 - K) / 1.2 : 0;
  const pH = Math.max(6.95, s.pH ?? 7.4);
  const cal = s.cal || {};
  const sa = clamp(r.sa + (cal.sa || 0), 0, 1);
  let v = 0.9 * clamp(kDev, 0, 1.2)
    + (o.irrit || 0)
    + 0.5 * clamp((0.85 - sa) / 0.25, 0, 1)
    + 0.35 * clamp((7.2 - pH) / 0.15, 0, 1)
    + 0.3 * clamp((r.P1 - 80) / 40, 0, 1)
    + (pH > 7.55 ? 0.2 : 0)
    + 0.25 * clamp((s.cv.hr + (cal.hr || 0) - 150) / 50, 0, 1)
    + 0.3 * clamp((32 - s.temp) / 4, 0, 1)
    + ((s.glucose ?? 100) < 50 ? 0.15 : 0);
  v -= 0.45 * clamp(o.antiArr || 0, 0, 1);
  return clamp(v, 0, 1.6);
}

export function classifyCause(s) {
  const { cv, resp: r, p } = s;
  const K = s.K ?? 4.2;
  const sa = r.sa + ((s.cal || {}).sa || 0);
  if (s.mh && s.mh.H > 0.45) return 'mh';
  if ((s.react?.kind === 'hyperK' && (s.react.K ?? 0) > 0.35) || K > 6.8) return 'hyperK';
  if ((s.drugs.bupivacaine_sys?.ce ?? 0) > 4 || (s.drugs.lidocaine_sys?.ce ?? 0) > 10) return 'toxicity';
  if (s.react?.kind === 'anaphylaxis' && s.react.M > 0.45) return 'anaphylaxis';
  if ((s.inputs.pneumo && (s.tension ?? 0) > 0.4) || r.peepi > 9 || (s.inputs.extraB || 0) > 2 || s.bronchoSpasm > 0.6) return 'obstruction';
  if (cv.bv / p.bv0 < 0.78 || (s.inputs.bleedMlMin || 0) > 0) return 'hypovolemia';
  if (sa < 0.7) return 'hypoxia';
  if ((s.irr ?? 0) > 0.7) return 'arrhythmia';
  return 'cardiac';
}

function pickRhythm(s, cause) {
  const u = s.rand();
  const irr = s.irr ?? 0;
  const hr = Math.max(0, s.cv.hr + ((s.cal || {}).hr || 0));
  switch (cause) {
    case 'hyperK': return irr > 0.8 && u < 0.45 ? 'vf' : hr < 42 || u < 0.72 ? 'pea' : 'asystole';
    case 'toxicity': return u < 0.5 ? 'vf' : u < 0.85 ? 'pvt' : 'asystole';
    case 'mh': return u < 0.55 ? 'vf' : 'pea';
    case 'arrhythmia': return u < 0.7 ? 'vf' : 'pvt';
    case 'hypoxia': return hr < 42 || u < 0.4 ? 'asystole' : 'pea';
    case 'hypovolemia': case 'anaphylaxis': case 'obstruction': return u < 0.82 ? 'pea' : 'asystole';
    default:
      // Düşük aritmojenite ve bradikardide VF yerine asistoli / NEA daha gerçekçidir
      if (hr < 42 && irr < 0.35) return u < 0.65 ? 'asystole' : 'pea';
      if (irr < 0.25) return u < 0.75 ? 'pea' : 'asystole';
      return u < 0.5 ? 'vf' : 'pea';
  }
}

function newArrest(s, cause, rhythm) {
  return {
    active: true, t0: s.t, cause, rhythm, initialRhythm: rhythm, outcome: 'ongoing',
    sec: 0, flowSec: 0, noFlowSec: 0, handsOffSec: 0, maxPauseSec: 0, curPauseSec: 0,
    cprOn: false, cprStartAt: null, cprSec: 0, compSec: 0, pauseUntil: 0,
    padsOn: false, codeCalledAt: null, teamArriveAt: null,
    cpp: 0, quality: 0, cycleSec: 0, rhythmChecks: 0,
    shocks: [], inappropriateShocks: 0, firstShockAt: null,
    epi: [], amio: [], other: [],
    ventTooFastSec: 0, ventSampledSec: 0,
    autoRosc: 0, roscAt: null, endedAt: null, causeFixedAtEnd: false,
  };
}

function endEpisode(s, outcome) {
  const a = s.arrest;
  a.active = false; a.outcome = outcome; a.endedAt = s.t;
  a.causeFixedAtEnd = CAUSES[a.cause].resolved(s);
  (s.arrestHistory ||= []).push(a);
}

export function enterArrest(s, cause = null, rhythm = null, { silent = false } = {}) {
  if (s.arrest?.active) return s.arrest;
  const c = cause || classifyCause(s);
  const rh = rhythm || pickRhythm(s, c);
  s.arrest = newArrest(s, c, rh);
  s.arrestRisk = 0;
  s.arrestCount = (s.arrestCount || 0) + 1;
  s.cv.hr = rh === 'pea' ? 46 : rh === 'pvt' ? 190 : 0;
  if (!silent) pushEvent(s, 'arrest', 'KARDİYAK ARREST! Nabız yok. Kod çağır, KPR başlat, ritmi değerlendir.', 'critical');
  return s.arrest;
}

/** Çıkış/test için: dışarıdan doğrudan arrest başlat. */
export const forceArrest = (s, cause, rhythm) => enterArrest(s, cause, rhythm);

// ---------------------------------------------------------------------------------------------
// Kullanıcı eylemleri
// ---------------------------------------------------------------------------------------------
export function callCode(s) {
  const a = s.arrest;
  if (!a?.active) return { ok: false, reason: 'no_arrest' };
  if (a.codeCalledAt !== null) return { ok: false, reason: 'already' };
  a.codeCalledAt = s.t; a.teamArriveAt = s.t + ARREST_LIMITS.teamArrivalSec;
  pushEvent(s, 'code', `Kod ekibi çağrıldı; ekip ~${ARREST_LIMITS.teamArrivalSec} sn içinde gelir (kompresör değişimi, defibrilatör, ek eller).`, 'info');
  return { ok: true };
}

export function startCpr(s) {
  const a = s.arrest;
  if (!a?.active) return { ok: false, reason: 'no_arrest' };
  if (a.cprOn) return { ok: false, reason: 'already' };
  a.cprOn = true; a.compSec = 0;
  if (a.cprStartAt === null) a.cprStartAt = s.t - a.t0;
  pushEvent(s, 'cpr', 'KPR başladı (100–120/dk, 5–6 cm).', 'info');
  return { ok: true };
}
export function stopCpr(s) {
  const a = s.arrest;
  if (!a?.active || !a.cprOn) return { ok: false };
  a.cprOn = false;
  return { ok: true };
}
export function rotateCompressor(s) {
  const a = s.arrest;
  if (!a?.active || !a.cprOn) return { ok: false };
  a.compSec = 0;
  return { ok: true };
}
export function attachDefibrillator(s) {
  const a = s.arrest;
  if (!a?.active) return { ok: false, reason: 'no_arrest' };
  a.padsOn = true;
  return { ok: true };
}

/** Ritim/nabız kontrolü: kısa duraklama; ritim bilgisi döner, uygun ise ROSC değerlendirilir. */
export function rhythmCheck(s) {
  const a = s.arrest;
  if (!a?.active) return { ok: false, reason: 'no_arrest' };
  a.pauseUntil = Math.max(a.pauseUntil, s.t + ARREST_LIMITS.checkPauseSec);
  a.rhythmChecks += 1; a.cycleSec = 0; a.compSec = 0;
  const rc = roscScore(s);
  const thr = isShockable(a.rhythm) ? 0.65 : a.rhythm === 'pea' ? 0.54 : 0.62;
  if (!isShockable(a.rhythm) && rc.score + jitter(s) >= thr) { achieveRosc(s, 'kontrol'); return { ok: true, rosc: true, rhythm: a.rhythm }; }
  if (isShockable(a.rhythm) && a.shocks.length > 0 && rc.score + jitter(s) >= 0.72) { achieveRosc(s, 'kontrol'); return { ok: true, rosc: true, rhythm: a.rhythm }; }
  return { ok: true, rosc: false, rhythm: a.rhythm, shockable: isShockable(a.rhythm), pulse: false };
}

export function defibrillate(s, joules = 200) {
  const a = s.arrest;
  if (!a?.active) return { ok: false, reason: 'no_arrest' };
  if (!a.padsOn) return { ok: false, reason: 'no_pads' };
  const shockable = isShockable(a.rhythm);
  const rec = { t: s.t - a.t0, j: joules, rhythm: a.rhythm, success: false };
  a.shocks.push(rec);
  if (a.firstShockAt === null) a.firstShockAt = s.t - a.t0;
  a.pauseUntil = Math.max(a.pauseUntil, s.t + ARREST_LIMITS.shockPauseSec);
  a.compSec = 0;
  if (!shockable) {
    a.inappropriateShocks += 1;
    pushEvent(s, 'shock', `Şok verildi ancak ritim şoklanamaz (${RHYTHM_LABEL[a.rhythm]}); etkisiz ve KPR kesintisine yol açtı.`, 'warning');
    return { ok: true, shockable: false };
  }
  const eff = clamp(0.35 + 0.55 * Math.min(1, joules / 200), 0.3, 0.9);
  const perf = clamp(a.cpp / 20, 0.3, 1.1);
  const K = s.K ?? 4.2;
  const pTerm = clamp(eff * (0.55 + 0.45 * perf) * (1 - 0.3 * clamp((K - 6) / 2, 0, 1)) * (1 - 0.25 * clamp((7.2 - s.pH) / 0.3, 0, 1)) * (1 - 0.3 * clamp(a.noFlowSec / 240, 0, 1)) + 0.08 * clamp(s.fx?.antiArr || 0, 0, 1), 0.05, 0.95);
  if (s.rand() < pTerm) {
    rec.success = true;
    const rc = roscScore(s);
    if (rc.score + 0.1 + jitter(s) >= 0.5) { achieveRosc(s, 'şok'); return { ok: true, shockable: true, success: true, rosc: true }; }
    a.rhythm = rc.score > 0.25 ? 'pea' : 'asystole';
    pushEvent(s, 'shock', `Şok sonrası fibrilasyon sonlandı ancak nabız dönmedi: ${RHYTHM_LABEL[a.rhythm]}. KPR'ye hemen devam et.`, 'warning');
    return { ok: true, shockable: true, success: true, rosc: false };
  }
  pushEvent(s, 'shock', `Şok ${joules} J verildi: ${RHYTHM_LABEL[a.rhythm]} devam ediyor. KPR'ye hemen devam et.`, 'warning');
  return { ok: true, shockable: true, success: false };
}

/** Arrest sırasında verilen ilaçların kaydı (zamanlama / doz puanlaması için). */
export function noteArrestDrug(s, key, mg) {
  const a = s.arrest;
  if (!a?.active) return;
  const rec = { t: s.t - a.t0, mg, flow: a.cprOn };
  if (key === 'epinephrine') a.epi.push(rec);
  else if (key === 'amiodarone') a.amio.push(rec);
  else a.other.push({ ...rec, key });
}

// ---------------------------------------------------------------------------------------------
// ROSC
// ---------------------------------------------------------------------------------------------
const jitter = (s) => (s.rand() - 0.5) * 0.06;

export function roscScore(s) {
  const a = s.arrest;
  const fixed = CAUSES[a.cause].resolved(s);
  const perf = clamp((a.cpp - 6) / 18, 0, 1);
  const epiGivenWithFlow = a.epi.some((e) => e.flow) ? 0.35 : 0;
  const epiEffect = Math.max(clamp(s.fx?.alpha || 0, 0, 1), epiGivenWithFlow);
  let score = 0.38 * perf + (fixed ? 0.35 : 0) + 0.15 * epiEffect;
  if (a.rhythm === 'pea') score += 0.08;
  score -= 0.22 * clamp(a.noFlowSec / 300, 0, 1);
  score -= 0.15 * clamp((a.sec - 300) / 1200, 0, 1);
  score -= s.pH < 7.0 ? 0.12 : s.pH < 7.15 ? 0.05 : 0;
  score -= (s.K ?? 4.2) > 6.5 ? 0.08 : 0;
  score -= 0.04 * a.inappropriateShocks;
  return { score: clamp(score, 0, 1), fixed, perf, epiEffect };
}

function achieveRosc(s, how) {
  const a = s.arrest; const cv = s.cv;
  a.roscAt = s.t - a.t0;
  endEpisode(s, 'rosc');
  s.postRosc = { t0: s.t, stun: 0.55 };
  cv.hr = clamp(Math.max(cv.hr, 105), 60, 150); cv.S = Math.max(cv.S, 1.5); cv.symPulse += 0.6;
  cv.map = Math.max(cv.map, 62); cv.sbp = 92; cv.dbp = 52;
  s.arrestRisk = 0.2;
  pushEvent(s, 'rosc', `ROSC sağlandı (${how}). Post-arrest bakım: ventilasyonu/oksijenasyonu ayarla, hemodinamiyi destekle, nedeni tedavi et; yeniden arrest riski yüksek.`, 'success');
}

// ---------------------------------------------------------------------------------------------
// Alt adım entegrasyonu (engine.js sub() sonunda çağrılır)
// ---------------------------------------------------------------------------------------------
// Acil senaryolarında motorun mutlak değerleri ile ekranda gösterilen (senaryoya kalibre) değerler farklıdır;
// risk, hastanın EKRANDA görünen durumuna göre hesaplanır (s.cal: kalibrasyon ofsetleri).
function riskDetail(s) {
  const cv = s.cv; const r = s.resp; const cal = s.cal || {};
  const map = Math.max(0, cv.map + (cal.map || 0));
  const dbp = Math.max(0, cv.dbp + (cal.dbp || 0));
  const hr = Math.max(0, cv.hr + (cal.hr || 0));
  const sa = clamp(r.sa + (cal.sa || 0), 0, 1);
  const pH = s.pH ?? 7.4;
  const K = s.K ?? 4.2;
  let rate = 0;
  const reasons = [];
  if (map < 40) {
    const x = (40 - map) / 40;
    rate += x * x * 0.032 + x * 0.008;
    reasons.push(`Düşük OAB (${Math.round(map)} mmHg)`);
  }
  if (dbp < 28 && hr > 110) {
    rate += ((28 - dbp) / 28) * 0.004;
    if (map >= 40) reasons.push(`Düşük diyastolik basınç (${Math.round(dbp)} mmHg)`);
  }
  if (sa < 0.70) {
    rate += ((0.70 - sa) / 0.70) * 0.032;
    reasons.push(`Ağır hipoksi (SpO₂ %${Math.round(sa * 100)})`);
  }
  if (hr < 36 && map < 58) {
    rate += 0.0065;
    reasons.push(`İnstabil bradikardi (${Math.round(hr)} bpm)`);
  }
  if ((s.irr ?? 0) > 0.82) {
    rate += (s.irr - 0.82) * 0.036;
    if (K > 6.0) reasons.push(`Hiperkalemi / aritmi riski (K⁺ ${K.toFixed(1)})`);
    else if (pH < 7.05) reasons.push(`Ağır asidemi (pH ${pH.toFixed(2)})`);
    else reasons.push('Yüksek aritmojenite (VT/VF riski)');
  }
  return { rate, reasons };
}

export function arrestStep(s, h) {
  if (s.arrest?.active) return activeStep(s, h);
  if (s.arrestDisabled || s.t < 20) { s.riskReasons = []; return; }
  const { rate, reasons } = riskDetail(s);
  s.riskReasons = reasons;
  if (rate > 0) s.arrestRisk = Math.min(1.05, (s.arrestRisk || 0) + rate * h);
  else s.arrestRisk = (s.arrestRisk || 0) * Math.exp(-h / 35);
  if (s.arrestRisk >= 1) enterArrest(s);
}

function activeStep(s, h) {
  const a = s.arrest; const cv = s.cv; const p = s.p; const r = s.resp;
  a.sec += h; a.cycleSec += h;
  if (s.t >= (a.teamArriveAt ?? Infinity)) a.teamPresent = true;
  const flow = a.cprOn && s.t >= a.pauseUntil;
  if (a.cprOn) { a.cprSec += h; a.compSec += h; }
  if (flow) a.flowSec += h; else { a.noFlowSec += h; a.curPauseSec += h; a.maxPauseSec = Math.max(a.maxPauseSec, a.curPauseSec); }
  if (flow) a.curPauseSec = 0;
  if (!flow && a.cprOn) a.handsOffSec += h;

  // --- KPR kalitesi: tek kişi vs ekip, yorgunluk, ventilasyon şekli, preload
  const solo = !a.teamPresent;
  const baseQ = solo ? 0.62 : 0.9;
  const fatigueAfter = solo ? 60 : 120;
  const fatigue = clamp(1 - 0.5 * Math.max(0, (a.compSec - fatigueAfter) / fatigueAfter), 0.45, 1);
  a.quality = baseQ * fatigue;
  const bvRel = clamp(cv.bv / p.bv0, 0.2, 1.2);
  const preload = clamp((bvRel - 0.45) / 0.5, 0.1, 1.1);
  const rate = s.inputs.rate || 12;
  const supported = s.mech?.supported ?? true;
  const ventF = clamp(1 - 0.03 * Math.max(0, rate - 12) - 0.025 * Math.max(0, (r.pmean || 0) - 10) - 0.02 * Math.max(0, (r.peepi || 0) - 5) - (supported ? 0 : 0.2), 0.45, 1);
  if (flow) { a.ventSampledSec += h; if (rate > 14) a.ventTooFastSec += h; }
  const alpha = clamp(s.fx?.alpha || 0, 0, 1.2);
  const acidF = clamp(1 - 0.35 * clamp((7.2 - s.pH) / 0.3, 0, 1), 0.65, 1);
  const cprOut = flow ? a.quality * (0.35 + 0.65 * preload) * ventF : 0;
  a.cpp = cprOut * (CPP_REF + 15 * alpha) * acidF;

  // --- Hedef basınçlar (arter hattı benzeri): KPR yokken akış ve basınç çöker
  let dbpT; let sbpT;
  if (flow) { dbpT = a.cpp + 8; sbpT = dbpT + 50 * cprOut; } else { dbpT = 7; sbpT = 8; }
  const kp = 1 - Math.exp(-h / (flow ? 1.5 : 4));
  cv.dbp += (dbpT - cv.dbp) * kp; cv.sbp += (sbpT - cv.sbp) * kp;
  cv.pp = Math.max(1, cv.sbp - cv.dbp);
  cv.map = cv.dbp + cv.pp / 3;
  cv.co = Math.max(0.03, p.co0 * 0.3 * cprOut);
  cv.hr = a.rhythm === 'vf' || a.rhythm === 'asystole' ? 0 : a.rhythm === 'pvt' ? 190 : 46;
  cv.sv = a.cprOn ? (cv.co * 1000) / 110 : 0;
  cv.svr = p.svr0;
  cv.collapse = true;

  // --- İlerleme: ince VF zamanla asistoliye döner
  if (a.rhythm === 'vf' && a.noFlowSec > 240) a.rhythm = 'asystole';

  // --- Spontan ROSC (arter hattı/EtCO₂ sıçraması ile fark edilir)
  const roscCand = roscScore(s);
  const shockableNeedsShock = isShockable(a.rhythm) && a.shocks.length === 0;
  const thr = isShockable(a.rhythm) ? 0.72 : a.rhythm === 'pea' ? 0.60 : 0.66;
  if (flow && !shockableNeedsShock && roscCand.score >= thr) { a.autoRosc += h; if (a.autoRosc >= 12) { achieveRosc(s, 'spontan'); return; } } else a.autoRosc = 0;

  // --- Sonlanma kriterleri
  if (a.noFlowSec > ARREST_LIMITS.noFlowDeathSec) { endEpisode(s, 'exitus'); pushEvent(s, 'exitus', 'Uzun süreli akışsızlık: hasta kaybedildi (exitus).', 'critical'); return; }
  if (a.sec > ARREST_LIMITS.totalDeathSec) { endEpisode(s, 'exitus'); pushEvent(s, 'exitus', 'Resüsitasyon yanıtsız sonlandırıldı (exitus).', 'critical'); }
}

/** Arayüz için arrest özeti */
export function arrestSnapshot(s) {
  const a = s.arrest;
  const arrestRisk = clamp(s.arrestRisk || 0, 0, 1);
  const riskReasons = s.riskReasons || [];
  if (!a) return { occurred: false, active: false, count: 0, outcome: null, arrestRisk, riskReasons };
  const flow = a.cprOn && s.t >= a.pauseUntil;
  const teamLeftSec = a.codeCalledAt !== null && !a.teamPresent && a.teamArriveAt ? Math.max(0, a.teamArriveAt - s.t) : 0;
  const noFlowLeftSec = Math.max(0, ARREST_LIMITS.noFlowDeathSec - a.noFlowSec);
  const totalLeftSec = Math.max(0, ARREST_LIMITS.totalDeathSec - a.sec);
  return {
    occurred: true, active: a.active, count: s.arrestCount || 1, outcome: a.outcome,
    rhythm: a.rhythm, rhythmLabel: RHYTHM_LABEL[a.rhythm], shockable: isShockable(a.rhythm),
    cprOn: a.cprOn, flow, padsOn: a.padsOn, codeCalled: a.codeCalledAt !== null, teamPresent: !!a.teamPresent,
    teamLeftSec, noFlowLeftSec, totalLeftSec,
    sec: a.sec, cycleSec: a.cycleSec, cycleLimit: ARREST_LIMITS.cycleSec, cpp: a.cpp, quality: a.quality,
    etco2: Math.max(0, s.resp?.etco2 || 0),
    ccf: a.sec > 0 ? a.flowSec / a.sec : 0, noFlowSec: a.noFlowSec, compSec: a.compSec,
    fatigueWarn: a.cprOn && a.compSec >= (a.teamPresent ? 110 : 50),
    shocks: a.shocks.length, inappropriateShocks: a.inappropriateShocks,
    epiCount: a.epi.length, lastEpiAgoSec: a.epi.length ? a.sec - a.epi[a.epi.length - 1].t : null,
    amioMg: a.amio.reduce((x, y) => x + y.mg, 0),
    ventTooFast: (s.inputs.rate || 0) > 14, rhythmChecks: a.rhythmChecks,
    causeLabel: CAUSES[a.cause]?.label || '',
    causeFixed: CAUSES[a.cause]?.resolved(s) ?? false,
    arrestRisk, riskReasons,
  };
}

/** Puanlama/debrief için ayrıntılı rapor (nedeni de içerir). */
export function arrestReport(s) {
  const eps = [...(s.arrestHistory || [])];
  if (s.arrest?.active) eps.push(s.arrest);
  return {
    occurred: eps.length > 0,
    episodes: eps.map((a) => ({
      cause: a.cause, causeLabel: CAUSES[a.cause].label, causeHint: CAUSES[a.cause].hint,
      initialRhythm: a.initialRhythm, rhythm: a.rhythm, outcome: a.outcome,
      durationSec: a.active ? a.sec : (a.endedAt - a.t0),
      codeCalledSec: a.codeCalledAt === null ? null : a.codeCalledAt - a.t0,
      cprStartSec: a.cprStartAt, ccf: a.sec > 0 ? a.flowSec / a.sec : 0, maxPauseSec: a.maxPauseSec,
      shocks: a.shocks.map((x) => ({ ...x })), firstShockSec: a.firstShockAt, inappropriateShocks: a.inappropriateShocks,
      epi: a.epi.map((x) => ({ ...x })), amio: a.amio.map((x) => ({ ...x })),
      ventTooFastFrac: a.ventSampledSec > 0 ? a.ventTooFastSec / a.ventSampledSec : 0,
      causeFixed: a.active ? CAUSES[a.cause].resolved(s) : a.causeFixedAtEnd, roscSec: a.roscAt,
      padsOn: a.padsOn,
    })),
    outcome: s.arrest ? s.arrest.outcome : null,
    count: s.arrestCount || 0,
  };
}

export const arrestHill = hill;
