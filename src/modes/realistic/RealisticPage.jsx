import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Pause, Play, RotateCcw, X } from 'lucide-react';
import '../../IdameSimulation.css';
import '../../IdameTheme.css';
import IdameMonitor from '../../components/monitor/IdameMonitor.jsx';
import Ventilator from '../../components/ventilator/Ventilator.jsx';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import {
  createPhysio,
  drainEvents,
  giveDrug,
  giveFluid,
  parseTags,
  previewVentilation,
  setInputs,
  setStimulus,
  setVolatile,
  snapshot,
  startRecruitment,
  step as stepPhysio,
  ventilatorInputs,
  volatileGasStep,
} from '../../engines/physio/index.js';
import AnamnesisModal from './AnamnesisModal.jsx';
import AnesthesiaRecordModal from './AnesthesiaRecordModal.jsx';
import { REALISTIC_CASES } from './cases.js';
import IvAccessModal, { INFUSION_DRUGS } from './IvAccessModal.jsx';
import OperatingRoomScene, { SURGERY_PHASES } from './OperatingRoomScene.jsx';
import PupilModal from './PupilModal.jsx';
import {
  playAlarmTone,
  playDrugBolusSound,
  playFluidStartSound,
  playInfusionStartSound,
  playPulseBeep,
  playSuctionSound,
} from './realisticAudio.js';
import StethoscopeModal from './StethoscopeModal.jsx';
import './RealisticMode.css';

const EMPTY_SENSORS = { ecg: false, spo2Side: null, nibpSide: null, bis: false, tof: false };
const EMPTY_IV_ARMS = { left: { open: false, gauge: '18G' }, right: { open: false, gauge: '18G' } };
const EMPTY_FLUID = { active: false, fluidId: 'crystalloid_rl', label: 'Ringer Laktat', kind: 'crystalloid', rateMlHr: 500, totalMl: 0, arm: 'right' };
const EMPTY_SURGERY = { active: false, paused: false, completed: false, phaseIndex: 0, phaseSec: 0, bleedingActive: false, bleedMl: 0, remark: '' };
const PHASE_DURATIONS = [15, 25, 40, 25, 30];
const SLOW_INDUCTION_DRUGS = new Set(['propofol', 'thiopental', 'etomidate', 'midazolam', 'fentanyl', 'remifentanil', 'alfentanil', 'ketamine']);

function deviceOfAirway(airway) {
  if (airway === 'ETT') return 'ETT';
  if (airway === 'LMA') return 'LMA';
  return 'none';
}

function buildVentInp(vent, airway, preoxActive) {
  const dev = deviceOfAirway(airway);
  const base = ventilatorInputs(vent, dev);
  if (airway === 'Maske' && preoxActive) {
    return { ...base, fio2: 1 };
  }
  return base;
}

function initRealisticSim(caseData) {
  const pt = caseData.patient;
  const iv = caseData.initialVitals;
  const tags = parseTags({
    allergy: pt.allergy,
    history: pt.history,
    medications: pt.medications,
    family: pt.family,
  });
  const sim = createPhysio(
    { ...pt, tags },
    { hr: iv.hr, sbp: iv.bpSys, dbp: iv.bpDia, temp: iv.temp },
  );
  const dev = deviceOfAirway(caseData.airway);
  setInputs(sim, { ...ventilatorInputs(caseData.initialVent, dev), refPeep: caseData.initialVent.peep });
  // Sevofluran otomatik ayarlanmaz (0 başlar); kullanıcı vaporizatörden ayarlar
  setVolatile(sim, 'sevoflurane', 0);
  stepPhysio(sim, 30);
  drainEvents(sim);
  return sim;
}

function fmtTime(sec) {
  const t = Math.max(0, Math.round(sec || 0));
  const mm = String(Math.floor(t / 60)).padStart(2, '0');
  const ss = String(t % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export default function RealisticPage({ isActive = true, audioMuted = false, doseInfo = {} }) {
  const [caseIndex, setCaseIndex] = useState(0);
  const caseData = REALISTIC_CASES[caseIndex];

  const [vent, setVent] = useState(() => ({ ...caseData.initialVent, sevo: 0 }));
  const [airway, setAirway] = useState(caseData.airway);
  const [sensors, setSensors] = useState(EMPTY_SENSORS);
  const [ivArms, setIvArms] = useState(EMPTY_IV_ARMS);
  const [activeArm, setActiveArm] = useState('right');
  const [infusions, setInfusions] = useState([]);
  const [fluidState, setFluidState] = useState(EMPTY_FLUID);
  const [surgeryState, setSurgeryState] = useState(EMPTY_SURGERY);
  const [nibpInflating, setNibpInflating] = useState(false);

  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [modal, setModal] = useState(null);
  const [records, setRecords] = useState([]);
  const [vitalLogs, setVitalLogs] = useState([]);
  const [suctionActive, setSuctionActive] = useState(false);
  const [preoxActive, setPreoxActive] = useState(false);
  const [tubePlacement, setTubePlacement] = useState('normal');
  const [commandResponse, setCommandResponse] = useState(null);
  const [bolusFlash, setBolusFlash] = useState(null);
  const [drugToast, setDrugToast] = useState('');
  const [interactionFeedback, setInteractionFeedback] = useState('');
  const [monitorSoundOn, setMonitorSoundOn] = useState(true);

  const [selectedDrugId, setSelectedDrugId] = useState(ANESTHESIA_DRUG_CABINET[0]?.id || 'propofol');
  const [drugDose, setDrugDose] = useState('100');
  const [drugUnit, setDrugUnit] = useState('mg');

  const simRef = useRef(null);
  if (!simRef.current) simRef.current = initRealisticSim(caseData);
  const [snap, setSnap] = useState(() => snapshot(simRef.current));
  const nibpTimerRef = useRef(null);
  const lastVitalAtRef = useRef(-30);

  const appendRecord = useCallback((text, type = 'info') => {
    const at = fmtTime(simRef.current?.t || 0);
    setRecords((prev) => [{ id: `${Date.now()}-${Math.random()}`, at, text, type }, ...prev].slice(0, 120));
  }, []);

  // Tüm aktif infüzyonları fizyoloji motoruna senkronize et
  const syncInfusionsToEngine = useCallback((list, weight) => {
    const sim = simRef.current;
    if (!sim) return;
    const totals = {};
    INFUSION_DRUGS.forEach((d) => { totals[d.id] = 0; });
    list.forEach((inf) => {
      const meta = INFUSION_DRUGS.find((d) => d.id === inf.drugId);
      if (meta && Number.isFinite(inf.rate) && inf.rate > 0) {
        totals[inf.drugId] = (totals[inf.drugId] || 0) + meta.toMgPerMin(inf.rate, weight);
      }
    });
    Object.entries(totals).forEach(([drugId, rateMgPerMin]) => {
      if (rateMgPerMin > 0 || sim.drugs?.[drugId]?.inf > 0) {
        giveDrug(sim, drugId, 0, { infusion: true, rateMgPerMin });
      }
    });
  }, []);

  const triggerNibp = useCallback(() => {
    if (!sensors.nibpSide || nibpInflating) return;
    setNibpInflating(true);
    appendRecord('NIBP manşonu şişirildi (tansiyon ölçümü).', 'info');
    if (nibpTimerRef.current) clearTimeout(nibpTimerRef.current);
    nibpTimerRef.current = setTimeout(() => setNibpInflating(false), 8000);
  }, [sensors.nibpSide, nibpInflating, appendRecord]);

  useEffect(() => () => { if (nibpTimerRef.current) clearTimeout(nibpTimerRef.current); }, []);

  useEffect(() => {
    if (!isActive || paused || !sensors.nibpSide) return undefined;
    const id = setInterval(() => triggerNibp(), 60000);
    return () => clearInterval(id);
  }, [isActive, paused, sensors.nibpSide, triggerNibp]);

  const loadCase = useCallback((idx) => {
    const next = REALISTIC_CASES[idx];
    setCaseIndex(idx);
    setVent({ ...next.initialVent, sevo: 0 });
    setAirway(next.airway);
    setSensors(EMPTY_SENSORS);
    setIvArms(EMPTY_IV_ARMS);
    setActiveArm('right');
    setInfusions([]);
    setFluidState(EMPTY_FLUID);
    setSurgeryState(EMPTY_SURGERY);
    setPreoxActive(false);
    setTubePlacement('normal');
    setCommandResponse(null);
    setInteractionFeedback('');
    setNibpInflating(false);
    setPaused(false);
    setModal(null);
    lastVitalAtRef.current = -30;
    setVitalLogs([]);
    simRef.current = initRealisticSim(next);
    setSnap(snapshot(simRef.current));
    setRecords([{ id: 'init', at: '00:00', text: `Vaka başlatıldı: ${next.title} (Önce hastayı monitörize edin).`, type: 'info' }]);
  }, []);

  useEffect(() => {
    setRecords([{ id: 'init', at: '00:00', text: `Vaka başlatıldı: ${caseData.title} (Önce hastayı monitörize edin).`, type: 'info' }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ana fizyoloji + IV sıvı + cerrahi aşama & kanama döngüsü
  useEffect(() => {
    if (!isActive || paused) return undefined;
    const id = setInterval(() => {
      const sim = simRef.current;
      if (!sim) return;
      const airwayActive = airway === 'ETT' || airway === 'LMA';
      const activeBleedMlMin = surgeryState.active && !surgeryState.paused && surgeryState.bleedingActive ? 95 : 0;

      setInputs(sim, {
        ...buildVentInp(vent, airway, preoxActive),
        bleedMlMin: activeBleedMlMin,
      });

      const anyIvOpen = ivArms.left.open || ivArms.right.open;
      if (anyIvOpen && fluidState.active && fluidState.rateMlHr > 0) {
        const mlStep = (fluidState.rateMlHr / 3600) * speed;
        if (fluidState.kind === 'dextrose') {
          giveFluid(sim, mlStep, 'crystalloid');
          sim.gluBolus.push({ d: 0.15 * mlStep, t0: sim.t, rise: 30, tau: 900 });
        } else {
          giveFluid(sim, mlStep, fluidState.kind);
        }
        setFluidState((prev) => ({ ...prev, totalMl: prev.totalMl + mlStep }));
      }

      stepPhysio(sim, speed);
      // Gerçekçi modda Sevofluran/MAC dengelemesinin oynanabilir tempoda yükselmesi (FGF farkı korunur)
      const sevoVol = sim.vol?.sevoflurane;
      if (sevoVol && (sevoVol.dial > 0 || sevoVol.FA > 0.05)) {
        volatileGasStep(sim, speed * 4.5);
      }
      const evs = drainEvents(sim);
      evs.forEach((ev) => appendRecord(ev.text, ev.level || 'warn'));
      const nextSnap = snapshot(sim);
      setSnap(nextSnap);

      if (sim.t - lastVitalAtRef.current >= 30) {
        lastVitalAtRef.current = sim.t;
        setVitalLogs((prev) => [
          {
            at: fmtTime(sim.t),
            hr: sensors.ecg ? Math.round(nextSnap.hr) : '--',
            nibp: sensors.nibpSide ? `${Math.round(nextSnap.sbp)}/${Math.round(nextSnap.dbp)}` : '--',
            spo2: sensors.spo2Side ? `${Math.round(nextSnap.spo2)}%` : '--',
            etco2: airwayActive ? Math.round(nextSnap.etco2) : '--',
            mac: Number(nextSnap.mac ?? 0).toFixed(2),
            bis: sensors.bis ? Math.round(nextSnap.bis) : '--',
          },
          ...prev,
        ].slice(0, 60));
      }

      if (surgeryState.active && !surgeryState.paused && !surgeryState.completed) {
        setSurgeryState((prev) => {
          if (!prev.active || prev.paused || prev.completed) return prev;
          let nextPhase = prev.phaseIndex;
          let nextSec = prev.phaseSec + speed;
          const dur = PHASE_DURATIONS[nextPhase] || 30;
          let remark = prev.remark;
          let bleeding = prev.bleedingActive;
          let completed = prev.completed;

          if (nextSec >= dur) {
            if (nextPhase < SURGERY_PHASES.length - 1) {
              nextPhase += 1;
              nextSec = 0;
              const phaseObj = SURGERY_PHASES[nextPhase];
              appendRecord(`Cerrahi aşama: ${phaseObj.label}`, 'surgeon');
              if (phaseObj.id === 'incision') {
                setStimulus(sim, 'incision', 25);
                remark = 'İnsizyona başlıyoruz.';
              } else if (phaseObj.id === 'exploration') {
                bleeding = true;
                remark = 'Burası çok kanıyor, tansiyonu kontrol edin!';
                appendRecord('Cerrahi alanda aktif kanama başladı!', 'critical');
              } else if (phaseObj.id === 'hemostasis') {
                bleeding = false;
                remark = 'Kanamayı kontrol altına alıyoruz (hemostaz).';
              } else if (phaseObj.id === 'closure') {
                bleeding = false;
                remark = 'Cildi kapatıyoruz, uyanmaya hazırlanabilirsiniz.';
              }
            } else {
              // Kapatma aşaması tamamlandı -> ameliyat bitti!
              completed = true;
              bleeding = false;
              remark = 'Cilt kapatıldı, pansuman yapıldı — ameliyat bitti, hastayı uyandırabilirsiniz!';
              appendRecord('Cerrahi kapatma tamamlandı; ameliyat sona erdi.', 'surgeon');
            }
          } else if (nextSnap.tof?.block < 0.55 && (nextPhase === 1 || nextPhase === 2)) {
            remark = 'Hasta ıkınıyor, gevşetici lazım!';
          } else if (bleeding && nextSnap.map < 60) {
            remark = 'Burası çok kanıyor, tansiyonu kontrol edin!';
          }

          return {
            ...prev,
            phaseIndex: nextPhase,
            phaseSec: nextSec,
            bleedingActive: bleeding,
            completed,
            bleedMl: prev.bleedMl + (activeBleedMlMin / 60) * speed,
            remark,
          };
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [
    isActive,
    paused,
    speed,
    vent,
    airway,
    preoxActive,
    ivArms.left.open,
    ivArms.right.open,
    fluidState.active,
    fluidState.rateMlHr,
    fluidState.kind,
    surgeryState.active,
    surgeryState.paused,
    surgeryState.completed,
    surgeryState.bleedingActive,
    sensors.ecg,
    sensors.nibpSide,
    sensors.spo2Side,
    sensors.bis,
    appendRecord,
  ]);

  const spo2Blocked = Boolean(nibpInflating && sensors.spo2Side && sensors.nibpSide && sensors.spo2Side === sensors.nibpSide);

  // Web Audio nabız bip sesi (varsayılan açık; SpO2 düştükçe pitch kalınlaşır)
  const latestAudioRef = useRef({ hr: 75, spo2: 98 });
  useEffect(() => {
    latestAudioRef.current = { hr: snap?.hr ?? 75, spo2: snap?.spo2 ?? 98 };
  }, [snap?.hr, snap?.spo2]);

  useEffect(() => {
    if (!monitorSoundOn || audioMuted || !isActive || paused || (!sensors.ecg && !sensors.spo2Side)) return undefined;
    let timer;
    let stopped = false;
    const tick = () => {
      if (stopped) return;
      const { hr, spo2 } = latestAudioRef.current;
      playPulseBeep(spo2);
      const ms = 60000 / Math.max(30, Math.min(200, hr || 75));
      timer = setTimeout(tick, ms);
    };
    tick();
    return () => { stopped = true; clearTimeout(timer); };
  }, [monitorSoundOn, audioMuted, isActive, paused, sensors.ecg, sensors.spo2Side]);

  useEffect(() => {
    if (!monitorSoundOn || audioMuted || !isActive || paused) return undefined;
    const id = setInterval(() => {
      const s = snap;
      if (!s) return;
      const airwayActive = airway === 'ETT' || airway === 'LMA';
      const crit = (sensors.spo2Side && s.spo2 < 88) || (sensors.nibpSide && s.map < 55) || (airwayActive && s.rr < 2);
      const warn = (sensors.spo2Side && s.spo2 < 92) || (airwayActive && s.etco2 > 55);
      if (crit) playAlarmTone('critical');
      else if (warn) playAlarmTone('warn');
    }, 3500);
    return () => clearInterval(id);
  }, [monitorSoundOn, audioMuted, isActive, paused, sensors.spo2Side, sensors.nibpSide, airway, snap]);

  const handleCallSurgery = () => {
    const isReady = snap.bis < 62 || snap.mac >= 0.6 || snap.sedation > 0.5;
    if (!isReady) {
      if (simRef.current) setStimulus(simRef.current, 'incision', 10);
      setSurgeryState((prev) => ({
        ...prev,
        remark: 'Hasta henüz uyanık! İndüksiyonu derinleştirin (BIS < 60).',
      }));
      appendRecord('Cerrahi ekip çağrıldı ancak hasta yeterince uyutulmadığı için başlanamadı.', 'warn');
      return;
    }
    setSurgeryState({
      active: true,
      paused: false,
      completed: false,
      phaseIndex: 0,
      phaseSec: 0,
      bleedingActive: false,
      bleedMl: 0,
      remark: 'Steril örtü serildi, hazırlık tamamlanıyor.',
    });
    appendRecord('Cerrahi ekip çağrıldı. Steril örtü serildi (Hazırlık).', 'surgeon');
  };

  const handleToggleSurgeryPause = () => {
    setSurgeryState((prev) => {
      const nextPaused = !prev.paused;
      const remark = nextPaused ? 'Tamam, durduk — siz stabilize edin.' : 'Tamam, devam ediyoruz.';
      appendRecord(nextPaused ? 'Cerrahi geçici olarak durduruldu (Mola).' : 'Cerrahiye devam edildi.', 'surgeon');
      return { ...prev, paused: nextPaused, remark };
    });
  };

  const handleHotspot = useCallback((kind, side) => {
    if (kind === 'ecg') {
      setSensors((prev) => {
        const next = !prev.ecg;
        appendRecord(next ? 'EKG elektrotları göğüse bağlandı.' : 'EKG elektrotları çıkarıldı.', 'info');
        return { ...prev, ecg: next };
      });
    } else if (kind === 'spo2') {
      setSensors((prev) => {
        const nextSide = prev.spo2Side === side ? null : side;
        appendRecord(nextSide ? `SpO₂ probu ${side === 'left' ? 'sol' : 'sağ'} parmağa takıldı.` : 'SpO₂ probu çıkarıldı.', 'info');
        return { ...prev, spo2Side: nextSide };
      });
    } else if (kind === 'nibp') {
      setSensors((prev) => {
        const nextSide = prev.nibpSide === side ? null : side;
        if (!nextSide) setNibpInflating(false);
        appendRecord(nextSide ? `NIBP manşonu ${side === 'left' ? 'sol' : 'sağ'} kola bağlandı.` : 'NIBP manşonu çıkarıldı.', 'info');
        return { ...prev, nibpSide: nextSide };
      });
    } else if (kind === 'bis') {
      setSensors((prev) => {
        const next = !prev.bis;
        appendRecord(next ? 'BIS sensörü alına yerleştirildi.' : 'BIS sensörü çıkarıldı.', 'info');
        return { ...prev, bis: next };
      });
    } else if (kind === 'tof') {
      setSensors((prev) => {
        const next = !prev.tof;
        appendRecord(next ? 'TOF nöromüsküler sensör bileğe takıldı.' : 'TOF sensörü çıkarıldı.', 'info');
        return { ...prev, tof: next };
      });
    } else if (kind === 'iv') {
      if (side) setActiveArm(side);
      setModal('drugs');
    } else if (kind === 'pupil') {
      setModal('pupil');
    }
  }, [appendRecord]);

  const handleOpenIv = (side, gauge) => {
    setIvArms((prev) => ({ ...prev, [side]: { open: true, gauge } }));
    setActiveArm(side);
    appendRecord(`Periferik IV damar yolu açıldı (${side === 'left' ? 'Sol' : 'Sağ'} önkol, ${gauge}).`, 'info');
  };

  const handleCloseIv = (side) => {
    const remainingInf = infusions.filter((inf) => inf.arm !== side);
    setInfusions(remainingInf);
    syncInfusionsToEngine(remainingInf, caseData.patient.weight);
    if (fluidState.active && fluidState.arm === side) {
      setFluidState((prev) => ({ ...prev, active: false }));
    }
    setIvArms((prev) => ({ ...prev, [side]: { open: false, gauge: prev[side].gauge } }));
    appendRecord(`${side === 'left' ? 'Sol' : 'Sağ'} önkol IV damar yolu çıkarıldı.`, 'warn');
  };

  const handleAddInfusion = (meta, rate, arm) => {
    if (!Number.isFinite(rate) || rate <= 0) return;
    const nextList = [
      ...infusions,
      {
        id: `${meta.id}-${Date.now()}-${Math.random()}`,
        drugId: meta.id,
        label: meta.label,
        rate,
        unit: meta.unit,
        min: meta.min,
        max: meta.max,
        step: meta.step,
        arm,
      },
    ];
    setInfusions(nextList);
    syncInfusionsToEngine(nextList, caseData.patient.weight);
    playInfusionStartSound();
    setBolusFlash(arm);
    setTimeout(() => setBolusFlash(null), 1200);
    setDrugToast(`İnfüzyon Başladı (${arm === 'left' ? 'Sol' : 'Sağ'}): ${meta.label} ${rate} ${meta.unit}`);
    setTimeout(() => setDrugToast(''), 2600);
    appendRecord(`İnfüzyon eklendi (${arm === 'left' ? 'Sol' : 'Sağ'} Kol): ${meta.label} ${rate} ${meta.unit}.`, 'drug');
  };

  const handleUpdateInfusionRate = (id, newRate) => {
    if (!Number.isFinite(newRate) || newRate < 0) return;
    const nextList = infusions.map((inf) => (inf.id === id ? { ...inf, rate: newRate } : inf));
    setInfusions(nextList);
    syncInfusionsToEngine(nextList, caseData.patient.weight);
  };

  const handleStopInfusion = (id) => {
    const target = infusions.find((inf) => inf.id === id);
    const nextList = infusions.filter((inf) => inf.id !== id);
    setInfusions(nextList);
    syncInfusionsToEngine(nextList, caseData.patient.weight);
    if (target) appendRecord(`İnfüzyon durduruldu: ${target.label} (${target.arm === 'left' ? 'Sol' : 'Sağ'} Kol)`, 'info');
  };

  const handleStartFluid = (fluidMeta, rateMlHr, arm) => {
    if (!Number.isFinite(rateMlHr) || rateMlHr <= 0) return;
    setFluidState((prev) => ({
      ...prev,
      active: true,
      fluidId: fluidMeta.id,
      label: fluidMeta.label,
      kind: fluidMeta.kind,
      rateMlHr,
      arm,
    }));
    playFluidStartSound();
    setBolusFlash(arm);
    setTimeout(() => setBolusFlash(null), 1200);
    setDrugToast(`IV Sıvı Açıldı (${arm === 'left' ? 'Sol' : 'Sağ'}): ${fluidMeta.label} (${rateMlHr} mL/sa)`);
    setTimeout(() => setDrugToast(''), 2600);
    appendRecord(`IV Sıvı (${arm === 'left' ? 'Sol' : 'Sağ'} Kol): ${fluidMeta.label} (${rateMlHr} mL/saat).`, 'drug');
  };

  const handleStopFluid = () => {
    appendRecord(`IV Sıvı durduruldu: ${fluidState.label}`, 'info');
    setFluidState((prev) => ({ ...prev, active: false }));
  };

  const handleVentChange = useCallback((field, value) => {
    setVent((prev) => {
      const next = { ...prev, [field]: value };
      const sim = simRef.current;
      if (sim) {
        if (field === 'sevo') {
          setVolatile(sim, 'sevoflurane', Number(value) || 0);
          appendRecord(`Sevofluran vaporizatör: %${Number(value).toFixed(1)}`, 'info');
        } else if (field !== 'o2Flush') {
          setInputs(sim, buildVentInp(next, airway, preoxActive));
        } else {
          setInputs(sim, { o2Flush: Boolean(value), fio2: next.fio2 / 100 });
        }
        setSnap(snapshot(sim));
      }
      return next;
    });
  }, [airway, preoxActive, appendRecord]);

  const handleRecruit = useCallback((sec = 30) => {
    const sim = simRef.current;
    if (!sim) return;
    startRecruitment(sim, sec);
    appendRecord(`Akciğer açma manevrası başlatıldı (${sec} sn).`, 'info');
  }, [appendRecord]);

  const selectedDrug = useMemo(
    () => ANESTHESIA_DRUG_CABINET.find((d) => d.id === selectedDrugId) || ANESTHESIA_DRUG_CABINET[0],
    [selectedDrugId],
  );

  useEffect(() => {
    if (!selectedDrug) return;
    setDrugDose(String(selectedDrug.defaultDose ?? 1));
    setDrugUnit(selectedDrug.defaultUnit || 'mg');
  }, [selectedDrug]);

  const handleGiveBolus = (e, arm) => {
    e.preventDefault();
    const sim = simRef.current;
    if (!sim || !selectedDrug || !ivArms[arm]?.open) return;
    const dose = Number(drugDose);
    if (!Number.isFinite(dose) || dose <= 0) return;

    if (selectedDrug.category === 'Sıvı & Kan Ürünleri' || drugUnit === 'mL') {
      const kind = /alb|kolloid|jelatin/i.test(selectedDrug.name) ? 'colloid' : 'crystalloid';
      giveFluid(sim, dose, kind);
    } else {
      const mg = drugUnit === 'mcg' ? dose / 1000 : drugUnit === 'g' ? dose * 1000 : dose;
      // İndüksiyon ajanlarını yavaş uygula ki kullanıcı pupilla refleksini aşamalı izleyebilsin
      const slowSec = SLOW_INDUCTION_DRUGS.has(selectedDrug.id) ? 16 : undefined;
      giveDrug(sim, selectedDrug.id, mg, slowSec ? { sec: slowSec } : undefined);
    }
    playDrugBolusSound();
    setBolusFlash(arm);
    setTimeout(() => setBolusFlash(null), 1400);
    const toastMsg = `Bolus Verildi (${arm === 'left' ? 'Sol' : 'Sağ'} Kol): ${selectedDrug.name} ${dose} ${drugUnit}`;
    setDrugToast(toastMsg);
    setInteractionFeedback(toastMsg);
    setTimeout(() => setDrugToast(''), 2800);
    setSnap(snapshot(sim));
    appendRecord(`Bolus IV (${arm === 'left' ? 'Sol' : 'Sağ'} Kol): ${selectedDrug.name} ${dose} ${drugUnit}`, 'drug');
  };

  // Havayolu Yönetimi (Tek merkez: sağdaki Havayolu Yönetimi modalı)
  const handlePreox = () => {
    setAirway('Maske');
    setPreoxActive(true);
    setVent((prev) => ({ ...prev, fio2: 100 }));
    if (simRef.current) {
      setInputs(simRef.current, { ...ventilatorInputs({ ...vent, fio2: 100 }, 'none'), fio2: 1, laryngospasm: 0 });
      setSnap(snapshot(simRef.current));
    }
    setInteractionFeedback('Yüz maskesi ile %100 O₂ preoksijenasyon başlatıldı.');
    appendRecord('Preoksijenasyon: Yüz maskesi ile %100 O₂ akışı başlatıldı.', 'info');
  };

  const handleIntubateEtt = () => {
    const sim = simRef.current;
    const awake = snap.bis > 60 && snap.sedation < 0.5;
    const noNmb = (snap.tof?.block ?? 0) < 0.55;
    if (awake || noNmb) {
      if (sim) {
        setStimulus(sim, 'intubation', 20);
        setInputs(sim, { laryngospasm: 0.35 });
        setSnap(snapshot(sim));
      }
      const msg = awake
        ? 'Hasta uyanıkken laringoskopi denendi! Öksürme, taşikardi/hipertansiyon ve laringospazm uyarısı!'
        : 'Kas gevşetici yetersiz (TOF yüksek)! Hasta ıkındı ve laringospazm gelişti.';
      setInteractionFeedback(msg);
      appendRecord(msg, 'critical');
      return;
    }
    setPreoxActive(false);
    setAirway('ETT');
    const malpos = Math.random() < 0.15 ? 'right_mainstem' : 'normal';
    setTubePlacement(malpos);
    if (sim) {
      setInputs(sim, { ...ventilatorInputs(vent, 'ETT'), laryngospasm: 0 });
      setSnap(snapshot(sim));
    }
    const msg = malpos === 'right_mainstem'
      ? 'ETT yerleştirildi — tüp biraz derinde olabilir! Steteskopla sol akciğeri dinleyin.'
      : 'Endotrakeal tüp (ETT) yerleştirildi; ventilasyon ve kapnografi aktif.';
    setInteractionFeedback(msg);
    appendRecord('Endotrakeal entübasyon (ETT) uygulandı.', 'info');
  };

  const handleInsertLma = () => {
    const sim = simRef.current;
    if (snap.bis > 65 && snap.sedation < 0.45) {
      if (sim) {
        setStimulus(sim, 'intubation', 15);
        setInputs(sim, { laryngospasm: 0.25 });
      }
      setInteractionFeedback('Hasta yüzeyel anestezide! LMA yerleştirmede öksürük/laringospazm uyarısı.');
      appendRecord('Yüzeyel anestezide LMA denemesi: öksürük/spazm uyarısı.', 'warn');
      return;
    }
    setPreoxActive(false);
    setAirway('LMA');
    setTubePlacement('normal');
    if (sim) {
      setInputs(sim, { ...ventilatorInputs(vent, 'LMA'), laryngospasm: 0 });
      setSnap(snapshot(sim));
    }
    setInteractionFeedback('LMA yerleştirildi ve ventilasyon sağlandı.');
    appendRecord('LMA yerleştirildi.', 'info');
  };

  const handleFixTube = () => {
    setTubePlacement('normal');
    setInteractionFeedback('Tüp 2–3 cm geri çekilerek orta hatta sabitlendi; bilateral eşit havalanma.');
    appendRecord('ETT pozisyonu düzeltildi (bilateral eşit havalanma).', 'info');
  };

  const handleCommandEye = () => {
    const awake = snap.bis >= 70 || (snap.mac < 0.35 && snap.sedation < 0.35);
    if (awake) {
      setCommandResponse('eyes');
      setTimeout(() => setCommandResponse(null), 4000);
      setInteractionFeedback('Komut yanıtı (+): Hasta gözlerini açtı!');
      appendRecord('Uyanma testi: Komutla göz açma (+).', 'info');
    } else {
      setInteractionFeedback(`Hasta "Gözünü aç" komutuna yanıt vermiyor (BIS ${Math.round(snap.bis)}, MAC ${snap.mac.toFixed(2)}).`);
    }
  };

  const handleCommandHand = () => {
    const awake = snap.bis >= 68 || (snap.mac < 0.35 && snap.sedation < 0.4);
    const nmbOk = (snap.tof?.block ?? 0) < 0.35;
    if (!awake) {
      setInteractionFeedback('Hasta sedasyon/anestezi altında, komutla el sıkamıyor.');
      return;
    }
    if (!nmbOk) {
      setInteractionFeedback(`Rezidüel blok! Hasta elini sıkamıyor (TOF ${Math.round((1 - (snap.tof?.block ?? 0)) * 100)}%).`);
      return;
    }
    setCommandResponse('hand');
    setTimeout(() => setCommandResponse(null), 4000);
    setInteractionFeedback('Komut yanıtı (+): Hasta elini güçlü şekilde sıktı!');
    appendRecord('Uyanma testi: Komutla el sıkma (+).', 'info');
  };

  const handleExtubate = () => {
    const macOk = snap.mac < 0.35;
    const bisOk = snap.bis >= 68;
    const tofOk = (snap.tof?.block ?? 0) < 0.25;
    const rrOk = snap.rr >= 8;
    const spo2Ok = snap.spo2 >= 92;

    setAirway('Maske / Yok');
    setPreoxActive(false);
    setVent((prev) => ({ ...prev, mode: 'SPONT' }));

    if (!macOk || !bisOk || !tofOk || !rrOk || !spo2Ok) {
      if (simRef.current) {
        setInputs(simRef.current, { ...ventilatorInputs({ ...vent, mode: 'SPONT' }, 'none'), laryngospasm: 0.45 });
        setSnap(snapshot(simRef.current));
      }
      const missing = [
        !macOk && 'yüksek MAC',
        !bisOk && 'düşük BIS',
        !tofOk && 'rezidüel NMB (TOF < %75)',
        !rrOk && 'yetersiz spontan solunum',
        !spo2Ok && 'düşük SpO₂',
      ].filter(Boolean).join(', ');
      const msg = `Erken ekstübasyon! (${missing}) → Hipoventilasyon / laringospazm uyarısı!`;
      setInteractionFeedback(msg);
      appendRecord(msg, 'critical');
      return;
    }

    if (simRef.current) {
      setInputs(simRef.current, { ...ventilatorInputs({ ...vent, mode: 'SPONT' }, 'none'), laryngospasm: 0 });
      setSnap(snapshot(simRef.current));
    }
    setInteractionFeedback('Ekstübasyon kriterleri tam: Hasta sorunsuz ekstübe edildi.');
    appendRecord('Başarılı ekstübasyon (spontan solunum ve TOF yeterli).', 'drug');
  };

  const ventPreview = useMemo(() => {
    if (!simRef.current) return null;
    return previewVentilation(simRef.current, buildVentInp(vent, airway, preoxActive));
  }, [vent, airway, preoxActive, snap]);

  const summaryStats = useMemo(() => ({
    durationText: fmtTime(snap?.t || 0),
    surgeryPhaseLabel: surgeryState.active ? SURGERY_PHASES[surgeryState.phaseIndex]?.label : 'Başlanmadı',
    totalFluidMl: Math.round(fluidState.totalMl || 0),
    bloodLossMl: Math.round(surgeryState.bleedMl || 0),
    checks: [
      { label: 'Temel Monitörizasyon (EKG + SpO₂ + NIBP)', ok: Boolean(sensors.ecg && sensors.spo2Side && sensors.nibpSide) },
      { label: 'Periferik IV Damar Yolu', ok: ivArms.left.open || ivArms.right.open },
      { label: 'Havayolu Güvencesi (ETT / LMA)', ok: airway === 'ETT' || airway === 'LMA' },
      { label: 'Cerrahi Ekip Başlangıcı', ok: surgeryState.active },
      { label: 'Hemodinamik Stabilite (OAB ≥ 65 mmHg)', ok: (snap?.map ?? 0) >= 65 },
    ],
  }), [snap?.t, snap?.map, surgeryState.active, surgeryState.phaseIndex, surgeryState.bleedMl, fluidState.totalMl, sensors.ecg, sensors.spo2Side, sensors.nibpSide, ivArms.left.open, ivArms.right.open, airway]);

  return (
    <div className="rm-shell">
      {/* Üst Vaka & Simülasyon Kontrol Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border-2 border-slate-800 rounded px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-cyan-400 px-2">Gerçekçi Mod</span>
          {REALISTIC_CASES.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => loadCase(i)}
              className={`px-3 py-1 rounded text-xs font-bold border transition ${
                i === caseIndex
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {c.badge}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
          >
            {paused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
            {paused ? 'Devam' : 'Duraklat'}
          </button>
          {[1, 2, 4].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className={`px-2 py-1 rounded text-xs font-black border ${
                speed === sp ? 'bg-teal-500/20 border-teal-400/50 text-teal-300' : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              {sp}x
            </button>
          ))}
          <button
            type="button"
            onClick={() => loadCase(caseIndex)}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
          </button>
        </div>
      </div>

      {/* Ana 16-bit Pixel-Art Ameliyathane Sahnesi */}
      <OperatingRoomScene
        caseData={caseData}
        snap={snap}
        vent={vent}
        airway={airway}
        preoxActive={preoxActive}
        commandResponse={commandResponse}
        bolusFlash={bolusFlash}
        drugToast={drugToast}
        interactionFeedback={interactionFeedback}
        monitorSoundOn={monitorSoundOn && !audioMuted}
        onToggleMonitorSound={() => setMonitorSoundOn((s) => !s)}
        sensors={sensors}
        ivArms={ivArms}
        ivActive={infusions.length > 0 || fluidState.active}
        infusionCount={infusions.length}
        suctionActive={suctionActive}
        nibpInflating={nibpInflating}
        spo2Blocked={spo2Blocked}
        surgeryState={surgeryState}
        onCallSurgery={handleCallSurgery}
        onToggleSurgeryPause={handleToggleSurgeryPause}
        onOpenStethoscope={() => setModal('stethoscope')}
        onCommandEye={handleCommandEye}
        onCommandHand={handleCommandHand}
        onTriggerNibp={triggerNibp}
        onHotspot={handleHotspot}
        onOpenHistory={() => setModal('history')}
        onOpenMonitor={() => setModal('monitor')}
        onOpenVentilator={() => setModal('vent')}
        onOpenRecord={() => setModal('record')}
        onOpenDrugCart={() => setModal('drugs')}
        onOpenSuction={() => setModal('suction')}
        onOpenAirwayTray={() => setModal('airway')}
      />

      {/* Modal 1: Detaylı Hasta Anamnez, Öykü & Kan Gazı (Acil/İdame Kalitesinde) */}
      {modal === 'history' && (
        <AnamnesisModal caseData={caseData} snap={snap} onClose={() => setModal(null)} />
      )}

      {/* Modal 2: Acil / İdame Tarzı Büyük Vital Monitör */}
      {modal === 'monitor' && (
        <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="rm-modal-card !max-w-5xl !bg-slate-950 !border-cyan-500/40">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="font-mono text-cyan-400 font-black tracking-widest text-xs">ANESTHESIA MONITOR SYSTEM</span>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${
                  snap.spo2 < 88 || snap.map < 55
                    ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                    : snap.spo2 < 92 || snap.map < 65
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                }`}>
                  {snap.spo2 < 88 || snap.map < 55 ? 'KRİTİK' : snap.spo2 < 92 || snap.map < 65 ? 'RİSKLİ' : 'STABİL'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 font-mono text-xs text-cyan-300">
                  <Clock className="w-3.5 h-3.5" /> SIM T+{fmtTime(snap.t)}
                </span>
                <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <IdameMonitor
              vitals={{
                hr: snap.hr,
                spo2: snap.spo2,
                systolic: snap.sbp,
                diastolic: snap.dbp,
                etco2: snap.etco2,
                temp: snap.temp,
              }}
              rr={snap.rr}
              limits={{ hr: [50, 120], sys: [90, 160], spo2: [90, 100], etco2: [30, 48] }}
              sensors={{
                ecg: sensors.ecg,
                spo2: Boolean(sensors.spo2Side) && !spo2Blocked,
                nibp: Boolean(sensors.nibpSide),
              }}
              etco2Active={airway === 'ETT' || airway === 'LMA'}
              synchronized
              soundEnabled={monitorSoundOn && !audioMuted && isActive}
              setSoundEnabled={setMonitorSoundOn}
              ppeak={snap.ppeak}
              extras={{
                bis: sensors.bis ? Math.round(snap.bis) : '--',
                tof: sensors.tof ? `${Math.round((1 - (snap.tof?.block ?? 0)) * 100)}%` : '--',
                mac: Number(snap.mac ?? 0).toFixed(2),
              }}
              onOpenVentilatorSettings={() => setModal('vent')}
            />
          </div>
        </div>
      )}

      {/* Modal 3: Tıklanabilir Anestezi Cihazı */}
      {modal === 'vent' && (
        <Ventilator
          modal
          active={airway === 'ETT' || airway === 'LMA'}
          title="Anestezi Cihazı · Ventilatör & Vaporizatör"
          settings={vent}
          onSettingChange={handleVentChange}
          onResetSettings={() => {
            const resetVent = { ...caseData.initialVent, sevo: 0 };
            setVent(resetVent);
            if (simRef.current) {
              setInputs(simRef.current, buildVentInp(resetVent, airway, preoxActive));
              setVolatile(simRef.current, 'sevoflurane', 0);
              setSnap(snapshot(simRef.current));
            }
          }}
          onRecruit={handleRecruit}
          onClose={() => setModal(null)}
          rr={snap.rr}
          vt={snap.vt}
          peep={vent.peep}
          autoPeep={Math.max(0, (snap.peepi ?? 0))}
          ppeak={ventPreview?.ppeak ?? snap.ppeak}
          plateauPressure={ventPreview?.pplat ?? snap.pplat}
          pmean={snap.pmean}
          minuteVentilation={snap.mv}
          compliance={snap.mech?.C}
          resistance={snap.mech?.R}
          spo2={snap.spo2}
          etco2={snap.etco2}
          fio2={vent.fio2}
          recruit={snap.recruit}
          sevoInfo={snap.sevo}
        />
      )}

      {/* Modal 4: Etkileşimli Anestezi Defteri */}
      {modal === 'record' && (
        <AnesthesiaRecordModal
          caseData={caseData}
          records={records}
          vitalLogs={vitalLogs}
          summaryStats={summaryStats}
          onAddNote={(txt) => appendRecord(`Manuel Not: ${txt}`, 'info')}
          onClose={() => setModal(null)}
        />
      )}

      {/* Modal 5: Çoklu İnfüzyon + Kol Seçimli IV & İlaç Arabası */}
      {modal === 'drugs' && (
        <IvAccessModal
          ivArms={ivArms}
          activeArm={activeArm}
          setActiveArm={setActiveArm}
          patientWeight={caseData.patient.weight}
          infusions={infusions}
          fluidState={fluidState}
          doseInfo={doseInfo}
          selectedDrugId={selectedDrugId}
          setSelectedDrugId={setSelectedDrugId}
          drugDose={drugDose}
          setDrugDose={setDrugDose}
          drugUnit={drugUnit}
          setDrugUnit={setDrugUnit}
          selectedDrug={selectedDrug}
          onOpenIv={handleOpenIv}
          onCloseIv={handleCloseIv}
          onAddInfusion={handleAddInfusion}
          onUpdateInfusionRate={handleUpdateInfusionRate}
          onStopInfusion={handleStopInfusion}
          onStartFluid={handleStartFluid}
          onStopFluid={handleStopFluid}
          onGiveBolus={handleGiveBolus}
          onClose={() => setModal(null)}
        />
      )}

      {/* Modal 6: Pupilla & Işık Refleksi */}
      {modal === 'pupil' && (
        <PupilModal snap={snap} onClose={() => setModal(null)} />
      )}

      {/* Modal 6b: Steteskop ile Oskültasyon */}
      {modal === 'stethoscope' && (
        <StethoscopeModal
          snap={snap}
          airway={airway}
          tubePlacement={tubePlacement}
          onFixTube={handleFixTube}
          onClose={() => setModal(null)}
        />
      )}

      {/* Modal 7: Aspiratör & Tek Merkezli Havayolu Yönetimi */}
      {(modal === 'suction' || modal === 'airway') && (
        <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="rm-modal-card !max-w-md">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-black text-slate-100">
                {modal === 'suction' ? 'Aspiratör Ünitesi' : 'Havayolu Yönetimi'}
              </h2>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
            </div>
            {modal === 'suction' ? (
              <div className="mt-4 space-y-3 text-xs text-slate-300">
                <p>Vakum hattı ({suctionActive ? 'AKTİF · -120 mmHg' : 'Hazır'}). Sekresyon aspirasyonu havayolu direncini temizler ve kayda işlenir.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSuctionActive(true);
                    playSuctionSound();
                    if (simRef.current) setInputs(simRef.current, { extraB: 0 });
                    appendRecord('Orofaringeal / endotrakeal aspirasyon uygulandı.', 'info');
                    setTimeout(() => setSuctionActive(false), 2000);
                    setModal(null);
                  }}
                  className="w-full py-2.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-black"
                >
                  Aspirasyon Uygula
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2 text-xs">
                <p className="text-slate-400 mb-2">Mevcut Havayolu: <strong className="text-cyan-300">{airway}</strong></p>
                <button
                  type="button"
                  onClick={() => { handlePreox(); setModal(null); }}
                  className={`w-full py-2.5 px-3 rounded border text-left font-bold ${airway === 'Maske' ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-sky-500/50'}`}
                >
                  Preoksijenasyon (Yüz Maskesi · %100 O₂)
                </button>
                <button
                  type="button"
                  onClick={() => { handleIntubateEtt(); setModal(null); }}
                  className={`w-full py-2.5 px-3 rounded border text-left font-bold ${airway === 'ETT' ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-cyan-500/50'}`}
                >
                  Laringoskopi & Endotrakeal Entübasyon (ETT)
                </button>
                <button
                  type="button"
                  onClick={() => { handleInsertLma(); setModal(null); }}
                  className={`w-full py-2.5 px-3 rounded border text-left font-bold ${airway === 'LMA' ? 'bg-violet-500/20 border-violet-400 text-violet-200' : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-violet-500/50'}`}
                >
                  LMA (Laringeal Maske) Yerleştir
                </button>
                {airway !== 'Maske / Yok' && (
                  <button
                    type="button"
                    onClick={() => { handleExtubate(); setModal(null); }}
                    className="w-full py-2.5 px-3 rounded border border-emerald-500/50 bg-emerald-500/15 text-emerald-200 text-left font-black hover:bg-emerald-500/25"
                  >
                    Ekstübe Et (Havayolunu Çıkar)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
