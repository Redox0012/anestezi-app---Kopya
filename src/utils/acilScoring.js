// Acil simülasyonu için 100 puanlık çok boyutlu klinik değerlendirme ve derecelendirme modülü.
// Bileşenler:
// 1) Klinik Müdahale Kapsaması (45 puan)
// 2) İlaç & Doz Hassasiyeti (20 puan)
// 3) Hız & İlk Tepki Süresi (15 puan — 7 ilk aksiyon + 8 toplam süre; gerçek duvar saati)
// 4) Fizyolojik Stabilizasyon (20 puan — vaka sonu gerçek monitör değerleri)
// -) Güvenlik / Risk Kesintisi (0 .. -100)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function computeStabilizationBreakdown(vitals = {}, scenario = null) {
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
  const score = Math.round(checks.reduce((sum, item) => sum + item.score, 0));
  return {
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

export function computeAcilScore({
  scenario,
  appliedInterventions = [],
  rawActionLog = [],
  realElapsedSec = 0,
  firstActionSec = null,
  vitals = null,
}) {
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
    medicationScore = clamp(20 - wrongDrugCount * 5 - offBandDrugCount * 2, 0, 20);
  }

  // 3) Hız & ilk tepki süresi (15 puan = 7 ilk tepki + 8 toplam süre)
  const effectiveFirst = firstActionSec === null ? realElapsedSec : firstActionSec;
  const firstActionScore = rawActionLog.length === 0
    ? 0
    : Math.max(0, Math.round(7 * (1 - Math.min(Math.max(0, effectiveFirst - 5), 40) / 40)));
  const totalTimeScore = completedMandatoryActions.length === 0
    ? 0
    : Math.max(0, Math.round(8 * (1 - Math.min(realElapsedSec, 210) / 210)));
  const speedScore = clamp(firstActionScore + totalTimeScore, 0, 15);

  // 4) Fizyolojik stabilizasyon (20 puan)
  const stabilization = computeStabilizationBreakdown(vitals, scenario);

  // 5) Risk kesintisi (0 .. 100)
  const riskPenaltyTotal = Math.min(100, rawActionLog.reduce((sum, entry) => sum + (entry.riskPenalty || 0), 0));

  const subtotal = actionScore + medicationScore + speedScore + stabilization.score;
  const finalScore = clamp(subtotal - riskPenaltyTotal, 0, 100);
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
