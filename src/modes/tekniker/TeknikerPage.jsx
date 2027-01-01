import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, BookOpen, CheckCircle2, ClipboardList, Eye, Hand, Pause, Play, RotateCcw,
  Stethoscope, Syringe, Wind, Wrench, Droplets, Cpu, LineChart, Sparkles, X, Clock, Siren,
} from 'lucide-react';
import {
  drainEvents, giveFluid, previewVentilation, setInputs, setStimulus, setVolatile, snapshot, startRecruitment, step as stepPhysio,
} from '../../engines/physio/index.js';
import './tekniker.css';
import AnamnesisModal from './AnamnesisModal.jsx';
import AnesthesiaRecordModal from './AnesthesiaRecordModal.jsx';
import PupilModal from './PupilModal.jsx';
import StethoscopeModal from './StethoscopeModal.jsx';
import { computePupilState } from './pupilModel.js';
import { TEKNIKER_CASES } from './teknikerCases.js';
import { INFUSION_DRUGS, FLUID_TYPES, SURGERY_PHASES, extubationChecks, fmtTime } from './teknikerData.js';
import {
  AIRWAYS, applyBolus, buildVentInputs, hasCapno, initSim, isSecured, processPending, surgicalStimulus, syncInfusions,
} from './teknikerSim.js';
import {
  playAlarmTone, playDrugBolusSound, playFluidStartSound, playPulseBeep, playSuctionSound,
} from './teknikerAudio.js';
import PatientStage from './PatientStage.jsx';
import LiveMonitor from './LiveMonitor.jsx';
import MachinePanel from './MachinePanel.jsx';
import { BolusPanel, PumpsPanel } from './DrugStation.jsx';
import EffectsPanel from './EffectsPanel.jsx';

const PHASE_DURATIONS = [20, 35, 60, 35, 40];
const BLEED_ML_MIN = 80;
const EMPTY_SENSORS = { ecg: false, spo2Side: null, nibpSide: null, bis: false, tofSide: null };
const EMPTY_SURGERY = { active: false, paused: false, completed: false, phaseIdx: -1, phaseSec: 0, bleeding: false, bleedMl: 0, remark: '' };
const newFluid = () => ({ typeId: 'crystalloid_rl', rate: 0, bagLeft: 1000, given: 0 });
const TABS = [
  { id: 'airway', label: 'Havayolu', icon: Wind }, { id: 'machine', label: 'Anestezi Cihazı', icon: Cpu },
  { id: 'drugs', label: 'İlaçlar', icon: Syringe }, { id: 'pumps', label: 'Pompa & Sıvı', icon: Droplets },
  { id: 'effects', label: 'Etki & Trend', icon: LineChart },
];
const side2tr = (s) => (s === 'left' ? 'Sol' : 'Sağ');

export default function TeknikerPage({ isActive = true, audioMuted = false }) {
  const [caseIndex, setCaseIndex] = useState(0);
  const caseData = TEKNIKER_CASES[caseIndex];
  const weight = caseData.patient.weight;
  const lap = /laparoskop/i.test(caseData.patient.operation);

  const [vent, setVent] = useState(() => ({ ...caseData.initialVent, sevo: 0 }));
  const [airway, setAirway] = useState('none');
  const [tube, setTube] = useState('normal');
  const [preox, setPreox] = useState(false);
  const [sensors, setSensors] = useState(EMPTY_SENSORS);
  const [iv, setIv] = useState({ left: false, right: false });
  const [pumps, setPumps] = useState([]);
  const [fluid, setFluid] = useState(newFluid);
  const [surgery, setSurgery] = useState(EMPTY_SURGERY);
  const [nibp, setNibp] = useState(null);
  const [nibpInflating, setNibpInflating] = useState(false);
  const [nibpAuto, setNibpAuto] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('airway');
  const [records, setRecords] = useState([]);
  const [vitalLogs, setVitalLogs] = useState([]);
  const [history, setHistory] = useState([]);
  const [marks, setMarks] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [suction, setSuction] = useState(false);
  const [cmd, setCmd] = useState(null);
  const [flash, setFlash] = useState(false);
  const [armMenu, setArmMenu] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const [flushOn, setFlushOn] = useState(false);
  const [lastGiven, setLastGiven] = useState('');
  const [feedback, setFeedback] = useState('');
  const [intubTries, setIntubTries] = useState(0);

  const [initialSim] = useState(() => initSim(caseData));
  const simRef = useRef(initialSim);
  const [snap, setSnap] = useState(() => snapshot(initialSim));
  const [cePeak, setCePeak] = useState({});
  const cePeakRef = useRef({});
  const laryngo = useRef(0);
  const nibpRef = useRef(null);
  const nibpTimer = useRef(null);
  const nibpLast = useRef(-999);
  const histLast = useRef(-5);
  const vitalLast = useRef(-30);
  const live = useRef({});
  const toastId = useRef(0);

  const hasIv = iv.left || iv.right;
  const secured = isSecured(airway);
  const capno = hasCapno(airway);
  const spo2Blocked = Boolean(nibpInflating && sensors.spo2Side && sensors.spo2Side === sensors.nibpSide);

  useEffect(() => {
    live.current = { vent, airway, tube, preox, sensors, iv, pumps, fluid, surgery, speed, lap, weight, nibpAuto, nibpInflating, hasIv, flushOn, caseData };
  });

  const record = useCallback((text, type = 'info') => {
    const at = fmtTime(simRef.current?.t || 0);
    setRecords((p) => [{ id: `${Date.now()}-${Math.random()}`, at, text, type }, ...p].slice(0, 150));
  }, []);
  const toast = useCallback((text, tone = 'ok') => {
    const id = ++toastId.current;
    setToasts((p) => [...p.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3600);
  }, []);
  const mark = useCallback((label) => setMarks((m) => [...m.slice(-40), { t: simRef.current?.t || 0, label }]), []);
  const say = useCallback((msg, type = 'info') => { setFeedback(msg); record(msg, type); }, [record]);
  const refresh = () => setSnap(snapshot(simRef.current));

  /* ---------------- NIBP ---------------- */
  const startNibp = useCallback(() => {
    const L = live.current;
    if (!L.sensors.nibpSide || L.nibpInflating) return;
    setNibpInflating(true);
    nibpLast.current = simRef.current.t;
    clearTimeout(nibpTimer.current);
    nibpTimer.current = setTimeout(() => {
      const s = snapshot(simRef.current);
      const noise = () => Math.round((Math.random() - 0.5) * 4);
      setNibp({ sbp: Math.round(s.sbp) + noise(), dbp: Math.round(s.dbp) + noise(), map: Math.round(s.map), t: simRef.current.t });
      setNibpInflating(false);
    }, 7000);
  }, []);
  useEffect(() => () => clearTimeout(nibpTimer.current), []);

  /* ---------------- ana döngü ---------------- */
  useEffect(() => {
    if (!isActive || paused) return undefined;
    const id = setInterval(() => {
      const sim = simRef.current; const L = live.current;
      if (!sim) return;
      const sp = L.speed;
      const sv = L.surgery;
      const running = sv.active && !sv.paused && !sv.completed;
      const phase = running ? sv.phaseIdx : -1;
      const bleedRate = running && sv.bleeding ? BLEED_ML_MIN : 0;

      // laringospazm: derin anestezi / gevşeme / balon-maske ile çözülür
      const snapNow = sim._last || {};
      const relaxed = (snapNow.tof?.block ?? 0) > 0.75 || (snapNow.bis ?? 90) < 45;
      laryngo.current = Math.max(0, laryngo.current - sp * (0.008 + (relaxed ? 0.05 : 0) + (L.airway === 'bvm' ? 0.02 : 0)));

      setInputs(sim, {
        ...buildVentInputs(L.vent, L.airway, { preox: L.preox, tube: L.tube }),
        o2Flush: L.flushOn, bleedMlMin: bleedRate, laryngospasm: laryngo.current,
        posFactor: lap && phase >= 1 && phase <= 3 ? 0.85 : 1, vco2Mult: lap && phase >= 1 && phase <= 3 ? 1.25 : 1,
        exposure: running ? 0.85 : 0.5,
      });
      setVolatile(sim, 'sevoflurane', L.airway === 'none' ? 0 : Number(L.vent.sevo) || 0);
      if (phase >= 1) setStimulus(sim, surgicalStimulus(SURGERY_PHASES[phase].id), 3);

      // sıvı
      const fl = L.fluid;
      if (L.hasIv && fl.rate > 0 && fl.bagLeft > 0) {
        const ml = Math.min(fl.bagLeft, (fl.rate / 3600) * sp);
        const meta = FLUID_TYPES.find((f) => f.id === fl.typeId);
        giveFluid(sim, ml, meta.kind === 'colloid' ? 'colloid' : 'crystalloid');
        if (meta.kind === 'dextrose') sim.gluBolus.push({ d: 0.15 * ml, t0: sim.t, rise: 30, tau: 900 });
        setFluid((f) => ({ ...f, bagLeft: Math.max(0, f.bagLeft - ml), given: f.given + ml, rate: f.bagLeft - ml <= 0 ? 0 : f.rate }));
      }

      // pompalar
      if (L.pumps.some((p) => p.running)) {
        const nextPumps = L.pumps.map((p) => {
          if (!p.running) return p;
          const d = INFUSION_DRUGS.find((x) => x.id === p.drugId);
          const mlMin = d.toMgPerMin(p.rate, L.weight) / d.conc;
          const volLeft = Math.max(0, p.volLeft - (mlMin / 60) * sp);
          if (volLeft <= 0) { record(`${d.label} şırıngası bitti — infüzyon durdu!`, 'critical'); return { ...p, volLeft: 0, running: false }; }
          return { ...p, volLeft };
        });
        setPumps(nextPumps);
        live.current.pumps = nextPumps;
      }
      syncInfusions(sim, live.current.pumps, INFUSION_DRUGS, L.weight);
      processPending(sim);

      stepPhysio(sim, sp);
      drainEvents(sim).forEach((ev) => record(ev.text, ev.level || 'warn'));
      const s = snapshot(sim);
      sim._last = s;
      let peakChanged = false;
      Object.entries(s.ce || {}).forEach(([k, v]) => { if (v > (cePeakRef.current[k] || 0)) { cePeakRef.current[k] = v; peakChanged = true; } });
      if (peakChanged) setCePeak({ ...cePeakRef.current });
      setSnap(s);

      if (sim.t - histLast.current >= 5) {
        histLast.current = sim.t;
        setHistory((h) => [...h.slice(-160), { t: sim.t, hr: s.hr, map: s.map, spo2: s.spo2, etco2: s.etco2, bis: s.bis, mac: s.mac, tofPct: (1 - s.tof.block) * 100 }]);
      }
      if (sim.t - vitalLast.current >= 30) {
        vitalLast.current = sim.t;
        setVitalLogs((p) => [{
          at: fmtTime(sim.t), hr: L.sensors.ecg ? Math.round(s.hr) : '--', nibp: nibpRef.current ? `${nibpRef.current.sbp}/${nibpRef.current.dbp}` : '--',
          spo2: L.sensors.spo2Side ? `${Math.round(s.spo2)}%` : '--', etco2: hasCapno(L.airway) ? Math.round(s.etco2) : '--', mac: Number(s.mac).toFixed(2), bis: L.sensors.bis ? Math.round(s.bis) : '--',
        }, ...p].slice(0, 80));
      }
      if (L.nibpAuto && L.sensors.nibpSide && !L.nibpInflating && sim.t - nibpLast.current >= 150) startNibp();

      if (running) {
        setSurgery((prev) => {
          if (!prev.active || prev.paused || prev.completed) return prev;
          let idx = prev.phaseIdx; let sec = prev.phaseSec + sp; let { remark, bleeding, completed } = prev;
          if (sec >= (PHASE_DURATIONS[idx] || 30)) {
            if (idx < SURGERY_PHASES.length - 1) {
              idx += 1; sec = 0;
              const ph = SURGERY_PHASES[idx];
              record(`Cerrahi aşama: ${ph.label}`, 'surgeon');
              if (ph.id === 'incision') { setStimulus(sim, 'incision', 25); remark = 'İnsizyona başlıyoruz.'; }
              else if (ph.id === 'exploration') { bleeding = true; remark = 'Burası çok kanıyor, tansiyonu kontrol edin!'; record('Cerrahi alanda aktif kanama başladı!', 'critical'); }
              else if (ph.id === 'hemostasis') { bleeding = false; remark = 'Kanamayı kontrol altına alıyoruz (hemostaz).'; }
              else if (ph.id === 'closure') { remark = 'Cildi kapatıyoruz, uyanmaya hazırlanabilirsiniz.'; }
            } else {
              completed = true; bleeding = false;
              remark = 'Ameliyat bitti — hastayı uyandırabilirsiniz!';
              record('Cerrahi kapatma tamamlandı; ameliyat sona erdi.', 'surgeon');
            }
          } else if (s.tof.block < 0.55 && (idx === 1 || idx === 2) && !lap) remark = 'Hasta ıkınıyor, gevşetici lazım!';
          else if (s.tof.block < 0.4 && lap && idx >= 1 && idx <= 3) remark = 'Karın gevşek değil, pnömoperiton zor — gevşetici verin!';
          else if (s.bis > 60 && idx >= 1) remark = 'Hasta hareket ediyor / BIS yüksek — anesteziyi derinleştirin!';
          else if (bleeding && s.map < 60) remark = 'Burası çok kanıyor, tansiyonu kontrol edin!';
          return { ...prev, phaseIdx: idx, phaseSec: sec, bleeding, completed, remark, bleedMl: prev.bleedMl + (bleedRate / 60) * sp };
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isActive, paused, record, startNibp, lap]);

  useEffect(() => { nibpRef.current = nibp; });

  /* ---------------- ses ---------------- */
  const audioLive = useRef({});
  useEffect(() => { audioLive.current = { hr: snap.hr, spo2: snap.spo2 }; });
  useEffect(() => {
    if (!soundOn || audioMuted || !isActive || paused || (!sensors.ecg && !sensors.spo2Side)) return undefined;
    let t; let stop = false;
    const tick = () => { if (stop) return; playPulseBeep(audioLive.current.spo2); t = setTimeout(tick, 60000 / Math.max(30, Math.min(200, audioLive.current.hr || 75))); };
    tick();
    return () => { stop = true; clearTimeout(t); };
  }, [soundOn, audioMuted, isActive, paused, sensors.ecg, sensors.spo2Side]);

  /* ---------------- alarmlar ---------------- */
  const alarms = useMemo(() => {
    const a = []; const add = (id, level, text) => a.push({ id, level, text });
    if (snap.arrest) add('arrest', 'crit', 'KARDİYAK ARREST');
    if (sensors.spo2Side && !spo2Blocked) { if (snap.spo2 < 88) add('spo2', 'crit', `SpO₂ ${Math.round(snap.spo2)}%`); else if (snap.spo2 < 93) add('spo2w', 'warn', `SpO₂ ${Math.round(snap.spo2)}%`); }
    if (nibp && nibp.map < 55) add('map', 'crit', `OAB ${nibp.map}`); else if (nibp && nibp.map < 65) add('mapw', 'warn', `OAB ${nibp.map}`);
    if (sensors.ecg && (snap.hr < 40 || snap.hr > 130)) add('hr', 'crit', `HR ${Math.round(snap.hr)}`);
    if (snap.rr < 2 && snap.sedation > 0.5 && !snap.arrest) add('apnea', 'crit', airway === 'none' || airway === 'mask' ? 'APNE — havayolu/ventilasyon sağlayın' : 'APNE — ventilasyon yok');
    if (capno && snap.etco2 > 55) add('co2', 'warn', `EtCO₂ ${Math.round(snap.etco2)} yüksek`);
    if (snap.ppeak > 35) add('pp', 'warn', `Ppeak ${Math.round(snap.ppeak)}`);
    if (snap.mac > 1.8) add('mac', 'warn', `MAC ${snap.mac.toFixed(2)} çok derin`);
    if (sensors.bis && surgery.active && surgery.phaseIdx >= 1 && snap.bis > 60) add('bis', 'warn', `BIS ${Math.round(snap.bis)} — farkındalık riski`);
    if (tube === 'esophageal' && airway === 'ett') add('tube', 'crit', 'EtCO₂ yok — özofageal tüp?');
    return a;
  }, [snap, sensors, nibp, airway, capno, tube, surgery, spo2Blocked]);

  useEffect(() => {
    if (!soundOn || audioMuted || !isActive || paused) return undefined;
    const id = setInterval(() => { if (alarms.some((x) => x.level === 'crit')) playAlarmTone('critical'); else if (alarms.length) playAlarmTone('warn'); }, 3500);
    return () => clearInterval(id);
  }, [soundOn, audioMuted, isActive, paused, alarms]);

  /* ---------------- vaka yükle ---------------- */
  const loadCase = useCallback((idx) => {
    const c = TEKNIKER_CASES[idx];
    setCaseIndex(idx); setVent({ ...c.initialVent, sevo: 0 }); setAirway('none'); setTube('normal'); setPreox(false);
    setSensors(EMPTY_SENSORS); setIv({ left: false, right: false }); setPumps([]); setFluid(newFluid()); setSurgery(EMPTY_SURGERY);
    setNibp(null); setNibpInflating(false); setPaused(false); setModal(null); setHistory([]); setMarks([]); setVitalLogs([]);
    setCmd(null); setFeedback(''); setFlushOn(false); setIntubTries(0); setArmMenu(null); setLastGiven('');
    cePeakRef.current = {}; setCePeak({}); laryngo.current = 0; nibpLast.current = -999; histLast.current = -5; vitalLast.current = -30;
    simRef.current = initSim(c);
    setSnap(snapshot(simRef.current));
    setRecords([{ id: 'init', at: '00:00', text: `Vaka başlatıldı: ${c.title}. Önce hastayı monitörize edin.`, type: 'info' }]);
  }, []);
  useEffect(() => { setRecords([{ id: 'init', at: '00:00', text: `Vaka başlatıldı: ${caseData.title}. Önce hastayı monitörize edin.`, type: 'info' }]); }, []); // eslint-disable-line

  /* ---------------- etkileşimler ---------------- */
  const toggleSensor = (key, label, side) => {
    setSensors((p) => {
      const cur = p[key];
      const next = side ? (cur === side ? null : side) : !cur;
      if (key === 'nibpSide' && !next) setNibpInflating(false);
      record(next ? `${label} bağlandı${side ? ` (${side2tr(side)} kol)` : ''}.` : `${label} çıkarıldı.`, 'info');
      return { ...p, [key]: next };
    });
  };
  const toggleIv = (side) => {
    setIv((p) => {
      const next = !p[side];
      record(next ? `Periferik IV yol açıldı (${side2tr(side)} önkol, 20G).` : `${side2tr(side)} önkol IV yolu çıkarıldı.`, next ? 'info' : 'warn');
      if (next) toast(`${side2tr(side)} kola IV yol açıldı`);
      return { ...p, [side]: next };
    });
  };
  const onHot = (kind, side) => {
    if (kind === 'ecg') toggleSensor('ecg', 'EKG elektrotları');
    else if (kind === 'bis') toggleSensor('bis', 'BIS sensörü');
    else if (kind === 'eyes') setModal('pupil');
    else if (kind === 'airway') setTab('airway');
    else if (kind === 'arm') setArmMenu((m) => (m === side ? null : side));
  };

  const giveBolus = (drug, dose, unit) => {
    const sim = simRef.current;
    if (!hasIv) { toast('Önce damar yolu açın', 'warn'); return; }
    const r = applyBolus(sim, drug, dose, unit);
    if (!r.ok) { toast(r.reason || 'Doz uygulanamadı', 'warn'); return; }
    playDrugBolusSound();
    setFlash(true); setTimeout(() => setFlash(false), 1300);
    const text = `${drug.name.split(' (')[0]} ${dose} ${unit}`;
    setLastGiven(`${text} · ${fmtTime(sim.t)}`);
    toast(`IV bolus: ${text}`);
    record(`Bolus IV: ${drug.name} ${dose} ${unit}`, 'drug');
    mark(drug.name.split(' (')[0]);
    r.issues?.forEach((i) => { toast(i.text, 'warn'); record(`${i.level === 'contra' ? 'KONTRENDİKE' : 'Uyarı'}: ${i.text}`, 'critical'); });
    refresh();
  };
  const fluidBolus = (ml) => {
    const sim = simRef.current;
    const meta = FLUID_TYPES.find((f) => f.id === fluid.typeId);
    giveFluid(sim, ml, meta.kind === 'colloid' ? 'colloid' : 'crystalloid');
    setFluid((f) => ({ ...f, bagLeft: Math.max(0, f.bagLeft - ml), given: f.given + ml }));
    playFluidStartSound(); toast(`${ml} mL ${meta.label} hızlı bolus`); record(`${ml} mL ${meta.label} hızlı bolus.`, 'drug');
  };

  const updateVent = (fn) => {
    setVent((prev) => {
      const next = typeof fn === 'function' ? fn(prev) : fn;
      if (next.sevo !== prev.sevo) { record(`Sevofluran vaporizatör: %${Number(next.sevo).toFixed(1)}`, 'info'); mark(`Sevo ${Number(next.sevo).toFixed(1)}%`); }
      return next;
    });
  };

  const doPreox = () => {
    if (secured) { toast('Havayolu zaten güvenli', 'warn'); return; }
    setAirway('mask'); setPreox(true); updateVent((v) => ({ ...v, fio2: 100 }));
    say('Preoksijenasyon: yüz maskesi ile %100 O₂ başlatıldı (3-5 dk önerilir).');
  };
  const doBvm = () => {
    if (secured) return;
    setAirway('bvm'); setPreox(false); laryngo.current = Math.max(0, laryngo.current - 0.15);
    say('Maske-balon ventilasyonu başlatıldı (10/dk, çene itme).');
  };
  const doMaskOnly = () => { setAirway('mask'); say('Yüz maskesi, spontan solunum.'); };
  const doLma = () => {
    const sim = simRef.current;
    if (snap.bis > 65 && snap.sedation < 0.45) {
      setStimulus(sim, 'laryngoscopy', 15); laryngo.current = 0.25;
      say('Hasta yüzeyel anestezide! LMA yerleştirirken öksürük/laringospazm.', 'warn'); refresh(); return;
    }
    setPreox(false); setAirway('lma'); setTube('normal'); say('LMA yerleştirildi, ventilasyon sağlandı.');
  };
  const doIntubate = () => {
    const sim = simRef.current;
    const awake = snap.bis > 60 && snap.sedation < 0.5;
    const noNmb = (snap.tof?.block ?? 0) < 0.55;
    if (awake || noNmb) {
      setStimulus(sim, 'laryngoscopy', 20); laryngo.current = Math.max(laryngo.current, 0.4); refresh();
      say(awake ? 'Hasta uyanıkken laringoskopi! Öksürme, taşikardi/hipertansiyon ve laringospazm.' : 'Kas gevşetici yetersiz (TOF yüksek): ıkınma ve laringospazm gelişti.', 'critical');
      return;
    }
    const tries = intubTries + 1; setIntubTries(tries);
    const difficult = /III|IV/.test(caseData.anamnesis.airwayExam || '') || weight > 100;
    if (difficult && tries === 1) {
      setStimulus(sim, 'laryngoscopy', 12); refresh();
      say('Cormack-Lehane III: glottis görülemedi. BURP uygulayıp yeniden deneyin (SpO₂\'yı izleyin!).', 'warn');
      return;
    }
    const esoph = Math.random() < 0.06; const mainstem = !esoph && Math.random() < 0.15;
    setStimulus(sim, 'laryngoscopy', 10);
    setPreox(false); setAirway('ett'); setTube(esoph ? 'esophageal' : mainstem ? 'right_mainstem' : 'normal'); laryngo.current = 0; setIntubTries(0);
    record('Endotrakeal entübasyon uygulandı.', 'info');
    setFeedback(esoph ? 'ETT yerleşti — ancak kapnografi dalga göstermiyor olabilir. Doğrulayın!' : mainstem ? 'ETT yerleşti; tüp derinde olabilir — steteskopla iki akciğeri dinleyin.' : 'ETT yerleşti; kapnografi ve ventilasyon aktif.');
  };
  const fixTube = () => { setTube('normal'); say('Tüp yeniden konumlandırıldı: bilateral eşit havalanma, kapnografi dalgası var.'); };
  const doExtubate = () => {
    const sim = simRef.current;
    const checks = extubationChecks(snap);
    const ok = checks.every((c) => c.ok);
    setAirway('mask'); setPreox(false); updateVent((v) => ({ ...v, mode: 'SPONT', sevo: 0 }));
    if (!ok) {
      laryngo.current = 0.5; setStimulus(sim, 'extubation', 20); refresh();
      say(`Erken ekstübasyon! Eksik: ${checks.filter((c) => !c.ok).map((c) => c.label).join(', ')} → laringospazm/hipoventilasyon. Balon-maske ile destekleyin, gerekirse gevşetici/derinleştirin.`, 'critical');
      return;
    }
    laryngo.current = 0; say('Ekstübasyon kriterleri tam: hasta sorunsuz ekstübe edildi. Yüz maskesi ile O₂ verilmeli.', 'drug');
  };
  const doSuction = () => {
    setSuction(true); playSuctionSound(); say('Orofarengeal aspirasyon yapıldı.'); setTimeout(() => setSuction(false), 2400);
    if (laryngo.current > 0 && snap.bis < 45) laryngo.current *= 0.7;
  };
  const cmdEye = () => {
    const awake = snap.bis >= 70 || (snap.mac < 0.35 && snap.sedation < 0.35);
    if (awake) { setCmd('eyes'); setTimeout(() => setCmd(null), 4000); say('Komutla göz açma (+).'); }
    else setFeedback(`"Gözlerini aç" komutuna yanıt yok (BIS ${Math.round(snap.bis)}, MAC ${snap.mac.toFixed(2)}).`);
  };
  const cmdHand = () => {
    const awake = snap.bis >= 68 || (snap.mac < 0.35 && snap.sedation < 0.4);
    if (!awake) { setFeedback('Hasta anestezi altında, el sıkamıyor.'); return; }
    if ((snap.tof?.block ?? 0) >= 0.35) { setFeedback(`Rezidüel blok! El sıkamıyor (TOF ${Math.round((1 - snap.tof.block) * 100)}%).`); return; }
    setCmd('hand'); setTimeout(() => setCmd(null), 4000); say('Komutla el sıkma (+) — güçlü.');
  };
  const doRecruit = () => { startRecruitment(simRef.current, 30); record('Akciğer açma manevrası (30 sn).', 'info'); toast('Recruitment başladı'); };
  const toggleFlush = () => setFlushOn((f) => { record(!f ? 'O₂ flush açıldı.' : 'O₂ flush kapatıldı.', 'info'); return !f; });

  /* ---------------- cerrahi ---------------- */
  const callSurgery = () => {
    const ready = snap.bis < 62 || snap.mac >= 0.6 || snap.sedation > 0.5;
    const monitored = sensors.ecg && sensors.spo2Side && sensors.nibpSide;
    let remark = '';
    if (!secured) remark = 'Havayolu güvenli değil (ETT/LMA yok); bu şartlarda başlamayız.';
    else if (!monitored) remark = 'Standart monitörizasyon eksik (EKG + SpO₂ + NIBP).';
    else if (!hasIv) remark = 'Damar yolu yok, başlamayız.';
    else if (!ready) { setStimulus(simRef.current, 'incision', 10); remark = 'Hasta henüz uyanık! İndüksiyonu derinleştirin (BIS < 60).'; }
    if (remark) { setSurgery((p) => ({ ...p, remark })); record(`Cerrahi başlanamadı: ${remark}`, 'warn'); return; }
    setSurgery({ ...EMPTY_SURGERY, active: true, phaseIdx: 0, remark: 'Steril örtü serildi, hazırlık yapılıyor.' });
    record('Cerrahi ekip çağrıldı. Steril örtü serildi (Hazırlık).', 'surgeon'); mark('Cerrahi');
  };
  const pauseSurgery = () => setSurgery((p) => {
    const np = !p.paused; record(np ? 'Cerrahi geçici durduruldu (mola).' : 'Cerrahiye devam edildi.', 'surgeon');
    return { ...p, paused: np, remark: np ? 'Tamam, durduk — siz stabilize edin.' : 'Tamam, devam ediyoruz.' };
  });

  /* ---------------- türetilmiş ---------------- */
  const pupil = computePupilState(snap);
  const awakeNow = snap.bis >= 72 && !snap.arrest;
  const signs = {
    cough: snap.stimResp > 0.4 && snap.bis > 50 && airway === 'ett',
    movement: (snap.stimResp > 0.45 && snap.tof.block < 0.6) || cmd === 'hand',
    sweat: snap.S > 1.5 || snap.mh > 0.3, flush: snap.mh > 0.3, nibpInflating, spo2Blocked,
  };
  const ventPreview = useMemo(() => (simRef.current ? previewVentilation(simRef.current, buildVentInputs(vent, airway, { preox, tube })) : null), [vent, airway, preox, tube, snap]); // eslint-disable-line
  const canVentilate = secured || airway === 'bvm';
  const steps = [
    { id: 'mon', label: 'Monitörize et (EKG, SpO₂, NIBP)', ok: sensors.ecg && sensors.spo2Side && sensors.nibpSide },
    { id: 'iv', label: 'Damar yolu aç', ok: hasIv },
    { id: 'preox', label: 'Preoksijenasyon (%100 O₂)', ok: preox || secured || airway === 'bvm' },
    { id: 'ind', label: 'İndüksiyon (propofol + opioid)', ok: snap.bis < 60 },
    { id: 'nmb', label: 'Kas gevşetici (TOF blok)', ok: snap.tof.block > 0.8 || surgery.active },
    { id: 'bvm', label: 'Ventile et → ETT/LMA ile havayolunu güvenceye al', ok: secured },
    { id: 'mnt', label: 'Ventilatör + sevofluran ile idame', ok: secured && snap.mac > 0.5 },
    { id: 'srg', label: 'Cerrahiyi başlat / bitir', ok: surgery.completed },
    { id: 'rev', label: 'Gevşetici antagonizasyonu (sugammadeks/neostigmin)', ok: surgery.completed && snap.tof.block < 0.25 },
    { id: 'ext', label: 'Uyandır ve ekstübe et', ok: surgery.completed && airway === 'mask' },
  ];
  const nextStep = steps.find((s) => !s.ok)?.id;
  const summaryStats = useMemo(() => ({
    durationText: fmtTime(snap.t), surgeryPhaseLabel: surgery.active ? (surgery.completed ? 'Tamamlandı' : SURGERY_PHASES[surgery.phaseIdx]?.label) : 'Başlanmadı',
    totalFluidMl: Math.round(fluid.given), bloodLossMl: Math.round(surgery.bleedMl),
    checks: [
      { label: 'Temel Monitörizasyon (EKG + SpO₂ + NIBP)', ok: Boolean(sensors.ecg && sensors.spo2Side && sensors.nibpSide) },
      { label: 'Periferik IV Damar Yolu', ok: hasIv }, { label: 'Havayolu Güvencesi (ETT / LMA)', ok: secured },
      { label: 'Cerrahi Ekip Başlangıcı', ok: surgery.active }, { label: 'Hemodinamik Stabilite (OAB ≥ 65 mmHg)', ok: snap.map >= 65 },
    ],
  }), [snap.t, snap.map, surgery, fluid.given, sensors, hasIv, secured]);

  const tkClass = `tk-shell ${alarms.some((a) => a.level === 'crit') ? 'is-crit' : ''}`;
  const allergic = !/yok/i.test(caseData.patient.allergy);

  return (
    <div className={tkClass}>
      <div className="tk-aurora" aria-hidden />
      <header className="tk-top">
        <div className="tk-brand"><span className="tk-logo"><Sparkles size={16} /></span><div><b>Tekniker</b><small>Anestezi Teknikeri Simülasyonu</small></div></div>
        <div className="tk-cases">
          {TEKNIKER_CASES.map((c, i) => (
            <button key={c.id} type="button" className={`tk-case ${i === caseIndex ? 'on' : ''}`} onClick={() => loadCase(i)} title={c.title}>
              <span>Vaka {i + 1}</span><em>{c.badge}</em>
            </button>
          ))}
        </div>
        <div className="tk-controls">
          <span className="tk-clock"><Clock size={14} /> {fmtTime(snap.t)}</span>
          {[1, 2, 4].map((x) => <button key={x} type="button" className={`tk-chip ${speed === x ? 'on' : ''}`} onClick={() => setSpeed(x)}>{x}×</button>)}
          <button type="button" className="tk-icon-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Devam' : 'Duraklat'}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
          <button type="button" className="tk-icon-btn" onClick={() => loadCase(caseIndex)} aria-label="Vakayı sıfırla"><RotateCcw size={16} /></button>
        </div>
      </header>

      <main className="tk-main">
        <section className="tk-left">
          <div className="tk-card tk-stage">
            <div className="tk-stage-head">
              <div>
                <h2>{caseData.patient.sex} · {caseData.patient.age} · {weight} kg <span className="tk-asa">{caseData.patient.asa}</span></h2>
                <p>{caseData.patient.operation}</p>
              </div>
              <div className="tk-stage-tags">
                {allergic && <span className="tk-tag danger"><AlertTriangle size={12} /> Alerji: {caseData.patient.allergy}</span>}
                <span className="tk-tag">Airway: {AIRWAYS[airway].short}</span>
                {paused && <span className="tk-tag warn">DURAKLATILDI</span>}
              </div>
            </div>

            <div className="tk-canvas">
              <PatientStage
                visual={caseData.visualProfile} female={/kad/i.test(caseData.patient.sex)} snap={snap} sensors={sensors} iv={iv} airway={airway} tube={tube}
                eyesOpen={awakeNow || cmd === 'eyes'} pupilMm={pupil.baseMm} signs={signs} preox={preox} flash={flash} suction={suction}
                surgery={{ phaseIdx: surgery.active ? surgery.phaseIdx : -1, lap, prepped: surgery.active && surgery.phaseIdx >= 1 }} onHot={onHot}
              />
              {armMenu && (
                <div className={`tk-armmenu ${armMenu}`}>
                  <header><b>{side2tr(armMenu)} kol</b><button type="button" onClick={() => setArmMenu(null)} aria-label="Kapat"><X size={14} /></button></header>
                  <button type="button" className={sensors.nibpSide === armMenu ? 'on' : ''} onClick={() => toggleSensor('nibpSide', 'NIBP manşonu', armMenu)}>NIBP manşonu</button>
                  <button type="button" className={sensors.spo2Side === armMenu ? 'on' : ''} onClick={() => toggleSensor('spo2Side', 'SpO₂ probu', armMenu)}>SpO₂ probu</button>
                  <button type="button" className={sensors.tofSide === armMenu ? 'on' : ''} onClick={() => toggleSensor('tofSide', 'TOF elektrotları', armMenu)}>TOF elektrotu</button>
                  <button type="button" className={iv[armMenu] ? 'on' : ''} onClick={() => toggleIv(armMenu)}>{iv[armMenu] ? 'IV yolu çıkar' : 'IV yol aç (20G)'}</button>
                </div>
              )}
              {/* Dolaşan bilgi kartları */}
              <div className="tk-float machine" onClick={() => setTab('machine')} role="button" tabIndex={0}>
                <span className="lbl"><Cpu size={12} /> Anestezi Cihazı</span>
                <b>{canVentilate ? `${vent.mode} · Vt ${Math.round(snap.vt)} · SS ${Math.round(snap.rr)}` : 'Devre bağlı değil'}</b>
                <small>Sevo {Number(vent.sevo).toFixed(1)}% · MAC {snap.mac.toFixed(2)} · FGF {vent.fgf}</small>
              </div>
              <div className="tk-float pumps" onClick={() => setTab('pumps')} role="button" tabIndex={0}>
                <span className="lbl"><Syringe size={12} /> Pompalar</span>
                {pumps.length === 0 ? <small>Pompa yok</small> : pumps.map((p) => {
                  const d = INFUSION_DRUGS.find((x) => x.id === p.drugId);
                  return <div key={p.id} className={`row ${p.running ? 'run' : ''}`}><i style={{ background: d.color }} />{d.label}<em>{p.running ? `${p.rate} ${d.unit}` : 'durdu'}</em></div>;
                })}
                {fluid.rate > 0 && <div className="row run"><i style={{ background: '#7dd3fc' }} />Sıvı<em>{fluid.rate} mL/sa</em></div>}
              </div>
              {surgery.remark && <div className={`tk-bubble ${surgery.bleeding ? 'bleed' : ''}`}><b>Cerrah</b>{surgery.remark}</div>}
              <div className="tk-toasts">{toasts.map((t) => <div key={t.id} className={`tk-toast ${t.tone}`}>{t.text}</div>)}</div>
              {snap.arrest && <div className="tk-arrest"><Siren size={18} /> KARDİYAK ARREST — KPR / defibrilasyon, adrenalin, nedeni düzeltin</div>}
            </div>
            {feedback && <div className="tk-feedback"><Activity size={14} /> {feedback}</div>}

            <div className="tk-toolbar">
              <button type="button" onClick={() => setModal('anamnesis')}><ClipboardList size={15} />Anamnez</button>
              <button type="button" onClick={() => setModal('steth')}><Stethoscope size={15} />Steteskop</button>
              <button type="button" onClick={() => setModal('pupil')}><Eye size={15} />Pupilla</button>
              <button type="button" onClick={doSuction}><Droplets size={15} />Aspiratör</button>
              <button type="button" onClick={cmdEye}><Eye size={15} />Göz aç</button>
              <button type="button" onClick={cmdHand}><Hand size={15} />El sık</button>
              <button type="button" onClick={() => setModal('record')}><BookOpen size={15} />Anestezi kaydı</button>
            </div>
          </div>

          <div className="tk-card tk-surgery">
            <div className="tk-surg-head">
              <b>Cerrahi Ekip</b>
              <div className="tk-phases">
                {SURGERY_PHASES.map((ph, i) => {
                  const done = surgery.completed || i < surgery.phaseIdx; const cur = surgery.active && !surgery.completed && i === surgery.phaseIdx;
                  return <span key={ph.id} className={`tk-phase ${done ? 'done' : ''} ${cur ? 'cur' : ''}`}>{ph.label}</span>;
                })}
              </div>
              <div className="tk-surg-btns">
                {!surgery.active && <button type="button" className="tk-btn primary" onClick={callSurgery}>Cerrahi ekibi çağır</button>}
                {surgery.active && !surgery.completed && <button type="button" className="tk-btn ghost" onClick={pauseSurgery}>{surgery.paused ? 'Devam ettir' : 'Molaya al'}</button>}
                {surgery.completed && <span className="tk-tag ok"><CheckCircle2 size={12} /> Ameliyat bitti — uyandırma</span>}
              </div>
            </div>
            {surgery.active && <div className="tk-surg-stats">Kan kaybı: <b>{Math.round(surgery.bleedMl)} mL</b> · Verilen sıvı: <b>{Math.round(fluid.given)} mL</b></div>}
          </div>

          <div className="tk-card tk-guide">
            <b><Sparkles size={14} /> Tekniker rehberi</b>
            <ol>{steps.map((s) => <li key={s.id} className={`${s.ok ? 'ok' : ''} ${s.id === nextStep ? 'next' : ''}`}>{s.ok ? <CheckCircle2 size={14} /> : <span className="dot" />}{s.label}</li>)}</ol>
          </div>
        </section>

        <aside className="tk-right">
          <LiveMonitor snap={snap} sensors={sensors} capno={capno} nibp={nibp} nibpInflating={nibpInflating} spo2Blocked={spo2Blocked}
            nibpAuto={nibpAuto} onToggleAuto={() => setNibpAuto((a) => !a)} onNibp={startNibp} soundOn={soundOn} onToggleSound={() => setSoundOn((s) => !s)} alarms={alarms} />
          <div className="tk-card tk-dock">
            <nav className="tk-tabs" role="tablist">
              {TABS.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><Icon size={14} /><span>{label}</span></button>)}
            </nav>
            <div className="tk-dock-body">
              {tab === 'airway' && (
                <AirwayTab airway={airway} tube={tube} secured={secured} snap={snap} preox={preox} onPreox={doPreox} onBvm={doBvm} onMask={doMaskOnly}
                  onLma={doLma} onIntubate={doIntubate} onFix={fixTube} onExtubate={doExtubate} onSuction={doSuction} onSteth={() => setModal('steth')} tries={intubTries} />
              )}
              {tab === 'machine' && <MachinePanel vent={vent} setVent={updateVent} airway={airway} snap={snap} flushOn={flushOn} onFlush={toggleFlush} onRecruit={doRecruit} sevoOn canVentilate={canVentilate} />}
              {tab === 'drugs' && <BolusPanel weight={weight} hasIv={hasIv} onGive={giveBolus} lastGiven={lastGiven} />}
              {tab === 'pumps' && <PumpsPanel pumps={pumps} setPumps={setPumps} fluid={fluid} setFluid={setFluid} onFluidBolus={fluidBolus} hasIv={hasIv} />}
              {tab === 'effects' && <EffectsPanel snap={snap} history={history} marks={marks} cePeak={cePeak} />}
            </div>
          </div>
          {ventPreview && tab === 'machine' && <div className="tk-preview">Ayar önizlemesi → Ppeak {Math.round(ventPreview.ppeak ?? 0)} · Pplat {Math.round(ventPreview.pplat ?? 0)} cmH₂O</div>}
        </aside>
      </main>

      {modal === 'anamnesis' && <AnamnesisModal caseData={caseData} snap={snap} onClose={() => setModal(null)} />}
      {modal === 'pupil' && <PupilModal snap={snap} onClose={() => setModal(null)} />}
      {modal === 'steth' && <StethoscopeModal snap={snap} airway={airway === 'ett' ? 'ETT' : airway === 'lma' ? 'LMA' : 'none'} tubePlacement={tube} onFixTube={fixTube} onClose={() => setModal(null)} />}
      {modal === 'record' && <AnesthesiaRecordModal caseData={caseData} records={records} vitalLogs={vitalLogs} summaryStats={summaryStats} onAddNote={(t) => record(`Not: ${t}`, 'info')} onClose={() => setModal(null)} />}
    </div>
  );
}

function Act({ icon: Icon, title, desc, onClick, disabled, tone }) {
  return (
    <button type="button" className={`tk-act ${tone || ''}`} onClick={onClick} disabled={disabled}><Icon size={18} /><span><b>{title}</b><small>{desc}</small></span></button>
  );
}

function AirwayTab({ airway, tube, secured, snap, preox, onPreox, onBvm, onMask, onLma, onIntubate, onFix, onExtubate, onSuction, onSteth, tries }) {
  const checks = extubationChecks(snap);
  return (
    <div className="tk-airway">
      <div className="tk-airway-status">
        <div><span className="tk-sub">Mevcut havayolu</span><b>{AIRWAYS[airway].label}</b></div>
        {airway === 'ett' && <span className={`tk-tag ${tube === 'normal' ? 'ok' : 'danger'}`}>{tube === 'normal' ? 'Tüp pozisyonu normal' : tube === 'esophageal' ? 'Özofageal yerleşim?' : 'Sağ ana bronş?'}</span>}
        {tries > 0 && !secured && <span className="tk-tag warn">Başarısız deneme: {tries}</span>}
      </div>
      <div className="tk-act-grid">
        <Act icon={Wind} title="Preoksijenasyon" desc="Maske ile %100 O₂ (indüksiyondan önce)" onClick={onPreox} disabled={secured || preox} />
        <Act icon={Wind} title="Balon-maske ventilasyonu" desc="Apne hastada oksijenasyon, sevo taşır" onClick={onBvm} disabled={secured || airway === 'bvm'} />
        <Act icon={Wind} title="Laringeal maske (LMA)" desc="Supraglottik havayolu, ventilatöre bağlanır" onClick={onLma} disabled={secured} />
        <Act icon={Wrench} title="Endotrakeal entübasyon" desc="Uyut + gevşet (TOF blok > %55) sonra laringoskopi" onClick={onIntubate} disabled={secured} tone="accent" />
        {airway === 'ett' && tube !== 'normal' && <Act icon={Wrench} title="Tüpü düzelt / yeniden entübe" desc="Pozisyonu düzeltir" onClick={onFix} tone="warn" />}
        <Act icon={Stethoscope} title="Oskültasyon" desc="İki akciğeri ve mideyi dinle" onClick={onSteth} />
        <Act icon={Droplets} title="Aspirasyon" desc="Sekresyon / gastrik içerik" onClick={onSuction} />
        <Act icon={Wind} title="Maske (spontan)" desc="Yüz maskesi, spontan solunum" onClick={onMask} disabled={secured || airway === 'mask'} />
      </div>
      <div className="tk-extub">
        <div className="tk-extub-h"><b>Ekstübasyon kriterleri</b><button type="button" className="tk-btn danger" onClick={onExtubate} disabled={!secured}>Ekstübe et</button></div>
        <div className="tk-checks">{checks.map((c) => <span key={c.label} className={`tk-check ${c.ok ? 'ok' : ''}`}>{c.ok ? <CheckCircle2 size={12} /> : <X size={12} />}{c.label}</span>)}</div>
        <p className="tk-note">Kriterler sağlanmadan ekstübe etmek laringospazm ve hipoventilasyona yol açar. Gevşetici için sugammadeks (2 mg/kg) veya neostigmin + atropin verin; sevofluranı kapatıp FGF'yi artırın.</p>
      </div>
    </div>
  );
}
