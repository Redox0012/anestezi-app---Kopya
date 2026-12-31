import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ClipboardList, Droplets, FastForward, Pause, Play } from 'lucide-react';
import { CASES, DRUG_OPTIONS, VITAL_PROFILES } from '../../data/idameCases.js';
import { CASE_ABGS, CASE_HEMOGLOBINS, PATIENT_INTERVIEWS, getPatientAnswer, getSmallTalk } from '../../IdameInterviewData.js';
import '../../IdameSimulation.css';
import '../../IdameEvents.css';
import '../../IdameTheme.css';
import { getName, recordResult } from '../../progress.js';
import IdameMonitor from '../../IdameMonitor.jsx';
import { EventModal, planEvents, pickEvent, rememberEvent } from '../../IdameEvents.jsx';
import { applyClick, getAudio, sting } from '../../monitorSound.js';
import Ventilator from '../../Ventilator.jsx';
import { scoreIdame } from '../../DrugKnowledge.js';
import { calculateMap, startRecruitment, callCode, startCpr, stopCpr, rotateCompressor, attachDefibrillator, rhythmCheck, defibrillate } from '../../engines/physio/index.js';
import ArrestPanel from '../acil/ArrestPanel.jsx';
import { administer, useIdamePhysio } from '../../useIdamePhysio.js';
import { useSettings } from '../../settings.js';
import MiniVitalsMonitor from '../../components/monitor/MiniVitalsMonitor.jsx';
import { EMPTY_INTAKE, INTENTS, INTERVIEW_QUESTIONS, REQUIRED_CHECKS, STEPS, defaultVentSettings, pickRandom } from './constants.js';
import IdameSidebar from './IdameSidebar.jsx';
import AnamnesisStep from './AnamnesisStep.jsx';
import MedicationForm from './MedicationForm.jsx';
import IdameReview from './IdameReview.jsx';

export default function IdamePage({ audioMuted = false, setAudioMuted = () => {}, isActive = true }) {
  const settings = useSettings();
  const [caseIndex, setCaseIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(() => settings.defaultSpeed || 1);
  const [simulationNow, setSimulationNow] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const simulationClockRef = useRef(0);
  const chatTimerRef = useRef(null);
  const [detachedDrugNote, setDetachedDrugNote] = useState('');
  const [eventPlan, setEventPlan] = useState({ maint: false, emerg: false });
  const [activeEvent, setActiveEvent] = useState(null);
  const [eventResults, setEventResults] = useState([]);
  const firedRef = useRef({ maint: false, emerg: false });
  const reviewedRef = useRef(null);
  const [step, setStep] = useState('anamnesis');
  const [intake, setIntake] = useState(EMPTY_INTAKE);
  const [interviewMessages, setInterviewMessages] = useState([]);
  const [caseSearchQuery, setCaseSearchQuery] = useState('');
  const [airway, setAirway] = useState('');
  const [airwaySize, setAirwaySize] = useState('');
  const [preoxygenation, setPreoxygenation] = useState('');
  const [access, setAccess] = useState('');
  const [position, setPosition] = useState('');
  const [fluidRate, setFluidRate] = useState('');
  const [warm, setWarm] = useState('');
  const [blood, setBlood] = useState('');
  const [neuromuscularMonitoring, setNeuromuscularMonitoring] = useState('');
  const [wakePlan, setWakePlan] = useState('');
  const [postopDestination, setPostopDestination] = useState('');
  const [medications, setMedications] = useState([{ drug: '', dose: '', unit: 'mg', phase: 'İndüksiyon' }]);
  const [sensors, setSensors] = useState({ ecg: false, spo2: false, nibp: false });
  const soundEnabled = !audioMuted;
  const setSoundEnabled = (next) => setAudioMuted(!(typeof next === 'function' ? next(!audioMuted) : next));
  const [ventSettings, setVentSettings] = useState(() => defaultVentSettings(CASES[0]));
  const [ventSettingsOpen, setVentSettingsOpen] = useState(false);

  const patient = CASES[caseIndex];
  const bloodGas = CASE_ABGS[patient.id];
  const hemoglobin = CASE_HEMOGLOBINS[patient.id];
  const profile = VITAL_PROFILES[caseIndex];
  const physio = useIdamePhysio({
    patient, profile, hemoglobin, interview: PATIENT_INTERVIEWS[patient.id], runKey,
    running: isActive && started && !paused && step !== 'anamnesis' && step !== 'review',
    step, medications, ventSettings, airway, preoxygenation, position, warm, fluidRate, speed,
  });
  const { vitals, respiratoryState, snap: physioSnap, safety: safetyIssues, findings } = physio;
  const arrest = physioSnap.arrest;
  const bisValue = Math.round(physioSnap.bis);
  const sedationPct = Math.round(physioSnap.sedation * 100);
  const tofPct = Math.round(physioSnap.tof.ratio * 100);
  const tofDisplay = physioSnap.tof.ratio > 0.02 ? `${tofPct}%` : `${physioSnap.tof.count}/4`;

  useEffect(() => { if (arrest && soundEnabled) sting(); }, [arrest]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isActive || !started || paused || step === 'anamnesis' || step === 'review') return undefined;
    const timer = window.setInterval(() => {
      simulationClockRef.current += 1000 * speed;
      setSimulationNow(simulationClockRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isActive, started, paused, speed, step]);

  const confirmedVolatile = (medications.find((m) => m.confirmed && /Sevofluran|Desfluran/.test(m.drug)) || {}).drug || '';
  const respRate = respiratoryState.rate;
  const alarmLimits = { hr: [profile.hr * 0.62, profile.hr * 1.38], sys: [profile.systolic * 0.72, profile.systolic * 1.32] };
  const airwaySupportsEtco2 = airway === 'ETT' || airway === 'LMA';
  const stepIndex = STEPS.findIndex((item) => item.id === step);
  const filteredCases = CASES
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const query = caseSearchQuery.trim().toLocaleLowerCase('tr-TR');
      const text = `${item.title} ${item.operation} ${item.age} ${item.asa}`.toLocaleLowerCase('tr-TR');
      return !query || text.includes(query);
    });

  const [typing, setTyping] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const chatRef = useRef(null);
  useEffect(() => { const el = chatRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [interviewMessages.length, typing]);
  useEffect(() => () => { if (chatTimerRef.current) clearTimeout(chatTimerRef.current); }, []);

  const reset = (nextCaseIndex = caseIndex) => {
    if (chatTimerRef.current) { clearTimeout(chatTimerRef.current); chatTimerRef.current = null; }
    setTyping(false);
    setRunKey((key) => key + 1);
    setVentSettingsOpen(false);
    setCaseIndex(nextCaseIndex);
    setStarted(false);
    setPaused(false);
    setSpeed(settings.defaultSpeed || 1);
    setDetachedDrugNote('');
    simulationClockRef.current = 0;
    setSimulationNow(0);
    setActiveEvent(null);
    setEventResults([]);
    setStep('anamnesis');
    setIntake(EMPTY_INTAKE);
    setInterviewMessages([]);
    setAirway('');
    setAirwaySize('');
    setPreoxygenation('');
    setAccess('');
    setPosition('');
    setFluidRate('');
    setWarm('');
    setBlood('');
    setNeuromuscularMonitoring('');
    setWakePlan('');
    setPostopDestination('');
    setMedications([{ drug: '', dose: '', unit: 'mg', phase: 'İndüksiyon' }]);
    setVentSettings(defaultVentSettings(CASES[nextCaseIndex]));
    setSensors({ ecg: false, spo2: false, nibp: false });
  };

  useEffect(() => {
    if (!ventSettingsOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setVentSettingsOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [ventSettingsOpen]);

  const startSimulation = () => {
    void getAudio();
    setRunKey((key) => key + 1);
    simulationClockRef.current = 0;
    setSimulationNow(0);
    setStarted(true);
    setStep('anamnesis');
  };

  const chooseRandomCase = () => {
    if (!filteredCases.length) return;
    const pool = filteredCases.length > 1 ? filteredCases.filter((c) => c.index !== caseIndex) : filteredCases;
    reset(pickRandom(pool).index);
  };

  const askPatient = (question, allowRepeat = false) => {
    if (typing) return;
    const already = interviewMessages.some((message) => message.id === question.id || message.id.startsWith(`${question.id}#`));
    if (already && !allowRepeat) return;
    const response = getPatientAnswer(patient, question.field, getName());
    const msgId = already ? `${question.id}#${interviewMessages.length}` : question.id;
    setTyping(true);
    if (chatTimerRef.current) clearTimeout(chatTimerRef.current);
    chatTimerRef.current = setTimeout(() => {
      chatTimerRef.current = null;
      setIntake((previous) => ({ ...previous, [question.field]: response.fact }));
      setInterviewMessages((previous) => [...previous, {
        id: msgId,
        question: question.prompt,
        speaker: response.speaker,
        answer: already ? `Az önce de söylemiştim ama tekrar edeyim: ${response.plain}` : response.text,
        cue: already ? '' : question.cue,
      }]);
      setTyping(false);
    }, 600 + Math.random() * 700);
  };

  const sendQuestion = (text) => {
    const t = text.trim();
    if (!t || typing) return;
    setChatInput('');
    const hit = INTENTS.find(([, re]) => re.test(t));
    const q = hit && INTERVIEW_QUESTIONS.find((item) => item.field === hit[0]);
    if (q) { askPatient({ ...q, prompt: t }, true); return; }
    const talk = getSmallTalk(patient, t, getName());
    setTyping(true);
    if (chatTimerRef.current) clearTimeout(chatTimerRef.current);
    chatTimerRef.current = setTimeout(() => {
      chatTimerRef.current = null;
      if (talk) {
        setInterviewMessages((previous) => [...previous, { id: `talk#${previous.length}`, question: t, speaker: talk.speaker, answer: talk.text, cue: '' }]);
      } else {
        setInterviewMessages((previous) => [...previous, { id: `free#${previous.length}`, question: t, speaker: getPatientAnswer(patient, 'solid', '').speaker, answer: 'Tam anlayamadım, biraz daha açık sorabilir misiniz? Yemek, ilaçlar, alerji, sigara ya da geçirdiğim ameliyatlar hakkında konuşabiliriz.', cue: '' }]);
      }
      setTyping(false);
    }, 700);
  };

  const toggleSensor = (sensor) => setSensors((previous) => ({ ...previous, [sensor]: !previous[sensor] }));
  const connectAll = () => setSensors({ ecg: true, spo2: true, nibp: true });

  /* eslint-disable react-hooks/set-state-in-effect -- vaka başlangıcında olay planı bir kez kurulur */
  useEffect(() => {
    if (!started) return;
    setEventPlan(planEvents());
    firedRef.current = { maint: false, emerg: false };
    setEventResults([]);
    setActiveEvent(null);
  }, [started, caseIndex]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!started || activeEvent) return undefined;
    const phase = step === 'maintenance' ? 'maint' : step === 'emergence' ? 'emerg' : null;
    if (!phase || !eventPlan[phase] || firedRef.current[phase]) return undefined;
    const timer = setTimeout(() => {
      if (firedRef.current[phase]) return;
      const ev = pickEvent(phase === 'maint' ? 'maintenance' : 'emergence', { hasAirway: airwaySupportsEtco2 || /ETT|LMA/.test(patient.airway || ''), used: eventResults.map((e) => e.id) });
      if (!ev) return;
      firedRef.current[phase] = true;
      rememberEvent(ev.id);
      setActiveEvent(ev);
    }, phase === 'maint' ? 4500 + Math.random() * 3500 : 9000 + Math.random() * 2500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, step, eventPlan, activeEvent]);

  const stateForScoring = {
    intake, preoxygenation, airway, sensors, position, access, fluidRate,
    warm, blood, neuromuscularMonitoring, wakePlan, postopDestination,
  };
  const checks = REQUIRED_CHECKS.map(([label, isComplete]) => ({ label, complete: isComplete(stateForScoring) }));
  const result = scoreIdame({ patient, medications, state: stateForScoring, checks, events: eventResults, safetyIssues });
  const overallTrainingScore = result.total;

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (step !== 'review') { return; }
    if (reviewedRef.current === runKey) return;
    reviewedRef.current = runKey;
    recordResult({ mode: 'idame', caseId: CASES[caseIndex].id, title: CASES[caseIndex].title, score: overallTrainingScore, seconds: Math.round(simulationClockRef.current / 1000), missed: checks.filter((c) => !c.complete).map((c) => c.label).slice(0, 4) });
  }, [step, caseIndex, runKey]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const onConfirmClock = () => {
    const appliedAt = simulationClockRef.current;
    setSimulationNow(appliedAt);
    return appliedAt;
  };

  const renderNavigation = (backLabel, nextLabel, onNext) => (
    <div className="idame-flow-actions">
      <button type="button" className="idame-back-button" onClick={() => setStep(STEPS[Math.max(stepIndex - 1, 0)].id)}><ArrowLeft size={16} /> {backLabel}</button>
      <button type="button" className="idame-next-button" onClick={onNext}>{nextLabel} <ArrowRight size={16} /></button>
    </div>
  );

  const medFormProps = {
    step, patient, medications, setMedications, detachedDrugNote, setDetachedDrugNote, onConfirmClock,
    onApplyMedication: (row) => {
      const ok = physio.applyMedication(row);
      if (ok && /sevofluran/i.test(row.drug || '') && row.unit === '%' && Number.isFinite(Number(row.dose))) {
        setVentSettings((prev) => ({ ...prev, sevo: Number(row.dose) }));
      }
      return ok;
    },
  };

  return (
    <div className="idame-page">
      <div className="idame-notice" role="note"><AlertTriangle size={18} /><p><strong>Eğitim simülasyonudur.</strong> Vakalar ve monitör değerleri kurgusaldır. Dozlar standart ders kitabı aralıklarıyla karşılaştırılır; gerçek hastada ürün bilgisi ve kurum protokolü esastır.</p></div>
      <MiniVitalsMonitor vitals={vitals} rr={respRate} etco2Active={airwaySupportsEtco2} sensors={sensors} visible={isActive && started && step !== 'anamnesis' && step !== 'review'} />
      <div className="idame-layout">
        <IdameSidebar
          filteredCases={filteredCases}
          totalCases={CASES.length}
          caseIndex={caseIndex}
          caseSearchQuery={caseSearchQuery}
          setCaseSearchQuery={setCaseSearchQuery}
          onSelectCase={reset}
          onChooseRandom={chooseRandomCase}
          patient={patient}
          bloodGas={bloodGas}
          hemoglobin={hemoglobin}
          intake={intake}
          started={started}
          step={step}
          onStart={startSimulation}
          onReset={() => reset()}
        />

        <div className="idame-main">
          {!started && (
            <section className="idame-card idame-welcome">
              <span className="idame-kicker">SİMÜLASYONA HAZIR</span>
              <h2>{patient.title} · {patient.operation}</h2>
              <p>Vakayı seç ve simülasyonu başlat. Önce anamnezi kaydet; ardından indüksiyon, idame ve uyandırma aşamalarında planını oluştur.</p>
              <div className="idame-welcome-steps">{STEPS.slice(0, 4).map((item, index) => <span key={item.id}><b>0{index + 1}</b>{item.label}</span>)}</div>
              <button type="button" className="idame-start-button" onClick={startSimulation}><Play size={17} /> Simülasyonu başlat</button>
            </section>
          )}
          {started && (
            <>
              <nav className="idame-stepper" aria-label="Simülasyon aşamaları">
                {STEPS.map((item, index) => (
                  <button type="button" key={item.id} className={step === item.id ? 'active' : index < stepIndex ? 'complete' : ''} onClick={() => setStep(item.id)}>
                    <span>{index < stepIndex ? <CheckCircle2 size={15} /> : `0${index + 1}`}</span>{item.label}
                  </button>
                ))}
              </nav>
              <div className="idame-sim-toolbar">
                <span>SIM T+{Math.floor(simulationNow / 1000 / 60)}:{String(Math.floor(simulationNow / 1000) % 60).padStart(2, '0')}</span>
                {step !== 'anamnesis' && step !== 'review' && (
                  <div className="sim-toolbar">
                    <button type="button" onClick={() => setPaused((v) => !v)} className="sim-toggle-btn">{paused ? <Play size={13} /> : <Pause size={13} />}{paused ? 'Sürdür' : 'Duraklat'}</button>
                    <label className="sim-speed-select"><FastForward size={13} /><select value={speed} onChange={(event) => setSpeed(Number(event.target.value))} aria-label="Simülasyon hızı"><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></label>
                  </div>
                )}
              </div>

              {findings.length > 0 && step !== 'review' && !arrest && (
                <div className="idame-lethal" role="alert">
                  <b>Hasta gözlemi</b>
                  <span>{findings.join(' ')}</span>
                </div>
              )}

              {step !== 'anamnesis' && step !== 'review' && (
                <ArrestPanel
                  arrest={physioSnap.arrestState}
                  disabled={!started || paused}
                  onAction={(kind) => {
                    applyClick();
                    if (kind === 'code') callCode(physio.sim);
                    else if (kind === 'cpr') startCpr(physio.sim);
                    else if (kind === 'cpr-stop') stopCpr(physio.sim);
                    else if (kind === 'rotate') rotateCompressor(physio.sim);
                    else if (kind === 'pads') attachDefibrillator(physio.sim);
                    else if (kind === 'check') rhythmCheck(physio.sim);
                    else if (kind === 'shock') defibrillate(physio.sim, 200);
                  }}
                  onDrug={(drugId, dose, unit) => {
                    applyClick();
                    const map = { adrenaline: 'Adrenalin', amiodarone: 'Amiodaron', lidocaine: 'Lidokain', calcium_chloride: 'Kalsiyum klorür', sodium_bicarbonate: 'Sodyum Bikarbonat', fluid_ringer: 'Ringer Laktat', lipid_emulsion: 'Intralipid %20' };
                    administer(physio.sim, { drug: map[drugId] || drugId, dose, unit }, { airway });
                  }}
                />
              )}

              {step !== 'anamnesis' && (
                <div className="idame-monitor-row">
                  <IdameMonitor
                    vitals={vitals}
                    rr={respRate}
                    limits={alarmLimits}
                    sensors={arrest ? { ecg: true, spo2: false, nibp: true } : sensors}
                    onToggle={toggleSensor}
                    onConnectAll={connectAll}
                    soundEnabled={soundEnabled && !activeEvent}
                    setSoundEnabled={setSoundEnabled}
                    etco2Active={airwaySupportsEtco2}
                    stepLabel={STEPS[stepIndex]?.label}
                    title={patient.title}
                    ppeak={respiratoryState.peakPressure}
                    rhythm={arrest ? (physioSnap.arrestState?.rhythm === 'pvt' ? 'vt' : physioSnap.arrestState?.rhythm) : (vitals.hr < 50 ? 'brady' : 'sinus')}
                    synchronized
                    obstructiveCapno={(physioSnap?.bronchospasm ?? 0) > 0.25}
                    onOpenVentilatorSettings={() => setVentSettingsOpen(true)}
                    extras={[
                      { label: 'MV', value: airwaySupportsEtco2 ? respiratoryState.minuteVentilation.toFixed(1) : '--', unit: 'L/dk', color: '#67e8f9' },
                      { label: 'Ppeak', value: airwaySupportsEtco2 ? Math.round(respiratoryState.peakPressure) : '--', unit: 'cmH₂O', color: '#fbbf24' },
                      { label: 'Pplat', value: airwaySupportsEtco2 ? Math.round(respiratoryState.plateauPressure) : '--', unit: 'cmH₂O', color: '#fb923c' },
                      { label: 'AutoPEEP', value: airwaySupportsEtco2 ? respiratoryState.autoPeep.toFixed(1) : '--', unit: 'cmH₂O', color: '#f87171' },
                      { label: 'BIS', value: sensors.ecg ? bisValue : '--', unit: 'index', color: '#c4b5fd' },
                      { label: 'MAC', value: airwaySupportsEtco2 ? (physioSnap?.mac ?? 0).toFixed(2) : '--', unit: `Sevo ${(ventSettings.sevo ?? 0).toFixed(1)}%`, color: '#fde047' },
                      { label: 'Hipnoz', value: `${sedationPct}%`, unit: 'etki düzeyi', color: '#a78bfa' },
                      { label: 'TOF', value: tofDisplay, unit: 'ratio', color: '#fb7185' },
                      { label: 'OAB', value: sensors.nibp ? calculateMap(vitals.systolic, vitals.diastolic) : '--', unit: 'mmHg', color: '#f0abfc' },
                    ]}
                  />
                </div>
              )}

              {step === 'emergence' && tofPct < 90 && (
                <div className="idame-lethal" role="alert">
                  <b>Simülasyonda rezidüel nöromüsküler blok</b>
                  <span>Model TOF oranı %{tofPct} gösteriyor. Uyanma/ekstübasyon planından önce kantitatif TOF değerlendirmesi gerekir. Bu değer kurgusal eğitim çıktısıdır; klinik karar aracı değildir.</span>
                </div>
              )}

              {ventSettingsOpen && (
                <Ventilator
                  modal title="Anestezi ventilatörü" onClose={() => setVentSettingsOpen(false)}
                  active={airwaySupportsEtco2} rr={respRate} vt={respiratoryState.tidalVolume} minuteVentilation={respiratoryState.minuteVentilation}
                  ppeak={respiratoryState.peakPressure} plateauPressure={respiratoryState.plateauPressure} autoPeep={respiratoryState.autoPeep}
                  drivingPressure={respiratoryState.drivingPressure} compliance={respiratoryState.compliance} resistance={respiratoryState.resistance}
                  tau={respiratoryState.tau} pmean={respiratoryState.pmean} etco2={respiratoryState.etco2} spo2={respiratoryState.spo2} recruit={respiratoryState.recruit}
                  peep={ventSettings.peep} fio2={ventSettings.fio2} agent={confirmedVolatile} mode={ventSettings.mode} settings={ventSettings}
                  sevoInfo={physioSnap?.sevo}
                  onSettingChange={(key, value) => setVentSettings((previous) => ({ ...previous, [key]: value }))}
                  onResetSettings={() => setVentSettings(defaultVentSettings(patient))}
                  onRecruit={(seconds) => startRecruitment(physio.sim, seconds)}
                />
              )}

              {activeEvent && createPortal(
                <EventModal
                  key={activeEvent.id}
                  event={activeEvent}
                  patient={patient}
                  baseVitals={vitals}
                  limits={alarmLimits}
                  rr={respRate}
                  etco2Active={airwaySupportsEtco2}
                  drugOptions={DRUG_OPTIONS}
                  soundEnabled={soundEnabled}
                  analgesia={physioSnap.analgesia}
                  ventSettings={ventSettings}
                  onApplyDrug={(drug, dose, unit, meta) => {
                    // Olay penceresindeki aşırı/yanlış dozlar ana fizyoloji motorunu 230 bpm'e kilitlemesin
                    if (meta?.overdose || meta?.bad) return;
                    administer(physio.sim, { drug, dose, unit }, { airway });
                  }}
                  onOpenVentilatorSettings={() => setVentSettingsOpen(true)}
                  onFinish={(res) => { setEventResults((previous) => [...previous, res]); setActiveEvent(null); }}
                />,
                document.body,
              )}

              {step === 'anamnesis' && (
                <AnamnesisStep
                  bloodGas={bloodGas}
                  hemoglobin={hemoglobin}
                  chatRef={chatRef}
                  interviewMessages={interviewMessages}
                  typing={typing}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  onSendQuestion={sendQuestion}
                  onAskPatient={askPatient}
                  onNext={() => setStep('induction')}
                />
              )}

              {step === 'induction' && (
                <section className="idame-card idame-planner">
                  <div className="idame-section-heading"><div><span className="idame-kicker">AŞAMA 2 · İNDÜKSİYON</span><h2><ClipboardList size={18} /> Monitör, havayolu ve ilaç kaydı</h2></div><span className="idame-learning-tag">Planını kaydet</span></div>
                  <div className="idame-form-grid">
                    <label>Havayolu yaklaşımı<select className="idame-input" value={airway} onChange={(event) => setAirway(event.target.value)}><option value="">Seçim yapın</option><option value="ETT">Endotrakeal tüp (ETT)</option><option value="LMA">Supraglottik havayolu (LMA)</option><option value="Spinal / rejyonal">Spinal / rejyonal anestezi</option><option value="Spontan solunum / minimal sedasyon">Spontan solunum / minimal sedasyon</option><option value="Diğer">Diğer / ekip kararı</option></select></label>
                    <label>Cihaz / tüp ölçüsü (kayıt)<input className="idame-input" value={airwaySize} onChange={(event) => setAirwaySize(event.target.value)} placeholder="Uzman/üretici tablosuna göre" /></label>
                    <label>Preoksijenasyon planı<select className="idame-input" value={preoxygenation} onChange={(event) => setPreoxygenation(event.target.value)}><option value="">Seçim yapın</option><option>Evet — %100 O₂ ile 3 dk (veya 8 derin nefes)</option><option>Evet — kısa ve kolay vaka, standart O₂ yeterli</option><option>Hayır — havayolu araçlanmayacak (spinal/sedasyon)</option></select></label>
                    <label>Damar erişimi / kateter<select className="idame-input" value={access} onChange={(event) => setAccess(event.target.value)}><option value="">Seçim yapın</option><option>Periferik damar yolu (20–22G)</option><option>Geniş periferik / iki damar yolu</option><option>Periferik + arteriyel kateter</option><option>Arteriyel + santral kateter</option><option>Yok (yalnızca rejyonal / sedasyon)</option></select></label>
                    <label>Pozisyon<input className="idame-input" value={position} onChange={(event) => setPosition(event.target.value)} placeholder="Örn. supin, prone..." list="idame-position-options" /><datalist id="idame-position-options">{[...new Set(CASES.map((item) => item.position))].map((item) => <option key={item} value={item} />)}</datalist></label>
                  </div>
                  <p className="idame-device-note"><strong>Monitör hazırlığı:</strong> İndüksiyondan önce EKG, SpO₂ ve tansiyon manşonunu bağla (“Hepsini bağla”). ETT/LMA seçince kapnografi açılır. İlaç dozların monitöre yansır: propofol tansiyonu düşürür, ketamin nabzı artırır.</p>
                  <div className="idame-subheading"><h3>İndüksiyon ve kas gevşetici ilaçları</h3><span>Doz, kiloya göre anında kontrol edilir</span></div>
                  <MedicationForm {...medFormProps} />
                  {renderNavigation('Anamneze dön', 'İdameye geç', () => setStep('maintenance'))}
                </section>
              )}

              {step === 'maintenance' && (
                <section className="idame-card idame-planner">
                  <div className="idame-section-heading"><div><span className="idame-kicker">AŞAMA 3 · İDAME</span><h2><ClipboardList size={18} /> Sıvı, kan ve ek ilaç planı</h2></div><span className="idame-learning-tag">Planını kaydet</span></div>
                  <div className="idame-form-grid">
                    <label>Planlanan sıvı hızı (mL/saat)<input className="idame-input" type="number" min="0" step="any" value={fluidRate} onChange={(event) => setFluidRate(event.target.value)} placeholder="Ekipçe belirlenen hız" /></label>
                    <div className="idame-fluid-total"><Droplets size={18} /><span>Kaydedilen hız</span><strong>{fluidRate ? `${fluidRate} mL/saat` : '—'}</strong></div>
                    <label>Aktif ısıtma planı<select className="idame-input" value={warm} onChange={(event) => setWarm(event.target.value)}><option value="">Seçim yapın</option><option>Evet — aktif ısıtma (üfleme battaniyesi, ısıtılmış sıvı)</option><option>Hayır — kısa/düşük riskli vaka, sıcaklık izlemi yeterli</option></select></label>
                    <label>Kan ürünü hazırlığı<select className="idame-input" value={blood} onChange={(event) => setBlood(event.target.value)}><option value="">Seçim yapın</option><option>Kan ürünü hazırlığı yok — gerekmiyor</option><option>Tip tayini / tarama (type & screen)</option><option>Çapraz karşılaştırmalı kan hazır</option></select></label>
                  </div>
                  <p className="idame-fluid-note">İpucu: 30 kg altındaki çocuklarda 4-2-1 kuralı kullanılır; erişkinde idame için yaklaşık 2–10 mL/kg/sa aralığı makuldür. Kan kaybı ve ameliyat tipi hızı değiştirir.</p>
                  <div className="idame-subheading"><h3>İdame, analjezi ve rejyonal ilaçlar</h3><span>Doz, kiloya göre anında kontrol edilir</span></div>
                  <MedicationForm {...medFormProps} />
                  {renderNavigation('İndüksiyona dön', 'Uyandırma planına geç', () => setStep('emergence'))}
                </section>
              )}

              {step === 'emergence' && (
                <section className="idame-card idame-planner">
                  <div className="idame-section-heading"><div><span className="idame-kicker">AŞAMA 4 · UYANDIRMA</span><h2><ClipboardList size={18} /> Uyandırma ve postop planı</h2></div><span className="idame-learning-tag">Planını kaydet</span></div>
                  <div className="idame-form-grid">
                    <label>Nöromüsküler izlem / blok değerlendirmesi<select className="idame-input" value={neuromuscularMonitoring} onChange={(event) => setNeuromuscularMonitoring(event.target.value)}><option value="">Seçim yapın</option><option>Evet — TOF ile izlenecek (uyandırmada TOF ≥ 0,9)</option><option>Hayır — kas gevşetici kullanılmayacak</option><option>Hayır — yalnızca klinik izlem</option></select></label>
                    <label>Uyandırma ve havayolu planı<select className="idame-input" value={wakePlan} onChange={(event) => setWakePlan(event.target.value)}><option value="">Seçim yapın</option><option>Hasta uyanık ve TOF ≥ 0,9 iken ekstübasyon</option><option>Postop ventilasyon planlandı (yoğun bakıma intübe nakil)</option><option>LMA/cihaz hasta uyanıkken çıkarılacak</option><option>Spinal/sedasyon — havayolu müdahalesi yok</option></select></label>
                    <label>Postop teslim / izlem alanı<select className="idame-input" value={postopDestination} onChange={(event) => setPostopDestination(event.target.value)}><option value="">Seçim yapın</option><option>Derlenme ünitesi (PACU)</option><option>Yoğun bakım (YBÜ / ileri izlem)</option><option>Servis (doğrudan)</option></select></label>
                  </div>
                  <p className="idame-device-note"><strong>Hatırlatma:</strong> Rokuronyum kullandıysan blok TOF ile izlenmeli ve sugammadeks ya da neostigmin (+ atropin/glikopirolat) ile geri çevrilmelidir. Süksinilkolin kendiliğinden geçer, antagonist gerekmez.</p>
                  <div className="idame-subheading"><h3>Antagonizma ve postop profilaksi</h3><span>Doz, kiloya göre anında kontrol edilir</span></div>
                  <MedicationForm {...medFormProps} />
                  {renderNavigation('İdameye dön', 'Değerlendirmeyi gör', () => setStep('review'))}
                </section>
              )}

              {step === 'review' && (
                <IdameReview
                  result={result}
                  patient={patient}
                  eventResults={eventResults}
                  checks={checks}
                  // eslint-disable-next-line react-hooks/refs -- reset yalnızca tıklamada çalışır
                  footer={renderNavigation('Uyandırmaya dön', 'Simülasyonu yeniden başlat', () => reset())}
                />
              )}

              <section className="idame-card idame-resources">
                <div className="idame-section-heading"><div><span className="idame-kicker">GÜVENLİ ÖĞRENME</span><h2><BookOpen size={18} /> Kaynaklar ve sınırlar</h2></div></div>
                <p>Puan 5 bölümden oluşur: iş akışı (30), plan doğruluğu (20), ilaç kapsamı (20), doz doğruluğu (20) ve güvenlik (10). Doz aralıkları Morgan &amp; Mikhail ve Miller gibi standart kaynaklara dayanır.</p>
                <div className="idame-links">
                  <a href="https://www.nice.org.uk/guidance/cg174" target="_blank" rel="noreferrer">NICE · Erişkinlerde IV sıvı tedavisi</a>
                  <a href="https://www.nice.org.uk/guidance/ng29" target="_blank" rel="noreferrer">NICE · Çocuklarda IV sıvı tedavisi</a>
                  <a href="https://www.nice.org.uk/guidance/ng24" target="_blank" rel="noreferrer">NICE · Kan transfüzyonu</a>
                  <a href="https://www.asahq.org/standards-and-practice-parameters/standards-for-basic-anesthetic-monitoring" target="_blank" rel="noreferrer">ASA · Temel anestezi monitörizasyonu</a>
                  <a href="https://doi.org/10.1097/ALN.0000000000004379" target="_blank" rel="noreferrer">ASA · Nöromüsküler blok kılavuzu</a>
                </div>
                <p className="idame-source-note">Kaynaklar genel eğitim içindir; hasta özelinde tedavi planı oluşturmaz. Klinik kullanım uzman doğrulaması gerektirir.</p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
