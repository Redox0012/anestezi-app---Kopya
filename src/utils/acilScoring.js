// Acil simülasyonu için 100 puanlık çok boyutlu klinik değerlendirme ve derecelendirme modülü.
// Bileşenler:
// 1) Klinik Müdahale Kapsaması (45 puan)
// 2) İlaç & Doz Hassasiyeti (20 puan)
// 3) Hız & İlk Tepki Süresi (15 puan — 7 ilk aksiyon + 8 "tüm gerekli adımların tamamlanma süresi")
//    Süreler SİMÜLASYON (klinik) saniyesidir: duraklatma ve hız çarpanından etkilenmez.
//    Toplam süre, vakayı sonlandır'a basılana kadar değil, gerekli adımlar BİTENE kadar sayılır.
// 4) Fizyolojik Stabilizasyon (20 puan — vaka sonu gerçek monitör değerleri; hiç gerekli adım yapılmadıysa 0)
// 5) Arrest yönetimi (20 puan) — arrest olduysa diğer dört bileşen ×0.8 ölçeklenir ve arrest puanı eklenir.
// -) Güvenlik / Risk Kesintisi (0 .. -100), iyatrojenik arrest (-8), exitus tavanı (≤35)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function computeStabilizationBreakdown(vitals = {}, scenario = null, { gate = false } = {}) {
  if (!vitals || !scenario) {
    return { score: 0, max: 20, items: [] };
  }
  const map = Math.round(((Number(vitals.bpSys) || 0) + 2 * (Number(vitals.bpDia) || 0)) / 3);
  const spo2 = Number(vitals.spo2) || 0;
  const hr = Number(vitals.hr) || 0;
  const etco2 = Number(vitals.etco2) || 0;
  const ppeak = Number(vitals.ppeak) || 0;
  const temp = Number(vitals.temp) || 36.6;

  // Her parametre için güvenli klinik aralık değerlendirmesi (toplam 20 puan)
  const checks = [
    {
      key: 'spo2', label: 'SpO₂', value: `${Math.round(spo2)}%`, target: '≥ 94%', max: 5,
      score: spo2 >= 94 ? 5 : spo2 >= 90 ? 3.5 : spo2 >= 85 ? 1.5 : 0,
    },
    {
      key: 'map', label: 'OAB', value: `${map} mmHg`, target: '65–105', max: 5,
      score: map >= 65 && map <= 105 ? 5 : map >= 58 && map <= 118 ? 3 : map >= 50 && map <= 130 ? 1.5 : 0,
    },
    {
      key: 'hr', label: 'HR', value: `${Math.round(hr)} bpm`, target: '55–115', max: 4,
      score: hr >= 55 && hr <= 115 ? 4 : hr >= 45 && hr <= 130 ? 2.5 : hr >= 38 && hr <= 145 ? 1 : 0,
    },
    {
      key: 'etco2', label: 'EtCO₂', value: `${Math.round(etco2)} mmHg`, target: '30–48', max: 3,
      score: etco2 >= 30 && etco2 <= 48 ? 3 : etco2 >= 25 && etco2 <= 55 ? 1.5 : 0,
    },
    {
      key: 'ppeak', label: 'Ppeak', value: `${Math.round(ppeak)} cmH₂O`, target: '≤ 30', max: 3,
      score: ppeak <= 30 && temp >= 35.5 && temp <= 38.2 ? 3 : ppeak <= 35 && temp >= 34.8 && temp <= 38.8 ? 1.5 : 0,
    },
  ];
  const raw = Math.round(checks.reduce((sum, item) => sum + item.score, 0));
  // Hiç gerekli klinik adım yapılmadıysa başlangıçtaki "zaten normal" değerler puan getirmez.
  const score = gate ? 0 : raw;
  return {
    gated: gate, rawScore: clamp(raw, 0, 20),
    score: clamp(score, 0, 20),
    max: 20,
    items: checks.map((c) => ({ ...c, ok: c.score >= c.max, partial: c.score > 0 && c.score < c.max })),
  };
}

export function scoreToGrade(score) {
  if (score >= 90) return { letter: 'A+', label: 'Mükemmel Kriz Yönetimi', tone: 'emerald' };
  if (score >= 80) return { letter: 'A', label: 'Güvenli ve Etkin', tone: 'teal' };
  if (score >= 68) return { letter: 'B', label: 'Yeterli, İyileştirilebilir', tone: 'cyan' };
  if (score >= 52) return { letter: 'C', label: 'Kritik Eksikler Var', tone: 'amber' };
  return { letter: 'F', label: 'Hasta Güvenliği Riski', tone: 'rose' };
}

const SHOCKABLE_RHYTHMS = ['vf', 'pvt'];
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

/** Tek arrest epizodunu 20 puan üzerinden değerlendirir (ACLS mantığı, eğitim amaçlı). */
export function scoreArrestEpisode(ep) {
  const items = [];
  const add = (key, label, got, max, note) => items.push({ key, label, got, max, note });
  const code = ep.codeCalledSec === null ? 0 : ep.codeCalledSec <= 30 ? 3 : ep.codeCalledSec <= 90 ? 2 : 1;
  add('code', 'Kod ekibini çağırma', code, 3, ep.codeCalledSec === null ? 'Kod ekibi hiç çağrılmadı.' : `Arrestten ${fmt(ep.codeCalledSec)} sonra (hedef ≤ 0:30).`);
  const cs = ep.cprStartSec;
  const cpr = cs === null ? 0 : cs <= 15 ? 5 : cs <= 30 ? 4 : cs <= 60 ? 3 : cs <= 120 ? 2 : 1;
  add('cpr', 'KPR başlatma', cpr, 5, cs === null ? 'KPR hiç başlatılmadı.' : `Arrestten ${fmt(cs)} sonra (hedef ≤ 0:15).`);
  const q = Math.max(0, (ep.ccf >= 0.8 ? 3 : ep.ccf >= 0.6 ? 2 : ep.ccf >= 0.4 ? 1 : 0) - (ep.maxPauseSec > 15 ? 1 : 0));
  add('quality', 'KPR kalitesi (kompresyon oranı)', q, 3, `Kompresyon oranı %${Math.round(ep.ccf * 100)} (hedef ≥ %80); en uzun duraklama ${Math.round(ep.maxPauseSec)} sn (hedef ≤ 10).`);
  const shockableSeen = SHOCKABLE_RHYTHMS.includes(ep.initialRhythm) || ep.shocks.some((x) => SHOCKABLE_RHYTHMS.includes(x.rhythm));
  let shock;
  let shockNote;
  if (shockableSeen) {
    shock = ep.firstShockSec === null ? 0 : ep.firstShockSec <= 120 ? 3 : ep.firstShockSec <= 240 ? 2 : 1;
    shockNote = ep.firstShockSec === null ? 'Şoklanabilir ritimde şok verilmedi.' : `İlk şok ${fmt(ep.firstShockSec)}’de (hedef ≤ 2:00).`;
  } else {
    shock = Math.max(0, 3 - Math.min(3, 1.5 * ep.inappropriateShocks));
    shockNote = ep.inappropriateShocks ? `Şoklanamaz ritimde ${ep.inappropriateShocks} şok verildi.` : 'Şoklanamaz ritimde gereksiz şok verilmedi.';
  }
  add('shock', 'Ritme uygun elektriksel tedavi', shock, 3, shockNote);
  const toxic = ep.cause === 'toxicity';
  let epi = 0;
  let epiNote = 'Adrenalin hiç verilmedi.';
  if (ep.epi.length) {
    const t0 = ep.epi[0].t;
    epi = shockableSeen ? (t0 <= 300 ? 3 : 2) : (t0 <= 180 ? 3 : t0 <= 300 ? 2 : 1);
    epiNote = `İlk adrenalin ${fmt(t0)}’de (${shockableSeen ? 'şoklanabilir ritimde 2. şoktan sonra / ≤ 5 dk' : 'şoklanamaz ritimde hedef ≤ 3 dk'}).`;
    const gaps = ep.epi.slice(1).map((x, i) => x.t - ep.epi[i].t);
    if (gaps.some((g) => g < 120 || g > 360)) { epi = Math.max(1, epi - 1); epiNote += ' Tekrar aralığı 3–5 dk dışında.'; }
    if (!toxic && ep.epi.some((x) => x.mg > 1.5)) { epi = Math.max(1, epi - 1); epiNote += ' Doz 1 mg’ı aştı.'; }
    if (toxic && ep.epi.some((x) => x.mg > 0.1)) { epi = Math.min(epi, 1); epiNote += ' LAST’ta adrenalin küçük dozlarda (≤1 mcg/kg) verilmeli.'; }
  }
  add('epi', 'Adrenalin zamanlaması ve dozu', epi, 3, epiNote);
  add('cause', 'Geri döndürülebilir nedeni düzeltme', ep.causeFixed ? 2 : 0, 2, `${ep.causeLabel}: ${ep.causeFixed ? 'düzeltildi.' : `düzeltilemedi. ${ep.causeHint}`}`);
  add('vent', 'KPR sırasında ventilasyon hızı', ep.ventTooFastFrac < 0.2 ? 1 : 0, 1, ep.ventTooFastFrac < 0.2 ? 'Hiperventilasyondan kaçınıldı (≈10/dk).' : `KPR süresinin %${Math.round(ep.ventTooFastFrac * 100)}’inde RR > 14 (hiperventilasyon venöz dönüşü ve KPP’yi düşürür).`);
  const score = items.reduce((sum, i) => sum + i.got, 0);
  return { score, max: 20, items, outcome: ep.outcome, cause: ep.cause, causeLabel: ep.causeLabel };
}

export function computeArrestScore(report) {
  if (!report?.occurred) return { occurred: false, score: 0, max: 20, episodes: [], outcome: null, count: 0 };
  const episodes = report.episodes.map(scoreArrestEpisode);
  const score = Math.round(episodes.reduce((sum, e) => sum + e.score, 0) / episodes.length);
  return { occurred: true, score, max: 20, episodes, outcome: report.outcome, count: report.count };
}

export function computeAcilScore({
  scenario,
  appliedInterventions = [],
  rawActionLog = [],
  realElapsedSec = 0,
  elapsedSec = null,
  completionSec = undefined,
  firstActionSec = null,
  vitals = null,
  arrest = null,
}) {
  const elapsed = elapsedSec ?? realElapsedSec;
  const mandatoryActions = (scenario?.requiredActions || []).filter((a) => !a.optional);
  const doneIds = new Set(appliedInterventions.map((a) => a.id));
  const completedMandatoryActions = mandatoryActions.filter((a) => doneIds.has(a.id));
  const missingRequiredActions = mandatoryActions.filter((a) => !doneIds.has(a.id));
  const completionTargetCount = scenario?.completionThreshold
    ? Math.min(mandatoryActions.length, scenario.completionThreshold)
    : mandatoryActions.length;
  const completionPercentage = completionTargetCount
    ? Math.min(100, Math.round((completedMandatoryActions.length / completionTargetCount) * 100))
    : 100;

  // 1) Klinik adımlar (45 puan)
  const actionScore = Math.round((completionPercentage / 100) * 45);

  // 2) İlaç & doz hassasiyeti (20 puan)
  const requiredDrugActions = mandatoryActions.filter((a) => a.type === 'drug');
  const wrongDrugCount = rawActionLog.filter((e) => e.kind === 'drug' && !e.isCorrect).length;
  const offBandDrugCount = rawActionLog.filter((e) => e.kind === 'drug' && e.isCorrect && e.doseBand && e.doseBand !== 'reference').length;
  let medicationScore;
  if (requiredDrugActions.length > 0) {
    const exactMatchCount = requiredDrugActions.filter((req) => rawActionLog.some(
      (entry) => entry.matchedReqId === req.id && entry.isCorrect && (!entry.doseBand || entry.doseBand === 'reference'),
    )).length;
    const partialMatchCount = requiredDrugActions.filter((req) => rawActionLog.some(
      (entry) => entry.matchedReqId === req.id && entry.isCorrect,
    )).length - exactMatchCount;
    const rawRatio = (exactMatchCount + partialMatchCount * 0.6) / requiredDrugActions.length;
    medicationScore = clamp(Math.round(rawRatio * 20) - wrongDrugCount * 3 - offBandDrugCount * 1, 0, 20);
  } else {
    // İlaç adımı gerektirmeyen vakada puan "bedava" değildir: klinik tamamlanma oranına bağlıdır.
    medicationScore = clamp(Math.round(20 * (completionPercentage / 100)) - wrongDrugCount * 5 - offBandDrugCount * 2, 0, 20);
  }

  // 3) Hız & ilk tepki süresi (15 puan = 7 ilk tepki + 8 gerekli adımların tamamlanma süresi)
  const effectiveFirst = firstActionSec === null ? elapsed : firstActionSec;
  const firstActionScore = rawActionLog.length === 0
    ? 0
    : Math.max(0, Math.round(7 * (1 - Math.min(Math.max(0, effectiveFirst - 5), 40) / 40)));
  const timeBudgetSec = scenario?.timeBudgetSec ?? clamp(60 + 30 * completionTargetCount, 150, 360);
  // Süre, vakayı sonlandır'a basılana kadar değil, gerekli adımların tamamlandığı ana kadar sayılır.
  const finishedAt = completionSec === undefined ? (completionPercentage >= 100 ? elapsed : null) : completionSec;
  const totalTimeScore = finishedAt === null || completedMandatoryActions.length === 0
    ? 0
    : Math.max(0, Math.round(8 * (1 - Math.min(finishedAt, timeBudgetSec) / timeBudgetSec)));
  const speedScore = clamp(firstActionScore + totalTimeScore, 0, 15);

  // 4) Fizyolojik stabilizasyon (20 puan)
  const stabilization = computeStabilizationBreakdown(vitals, scenario, { gate: completedMandatoryActions.length === 0 });

  // 5) Risk kesintisi (0 .. 100)
  const riskPenaltyTotal = Math.min(100, rawActionLog.reduce((sum, entry) => sum + (entry.riskPenalty || 0), 0));

  // 6) Arrest yönetimi: arrest olduysa klasik bileşenler ×0.8, arrest puanı (20) eklenir
  const arrestResult = computeArrestScore(arrest);
  const scale = arrestResult.occurred ? 0.8 : 1;
  const classic = actionScore + medicationScore + speedScore + stabilization.score;
  const subtotal = Math.round(classic * scale) + arrestResult.score;
  const arrestPenalty = arrestResult.occurred ? 8 : 0; // hasta bu vakaya canlı başladı; arrest önlenebilir bir sonuçtur
  const cap = arrestResult.occurred ? (arrestResult.outcome === 'exitus' ? 35 : arrestResult.outcome === 'ongoing' ? 45 : 100) : 100;
  const finalScore = clamp(subtotal - riskPenaltyTotal - arrestPenalty, 0, cap);
  const grade = scoreToGrade(finalScore);

  return {
    finalScore,
    subtotal,
    grade,
    actionScore,
    medicationScore,
    speedScore,
    firstActionScore,
    totalTimeScore,
    timeBudgetSec,
    completionTimeSec: finishedAt,
    arrest: arrestResult,
    arrestPenalty,
    scoreScale: scale,
    stabilization,
    riskPenaltyTotal,
    mandatoryActions,
    completedMandatoryActions,
    missingRequiredActions,
    completionTargetCount,
    completionPercentage,
    wrongDrugCount,
    offBandDrugCount,
  };
}
