import { useEffect, useRef, useState } from 'react';
import { getSettings } from '../../settings.js';
import { createAcilPhysio, acilGive, acilStep, volumeDeficitEstimate, previewAcilVentilation } from '../../acilPhysio.js';
import { giveFluid, startRecruitment } from '../../engines/physio/index.js';
import { convert } from '../../DrugKnowledge.js';
import { sting as stingFx, chime, applyClick, tickClick, getAudio } from '../../monitorSound.js';
import { doseResponse, effectSiteExposure, getPharmacologyProfile, interactionFactor, patientSensitivity, deriveAnestheticPharmacodynamics } from '../../engines/physio/index.js';
import { calculateHemodynamics, calculateMap, scenarioBreathPreview, integrateVitals } from '../../engines/physio/index.js';
import { recordResult } from '../../progress.js';
import { parseLocalizedNumber } from '../../utils/numberInput.js';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { QUICK_ACTION_GROUPS, CLINICAL_SCENARIOS, SCENARIO_CLINICAL_CONTEXT } from '../../data/acilScenarios.js';
import {
  normalizeClinicalText, containsClinicalPhrase, DANGEROUS_ACTION_PATTERNS, SIMULATED_DRUG_EFFECTS,
  doseSimulationBand, buildOfflineDebrief, createSimulatedBloodGas, createAcuteVentSettings,
} from '../../utils/acilHelpers.js';

export const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

export function useAcilSim({ isActive, audioMuted }) {
  const [currentScenarioIndex, setCurrentScenarioIndex] = useState(0);
  const [scenarioStarted, setScenarioStarted] = useState(false);
  const [scenarioFinished, setScenarioFinished] = useState(false);
  const [vitals, setVitals] = useState({ hr: 80, rr: 14, bpSys: 120, bpDia: 80, spo2: 98, etco2: 36, ppeak: 16, temp: 36.6, bis: 48, tof: 100 });
  const acilPhysioRef = useRef(null);
  const acilAbsRef = useRef(null);
  const acuteActionOffsetsRef = useRef({});
  const motorArrestRef = useRef(false);
  const [ventMech, setVentMech] = useState(null);
  const [ventPreview, setVentPreview] = useState(null);
  const scenarioRunRef = useRef(0);
  const vitalsRef = useRef(vitals);
  useEffect(() => { vitalsRef.current = vitals; }, [vitals]);

  const [physiologyTargets, setPhysiologyTargets] = useState({ hr: 80, rr: 14, bpSys: 120, bpDia: 80, spo2: 98, etco2: 36, ppeak: 16, temp: 36.6, bis: 48, tof: 100 });
  const physiologyTargetsRef = useRef(physiologyTargets);
  useEffect(() => { physiologyTargetsRef.current = physiologyTargets; }, [physiologyTargets]);

  const [drugEffectSnapshot, setDrugEffectSnapshot] = useState([]);
  const [ventSettings, setVentSettings] = useState(() => createAcuteVentSettings(CLINICAL_SCENARIOS[0].patient));
  const [ventSettingsOpen, setVentSettingsOpen] = useState(false);
  const [bloodGasSamples, setBloodGasSamples] = useState([]);
  const [simulatedRbcUnits, setSimulatedRbcUnits] = useState(0);
  const [upperQuickActionsOpen, setUpperQuickActionsOpen] = useState(false);
  const [lowerQuickActionsOpen, setLowerQuickActionsOpen] = useState(false);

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
  const [rawActionLog, setRawActionLog] = useState([]);
  const [logMessages, setLogMessages] = useState([]);
  const [elapsedTime, setElapsedTime] = useState(0);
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

  const currentScenario = CLINICAL_SCENARIOS[currentScenarioIndex];
  const recordedRunRef = useRef(false);
  const cumDoseRef = useRef({});
  const chimedRef = useRef(false);
  const drugEffectEventsRef = useRef([]);
  const mechanismOffsetsRef = useRef({});
  const ventilatorReturnOffsetsRef = useRef({});
  const simulationTimeRef = useRef(0);

  const filteredScenarios = CLINICAL_SCENARIOS
    .map((scenario, index) => ({ scenario, index }))
    .filter(({ scenario }) => {
      const query = scenarioSearchQuery.trim().toLocaleLowerCase('tr-TR');
      const text = `${scenario.title} ${scenario.patient.operation} ${scenario.badge}`.toLocaleLowerCase('tr-TR');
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
      acilPhysioRef.current = createAcilPhysio(currentScenario, ventRef.current, scenarioRunRef.current);
    }
    return acilPhysioRef.current;
  };

  const acuteMechanisms = deriveAnestheticPharmacodynamics(drugEffectSnapshot, simulationTimeMs);
  const acuteDepression = acuteMechanisms.respiratoryDepression;
  const acuteBmi = currentScenario.patient.weight / ((currentScenario.patient.height / 100) ** 2);
  const acuteCompliance = (ventSettings.vt / 10) * (acuteBmi >= 40 ? 0.74 : acuteBmi >= 32 ? 0.84 : 1);
  const acuteRespiratoryState = scenarioBreathPreview({
    rate: ventSettings.rate, tidalVolume: ventSettings.vt, mode: ventSettings.mode, inspiratoryPressure: ventSettings.inspiratoryPressure,
    compliance: acuteCompliance, peep: ventSettings.peep,
    suppression: ventSettings.mode === 'SPONT' ? Math.min(0.8, acuteDepression) : 0,
    obstruction: Math.max(0, Math.min(0.85, Math.max((currentScenario.initialVitals.ppeak - 18) / 38, /asthma|astım|koah|copd|obstrüktif/i.test(currentScenario.patient.history || '') ? 0.22 : 0))),
  });

  useEffect(() => {
    if (!ventSettingsOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setVentSettingsOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [ventSettingsOpen]);

  useEffect(() => {
    if (!scenarioStarted || scenarioFinished) return;
    setPhysiologyTargets((previous) => ({ ...previous, rr: acuteRespiratoryState.rate })); // eslint-disable-line react-hooks/set-state-in-effect
  }, [scenarioStarted, scenarioFinished, acuteRespiratoryState.rate]);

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

  useEffect(() => {
    let timer = null;
    if (scenarioStarted && !scenarioFinished && !simulationPaused && isActive) {
      timer = setInterval(() => {
        simulationTimeRef.current += 1000 * simulationSpeed;
        setSimulationTimeMs(simulationTimeRef.current);
        setElapsedTime((prev) => prev + simulationSpeed);

        const now = simulationTimeRef.current;
        drugEffectEventsRef.current = drugEffectEventsRef.current.filter((event) => effectSiteExposure(event.startedAt, now, event.drugId) > 0.003);
        setDrugEffectSnapshot(drugEffectEventsRef.current.map((event) => {
          const fraction = effectSiteExposure(event.startedAt, now, event.drugId);
          return { id: event.id, drugId: event.drugId, group: event.profile.group, strength: event.scale, startedAt: event.startedAt, fraction };
        }));
        const drugDelta = {};
        const mechanismEvents = drugEffectEventsRef.current.filter((event) => event.mechanistic);
        const pd = deriveAnestheticPharmacodynamics(mechanismEvents.map((event) => ({ drugId: event.drugId, group: event.group, strength: event.scale, startedAt: event.startedAt })), now);
        const acilEngine = ensureAcil();
        const baseTargets = physiologyTargetsRef.current;
        const prevOff = mechanismOffsetsRef.current;
        const deficit = volumeDeficitEstimate(currentScenario.initialVitals, (baseTargets.hr ?? 0) - (prevOff.hr || 0), (baseTargets.bpSys ?? 0) - (prevOff.bpSys || 0));
        const eo = acilStep(acilEngine, simulationSpeed, ventRef.current, deficit, { spo2: baseTargets.spo2 ?? 98, etco2: baseTargets.etco2 ?? 38, ppeak: baseTargets.ppeak ?? 18 });
        const actionOffsets = acuteActionOffsetsRef.current;
        acilAbsRef.current = {
          ...eo.abs,
          spo2: Math.max(0, Math.min(100, eo.abs.spo2 + (actionOffsets.spo2 || 0))),
          etco2: Math.max(0, eo.abs.etco2 + (actionOffsets.etco2 || 0)),
          ppeak: Math.max(5, Math.min(60, eo.abs.ppeak + (actionOffsets.ppeak || 0))),
        };
        setVentMech(eo.snap);
        if (eo.snap.arrest && !motorArrestRef.current) {
          motorArrestRef.current = true;
          addLog('Fizyoloji motoru: ağır dolaşım çöküşü eşiği aşıldı; arrest durumu başladı. Ekip yanıtını ve vital eğilimini izleyin.', 'warning');
        } else if (!eo.snap.arrest && motorArrestRef.current) {
          motorArrestRef.current = false;
          addLog('Fizyoloji motoru: dolaşım arrest eşiğinin üzerine çıktı; ROSC benzeri toparlanma gözlendi. Yakın izlem sürüyor.', 'success');
        }
        const nextMechanismOffsets = {
          hrEngine: eo.hr, sysEngine: eo.bpSys, diaEngine: eo.bpDia,
          hr: eo.hr - pd.vagalTone * 24 + pd.sympatheticTone * 26 + pd.indirectSympathetic * 13 + pd.betaAgonism * 12 - pd.betaBlockade * 18,
          bpSys: eo.bpSys - pd.vascularRelaxation * 28 - pd.myocardialDepression * 8 + pd.sympatheticTone * 24 + pd.alphaTone * 22 + pd.indirectSympathetic * 15 + pd.volumeExpansion * 6 - pd.betaBlockade * 8,
          bpDia: eo.bpDia - pd.vascularRelaxation * 17 - pd.myocardialDepression * 6 + pd.sympatheticTone * 14 + pd.alphaTone * 15 + pd.indirectSympathetic * 8 + pd.volumeExpansion * 4 - pd.betaAgonism * 4,
          bis: eo.bis - pd.sedation * 20 + pd.sympatheticTone * 3,
          tof: eo.tof - pd.neuromuscularBlock * 100,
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
        if (Object.keys(drugDelta).length) {
          setPhysiologyTargets((previous) => {
            const next = { ...previous };
            Object.entries(drugDelta).forEach(([key, value]) => { next[key] = (next[key] ?? vitalsRef.current[key] ?? 0) + value; });
            return next;
          });
        }
        setVitals((prevVitals) => {
          const targets = physiologyTargetsRef.current;
          const rates = currentScenario.decayRates || {};
          // Once the team completes a scenario's required response, stop the scripted deterioration.
          // The physiology engine and subsequent interventions continue to drive the monitored values.
          const responseComplete = currentScenario.requiredActions
            .filter((action) => !action.optional)
            .every((action) => appliedInterventions.some((done) => done.id === action.id));
          const effectiveRates = responseComplete
            ? Object.fromEntries(Object.keys(rates).map((key) => [key, 0]))
            : rates;
          const dt = 1 - ((1 - 0.35) ** simulationSpeed);
          const integrated = integrateVitals(prevVitals, targets, {
            rates: effectiveRates, dt, drift: 0.4 * simulationSpeed,
            bounds: {
              hr: [30, 185], rr: [2, 80], bpSys: [35, 220], bpDia: [20, 130], spo2: [40, 100],
              etco2: [10, 95], ppeak: [5, 60], temp: [30, 43, 1], bis: [0, 100], tof: [0, 100],
            },
          });
          const hemodynamics = calculateHemodynamics({
            heartRate: integrated.hr, systolic: integrated.bpSys, diastolic: integrated.bpDia,
            baselineMap: calculateMap(currentScenario.initialVitals.bpSys, currentScenario.initialVitals.bpDia),
            baroreflex: targets.hr > 30,
          });
          const abs = acilAbsRef.current;
          return { ...integrated, hr: hemodynamics.heartRate, ...(abs ? { spo2: abs.spo2, etco2: abs.etco2, ppeak: abs.ppeak, rr: abs.rr } : {}) };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ensureAcil yalnızca ref'lerle çalışır
  }, [scenarioStarted, scenarioFinished, simulationPaused, simulationSpeed, currentScenario, isActive, appliedInterventions]);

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
    cumDoseRef.current = {};
    acilPhysioRef.current = null;
    acilAbsRef.current = null;
    acuteActionOffsetsRef.current = {};
    motorArrestRef.current = false;
    setSimulationSpeed(getSettings().defaultSpeed);
    setScenarioStarted(true);
    setScenarioFinished(false);
    resetHandoff();
    setConsultationUsed(false);
    setConsultationMessage(null);
    const nextVent = createAcuteVentSettings(currentScenario.patient);
    setVentSettings(nextVent);
    drugEffectEventsRef.current = [];
    mechanismOffsetsRef.current = {};
    ventilatorReturnOffsetsRef.current = {};
    setDrugEffectSnapshot([]);
    setVitals({ ...currentScenario.initialVitals, rr: nextVent.rate, tof: 100 });
    setPhysiologyTargets({ ...currentScenario.initialVitals, rr: nextVent.rate, tof: 100 });
    setBloodGasSamples([]);
    setSimulatedRbcUnits(0);
    setAppliedInterventions([]);
    setRawActionLog([]);
    setElapsedTime(0);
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
    setSimulationSpeed(1);
    acilPhysioRef.current = null;
    acuteActionOffsetsRef.current = {};
    motorArrestRef.current = false;
    setCurrentScenarioIndex(idx);
    setScenarioStarted(false);
    setScenarioFinished(false);
    resetHandoff();
    setUpperQuickActionsOpen(false);
    setLowerQuickActionsOpen(false);
    const nextVent = createAcuteVentSettings(CLINICAL_SCENARIOS[idx].patient);
    setVentSettings(nextVent);
    drugEffectEventsRef.current = [];
    mechanismOffsetsRef.current = {};
    ventilatorReturnOffsetsRef.current = {};
    setDrugEffectSnapshot([]);
    setVitals({ ...CLINICAL_SCENARIOS[idx].initialVitals, rr: nextVent.rate, tof: 100 });
    setPhysiologyTargets({ ...CLINICAL_SCENARIOS[idx].initialVitals, rr: nextVent.rate, tof: 100 });
    setBloodGasSamples([]);
    setSimulatedRbcUnits(0);
    setConsultationUsed(false);
    setConsultationMessage(null);
    setAppliedInterventions([]);
    setRawActionLog([]);
    setLogMessages([]);
    setElapsedTime(0);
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
    addLog('[KIDEMLİ UZMAN KONSÜLTASYONU ALINDI]', 'warning');
  };

  const handleCollectBloodGas = () => {
    if (!scenarioStarted) return;
    const sample = {
      time: formatTime(elapsedTime),
      number: bloodGasSamples.length + 1,
      items: createSimulatedBloodGas(clinicalContext, currentScenario, vitals, simulatedRbcUnits),
    };
    setBloodGasSamples((previous) => [...previous, sample]);
    addLog(`Kan gazı simülasyon örneği #${sample.number} alındı; sonuçlar güncel monitör ve müdahale eğilimlerine göre oluşturuldu.`, 'info');
  };

  const handleSimulateRbcUnit = () => {
    if (!scenarioStarted || scenarioFinished || currentScenario.id !== 'massive_hemorrhage') return;
    giveFluid(ensureAcil().sim, 300, 'blood');
    setSimulatedRbcUnits((previous) => previous + 1);
    addLog('Simülasyon kaydı: ekip kararıyla 1 ünite eritrosit süspansiyonu (300 mL) verildi; kan hacmi ve Hb güncelleniyor.', 'info');
  };

  const evaluateAction = (type, targetIdOrKeywords, numericDose, displayLabel, effectiveUnit = drugUnitInput) => {
    const newApplied = [...appliedInterventions];
    let newTargets = { ...physiologyTargets };
    const matchedReq = currentScenario.requiredActions
      .filter((req) => !newApplied.some((action) => action.id === req.id))
      .map((req) => {
        if (req.type === 'drug' && type === 'drug' && req.drugId === targetIdOrKeywords && (!req.minDose || numericDose >= req.minDose)) {
          return { req, specificity: Number.MAX_SAFE_INTEGER };
        }
        if (req.type !== 'keyword') return null;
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

    if (matchedReq) {
      newApplied.push(matchedReq);
      if (matchedReq.impact && type !== 'drug') {
        const effectScale = 1;
        ['spo2', 'etco2', 'ppeak'].forEach((key) => {
          const value = matchedReq.impact[key];
          if (Number.isFinite(value)) acuteActionOffsetsRef.current[key] = (acuteActionOffsetsRef.current[key] || 0) + value * effectScale;
        });
        if (matchedReq.impact.hr) newTargets.hr = Math.max(30, Math.min(185, newTargets.hr + matchedReq.impact.hr * effectScale));
        if (matchedReq.impact.bpSys) newTargets.bpSys = Math.max(35, Math.min(220, newTargets.bpSys + matchedReq.impact.bpSys * effectScale));
        if (matchedReq.impact.bpDia) newTargets.bpDia = Math.max(20, Math.min(130, newTargets.bpDia + matchedReq.impact.bpDia * effectScale));
        if (matchedReq.impact.spo2) newTargets.spo2 = Math.min(100, Math.max(40, newTargets.spo2 + matchedReq.impact.spo2 * effectScale));
        if (matchedReq.impact.etco2) newTargets.etco2 = Math.max(10, Math.min(95, newTargets.etco2 + matchedReq.impact.etco2 * effectScale));
        if (matchedReq.impact.ppeak) newTargets.ppeak = Math.max(5, Math.min(60, newTargets.ppeak + matchedReq.impact.ppeak * effectScale));
        if (matchedReq.impact.temp) newTargets.temp = Number(Math.max(30, Math.min(43, newTargets.temp + matchedReq.impact.temp * effectScale)).toFixed(1));
      }
    }

    const engineHandled = chosenDrug ? acilGive(ensureAcil(), chosenDrug, numericDose, effectiveUnit, currentScenario.patient.weight) : false;
    if (chosenDrug && SIMULATED_DRUG_EFFECTS[chosenDrug.id]) {
      const effect = SIMULATED_DRUG_EFFECTS[chosenDrug.id];
      const ratio = doseBand?.ratio ?? 0.35;
      const profile = getPharmacologyProfile(chosenDrug.id);
      const doseScale = doseResponse(ratio) * patientSensitivity(currentScenario.patient, profile.group);
      const values = {};
      const mechanistic = ['hypnotic', 'opioid', 'sedative', 'volatile', 'dissociative', 'neuromuscular', 'reversal'].includes(profile.group)
        || /atropine|atropin|glycopyrrolate|glikopirolat|fenilefrin|phenylephrine|efedrin|ephedrine|adrenalin|epinephrine|noradrenalin|norepinephrine|vasopressin|esmolol|metoprolol|labetalol|salbutamol|albuterol|ringer|plasmalyte|albumin/i.test(chosenDrug.id);
      if (!mechanistic && !engineHandled) ['hr', 'bpSys', 'bpDia', 'spo2', 'etco2', 'ppeak', 'temp', 'bis'].forEach((key) => { if (Number.isFinite(effect[key])) values[key] = effect[key]; });
      if (!engineHandled && matchedReq?.impact) Object.entries(matchedReq.impact).forEach(([key, value]) => { if (Number.isFinite(value)) values[key] = (values[key] || 0) + value; });
      drugEffectEventsRef.current.push({ id: `${chosenDrug.id}-${drugEffectEventsRef.current.length}-${simulationTimeRef.current}`, drugId: chosenDrug.id, name: chosenDrug.name, group: profile.group, startedAt: simulationTimeRef.current, profile, values, scale: doseScale * repeatFactor, previousEnvelope: 0, mechanistic: mechanistic && !engineHandled });
      addLog(`${chosenDrug.name} uygulandı. Bilinç, dolaşım ve ventilasyon yanıtını monitörden izle.`, 'warning');
    }

    if (chosenDrug && interactionFactor(drugEffectEventsRef.current.map((event) => event.profile.group)) > 1) {
      addLog('Birlikte maruziyet: etkisi devam eden sedatif/opioid/hipnotik ajanlar birleşik eğitim yanıtını artırıyor.', 'warning');
    }

    const normalizedAction = normalizeClinicalText(`${displayLabel} ${typeof targetIdOrKeywords === 'string' ? targetIdOrKeywords : ''}`);
    let riskPenalty = 0;
    let riskReason = '';
    if (type === 'invalid-unit') {
      riskPenalty = 20;
      riskReason = 'Birim uyumsuzluğu: ilaç girişi bu simülasyonda eşleşmedi.';
    } else if (type === 'drug' && !matchedReq) {
      riskPenalty = 15;
      riskReason = 'İlaç bu vakada beklenen ilaç adımıyla veya senaryo eşiğiyle eşleşmedi.';
    } else if (doseBand?.band === 'low') {
      riskPenalty = 8;
      riskReason = 'Girilen miktar, uygulamanın kendi eğitim referansının alt bandında kaldı; bu karşılaştırma klinik doz önerisi değildir.';
    } else if (doseBand?.band === 'high') {
      riskPenalty = 12;
      riskReason = 'Girilen miktar, uygulamanın kendi eğitim referansının üst bandında kaldı; hasta güvenliği açısından doz/birim doğrulaması gerektiren eğitim uyarısı.';
    } else if (!matchedReq && DANGEROUS_ACTION_PATTERNS.some((pattern) => containsClinicalPhrase(normalizedAction, pattern))) {
      riskPenalty = 20;
      riskReason = 'Eşleşmeyen, potansiyel olarak tehlikeli işlem ifadesi.';
    }

    if (chosenDrug && doseBand && doseBand.ratio > 3 && /İndüksiyon|Opioid|Sedatif|İnhalasyon|Lokal|Vazoaktif|Kardiyovasküler|Antiaritmik/.test(chosenDrug.category)) {
      const lethal = doseBand.ratio >= 6;
      const depress = /İndüksiyon|Opioid|Sedatif|İnhalasyon|Lokal/.test(chosenDrug.category);
      newTargets = depress
        ? { ...newTargets, hr: lethal ? 30 : Math.round(vitals.hr * 0.5), bpSys: lethal ? 35 : 55, bpDia: lethal ? 20 : 30, spo2: lethal ? 40 : 72 }
        : { ...newTargets, hr: lethal ? 185 : 150, bpSys: lethal ? 220 : 205, bpDia: lethal ? 130 : 120, spo2: 88 };
      riskPenalty = Math.max(riskPenalty, lethal ? 60 : 35);
      riskReason = `${chosenDrug.name} dozu referansın ${doseBand.ratio.toFixed(1)} katı: ${lethal ? 'ölümcül aşırı doz, hasta kolabe oldu' : 'tehlikeli aşırı doz, ağır hemodinamik/solunum depresyonu'}.`;
      addLog(`${lethal ? '☠ ÖLÜMCÜL DOZ HATASI' : '⚠ TEHLİKELİ AŞIRI DOZ'}: ${chosenDrug.name} — hasta çöküyor, monitörü izle!`, 'warning');
      stingFx();
    }

    if (chosenDrug) {
      const drugWord = normalizeClinicalText(chosenDrug.name.split(' ')[0]);
      if (drugWord.length > 3 && normalizeClinicalText(clinicalContext?.allergies || '').includes(drugWord)) {
        riskPenalty = Math.max(riskPenalty, 25);
        riskReason = 'Hastanın kayıtlı alerjisiyle çakışan ilaç seçildi.';
        addLog(`ALERJİ UYARISI: ${chosenDrug.name} hastanın alerji kaydıyla çakışıyor.`, 'warning');
      } else if (cumNow > 2.5) {
        riskPenalty = Math.max(riskPenalty, 15);
        riskReason = riskReason || 'Aynı ilacın kümülatif miktarı simülatörün eğitim referansının çok üzerine çıktı.';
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

    setPhysiologyTargets(newTargets);
    setAppliedInterventions(newApplied);

    const mandatoryActionsLocal = currentScenario.requiredActions.filter((action) => !action.optional);
    if (type === 'invalid-unit') {
      addLog(`Birim uyumsuz: ${selectedCabinetDrug.defaultUnit} seçilmeden bu simülasyon ilaç yanıtı uygulanmadı.`, 'warning');
    } else if (matchedReq) {
      const responseMetrics = Object.keys(matchedReq.impact || {});
      addLog(
        responseMetrics.length > 0
          ? `Simülasyon yanıtı başladı: ${responseMetrics.join(', ')} ölçümleri zamana yayılarak güncellenecek.`
          : 'Adım simülasyona kaydedildi; bu adım için otomatik vital değişimi tanımlı değil. Ölçümleri yeniden değerlendirin.',
        'info',
      );
    } else {
      addLog('Bu giriş senaryonun kayıtlı bir adımıyla eşleşmedi; simülasyon fizyolojisine etkisi uygulanmadı.', 'warning');
    }

    const doneIds = new Set(newApplied.filter((a) => !a.optional).map((a) => a.id));
    if (!chimedRef.current && doneIds.size >= mandatoryActionsLocal.length) {
      chimedRef.current = true;
      playCompleteChime();
      addLog('✔ TÜM GEREKLİ ADIMLAR TAMAMLANDI. İstersen müdahaleye devam et (soğutma, takip, destek), hazır olunca “Vakayı sonlandır” ile değerlendirmeyi aç.', 'success', formatTime(elapsedTime));
    }
  };

  const handleApplyCabinetDrug = (e) => {
    if (!audioMuted) applyClick();
    if (e) e.preventDefault();
    if (!scenarioStarted || scenarioFinished) return;
    const numericDose = parseLocalizedNumber(drugDoseInput);
    if (!Number.isFinite(numericDose) || numericDose <= 0) {
      addLog('İlaç kaydı uygulanmadı: pozitif bir sayısal değer gir ve birimi kontrol et.', 'warning');
      return;
    }
    const label = `${selectedCabinetDrug.name} (${numericDose} ${drugUnitInput})`;
    addLog(`İLAÇ GİRİŞİ (EĞİTİM SİMÜLASYONU): ${label}`, 'info');
    const convertedDose = drugUnitInput === selectedCabinetDrug.defaultUnit
      ? numericDose
      : convert(numericDose, drugUnitInput, selectedCabinetDrug.defaultUnit, currentScenario.patient.weight);
    const unitOk = Number.isFinite(convertedDose) && convertedDose > 0;
    const actionType = unitOk ? 'drug' : 'invalid-unit';
    evaluateAction(actionType, selectedCabinetDrug.id, unitOk ? convertedDose : numericDose, label, unitOk ? selectedCabinetDrug.defaultUnit : drugUnitInput);
  };

  const handleApplyQuickAction = (actionLabel, keywords) => {
    if (!audioMuted) tickClick();
    if (!scenarioStarted || scenarioFinished) return;
    addLog(`MÜDAHALE (SİMÜLASYON): ${actionLabel}`, 'info', formatTime(elapsedTime));
    evaluateAction('keyword', keywords, 0, actionLabel);
  };

  const handleApplyCustomCommand = (e) => {
    if (e) e.preventDefault();
    if (!customCommandInput.trim() || !scenarioStarted || scenarioFinished) return;
    addLog(`SERBEST KOMUT (SİMÜLASYON): "${customCommandInput}"`, 'info', formatTime(elapsedTime));
    evaluateAction('text', customCommandInput.toLowerCase().trim(), 0, customCommandInput);
    setCustomCommandInput('');
  };

  const completedActionIds = new Set(appliedInterventions.map((action) => action.id));
  const mandatoryActions = currentScenario.requiredActions.filter((action) => !action.optional);
  const completedMandatoryActions = mandatoryActions.filter((action) => completedActionIds.has(action.id));
  const missingRequiredActions = mandatoryActions.filter((action) => !completedActionIds.has(action.id));
  const completionPercentage = mandatoryActions.length ? Math.round((completedMandatoryActions.length / mandatoryActions.length) * 100) : 100;
  const requiredDrugActions = mandatoryActions.filter((action) => action.type === 'drug');
  const validDrugActionCount = requiredDrugActions.filter((required) => rawActionLog.some((entry) => entry.matchedReqId === required.id && entry.isCorrect && (!entry.doseBand || entry.doseBand === 'reference'))).length;
  const medicationScore = requiredDrugActions.length ? Math.round((validDrugActionCount / requiredDrugActions.length) * 10) : 10;
  const actionPoints = Math.round(completionPercentage * 0.6) + medicationScore;
  const speedScore = Math.max(0, Math.round(30 * (1 - Math.min(elapsedTime, 180) / 180)));
  const riskPenaltyTotal = Math.min(60, rawActionLog.reduce((total, action) => total + (action.riskPenalty || 0), 0));
  const finalScore = Math.max(0, Math.min(100, actionPoints + speedScore - riskPenaltyTotal));

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    if (!scenarioStarted) {
      recordedRunRef.current = false; chimedRef.current = false; cumDoseRef.current = {};
      drugEffectEventsRef.current = []; mechanismOffsetsRef.current = {}; setDrugEffectSnapshot([]);
      return;
    }
    if (!scenarioFinished || recordedRunRef.current) return;
    recordedRunRef.current = true;
    const doneIds = new Set(appliedInterventions.map((a) => a.id));
    recordResult({
      mode: 'acil', caseId: currentScenario.id, title: currentScenario.title,
      score: finalScore, seconds: elapsedTime,
      missed: currentScenario.requiredActions.filter((a) => !a.optional && !doneIds.has(a.id)).map((a) => a.label),
    });
  }, [scenarioFinished, scenarioStarted]);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  const offlineDebrief = buildOfflineDebrief({
    scenario: currentScenario, clinicalContext,
    completed: completedMandatoryActions, missing: missingRequiredActions,
    actions: rawActionLog, riskPenalty: riskPenaltyTotal, elapsed: elapsedTime,
  });
  const incorrectActionCount = rawActionLog.filter((action) => !action.isCorrect).length;

  const searchTerms = normalizeClinicalText(customCommandInput)
    .split(' ')
    .filter((term) => term.length > 1 && !['yap', 'et', 'ver', 'baslat', 'mg', 'mcg', 'ml', 'yapildi'].includes(term));
  const quickActionSearchItems = [
    ...Object.entries(QUICK_ACTION_GROUPS).flatMap(([group, items]) => items.map((item) => ({ ...item, group }))),
    ...(currentScenario.quickActions || []).map((item) => ({ ...item, group: 'Bu vakayla ilgili' })),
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
  const quickActionSuggestions = searchTerms.length === 0 || !scenarioStarted || scenarioFinished
    ? []
    : quickActionSearchItems
      .filter((item) => currentScenario.requiredActions.some((required) =>
        required.type === 'keyword' && required.keywords.some((requiredKeyword) =>
          item.keywords.some((keyword) => normalizeClinicalText(keyword) === normalizeClinicalText(requiredKeyword)),
        ),
      ))
      .map((item) => {
        const searchableText = normalizeClinicalText([item.label, ...item.keywords, ...(item.searchTerms || [])].join(' '));
        const matchedTerms = searchTerms.filter((term) => searchableText.split(' ').some((word) => word.startsWith(term) || word.includes(term)));
        return { ...item, score: matchedTerms.length };
      })
      .filter((item) => item.score > 0)
      .sort((first, second) => second.score - first.score || first.label.localeCompare(second.label, 'tr'))
      .filter((item, index, list) => list.findIndex((candidate) => normalizeClinicalText(candidate.label) === normalizeClinicalText(item.label)) === index)
      .slice(0, 6);

  const handoffMissingItems = [
    !handoffPatientIdentifier.trim() && 'Simülasyon hasta kodunu gir.',
    !handoffChecklist.background && 'Alerji, hastalık ve düzenli ilaç bilgilerini aktardığını onayla.',
    !handoffChecklist.interventions && 'Uygulanan ilaçları/müdahaleleri ve yanıtı gözden geçirip aktardığını onayla.',
    !handoffChecklist.currentStatus && 'Güncel vital bulguları ve son laboratuvar/kan gazı sonuçlarını aktardığını onayla.',
    !handoffCurrentStatus.trim() && 'Hastanın mevcut klinik durumunu kısa bir cümleyle yaz.',
    !handoffPendingPlan.trim() && 'Bekleyen işleri veya izlem planını yaz; yoksa “Yok” yaz.',
  ].filter(Boolean);

  const handoffInterventions = rawActionLog.length
    ? rawActionLog.map((action) => `- ${action.time} · ${action.label}${action.isCorrect ? ' (senaryoda eşleşti)' : ' (senaryoda eşleşmedi)'}`).join('\n')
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
    `Başlangıçtan son ölçüme değişim: HR ${currentScenario.initialVitals.hr}→${vitals.hr}/dk · KB ${currentScenario.initialVitals.bpSys}/${currentScenario.initialVitals.bpDia}→${vitals.bpSys}/${vitals.bpDia} mmHg · SpO₂ ${currentScenario.initialVitals.spo2}→${vitals.spo2}% · EtCO₂ ${currentScenario.initialVitals.etco2}→${vitals.etco2} mmHg`,
    '',
    'B — ÖZGEÇMİŞ / RİSKLER',
    `Öykü: ${clinicalContext.story}`,
    `Alerjiler: ${clinicalContext.allergies}`,
    `Ek hastalıklar: ${clinicalContext.comorbidities}`,
    `Düzenli ilaçlar: ${clinicalContext.medications}`,
    '',
    'A — DEĞERLENDİRME / YAPILANLAR',
    `Müdahaleler (simülasyon zamanı ve eşleşme durumu):\n${handoffInterventions}`,
    `Kan gazı/laboratuvar eğilimi:\n${handoffLabTimeline}`,
    `Simülasyon süresi: ${formatTime(elapsedTime)} · Zorunlu adım kapsaması: ${completedMandatoryActions.length}/${mandatoryActions.length} (${completionPercentage}%) · Puan: ${finalScore}/100 (müdahale ${actionPoints}/70, hız ${speedScore}/30, risk kesintisi -${riskPenaltyTotal})`,
    '',
    'R — ÖNERİ / DEVAM PLANI',
    handoffPendingPlan.trim() || '[Eksik: bekleyen işler veya izlem planı]',
    '',
    'Eğitim simülasyonu çıktısıdır; gerçek hasta bakımında kullanılmamalıdır. Klinik devir tesliminde kurum standardını ve ekip doğrulamasını izleyin.',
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
    const frame = requestAnimationFrame(() => setVentPreview(previewAcilVentilation(acilPhysioRef.current, ventSettings)));
    return () => cancelAnimationFrame(frame);
  }, [ventSettings, ventMech]);
  const recruitVent = (seconds) => { if (acilPhysioRef.current) startRecruitment(acilPhysioRef.current.sim, seconds); };

  return {
    totalScenarios: CLINICAL_SCENARIOS.length,
    currentScenarioIndex, currentScenario, filteredScenarios, clinicalContext,
    scenarioSearchQuery, setScenarioSearchQuery,
    scenarioStarted, scenarioFinished, vitals, ventMech: ventPreview ? { ...ventMech, ...ventPreview } : ventMech, ventSettings, setVentSettings,
    ventSettingsOpen, setVentSettingsOpen, acuteRespiratoryState,
    bloodGasSamples, displayedBloodGas, latestBloodGasSample, simulatedRbcUnits,
    upperQuickActionsOpen, setUpperQuickActionsOpen, lowerQuickActionsOpen, setLowerQuickActionsOpen,
    appliedInterventions, rawActionLog, logMessages, elapsedTime,
    simulationSpeed, setSimulationSpeed, simulationPaused, setSimulationPaused, simulationTimeMs,
    consultationUsed, consultationMessage,
    selectedCabinetDrug, selectedCabinetDrugId, setSelectedCabinetDrugId,
    drugDoseInput, setDrugDoseInput, drugUnitInput, setDrugUnitInput,
    customCommandInput, setCustomCommandInput, drugSuggestions, quickActionSuggestions,
    handleStartScenario, handleSelectScenario, pickRandomScenario, endCaseNow,
    handleConsultSenior, handleCollectBloodGas, handleSimulateRbcUnit,
    handleApplyCabinetDrug, handleApplyQuickAction, handleApplyCustomCommand, pickDrugFromSearch, recruitVent,
    completedMandatoryActions, mandatoryActions, missingRequiredActions,
    completionPercentage, medicationScore, speedScore, riskPenaltyTotal, finalScore,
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
