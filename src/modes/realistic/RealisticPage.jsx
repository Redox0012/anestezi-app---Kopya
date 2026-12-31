import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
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
} from '../../engines/physio/index.js';
import AnesthesiaRecordModal from './AnesthesiaRecordModal.jsx';
import { REALISTIC_CASES } from './cases.js';
import IvAccessModal from './IvAccessModal.jsx';
import OperatingRoomScene, { SURGERY_PHASES } from './OperatingRoomScene.jsx';
import PupilModal from './PupilModal.jsx';
import { playAlarmTone, playPulseBeep } from './realisticAudio.js';
import StethoscopeModal from './StethoscopeModal.jsx';
import './RealisticMode.css';

const EMPTY_SENSORS = { ecg: false, spo2Side: null, nibpSide: null, bis: false, tof: false };
const EMPTY_IV = { open: false, side: 'right', gauge: '18G' };
const EMPTY_INFUSION = { active: false, drugId: 'propofol', label: 'Propofol', rate: 0, unit: 'mg/saat' };
const EMPTY_FLUID = { active: false, fluidId: 'crystalloid_rl', label: 'Ringer Laktat', kind: 'crystalloid', rateMlHr: 500, totalMl: 0 };
const EMPTY_SURGERY = { active: false, paused: false, phaseIndex: 0, phaseSec: 0, bleedingActive: false, bleedMl: 0, remark: '' };
const PHASE_DURATIONS = [25, 35, 55, 35, 45]; // saniye (simülasyon akışı için dengeli)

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
  setInputs(sim, { ...ventilatorInputs(caseData.initialVent), refPeep: caseData.initialVent.peep });
  if (caseData.initialVent.sevo > 0) setVolatile(sim, 'sevoflurane', caseData.initialVent.sevo);
  stepPhysio(sim, 45);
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

  const [vent, setVent] = useState(() => ({ ...caseData.initialVent }));
  const [airway, setAirway] = useState(caseData.airway);
  const [sensors, setSensors] = useState(EMPTY_SENSORS);
  const [ivState, setIvState] = useState(EMPTY_IV);
  const [infusionState, setInfusionState] = useState(EMPTY_INFUSION);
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
  const [interactionFeedback, setInteractionFeedback] = useState('');
  const [monitorSoundOn, setMonitorSoundOn] = useState(false);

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
    setVent({ ...next.initialVent });
    setAirway(next.airway);
    setSensors(EMPTY_SENSORS);
    setIvState(EMPTY_IV);
    setInfusionState(EMPTY_INFUSION);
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
      const airwayActive = airway !== 'Maske / Yok';

      // Cerrahi kanama hızı (Eksplorasyon aşamasında orta düzey kanama; durdurulunca 0)
      const activeBleedMlMin = surgeryState.active && !surgeryState.paused && surgeryState.bleedingActive ? 95 : 0;

      setInputs(sim, {
        ...ventilatorInputs(vent),
        device: airway === 'Maske' ? 'mask' : airwayActive ? 'ett' : 'none',
        bleedMlMin: activeBleedMlMin,
      });

      if (ivState.open && fluidState.active && fluidState.rateMlHr > 0) {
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
      const evs = drainEvents(sim);
      evs.forEach((ev) => appendRecord(ev.text, ev.level || 'warn'));
      const nextSnap = snapshot(sim);
      setSnap(nextSnap);

      // Periyodik vital kaydı (her 30 sn)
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

      // Cerrahi aşama ilerlemesi ve dinamik cerrah replikleri
      if (surgeryState.active && !surgeryState.paused) {
        setSurgeryState((prev) => {
          if (!prev.active || prev.paused) return prev;
          let nextPhase = prev.phaseIndex;
          let nextSec = prev.phaseSec + speed;
          const dur = PHASE_DURATIONS[nextPhase] || 40;
          let remark = prev.remark;
          let bleeding = prev.bleedingActive;

          if (nextSec >= dur && nextPhase < SURGERY_PHASES.length - 1) {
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
              remark = '10 dakikaya kapatıyoruz, uyanmaya hazırlanabilirsiniz.';
            }
          } else {
            // Duruma göre cerrah repliği
            if (nextSnap.tof?.block < 0.55 && (nextPhase === 1 || nextPhase === 2)) {
              remark = 'Hasta ıkınıyor, gevşetici lazım!';
            } else if (bleeding && nextSnap.map < 60) {
              remark = 'Burası çok kanıyor, tansiyonu kontrol edin!';
            }
          }

          return {
            ...prev,
            phaseIndex: nextPhase,
            phaseSec: nextSec,
            bleedingActive: bleeding,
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
    ivState.open,
    fluidState.active,
    fluidState.rateMlHr,
    fluidState.kind,
    surgeryState.active,
    surgeryState.paused,
    surgeryState.bleedingActive,
    sensors.ecg,
    sensors.nibpSide,
    sensors.spo2Side,
    sensors.bis,
    appendRecord,
  ]);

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
      if (!ivState.open && side) setIvState((prev) => ({ ...prev, side }));
      setModal('drugs');
    } else if (kind === 'pupil') {
      setModal('pupil');
    }
  }, [ivState.open, appendRecord]);

  const handleOpenIv = (side, gauge) => {
    setIvState({ open: true, side, gauge });
    appendRecord(`Periferik IV damar yolu açıldı (${side === 'left' ? 'Sol' : 'Sağ'} önkol, ${gauge}).`, 'info');
  };

  const handleCloseIv = () => {
    if (infusionState.active && simRef.current) {
      giveDrug(simRef.current, infusionState.drugId, 0, { infusion: true, rateMgPerMin: 0 });
    }
    setInfusionState(EMPTY_INFUSION);
    setFluidState((prev) => ({ ...prev, active: false }));
    setIvState(EMPTY_IV);
    appendRecord('Periferik IV damar yolu sonlandırıldı.', 'warn');
  };

  const handleStartInfusion = (meta, rate) => {
    if (!simRef.current || !Number.isFinite(rate) || rate <= 0) return;
    if (infusionState.active && infusionState.drugId !== meta.id) {
      giveDrug(simRef.current, infusionState.drugId, 0, { infusion: true, rateMgPerMin: 0 });
    }
    const rateMgPerMin = meta.toMgPerMin(rate, caseData.patient.weight);
    giveDrug(simRef.current, meta.id, 0, { infusion: true, rateMgPerMin });
    setInfusionState({ active: true, drugId: meta.id, label: meta.label, rate, unit: meta.unit });
    appendRecord(`İnfüzyon pompası: ${meta.label} ${rate} ${meta.unit} başlatıldı/güncellendi.`, 'drug');
  };

  const handleStopInfusion = () => {
    if (simRef.current && infusionState.drugId) {
      giveDrug(simRef.current, infusionState.drugId, 0, { infusion: true, rateMgPerMin: 0 });
    }
    appendRecord(`İnfüzyon durduruldu: ${infusionState.label}`, 'info');
    setInfusionState(EMPTY_INFUSION);
  };

  const handleStartFluid = (fluidMeta, rateMlHr) => {
    if (!Number.isFinite(rateMlHr) || rateMlHr <= 0) return;
    setFluidState((prev) => ({
      ...prev,
      active: true,
      fluidId: fluidMeta.id,
      label: fluidMeta.label,
      kind: fluidMeta.kind,
      rateMlHr,
    }));
    appendRecord(`IV Sıvı: ${fluidMeta.label} (${rateMlHr} mL/saat) açıldı.`, 'drug');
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
          setInputs(sim, ventilatorInputs(next));
        } else {
          setInputs(sim, { o2Flush: Boolean(value), fio2: next.fio2 / 100 });
        }
        setSnap(snapshot(sim));
      }
      return next;
    });
  }, [appendRecord]);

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

  const handleGiveBolus = (e) => {
    e.preventDefault();
    const sim = simRef.current;
    if (!sim || !selectedDrug || !ivState.open) return;
    const dose = Number(drugDose);
    if (!Number.isFinite(dose) || dose <= 0) return;

    if (selectedDrug.category === 'Sıvı & Kan Ürünleri' || drugUnit === 'mL') {
      const kind = /alb|kolloid|jelatin/i.test(selectedDrug.name) ? 'colloid' : 'crystalloid';
      giveFluid(sim, dose, kind);
    } else {
      const mg = drugUnit === 'mcg' ? dose / 1000 : drugUnit === 'g' ? dose * 1000 : dose;
      giveDrug(sim, selectedDrug.id, mg);
    }
    setSnap(snapshot(sim));
    appendRecord(`Bolus IV: ${selectedDrug.name} ${dose} ${drugUnit}`, 'drug');
  };

  const ventPreview = useMemo(() => {
    if (!simRef.current) return null;
    return previewVentilation(simRef.current, ventilatorInputs(vent));
  }, [vent, snap]);

  const spo2Blocked = Boolean(nibpInflating && sensors.spo2Side && sensors.nibpSide && sensors.spo2Side === sensors.nibpSide);

  // Web Audio nabız bip sesi (SpO2 düştükçe pitch kalınlaşır)
  const latestAudioRef = useRef({ hr: 75, spo2: 98 });
  useEffect(() => {
    latestAudioRef.current = { hr: snap?.hr ?? 75, spo2: snap?.spo2 ?? 98 };
  }, [snap?.hr, snap?.spo2]);

  useEffect(() => {
    if (!monitorSoundOn || !isActive || paused || (!sensors.ecg && !sensors.spo2Side)) return undefined;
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
  }, [monitorSoundOn, isActive, paused, sensors.ecg, sensors.spo2Side]);

  // Kritik değerlerde ayırt edici alarm sesi
  useEffect(() => {
    if (!monitorSoundOn || !isActive || paused) return undefined;
    const id = setInterval(() => {
      const s = snap;
      if (!s) return;
      const crit = (sensors.spo2Side && s.spo2 < 88) || (sensors.nibpSide && s.map < 55) || (airway !== 'Maske / Yok' && s.rr < 2);
      const warn = (sensors.spo2Side && s.spo2 < 92) || (airway !== 'Maske / Yok' && s.etco2 > 55);
      if (crit) playAlarmTone('critical');
      else if (warn) playAlarmTone('warn');
    }, 3500);
    return () => clearInterval(id);
  }, [monitorSoundOn, isActive, paused, sensors.spo2Side, sensors.nibpSide, airway, snap]);

  // Alt Etkileşim Paneli Aksiyonları (Havayolu, Steteskop, Uyanma & Ekstübasyon)
  const handlePreox = () => {
    setAirway('Maske');
    setPreoxActive(true);
    setVent((prev) => ({ ...prev, fio2: 100 }));
    if (simRef.current) {
      setInputs(simRef.current, { device: 'mask', fio2: 1, laryngospasm: 0 });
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
      setInputs(sim, { device: 'ett', laryngospasm: 0 });
      setSnap(snapshot(sim));
    }
    const msg = malpos === 'right_mainstem'
      ? 'ETT yerleştirildi — tüp biraz derinde olabilir! Steteskopla sol akciğeri dinleyin.'
      : 'Endotrakeal tüp (ETT) yerleştirildi; kapnografi (EtCO₂) ve ventilatör senkronize.';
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
      setInputs(sim, { device: 'ett', laryngospasm: 0 });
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
        setInputs(simRef.current, { device: 'none', laryngospasm: 0.45 });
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
      setInputs(simRef.current, { device: 'none', laryngospasm: 0 });
      setSnap(snapshot(simRef.current));
    }
    setInteractionFeedback('Ekstübasyon kriterleri tam: Hasta sorunsuz ekstübe edildi.');
    appendRecord('Başarılı ekstübasyon (spontan solunum ve TOF yeterli).', 'drug');
  };

  const summaryStats = useMemo(() => ({
    durationText: fmtTime(snap?.t || 0),
    surgeryPhaseLabel: surgeryState.active ? SURGERY_PHASES[surgeryState.phaseIndex]?.label : 'Başlanmadı',
    totalFluidMl: Math.round(fluidState.totalMl || 0),
    bloodLossMl: Math.round(surgeryState.bleedMl || 0),
    checks: [
      { label: 'Temel Monitörizasyon (EKG + SpO₂ + NIBP)', ok: Boolean(sensors.ecg && sensors.spo2Side && sensors.nibpSide) },
      { label: 'Periferik IV Damar Yolu', ok: ivState.open },
      { label: 'Havayolu Güvencesi (ETT / Maske)', ok: airway !== 'Maske / Yok' },
      { label: 'Cerrahi Ekip Başlangıcı', ok: surgeryState.active },
      { label: 'Hemodinamik Stabilite (OAB ≥ 65 mmHg)', ok: (snap?.map ?? 0) >= 65 },
    ],
  }), [snap?.t, snap?.map, surgeryState.active, surgeryState.phaseIndex, surgeryState.bleedMl, fluidState.totalMl, sensors.ecg, sensors.spo2Side, sensors.nibpSide, ivState.open, airway]);

  return (
    <div className="rm-shell">
      {/* Üst Vaka & Simülasyon Kontrol Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/85 border border-slate-800 rounded-2xl px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-cyan-400 px-2">Gerçekçi Mod</span>
          {REALISTIC_CASES.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => loadCase(i)}
              className={`px-3 py-1 rounded-xl text-xs font-bold border transition ${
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
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
          >
            {paused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
            {paused ? 'Devam' : 'Duraklat'}
          </button>
          {[1, 2, 4].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className={`px-2 py-1 rounded-lg text-xs font-black border ${
                speed === sp ? 'bg-teal-500/20 border-teal-400/50 text-teal-300' : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              {sp}x
            </button>
          ))}
          <button
            type="button"
            onClick={() => loadCase(caseIndex)}
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
          </button>
        </div>
      </div>

      {/* Ana 2D Ameliyathane Sahnesi */}
      <OperatingRoomScene
        caseData={caseData}
        snap={snap}
        vent={vent}
        airway={airway}
        preoxActive={preoxActive}
        commandResponse={commandResponse}
        interactionFeedback={interactionFeedback}
        monitorSoundOn={monitorSoundOn}
        onToggleMonitorSound={() => setMonitorSoundOn((s) => !s)}
        sensors={sensors}
        ivState={{ ...ivState, infusionActive: infusionState.active, fluidActive: fluidState.active }}
        nibpInflating={nibpInflating}
        spo2Blocked={spo2Blocked}
        surgeryState={surgeryState}
        onCallSurgery={handleCallSurgery}
        onToggleSurgeryPause={handleToggleSurgeryPause}
        onPreox={handlePreox}
        onIntubateEtt={handleIntubateEtt}
        onInsertLma={handleInsertLma}
        onOpenStethoscope={() => setModal('stethoscope')}
        onCommandEye={handleCommandEye}
        onCommandHand={handleCommandHand}
        onExtubate={handleExtubate}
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

      {/* Modal 1: Detaylı Hasta Öyküsü & Kan Gazı */}
      {modal === 'history' && (
        <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="rm-modal-card">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-base font-black text-slate-100">{caseData.title}</h2>
                <p className="text-xs text-slate-400">{caseData.patient.age} · {caseData.patient.sex} · {caseData.patient.weight} kg · {caseData.patient.height} cm · {caseData.patient.asa}</p>
              </div>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
                <p><strong className="text-cyan-300">Alerji:</strong> {caseData.patient.allergy}</p>
                <p><strong className="text-cyan-300">Öykü:</strong> {caseData.patient.history}</p>
                <p><strong className="text-cyan-300">İlaçlar:</strong> {caseData.patient.medications}</p>
                <p><strong className="text-cyan-300">Aile / Anestezi Öyküsü:</strong> {caseData.patient.family}</p>
                <p className="text-amber-300/90 pt-1">{caseData.clinicalNote}</p>
              </div>
              <div>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">Başlangıç Kan Gazı</h3>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {caseData.bloodGas.map((b) => (
                    <div key={b.label} className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center">
                      <span className="text-[10px] text-slate-400 block">{b.label}</span>
                      <strong className="text-xs text-slate-100">{b.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Mevcut Büyük Vital Monitör (IdameMonitor) */}
      {modal === 'monitor' && (
        <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="rm-modal-card !max-w-5xl">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
              <span className="text-xs font-black uppercase tracking-wider text-cyan-300">Detaylı Hasta Başı Monitörü</span>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
            </div>
            <IdameMonitor
              hr={Math.round(snap.hr)}
              spo2={Math.round(snap.spo2)}
              sys={Math.round(snap.sbp)}
              dia={Math.round(snap.dbp)}
              etco2={Math.round(snap.etco2)}
              temp={Number(snap.temp.toFixed(1))}
              rr={Math.round(snap.rr)}
              bis={sensors.bis ? Math.round(snap.bis) : null}
              tof={sensors.tof ? Math.round((1 - (snap.tof?.block ?? 0)) * 100) : null}
              mac={Number(snap.mac ?? 0)}
              sensors={{
                ecg: sensors.ecg,
                spo2: Boolean(sensors.spo2Side) && !spo2Blocked,
                nibp: Boolean(sensors.nibpSide),
                etco2: airway !== 'Maske / Yok',
                temp: true,
              }}
              soundEnabled={!audioMuted && isActive && sensors.ecg}
            />
          </div>
        </div>
      )}

      {/* Modal 3: Tıklanabilir Anestezi Cihazı */}
      {modal === 'vent' && (
        <Ventilator
          modal
          active={airway !== 'Maske / Yok'}
          title="Anestezi Cihazı · Ventilatör & Vaporizatör"
          settings={vent}
          onSettingChange={handleVentChange}
          onResetSettings={() => {
            setVent({ ...caseData.initialVent });
            if (simRef.current) {
              setInputs(simRef.current, ventilatorInputs(caseData.initialVent));
              setVolatile(simRef.current, 'sevoflurane', caseData.initialVent.sevo || 0);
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

      {/* Modal 4: Etkileşimli Anestezi Defteri / Kayıt Formu */}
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

      {/* Modal 5: 3 İşlevli & Eşzamanlı Periferik Damar Yolu + İlaç Arabası */}
      {modal === 'drugs' && (
        <IvAccessModal
          ivState={ivState}
          patientWeight={caseData.patient.weight}
          infusionState={infusionState}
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
          onStartInfusion={handleStartInfusion}
          onStopInfusion={handleStopInfusion}
          onStartFluid={handleStartFluid}
          onStopFluid={handleStopFluid}
          onGiveBolus={handleGiveBolus}
          onClose={() => setModal(null)}
        />
      )}

      {/* Modal 6: Pupilla & Işık Refleksi (Fener) */}
      {modal === 'pupil' && (
        <PupilModal snap={snap} onClose={() => setModal(null)} />
      )}

      {/* Modal 6b: Steteskop ile Oskültasyon (Zoom-In) */}
      {modal === 'stethoscope' && (
        <StethoscopeModal
          snap={snap}
          airway={airway}
          tubePlacement={tubePlacement}
          onFixTube={handleFixTube}
          onClose={() => setModal(null)}
        />
      )}

      {/* Modal 7: Aspiratör & Havayolu Malzemeleri */}
      {(modal === 'suction' || modal === 'airway') && (
        <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <div className="rm-modal-card !max-w-md">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-black text-slate-100">
                {modal === 'suction' ? 'Aspiratör Ünitesi' : 'Havayolu Malzemeleri'}
              </h2>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
            </div>
            {modal === 'suction' ? (
              <div className="mt-4 space-y-3 text-xs text-slate-300">
                <p>Vakum hattı ({suctionActive ? 'AKTİF · -120 mmHg' : 'Hazır'}). Sekresyon aspirasyonu havayolu direncini temizler ve kayda işlenir.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSuctionActive(true);
                    if (simRef.current) setInputs(simRef.current, { extraB: 0 });
                    appendRecord('Orofaringeal / endotrakeal aspirasyon uygulandı.', 'info');
                    setTimeout(() => setSuctionActive(false), 2000);
                    setModal(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black"
                >
                  Aspirasyon Uygula
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2 text-xs">
                {['ETT', 'Maske', 'Maske / Yok'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => { setAirway(opt); appendRecord(`Havayolu aracı değiştirildi: ${opt}`, 'info'); setModal(null); }}
                    className={`w-full py-2.5 px-3 rounded-xl border text-left font-bold ${
                      airway === opt ? 'bg-violet-500/20 border-violet-400 text-violet-200' : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {opt === 'ETT' ? 'Endotrakeal Tüp (ETT)' : opt === 'Maske' ? 'Yüz Maskesi (Pozitif Basınç)' : 'Havayolu Yok (Spontan Oda/Maske)'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
