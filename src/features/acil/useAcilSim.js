import { useEffect, useRef, useState } from 'react';
import { getSettings } from '../../settings.js';
import { createAcilPhysio, acilGive, acilStep, volumeDeficitEstimate, previewAcilVentilation, getAcilHb, assessAcilDrug, relieveAcilPathology } from '../../acilPhysio.js';
import { giveFluid, startRecruitment } from '../../engines/physio/index.js';
import { convert } from '../../DrugKnowledge.js';
import { sting as stingFx, chime, applyClick, tickClick, getAudio } from '../../monitorSound.js';
import { doseResponse, effectSiteExposure, getPharmacologyProfile, interactionFactor, patientSensitivity, deriveAnestheticPharmacodynamics, integrateVitals } from '../../engines/physio/index.js';
import { recordResult } from '../../progress.js';
import { parseLocalizedNumber } from '../../utils/numberInput.js';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { QUICK_ACTION_GROUPS, CLINICAL_SCENARIOS, SCENARIO_CLINICAL_CONTEXT } from '../../data/acilScenarios.js';
import {
  normalizeClinicalText, containsClinicalPhrase, DANGEROUS_ACTION_PATTERNS, SIMULATED_DRUG_EFFECTS,
  doseSimulationBand, buildOfflineDebrief, createSimulatedBloodGas, createAcuteVentSettings, matchesVentCheck,
} from '../../utils/acilHelpers.js';
import { computeAcilScore } from '../../utils/acilScoring.js';

export const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const reqAcceptsDrug = (req, drugId) => req.type === 'drug' && (req.drugId === drugId || (Array.isArray(req.drugIds) && req.drugIds.includes(drugId)));
const reqMinDose = (req, drugId) => req.minDoseByDrug?.[drugId] ?? req.minDose ?? 0;

export function useAcilSim({ isActive, audioMuted }) {
  const [currentScenarioIndex, setCurrentScenarioIndex] = useState(0);
  const [scenarioStarted, setScenarioStarted] = useState(false);
  const [scenarioFinished, setScenarioFinished] = useState(false);
  const [vitals, setVitals] = useState({ hr: 80, rr: 14, bpSys: 120, bpDia: 80, spo2: 98, etco2: 36, ppeak: 16, temp: 36.6, bis: 48, tof: 100 });
  const acilPhysioRef = useRef(null);
  const acilAbsRef = useRef(null);
  const [ventMech, setVentMech] = useState(null);
  const [ventPreview, setVentPreview] = useState(null);
  const scenarioRunRef = useRef(0);
  const vitalsRef = useRef(vitals);
  useEffect(() => { vitalsRef.current = vitals; }, [vitals]);

  const [physiologyTargets, setPhysiologyTargets] = useState({ hr: 80, rr: 14, bpSys: 120, bpDia: 80, spo2: 98, etco2: 36, ppeak: 16, temp: 36.6, bis: 48, tof: 100 });
  const physiologyTargetsRef = useRef(physiologyTargets);
  useEffect(() => { physiologyTargetsRef.current = physiologyTargets; }, [physiologyTargets]);

  const [ventSettings, setVentSettings] = useState(() => createAcuteVentSettings(CLINICAL_SCENARIOS[0].patient));
  const [ventSettingsOpen, setVentSettingsOpen] = useState(false);
  const [bloodGasSamples, setBloodGasSamples] = useState([]);
  const [simulatedRbcUnits, setSimulatedRbcUnits] = useState(0);
  const [quickOpen, setQuickOpen] = useState({ airway: true, gasAndPhysical: true, hemorrhageAndResus: true, emergencyEquipment: true });

  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffAttempted, setHandoffAttempted] = useState(false);
  const [handoffReady, setHandoffReady] = useState(false);
  const [handoffCopied, setHandoffCopied] = useState(false);
  const [handoffCopyError, setHandoffCopyError] = useState('');
  const [handoffPatientIdentifier, setHandoffPatientIdentifier] = useState('');
  const [handoffCurrentStatus, setHandoffCurrentStatus] = useState('');
  const [handoffPendingPlan, setHandoffPendingPlan] = useState('');
  const [handoffChecklist, setHandoffChecklist] = useState({ background: false, interventions: false, currentStatus: false });

  const [appliedInterventions, setAppliedInterventions] = useState([]);
  const appliedInterventionsRef = useRef(appliedInterventions);
  useEffect(() => { appliedInterventionsRef.current = appliedInterventions; }, [appliedInterventions]);
  const [rawActionLog, setRawActionLog] = useState([]);
  const [logMessages, setLogMessages] = useState([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [realElapsedSec, setRealElapsedSec] = useState(0);
  const [firstActionSec, setFirstActionSec] = useState(null);
  const firstActionSecRef = useRef(null);
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [simulationSpeed, setSimulationSpeed] = useState(() => getSettings().defaultSpeed);
  const [simulationPaused, setSimulationPaused] = useState(false);
  const [simulationTimeMs, setSimulationTimeMs] = useState(0);

  const [consultationUsed, setConsultationUsed] = useState(false);
  const [consultationMessage, setConsultationMessage] = useState(null);

  const [selectedCabinetDrugId, setSelectedCabinetDrugId] = useState('propofol');
  const [drugDoseInput, setDrugDoseInput] = useState('');
  const [drugUnitInput, setDrugUnitInput] = useState('mg');
  const [customCommandInput, setCustomCommandInput] = useState('');
  const [scenarioSearchQuery, setScenarioSearchQuery] = useState('');

  const currentScenario = CLINICAL_SCENARIOS[currentScenarioIndex] || CLINICAL_SCENARIOS[0];
  const recordedRunRef = useRef(false);
  const cumDoseRef = useRef({});
  const chimedRef = useRef(false);
  const arrestBeepRef = useRef(false);
  const drugEffectEventsRef = useRef([]);
  const mechanismOffsetsRef = useRef({});
  const simulationTimeRef = useRef(0);

  const filteredScenarios = CLINICAL_SCENARIOS
    .map((scenario, index) => ({ scenario, index }))
    .filter(({ scenario }) => {
      if (difficultyFilter !== 'all' && scenario.difficulty !== difficultyFilter) return false;
      const query = scenarioSearchQuery.trim().toLocaleLowerCase('tr-TR');
      const text = `${scenario.title} ${scenario.patient.operation} ${scenario.badge} ${scenario.difficulty || ''}`.toLocaleLowerCase('tr-TR');
      return !query || text.includes(query);
    });

  const clinicalContext = SCENARIO_CLINICAL_CONTEXT[currentScenario.id];
  const latestBloodGasSample = bloodGasSamples[bloodGasSamples.length - 1] || null;
  const displayedBloodGas = latestBloodGasSample?.items || clinicalContext.bloodGas;
  const selectedCabinetDrug = ANESTHESIA_DRUG_CABINET.find((d) => d.id === selectedCabinetDrugId) || ANESTHESIA_DRUG_CABINET[0];

  const ventRef = useRef(ventSettings);
  useEffect(() => { ventRef.current = ventSettings; });
  const ensureAcil = () => {
    if (!acilPhysioRef.current || acilPhysioRef.current.run !== scenarioRunRef.current || acilPhysioRef.current.scenarioId !== currentScenario.id) {
      acilPhysioRef.current = createAcilPhysio(currentScenario, ventRef.current, scenarioRunRef.current, clinicalContext);
    }
    return acilPhysioRef.current;
  };

  useEffect(() => {
    if (!ventSettingsOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setVentSettingsOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [ventSettingsOpen]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setDrugDoseInput('');
    setDrugUnitInput(selectedCabinetDrug.defaultUnit);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [selectedCabinetDrug, currentScenarioIndex]);

  const addLog = (text, type = 'info', timeStr = null) => {
    const time = timeStr || formatTime(elapsedTime);
    setLogMessages((prev) => [{ time, text, type }, ...prev]);
  };

  const playCompleteChime = () => { if (!audioMuted) chime(); };
  const endCaseNow = () => {
    addLog('Vaka kullanıcı tarafından sonlandırıldı; değerlendirme hazırlanıyor.', 'info');
    setVentSettingsOpen(false);
    setScenarioFinished(true);
  };

  const checkCompletionChime = (nextApplied) => {
    const mandatoryLocal = currentScenario.requiredActions.filter((action) => !action.optional);
    const targetCount = currentScenario.completionThreshold
      ? Math.min(mandatoryLocal.length, currentScenario.completionThreshold)
      : mandatoryLocal.length;
    const doneIds = new Set(nextApplied.filter((a) => !a.optional).map((a) => a.id));
    if (!chimedRef.current && doneIds.size >= targetCount) {
      chimedRef.current = true;
      playCompleteChime();
      addLog('✔ TÜM GEREKLİ ADIMLAR TAMAMLANDI. Monitörden hastanın toparlamasını izleyip hazır olunca “Vakayı sonlandır” ile değerlendirmeyi aç.', 'success', formatTime(elapsedTime));
    }
  };

  // Ventilatör ayarı değiştiğinde type: 'vent' gereksinimlerini otomatik doğrula
  const checkVentRequiredActions = (nextVent) => {
    if (!scenarioStarted || scenarioFinished) return;
    const doneIds = new Set(appliedInterventionsRef.current.map((a) => a.id));
    const newlyMatched = currentScenario.requiredActions.filter(
      (req) => req.type === 'vent' && req.ventCheck && !doneIds.has(req.id) && matchesVentCheck(req.ventCheck, nextVent),
    );
    if (newlyMatched.length === 0) return;
    if (firstActionSecRef.current === null && newlyMatched.length > 0) {
      firstActionSecRef.current = realElapsedSec;
      setFirstActionSec(realElapsedSec);
    }
    const nextApplied = [...appliedInterventionsRef.current, ...newlyMatched];
    appliedInterventionsRef.current = nextApplied;
    setAppliedInterventions(nextApplied);
    setRawActionLog((prev) => [
      ...prev,
      ...newlyMatched.map((req) => ({
        time: formatTime(elapsedTime),
        label: `Ventilatör: ${req.label}`,
        kind: 'vent',
        doseBand: null,
        isCorrect: true,
        matchedReqId: req.id,
        optional: !!req.optional,
        riskPenalty: 0,
        riskReason: '',
      })),
    ]);
    newlyMatched.forEach((req) => {
      addLog(`Ventilatör müdahalesi algılandı: ${req.label}. Gaz değişimi ve basınç yanıtını monitörden izle.`, 'success');
    });
    checkCompletionChime(nextApplied);
  };

  useEffect(() => {
    if (!scenarioStarted || scenarioFinished) return;
    checkVentRequiredActions(ventSettings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ventSettings, scenarioStarted, scenarioFinished]);

  useEffect(() => {
    let timer = null;
    if (scenarioStarted && !scenarioFinished && !simulationPaused && isActive) {
      timer = setInterval(() => {
        simulationTimeRef.current += 1000 * simulationSpeed;
        setSimulationTimeMs(simulationTimeRef.current);
        setElapsedTime((prev) => prev + simulationSpeed);
        setRealElapsedSec((prev) => prev + 1);

        const now = simulationTimeRef.current;
        drugEffectEventsRef.current = drugEffectEventsRef.current.filter((event) => effectSiteExposure(event.startedAt, now, event.drugId) > 0.003);
        const drugDelta = {};
        const mechanismEvents = drugEffectEventsRef.current.filter((event) => event.mechanistic);
        const pd = deriveAnestheticPharmacodynamics(mechanismEvents.map((event) => ({ drugId: event.drugId, group: event.group, strength: event.scale, startedAt: event.startedAt })), now);
        const acilEngine = ensureAcil();
        const baseTargets = physiologyTargetsRef.current;
        const prevOff = mechanismOffsetsRef.current;
        const deficit = volumeDeficitEstimate(currentScenario.initialVitals, (baseTargets.hr ?? 0) - (prevOff.hr || 0), (baseTargets.bpSys ?? 0) - (prevOff.bpSys || 0));

        // Gerçek fizyoloji motoru: sabit hedeflere zorlamadan ventilatör + ilaç + patoloji doğrudan etki eder
        const eo = acilStep(acilEngine, simulationSpeed, ventRef.current, deficit, null);
        acilAbsRef.current = eo.abs;
        const ventPrevNow = previewAcilVentilation(acilEngine, ventRef.current);
        setVentMech(ventPrevNow ? { ...eo.snap, ...ventPrevNow } : eo.snap);
        setVentPreview((prev) => (prev ? null : prev));

        const nextMechanismOffsets = {
          hr: eo.hr - pd.vagalTone * 24 + pd.sympatheticTone * 26 + pd.indirectSympathetic * 13 + pd.betaAgonism * 12 - pd.betaBlockade * 18,
          bpSys: eo.bpSys - pd.vascularRelaxation * 28 - pd.myocardialDepression * 8 + pd.sympatheticTone * 24 + pd.alphaTone * 22 + pd.indirectSympathetic * 15 + pd.volumeExpansion * 6 - pd.betaBlockade * 8,
          bpDia: eo.bpDia - pd.vascularRelaxation * 17 - pd.myocardialDepression * 6 + pd.sympatheticTone * 14 + pd.alphaTone * 15 + pd.indirectSympathetic * 8 + pd.volumeExpansion * 4 - pd.betaAgonism * 4,
          bis: eo.bis - pd.sedation * 20 + pd.sympatheticTone * 3,
          tof: eo.tof - pd.neuromuscularBlock * 100,
          temp: (eo.snap.temp ?? currentScenario.initialVitals.temp) - currentScenario.initialVitals.temp,
        };
        Object.keys({ ...mechanismOffsetsRef.current, ...nextMechanismOffsets }).forEach((key) => {
          drugDelta[key] = (drugDelta[key] || 0) + (nextMechanismOffsets[key] || 0) - (mechanismOffsetsRef.current[key] || 0);
        });
        mechanismOffsetsRef.current = nextMechanismOffsets;
        drugEffectEventsRef.current.forEach((event) => {
          const envelope = effectSiteExposure(event.startedAt, now, event.drugId);
          const change = envelope - event.previousEnvelope;
          event.previousEnvelope = envelope;
          if (!event.mechanistic) Object.entries(event.values).forEach(([key, value]) => { drugDelta[key] = (drugDelta[key] || 0) + value * event.scale * change; });
        });

        const mandatoryReqs = currentScenario.requiredActions.filter((action) => !action.optional);
        const targetCount = currentScenario.completionThreshold
          ? Math.min(mandatoryReqs.length, currentScenario.completionThreshold)
          : mandatoryReqs.length;
        const doneMandatoryIds = new Set(appliedInterventionsRef.current.filter((action) => !action.optional).map((action) => action.id));
        const remainingCrisisRatio = targetCount
          ? Math.max(0, 1 - doneMandatoryIds.size / targetCount)
          : 0;
        const recovery = remainingCrisisRatio === 0 ? currentScenario.recoveryTargets : null;

        if (Object.keys(drugDelta).length || recovery) {
          const stabAlpha = 1 - Math.exp(-simulationSpeed / 18);
          setPhysiologyTargets((previous) => {
            const next = { ...previous };
            Object.entries(drugDelta).forEach(([key, value]) => {
              if (key === 'spo2' || key === 'etco2' || key === 'ppeak' || key === 'rr') return;
              next[key] = (next[key] ?? vitalsRef.current[key] ?? 0) + value;
            });
            if (recovery) {
              ['hr', 'bpSys', 'bpDia', 'temp'].forEach((key) => {
                const targetVal = recovery[key];
                if (!Number.isFinite(targetVal) || !Number.isFinite(next[key])) return;
                const moved = next[key] + (targetVal - next[key]) * stabAlpha;
                next[key] = key === 'temp' ? Number(moved.toFixed(1)) : moved;
              });
            }
            return next;
          });
        }
        setVitals((prevVitals) => {
          const targets = physiologyTargetsRef.current;
          const rawRates = currentScenario.decayRates || {};
          const scaledRates = {};
          ['hr', 'bpSys', 'bpDia', 'temp'].forEach((key) => {
            if (rawRates[key]) scaledRates[key] = rawRates[key] * remainingCrisisRatio;
          });
          const dt = 1 - ((1 - 0.35) ** simulationSpeed);
          const integrated = integrateVitals(prevVitals, targets, {
            rates: scaledRates, dt, drift: 0.4 * simulationSpeed * remainingCrisisRatio,
            bounds: {
              hr: [20, 195], rr: [2, 80], bpSys: [28, 220], bpDia: [15, 130], spo2: [35, 100],
              etco2: [8, 95], ppeak: [5, 65], temp: [30, 43, 1], bis: [0, 100], tof: [0, 100],
            },
          });
          const abs = acilAbsRef.current;
          return {
            ...integrated,
            ...(abs ? {
              spo2: Math.round(Math.max(35, Math.min(100, abs.spo2))),
              etco2: Math.round(Math.max(8, Math.min(95, abs.etco2))),
              ppeak: Math.round(Math.max(5, Math.min(65, abs.ppeak))),
              rr: Math.round(Math.max(0, Math.min(80, abs.rr))),
            } : {}),
            tof: Math.round(Math.max(0, Math.min(100, (1 - (eo.snap?.tof?.block ?? 0)) * 100))),
          };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ensureAcil yalnızca ref'lerle çalışır
  }, [scenarioStarted, scenarioFinished, simulationPaused, simulationSpeed, currentScenario, isActive]);

  // Kardiyak arrest ve ritim belirleme (temel güvenlik + KPR desteği)
  const isArrest = scenarioStarted && !scenarioFinished && ((vitals.bpSys < 38 && vitals.hr < 35) || vitals.hr < 24 || (vitals.bpSys < 34 && vitals.spo2 < 50));
  const ecgRhythm = isArrest ? 'asystole'
    : (currentScenario.id === 'last_toxicity' && !appliedInterventions.some((a) => a.id === 'intralipid') && vitals.hr > 130) ? 'vt'
      : vitals.hr < 50 ? 'brady'
        : 'sinus';

  useEffect(() => {
    if (isArrest && !arrestBeepRef.current && !audioMuted) {
      arrestBeepRef.current = true;
      stingFx();
      addLog('☠ KRİTİK DOLAŞIM KOLLAPSI / ARREST! Derhal KPR / Adrenalin / %100 O₂ desteği başlat!', 'warning');
    } else if (!isArrest) {
      arrestBeepRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isArrest, audioMuted]);

  const resetHandoff = () => {
    setHandoffOpen(false);
    setHandoffAttempted(false);
    setHandoffReady(false);
    setHandoffCopied(false);
    setHandoffCopyError('');
    setHandoffPatientIdentifier('');
    setHandoffCurrentStatus('');
    setHandoffPendingPlan('');
    setHandoffChecklist({ background: false, interventions: false, currentStatus: false });
  };

  const handleStartScenario = () => {
    setVentSettingsOpen(false);
    void getAudio();
    simulationTimeRef.current = 0;
    setSimulationTimeMs(0);
    setSimulationPaused(false);
    scenarioRunRef.current += 1;
    recordedRunRef.current = false;
    chimedRef.current = false;
    arrestBeepRef.current = false;
    cumDoseRef.current = {};
    acilPhysioRef.current = null;
    acilAbsRef.current = null;
    setSimulationSpeed(getSettings().defaultSpeed);
    setScenarioStarted(true);
    setScenarioFinished(false);
    resetHandoff();
    setConsultationUsed(false);
    setConsultationMessage(null);
    const nextVent = createAcuteVentSettings(currentScenario.patient);
    setVentSettings(nextVent);
    setVentMech(null);
    setVentPreview(null);
    drugEffectEventsRef.current = [];
    mechanismOffsetsRef.current = {};
    appliedInterventionsRef.current = [];
    const initTof = currentScenario.initialVitals.tof ?? 100;
    setVitals({ ...currentScenario.initialVitals, rr: nextVent.rate, tof: initTof });
    setPhysiologyTargets({ ...currentScenario.initialVitals, rr: nextVent.rate, tof: initTof });
    setBloodGasSamples([]);
    setSimulatedRbcUnits(0);
    setAppliedInterventions([]);
    setRawActionLog([]);
    setElapsedTime(0);
    setRealElapsedSec(0);
    setFirstActionSec(null);
    firstActionSecRef.current = null;
    setLogMessages([
      { time: '00:00', text: `Vaka Başlatıldı: ${currentScenario.title}`, type: 'warning' },
      { time: '00:00', text: `Klinik Bulgu: ${currentScenario.symptoms}`, type: 'info' },
    ]);
  };

  const handleSelectScenario = (idx) => {
    setVentSettingsOpen(false);
    simulationTimeRef.current = 0;
    setSimulationTimeMs(0);
    setSimulationPaused(false);
    setSimulationSpeed(getSettings().defaultSpeed);
    acilPhysioRef.current = null;
    acilAbsRef.current = null;
    setCurrentScenarioIndex(idx);
    setScenarioStarted(false);
    setScenarioFinished(false);
    resetHandoff();
    const sc = CLINICAL_SCENARIOS[idx];
    const nextVent = createAcuteVentSettings(sc.patient);
    setVentSettings(nextVent);
    setVentMech(null);
    setVentPreview(null);
    drugEffectEventsRef.current = [];
    mechanismOffsetsRef.current = {};
    appliedInterventionsRef.current = [];
    const initTof = sc.initialVitals.tof ?? 100;
    setVitals({ ...sc.initialVitals, rr: nextVent.rate, tof: initTof });
    setPhysiologyTargets({ ...sc.initialVitals, rr: nextVent.rate, tof: initTof });
    setBloodGasSamples([]);
    setSimulatedRbcUnits(0);
    setConsultationUsed(false);
    setConsultationMessage(null);
    setAppliedInterventions([]);
    setRawActionLog([]);
    setLogMessages([]);
    setElapsedTime(0);
    setRealElapsedSec(0);
    setFirstActionSec(null);
    firstActionSecRef.current = null;
  };

  const pickRandomScenario = () => {
    if (CLINICAL_SCENARIOS.length <= 1) return;
    let next = currentScenarioIndex;
    while (next === currentScenarioIndex) next = Math.floor(Math.random() * CLINICAL_SCENARIOS.length);
    handleSelectScenario(next);
  };

  const handleConsultSenior = () => {
    if (consultationUsed || !scenarioStarted || scenarioFinished) return;
    setConsultationUsed(true);
    setConsultationMessage(currentScenario.seniorTip);
    addLog('[VAKA İPUCU GÖSTERİLDİ]', 'warning');
  };

  const handleCollectBloodGas = () => {
    if (!scenarioStarted) return;
    const sample = {
      time: formatTime(elapsedTime),
      number: bloodGasSamples.length + 1,
      items: createSimulatedBloodGas(clinicalContext, currentScenario, vitals, simulatedRbcUnits, getAcilHb(acilPhysioRef.current)),
    };
    setBloodGasSamples((previous) => [...previous, sample]);
    addLog(`Kan gazı örneği #${sample.number} alındı; güncel fizyolojiye göre sonuçlandı.`, 'info');
  };

  const handleSimulateRbcUnit = () => {
    if (!scenarioStarted || scenarioFinished) return;
    const acilEngine = ensureAcil();
    giveFluid(acilEngine.sim, 300, 'blood');
    setSimulatedRbcUnits((previous) => previous + 1);
    addLog('1 ünite eritrosit süspansiyonu (300 mL) uygulandı; kan hacmi ve Hb yükseliyor.', 'info');
    evaluateAction('keyword', ['eritrosit', 'prbc', 'kan ver'], 0, 'Hızlı 1 Ünite Eritrosit (300 mL)', drugUnitInput, 'rbc_unit');
  };

  const handleQuickResus = () => {
    if (!scenarioStarted || scenarioFinished) return;
    if (!audioMuted) applyClick();
    const acilEngine = ensureAcil();
    relieveAcilPathology(acilEngine, 'cpr_start');
    const adren = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'adrenaline');
    if (adren) acilGive(acilEngine, adren, 1, 'mg', currentScenario.patient.weight);
    giveFluid(acilEngine.sim, 500, 'crystalloid');
    setVentSettings((prev) => ({ ...prev, fio2: 100 }));
    setPhysiologyTargets((prev) => ({ ...prev, hr: Math.max(prev.hr, 82), bpSys: Math.max(prev.bpSys, 92), bpDia: Math.max(prev.bpDia, 58) }));
    addLog('KPR / Acil Destek uygulandı: Göğüs kompresyonu + Adrenalin 1 mg IV + 500 mL SF + %100 O₂!', 'warning');
  };

  const evaluateAction = (type, targetIdOrKeywords, numericDose, displayLabel, effectiveUnit = drugUnitInput, quickActionId = null) => {
    if (firstActionSecRef.current === null) {
      firstActionSecRef.current = realElapsedSec;
      setFirstActionSec(realElapsedSec);
    }
    const newApplied = [...appliedInterventionsRef.current];
    let newTargets = { ...physiologyTargetsRef.current };
    const matchedReq = currentScenario.requiredActions
      .filter((req) => !newApplied.some((action) => action.id === req.id))
      .map((req) => {
        if (reqAcceptsDrug(req, targetIdOrKeywords) && type === 'drug' && numericDose >= reqMinDose(req, targetIdOrKeywords)) {
          return { req, specificity: Number.MAX_SAFE_INTEGER };
        }
        if (req.type !== 'keyword' && req.type !== 'vent') return null;
        if (!Array.isArray(req.keywords) || req.keywords.length === 0) return null;
        const phrases = type === 'keyword' && Array.isArray(targetIdOrKeywords)
          ? req.keywords.filter((keyword) => targetIdOrKeywords.some((target) => normalizeClinicalText(target) === normalizeClinicalText(keyword)))
          : type === 'text' && typeof targetIdOrKeywords === 'string'
            ? req.keywords.filter((keyword) => containsClinicalPhrase(targetIdOrKeywords, keyword))
            : [];
        if (phrases.length === 0) return null;
        return { req, specificity: Math.max(...phrases.map((phrase) => normalizeClinicalText(phrase).length)) };
      })
      .filter(Boolean)
      .sort((first, second) => second.specificity - first.specificity)[0]?.req ?? null;

    const chosenDrug = type === 'drug' ? ANESTHESIA_DRUG_CABINET.find((drug) => drug.id === targetIdOrKeywords) : null;
    const doseBand = chosenDrug ? doseSimulationBand(chosenDrug, numericDose, effectiveUnit, currentScenario.patient.weight) : null;
    const cumPrior = chosenDrug ? (cumDoseRef.current[chosenDrug.id] || 0) : 0;
    const repeatFactor = Math.max(0.2, 1 - cumPrior * 0.4);
    const cumNow = cumPrior + (doseBand ? doseBand.ratio : 0);
    if (chosenDrug && doseBand) cumDoseRef.current[chosenDrug.id] = cumNow;

    const acilEngine = ensureAcil();
    // Fiziksel hızlı aksiyonları doğrudan motora bağla (sadece eşleştiğinde değil her zaman!)
    if (quickActionId === 'o2_100') {
      setVentSettings((prev) => ({ ...prev, fio2: 100 }));
    }
    if (quickActionId && quickActionId !== 'rbc_unit') {
      relieveAcilPathology(acilEngine, quickActionId);
    }

    if (matchedReq) {
      newApplied.push(matchedReq);
      relieveAcilPathology(acilEngine, matchedReq.id);
      if (matchedReq.impact) {
        if (matchedReq.impact.hr) newTargets.hr = Math.max(20, Math.min(195, newTargets.hr + matchedReq.impact.hr));
        if (matchedReq.impact.bpSys) newTargets.bpSys = Math.max(28, Math.min(220, newTargets.bpSys + matchedReq.impact.bpSys));
        if (matchedReq.impact.bpDia) newTargets.bpDia = Math.max(15, Math.min(130, newTargets.bpDia + matchedReq.impact.bpDia));
        if (matchedReq.impact.temp) newTargets.temp = Number(Math.max(30, Math.min(43, newTargets.temp + matchedReq.impact.temp)).toFixed(1));
      }
    }

    const engineHandled = chosenDrug ? acilGive(acilEngine, chosenDrug, numericDose, effectiveUnit, currentScenario.patient.weight) : false;
    const hasSimFallback = !!(chosenDrug && SIMULATED_DRUG_EFFECTS[chosenDrug.id]);
    if (hasSimFallback) {
      const effect = SIMULATED_DRUG_EFFECTS[chosenDrug.id];
      const ratio = doseBand?.ratio ?? 0.35;
      const profile = getPharmacologyProfile(chosenDrug.id);
      const doseScale = doseResponse(ratio) * patientSensitivity(currentScenario.patient, profile.group);
      const values = {};
      const mechanistic = ['hypnotic', 'opioid', 'sedative', 'volatile', 'dissociative', 'neuromuscular', 'reversal'].includes(profile.group)
        || /atropine|atropin|glycopyrrolate|glikopirolat|fenilefrin|phenylephrine|efedrin|ephedrine|adrenalin|epinephrine|noradrenalin|norepinephrine|vasopressin|esmolol|metoprolol|labetalol|salbutamol|albuterol|ringer|plasmalyte|albumin/i.test(chosenDrug.id);
      if (!mechanistic && !engineHandled) ['hr', 'bpSys', 'bpDia', 'temp', 'bis'].forEach((key) => { if (Number.isFinite(effect[key])) values[key] = effect[key]; });
      drugEffectEventsRef.current.push({ id: `${chosenDrug.id}-${drugEffectEventsRef.current.length}-${simulationTimeRef.current}`, drugId: chosenDrug.id, name: chosenDrug.name, group: profile.group, startedAt: simulationTimeRef.current, profile, values, scale: doseScale * repeatFactor, previousEnvelope: 0, mechanistic: mechanistic && !engineHandled });
      addLog(`${chosenDrug.name} uygulandı. Dolaşım, bilinç ve ventilasyon yanıtını monitörden izle.`, 'warning');
    } else if (engineHandled && chosenDrug) {
      addLog(`${chosenDrug.name} uygulandı. Fizyoloji motoru yanıtını monitörden izle.`, 'info');
    }

    if (chosenDrug && interactionFactor(drugEffectEventsRef.current.map((event) => event.profile.group)) > 1) {
      addLog('Birlikte maruziyet: sedatif/opioid/hipnotik ajanlar birleşik baskılayıcı etkiyi artırıyor.', 'warning');
    }

    const normalizedAction = normalizeClinicalText(`${displayLabel} ${typeof targetIdOrKeywords === 'string' ? targetIdOrKeywords : ''}`);
    let riskPenalty = 0;
    let riskReason = '';
    if (type === 'invalid-unit') {
      riskPenalty = 20;
      riskReason = 'Birim uyumsuzluğu: ilaç girişi dönüştürülemedi.';
    } else if (type === 'drug' && !matchedReq) {
      riskPenalty = 12;
      riskReason = 'İlaç bu vakanın beklenen tedavi adımı veya eşik dozu ile eşleşmedi.';
    } else if (doseBand?.band === 'low') {
      riskPenalty = 8;
      riskReason = 'Girilen doz referans aralığının altında kaldı.';
    } else if (doseBand?.band === 'high') {
      riskPenalty = 12;
      riskReason = 'Girilen doz referans aralığının üzerinde.';
    } else if (!matchedReq && type === 'text' && DANGEROUS_ACTION_PATTERNS.some((pattern) => containsClinicalPhrase(normalizedAction, pattern))) {
      riskPenalty = 20;
      riskReason = 'Eşleşmeyen, potansiyel olarak tehlikeli serbest işlem komutu.';
    }

    if (chosenDrug && doseBand && doseBand.ratio > 3 && /İndüksiyon|Opioid|Sedatif|İnhalasyon|Lokal|Vazoaktif|Kardiyovasküler|Antiaritmik/.test(chosenDrug.category)) {
      const lethal = doseBand.ratio >= 6;
      const depress = /İndüksiyon|Opioid|Sedatif|İnhalasyon|Lokal/.test(chosenDrug.category);
      newTargets = depress
        ? { ...newTargets, hr: lethal ? 22 : Math.round(vitals.hr * 0.5), bpSys: lethal ? 32 : 55, bpDia: lethal ? 18 : 30 }
        : { ...newTargets, hr: lethal ? 190 : 150, bpSys: lethal ? 220 : 205, bpDia: lethal ? 130 : 120 };
      riskPenalty = Math.max(riskPenalty, lethal ? 60 : 35);
      riskReason = `${chosenDrug.name} dozu referansın ${doseBand.ratio.toFixed(1)} katı: ${lethal ? 'ölümcül aşırı doz, hasta kolabe oldu' : 'tehlikeli aşırı doz, ağır hemodinamik çökme'}.`;
      addLog(`${lethal ? '☠ ÖLÜMCÜL DOZ HATASI' : '⚠ TEHLİKELİ AŞIRI DOZ'}: ${chosenDrug.name} — hasta çöküyor!`, 'warning');
      stingFx();
    }

    if (chosenDrug) {
      const drugIssues = assessAcilDrug(acilEngine, chosenDrug.name, currentScenario.patient.age);
      if (drugIssues.length > 0) {
        drugIssues.forEach((issue) => {
          const penalty = issue.level === 'contra' ? 25 : 5;
          riskPenalty = Math.max(riskPenalty, penalty);
          riskReason = riskReason && issue.level !== 'contra' ? riskReason : issue.text;
          addLog(`${issue.level === 'contra' ? 'KONTRENDİKASYON / RİSK' : 'KLİNİK UYARI'}: ${issue.text}${issue.teach ? ` (${issue.teach})` : ''}`, 'warning');
        });
      }
      const hasAllergyIssue = drugIssues.some((issue) => issue.level === 'contra' || /allergy|alerji/i.test(issue.code || ''));
      const drugWord = normalizeClinicalText(chosenDrug.name.split(' ')[0]);
      if (!hasAllergyIssue && drugWord.length > 3 && normalizeClinicalText(clinicalContext?.allergies || '').includes(drugWord)) {
        riskPenalty = Math.max(riskPenalty, 25);
        riskReason = 'Hastanın kayıtlı alerjisiyle çakışan ilaç seçildi.';
        addLog(`ALERJİ UYARISI: ${chosenDrug.name} hastanın alerji kaydıyla çakışıyor.`, 'warning');
      } else if (cumNow > 2.5) {
        riskPenalty = Math.max(riskPenalty, 15);
        riskReason = riskReason || 'Aynı ilacın kümülatif dozu yüksek.';
        addLog(`Kümülatif doz uyarısı: ${chosenDrug.name} toplamı referansın üzerinde.`, 'warning');
      }
    }

    setRawActionLog((prev) => [
      ...prev,
      {
        time: formatTime(elapsedTime),
        label: displayLabel,
        kind: type === 'drug' ? 'drug' : 'action',
        doseBand: doseBand?.band || null,
        isCorrect: !!matchedReq,
        matchedReqId: matchedReq ? matchedReq.id : null,
        optional: !!matchedReq?.optional,
        riskPenalty,
        riskReason,
      },
    ]);

    appliedInterventionsRef.current = newApplied;
    setPhysiologyTargets(newTargets);
    setAppliedInterventions(newApplied);

    if (type === 'invalid-unit') {
      addLog(`Birim uyumsuz: ${effectiveUnit} bu ilaç için dönüştürülemedi.`, 'warning');
    } else if (matchedReq) {
      addLog(`✔ Uygulandı: ${matchedReq.label}. Fizyolojik yanıt monitörde güncelleniyor.`, 'success');
    } else if (engineHandled || quickActionId) {
      addLog('Müdahale fizyoloji motoruna uygulandı; etkisini monitörden izle.', 'info');
    } else if (hasSimFallback) {
      addLog('Bu giriş senaryonun zorunlu adımı değil; ancak etkisi monitöre yansıtılıyor.', 'info');
    } else {
      addLog('Bu giriş kayıtlı bir müdahaleyle eşleşmedi.', 'warning');
    }

    checkCompletionChime(newApplied);
  };

  const handleApplyCabinetDrug = (e) => {
    if (!audioMuted) applyClick();
    if (e) e.preventDefault();
    if (!scenarioStarted || scenarioFinished) return;
    const numericDose = parseLocalizedNumber(drugDoseInput);
    if (!Number.isFinite(numericDose) || numericDose <= 0) {
      addLog('İlaç uygulanmadı: pozitif bir sayısal değer gir.', 'warning');
      return;
    }
    const label = `${selectedCabinetDrug.name} (${numericDose} ${drugUnitInput})`;
    addLog(`İLAÇ: ${label}`, 'info');
    const convertedDose = drugUnitInput === selectedCabinetDrug.defaultUnit
      ? numericDose
      : convert(numericDose, drugUnitInput, selectedCabinetDrug.defaultUnit, currentScenario.patient.weight);
    const isInfusionUnit = /\/(dk|sa)$/.test(drugUnitInput);
    const unitOk = isInfusionUnit || (Number.isFinite(convertedDose) && convertedDose > 0);
    const actionType = unitOk ? 'drug' : 'invalid-unit';
    const effectiveDose = isInfusionUnit ? numericDose : (unitOk ? convertedDose : numericDose);
    const effectiveUnit = isInfusionUnit ? drugUnitInput : (unitOk ? selectedCabinetDrug.defaultUnit : drugUnitInput);
    evaluateAction(actionType, selectedCabinetDrug.id, effectiveDose, label, effectiveUnit);
  };

  const handleApplyQuickAction = (actionLabel, keywords, actionId = null) => {
    if (!audioMuted) tickClick();
    if (!scenarioStarted || scenarioFinished) return;
    if (actionId === 'rbc_unit') {
      handleSimulateRbcUnit();
      return;
    }
    addLog(`MÜDAHALE: ${actionLabel}`, 'info', formatTime(elapsedTime));
    evaluateAction('keyword', keywords, 0, actionLabel, drugUnitInput, actionId);
  };

  const handleApplyCustomCommand = (e) => {
    if (e) e.preventDefault();
    if (!customCommandInput.trim() || !scenarioStarted || scenarioFinished) return;
    addLog(`KOMUT: "${customCommandInput}"`, 'info', formatTime(elapsedTime));
    evaluateAction('text', customCommandInput.toLowerCase().trim(), 0, customCommandInput);
    setCustomCommandInput('');
  };

  const scoreReport = computeAcilScore({
    scenario: currentScenario,
    appliedInterventions,
    rawActionLog,
    realElapsedSec,
    firstActionSec,
    vitals,
  });
  const {
    mandatoryActions, completedMandatoryActions, missingRequiredActions,
    completionTargetCount, completionPercentage, medicationScore, speedScore,
    riskPenaltyTotal, finalScore,
  } = scoreReport;

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (!scenarioStarted) {
      recordedRunRef.current = false; chimedRef.current = false; arrestBeepRef.current = false; cumDoseRef.current = {};
      drugEffectEventsRef.current = []; mechanismOffsetsRef.current = {};
      return;
    }
    if (!scenarioFinished || recordedRunRef.current) return;
    recordedRunRef.current = true;
    const doneIds = new Set(appliedInterventions.map((a) => a.id));
    recordResult({
      mode: 'acil', caseId: currentScenario.id, title: currentScenario.title,
      score: finalScore, seconds: realElapsedSec,
      missed: currentScenario.requiredActions.filter((a) => !a.optional && !doneIds.has(a.id)).map((a) => a.label),
    });
  }, [scenarioFinished, scenarioStarted]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const offlineDebrief = buildOfflineDebrief({
    scenario: currentScenario, clinicalContext,
    completed: completedMandatoryActions, missing: missingRequiredActions,
    actions: rawActionLog, riskPenalty: riskPenaltyTotal, elapsed: elapsedTime,
  });
  const incorrectActionCount = rawActionLog.filter((action) => !action.isCorrect).length;

  const searchTerms = normalizeClinicalText(customCommandInput)
    .split(' ')
    .filter((term) => term.length > 1 && !['yap', 'et', 'ver', 'baslat', 'mg', 'mcg', 'ml'].includes(term));
  const quickActionSearchItems = [
    ...Object.entries(QUICK_ACTION_GROUPS).flatMap(([group, items]) => items.map((item) => ({ ...item, group }))),
    ...(currentScenario.quickActions || []).map((item) => ({ ...item, group: 'scenario' })),
  ];
  const drugQuery = normalizeClinicalText(customCommandInput.trim());
  const drugSuggestions = drugQuery.length > 1 && scenarioStarted && !scenarioFinished
    ? ANESTHESIA_DRUG_CABINET.filter((d) => normalizeClinicalText(`${d.name} ${d.category} ${d.id}`).includes(drugQuery)).slice(0, 8)
    : [];
  const pickDrugFromSearch = (d) => {
    setSelectedCabinetDrugId(d.id);
    setCustomCommandInput('');
    setTimeout(() => {
      const el = document.getElementById('acil-drug-select');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.classList.add('drug-highlight');
      setTimeout(() => el?.classList.remove('drug-highlight'), 1800);
    }, 60);
  };
  // #4: Tüm etkili hızlı müdahalelerde arama yap (sadece senaryo zorunlularıyla kısıtlama)
  const quickActionSuggestions = searchTerms.length === 0 || !scenarioStarted || scenarioFinished
    ? []
    : quickActionSearchItems
      .map((item) => {
        const searchableText = normalizeClinicalText([item.label, ...(item.keywords || []), ...(item.searchTerms || [])].join(' '));
        const matchedTerms = searchTerms.filter((term) => searchableText.split(' ').some((word) => word.startsWith(term) || word.includes(term)));
        return { ...item, score: matchedTerms.length };
      })
      .filter((item) => item.score > 0)
      .sort((first, second) => second.score - first.score || first.label.localeCompare(second.label, 'tr'))
      .filter((item, index, list) => list.findIndex((candidate) => normalizeClinicalText(candidate.label) === normalizeClinicalText(item.label)) === index)
      .slice(0, 8);

  const handoffMissingItems = [
    !handoffPatientIdentifier.trim() && 'Simülasyon hasta kodunu gir.',
    !handoffChecklist.background && 'Alerji, hastalık ve düzenli ilaç bilgilerini aktardığını onayla.',
    !handoffChecklist.interventions && 'Uygulanan ilaçları/müdahaleleri ve yanıtı gözden geçirip aktardığını onayla.',
    !handoffChecklist.currentStatus && 'Güncel vital bulguları ve son laboratuvar/kan gazı sonuçlarını aktardığını onayla.',
    !handoffCurrentStatus.trim() && 'Hastanın mevcut klinik durumunu kısa bir cümleyle yaz.',
    !handoffPendingPlan.trim() && 'Bekleyen işleri veya izlem planını yaz; yoksa “Yok” yaz.',
  ].filter(Boolean);

  const handoffInterventions = rawActionLog.length
    ? rawActionLog.map((action) => `- ${action.time} · ${action.label}${action.isCorrect ? ' (senaryoda eşleşti)' : ' (ek müdahale)'}`).join('\n')
    : '- Henüz bir müdahale kaydı yok.';
  const handoffEventTimeline = logMessages.length
    ? [...logMessages].reverse().map((entry) => `- ${entry.time} · ${entry.text}`).join('\n')
    : '- Ek olay kaydı yok.';
  const handoffLabTimeline = bloodGasSamples.length
    ? bloodGasSamples.map((sample) => `- ${sample.time}: ${sample.items.map((item) => `${item.label} ${item.value} ${item.unit}`).join(' · ')}`).join('\n')
    : `- Başlangıç (${formatTime(0)}): ${clinicalContext.bloodGas.map((item) => `${item.label} ${item.value} ${item.unit}`).join(' · ')}`;

  const handoffText = [
    'ANESTEZİ SİMÜLASYONU · DEVİR TESLİM',
    `Vaka: ${currentScenario.title}`,
    `Hasta kodu: ${handoffPatientIdentifier.trim() || '[Eksik: hasta kodu]'} · ${currentScenario.patient.age} yaş, ${currentScenario.patient.sex}, ${currentScenario.patient.weight} kg · ${currentScenario.patient.asa}`,
    `Ameliyat/işlem: ${currentScenario.patient.operation}`,
    '',
    'S — DURUM',
    `Olay: ${currentScenario.symptoms}`,
    `Vaka içi olay / ekip kayıtları:\n${handoffEventTimeline}`,
    `Mevcut durum: ${handoffCurrentStatus.trim() || '[Eksik: mevcut durum]'}`,
    `Güncel monitör: HR ${vitals.hr}/dk · KB ${vitals.bpSys}/${vitals.bpDia} mmHg · SpO₂ ${vitals.spo2}% · EtCO₂ ${vitals.etco2} mmHg · Ppeak ${vitals.ppeak} cmH₂O · Isı ${vitals.temp} °C`,
    '',
    'B — ÖZGEÇMİŞ / RİSKLER',
    `Öykü: ${clinicalContext.story}`,
    `Alerjiler: ${clinicalContext.allergies}`,
    `Ek hastalıklar: ${clinicalContext.comorbidities}`,
    `Düzenli ilaçlar: ${clinicalContext.medications}`,
    '',
    'A — DEĞERLENDİRME / YAPILANLAR',
    `Müdahaleler:\n${handoffInterventions}`,
    `Kan gazı/laboratuvar eğilimi:\n${handoffLabTimeline}`,
    `Süre: ${formatTime(realElapsedSec)} (SIM ${formatTime(elapsedTime)}) · Zorunlu adım: ${completedMandatoryActions.length}/${completionTargetCount} (${completionPercentage}%) · Puan: ${finalScore}/100`,
    '',
    'R — ÖNERİ / DEVAM PLANI',
    handoffPendingPlan.trim() || '[Eksik: bekleyen işler veya izlem planı]',
  ].join('\n');

  const handlePrepareHandoff = () => {
    setHandoffAttempted(true);
    setHandoffCopyError('');
    setHandoffReady(handoffMissingItems.length === 0);
  };

  const handleCopyHandoff = async () => {
    try {
      await navigator.clipboard.writeText(handoffText);
      setHandoffCopied(true);
      setHandoffCopyError('');
    } catch (error) {
      setHandoffCopied(false);
      setHandoffCopyError(`Panoya kopyalanamadı: ${error.message || 'Tarayıcı izin vermedi.'}`);
    }
  };

  useEffect(() => {
    const preview = previewAcilVentilation(acilPhysioRef.current, ventSettings);
    if (preview) setVentPreview(preview);
  }, [ventSettings]);
  const recruitVent = (seconds) => {
    if (acilPhysioRef.current) {
      startRecruitment(acilPhysioRef.current.sim, seconds);
      acilPhysioRef.current.extraShuntBase = Math.max(0, acilPhysioRef.current.extraShuntBase * 0.72);
      evaluateAction('keyword', ['açma', 'recruitment', 'rekruitment'], 0, 'Akciğer Açma Manevrası (Recruitment)', drugUnitInput, 'recruit');
    }
  };

  return {
    totalScenarios: CLINICAL_SCENARIOS.length,
    currentScenarioIndex, currentScenario, filteredScenarios, clinicalContext,
    scenarioSearchQuery, setScenarioSearchQuery, difficultyFilter, setDifficultyFilter,
    scenarioStarted, scenarioFinished, vitals, isArrest, ecgRhythm,
    ventMech: ventPreview ? { ...ventMech, ...ventPreview } : ventMech, ventSettings, setVentSettings,
    ventSettingsOpen, setVentSettingsOpen,
    bloodGasSamples, displayedBloodGas, latestBloodGasSample, simulatedRbcUnits,
    quickOpen, setQuickOpen,
    appliedInterventions, rawActionLog, logMessages, elapsedTime, realElapsedSec, firstActionSec,
    simulationSpeed, setSimulationSpeed, simulationPaused, setSimulationPaused, simulationTimeMs,
    consultationUsed, consultationMessage,
    selectedCabinetDrug, selectedCabinetDrugId, setSelectedCabinetDrugId,
    drugDoseInput, setDrugDoseInput, drugUnitInput, setDrugUnitInput,
    customCommandInput, setCustomCommandInput, drugSuggestions, quickActionSuggestions,
    handleStartScenario, handleSelectScenario, pickRandomScenario, endCaseNow, handleQuickResus,
    handleConsultSenior, handleCollectBloodGas, handleSimulateRbcUnit,
    handleApplyCabinetDrug, handleApplyQuickAction, handleApplyCustomCommand, pickDrugFromSearch, recruitVent,
    completedMandatoryActions, mandatoryActions, missingRequiredActions,
    completionPercentage, medicationScore, speedScore, riskPenaltyTotal, finalScore, scoreReport,
    offlineDebrief, incorrectActionCount,
    handoffProps: {
      handoffOpen, setHandoffOpen, handoffReady, setHandoffReady, handoffAttempted, setHandoffAttempted,
      handoffCopied, setHandoffCopied, handoffCopyError,
      handoffPatientIdentifier, setHandoffPatientIdentifier,
      handoffCurrentStatus, setHandoffCurrentStatus,
      handoffPendingPlan, setHandoffPendingPlan,
      handoffChecklist, setHandoffChecklist,
      handoffMissingItems, handoffText,
      onPrepare: handlePrepareHandoff, onCopy: handleCopyHandoff,
    },
  };
}
