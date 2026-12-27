import { useEffect, useRef, useState } from 'react';
import { HeartPulse, Activity, Waves, Thermometer, Volume2, VolumeX, Zap, BellRing, BellOff, Gauge, Wind } from 'lucide-react';
import { pulseBeep, startAlarm, nibpCycle } from '../../monitorSound.js';
import { useSettings } from '../../settings.js';

// Her render'ın en güncel değerini ref'te tutar (animasyon/zamanlayıcı döngüleri için).
const useLatest = (value) => {
  const ref = useRef(value);
  useEffect(() => { ref.current = value; });
  return ref;
};
const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const shapes = {
  ecg: (t, { rhythm = 'sinus' } = {}) => {
    if (rhythm === 'asystole') return 0.015 * Math.sin(t * Math.PI * 6);
    if (rhythm === 'vf') return 0.5 * Math.sin(t * 13.1) + 0.34 * Math.sin(t * 21.7 + 1.3) + 0.22 * Math.sin(t * 7.3 + 0.4);
    if (rhythm === 'vt') return 0.72 * Math.sin(t * Math.PI * 2) + 0.16 * Math.sin(t * Math.PI * 4);
    if (t < 0.1) return 0;
    if (t < 0.2) return 0.1 * Math.sin(((t - 0.1) / 0.1) * Math.PI);
    if (t < 0.27) return 0;
    if (t < 0.29) return -0.12;
    if (t < 0.32) return -0.12 + ((t - 0.29) / 0.03) * 1.12;
    if (t < 0.35) return 1 - ((t - 0.32) / 0.03) * 1.3;
    if (t < 0.38) return -0.3 + ((t - 0.35) / 0.03) * 0.3;
    if (t < 0.52) return 0;
    if (t < 0.7) return 0.22 * Math.sin(((t - 0.52) / 0.18) * Math.PI);
    return 0;
  },
  pleth: (t) => {
    if (t < 0.18) return Math.sin((t / 0.18) * (Math.PI / 2));
    const d = (t - 0.18) / 0.82;
    return Math.pow(1 - d, 1.7) * 0.92 + (t > 0.42 && t < 0.56 ? 0.1 * Math.sin(((t - 0.42) / 0.14) * Math.PI) : 0);
  },
  capno: (t, { obstructive = false } = {}) => {
    if (t < 0.06) return 0;
    if (obstructive) {
      if (t < 0.42) return Math.pow((t - 0.06) / 0.36, 0.72) * 0.82;
      if (t < 0.68) return 0.82 + ((t - 0.42) / 0.26) * 0.18;
      if (t < 0.82) return 1 - ((t - 0.68) / 0.14) * 0.72;
      return 0.28 * (1 - (t - 0.82) / 0.18);
    }
    if (t < 0.16) return ((t - 0.06) / 0.1);
    if (t < 0.66) return 0.88 + ((t - 0.16) / 0.5) * 0.12;
    if (t < 0.73) return 1 - ((t - 0.66) / 0.07);
    return 0;
  }
};

function Trace({ kind, color, active, freq, signal, perfusion, obstruction = false, rhythm = 'sinus' }) {
  const ref = useRef(null);
  const latest = useLatest({ freq, signal, perfusion, obstruction, rhythm });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let raf, last = null, x = 0, phase = 0, prevY = null;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(10, r.width * dpr); canvas.height = Math.max(10, r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); x = 0; prevY = null;
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (last === null) last = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!active) { ctx.clearRect(0, 0, w, h); return; }
      const speed = 95;
      const nx = x + speed * dt;
      const live = latest.current;
      phase = (phase + dt * (live.freq / 60)) % 1;
      const pad = 8;
      const shapeValue = shapes[kind](phase, { obstructive: live.obstruction, rhythm: live.rhythm });
      const amplitude = kind === 'pleth'
        ? Math.max(0.12, Math.min(1, Number(live.signal || 98) / 100) * Math.max(0.18, Math.min(1, Number(live.perfusion || 100) / 100)))
        : kind === 'capno' ? Math.max(0.18, Math.min(1, Number(live.signal || 36) / 40)) : 1;
      const val = shapeValue * amplitude;
      const lo = kind === 'ecg' ? -0.35 : 0;
      const ny = h - pad - ((val - lo) / (1 - lo)) * (h - pad * 2);
      ctx.clearRect(Math.min(nx, w), 0, 22, h);
      ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 7;
      ctx.beginPath();
      if (prevY === null || nx >= w) { ctx.moveTo(nx % w, ny); x = nx >= w ? 0 : nx; } else { ctx.moveTo(x, prevY); ctx.lineTo(nx, ny); x = nx; }
      ctx.stroke(); prevY = ny;
      if (nx >= w) { x = 0; prevY = null; ctx.clearRect(0, 0, 22, h); }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [active, kind, color, latest]);
  return <div className={`mon-trace ${active ? 'on' : ''}`}><canvas ref={ref} /><span className="mon-trace-label" style={{ color }}>{kind === 'ecg' ? 'II' : kind === 'pleth' ? 'PLETH' : 'CO₂'}</span>{!active && <em>Sensör bağlı değil</em>}</div>;
}

const useLive = (target, enabled = true) => {
  const [live, setLive] = useState(target);
  const ref = useLatest(target);
  useEffect(() => {
    if (!enabled) return undefined;
    const id = setInterval(() => {
      setLive((p) => {
        const t = ref.current;
        const mv = (cur, goal, noise, lo, hi) => {
          const next = cur + (goal - cur) * 0.35 + (Math.random() - 0.5) * noise;
          return Math.max(lo, Math.min(hi, next));
        };
        return { hr: mv(p.hr, t.hr, 2.2, 20, 220), spo2: mv(p.spo2, t.spo2, 0.9, 40, 100), etco2: mv(p.etco2, t.etco2, 1.4, 5, 90), temp: t.temp, rr: t.rr };
      });
    }, 1100);
    return () => clearInterval(id);
  }, [ref, enabled]);
  return live;
};

export default function IdameMonitor({ vitals, rr, limits, sensors, lockSensors = false, onToggle, onConnectAll, soundEnabled, setSoundEnabled, etco2Active, stepLabel, title, forceAlarm, extras, ppeak, obstructiveCapno, onOpenVentilatorSettings, synchronized = false, rhythm = 'sinus' }) {
  const smoothedLive = useLive({ hr: vitals.hr, spo2: vitals.spo2, etco2: vitals.etco2, temp: vitals.temp, rr }, !synchronized);
  // İdame ekranında büyük monitör, mini monitör ve ventilatör aynı simülasyon snapshot'ını gösterir.
  const live = synchronized ? { hr: vitals.hr, spo2: vitals.spo2, etco2: vitals.etco2, temp: vitals.temp, rr } : smoothedLive;
  const hr = Math.round(live.hr), spo2 = Math.min(100, Math.round(live.spo2)), co2 = Math.round(live.etco2);
  const [nibp, setNibp] = useState({ sys: null, dia: null, measuring: false, at: null });
  const displayedSys = synchronized ? (sensors.nibp ? Math.round(vitals.systolic) : null) : nibp.sys;
  const displayedDia = synchronized ? (sensors.nibp ? Math.round(vitals.diastolic) : null) : nibp.dia;
  const [silence, setSilence] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [trend, setTrend] = useState([]);
  const [alarmHistory, setAlarmHistory] = useState([]);
  const vitalsRef = useLatest(vitals);
  const trendVitalsRef = useLatest({ hr, spo2 });
  const nibpTimerRef = useRef(null);
  const settings = useSettings();

  useEffect(() => () => { if (nibpTimerRef.current) clearTimeout(nibpTimerRef.current); }, []);

  const measure = () => {
    if (!sensors.nibp || nibpTimerRef.current) return;
    setNibp((p) => ({ ...p, measuring: true }));
    if (soundEnabled) nibpCycle(2.8);
    nibpTimerRef.current = setTimeout(() => {
      nibpTimerRef.current = null;
      const v = vitalsRef.current;
      setNibp({ sys: synchronized ? Math.round(v.systolic) : Math.round(v.systolic + (Math.random() - 0.5) * 6), dia: synchronized ? Math.round(v.diastolic) : Math.round(v.diastolic + (Math.random() - 0.5) * 4), measuring: false, at: new Date() });
    }, 2800);
  };
  useEffect(() => {
    // Senkron İdame görünümünde NİBP simülasyon snapshot'ından canlı gösterilir; diğer görünümlerde manşon ölçümü korunur.
    if (!sensors.nibp) {
      if (nibpTimerRef.current) { clearTimeout(nibpTimerRef.current); nibpTimerRef.current = null; }
      setNibp({ sys: null, dia: null, measuring: false, at: null }); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [sensors.nibp]);

  // ---- alarm önceliği ----
  const alarms = [];
  if (rhythm === 'asystole') alarms.unshift({ label: 'ASİSTOLİ / ARREST', high: true });
  else if (rhythm === 'vf') alarms.unshift({ label: 'VENTRİKÜLER FİBRİLASYON (VF)', high: true });
  else if (rhythm === 'pea') alarms.unshift({ label: 'NABIZSIZ ELEKTRİKSEL AKTİVİTE (NEA) – NABIZ YOK', high: true });
  else if (rhythm === 'vt') alarms.unshift({ label: 'VENTRİKÜLER TAŞİKARDİ (VT)', high: true });
  if (sensors.spo2 && spo2 < 90) alarms.push({ label: 'SpO₂ DÜŞÜK', high: spo2 < 88 });
  if (sensors.ecg && hr > limits.hr[1]) alarms.push({ label: 'TAŞİKARDİ', high: hr > limits.hr[1] * 1.2 });
  if (sensors.ecg && hr < limits.hr[0]) alarms.push({ label: 'BRADİKARDİ', high: hr < limits.hr[0] * 0.75 });
  if (sensors.nibp && displayedSys !== null && displayedSys < limits.sys[0]) alarms.push({ label: 'HİPOTANSİYON', high: displayedSys < limits.sys[0] * 0.8 });
  if (sensors.nibp && displayedSys !== null && displayedSys > limits.sys[1]) alarms.push({ label: 'HİPERTANSİYON', high: displayedSys > limits.sys[1] * 1.2 });
  if (etco2Active && co2 > 55) alarms.push({ label: 'EtCO₂ YÜKSEK', high: co2 > 70 });
  if (etco2Active && co2 < 20) alarms.push({ label: 'EtCO₂ DÜŞÜK', high: co2 < 10 });
  if (etco2Active && live.rr < 8) alarms.push({ label: 'SOLUNUM SAYISI DÜŞÜK', high: live.rr < 5 });
  if (etco2Active && live.rr > 35) alarms.push({ label: 'SOLUNUM SAYISI YÜKSEK', high: live.rr > 45 });
  if (forceAlarm) alarms.push({ label: forceAlarm.label.toLocaleUpperCase('tr-TR'), high: forceAlarm.priority === 'high' });
  const alarmOn = alarms.length > 0;
  const high = alarms.some((a) => a.high);
  const prio = high ? 'high' : 'medium';
  const alarmKey = alarms.map((alarm) => alarm.label).join('|');
  useEffect(() => {
    const id = setInterval(() => setTrend((previous) => [...previous, { ...trendVitalsRef.current, at: Date.now() }].slice(-120)), 2500);
    return () => clearInterval(id);
  }, [trendVitalsRef]);
  useEffect(() => {
    if (!alarmKey) return;
    setAlarmHistory((previous) => [{ at: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), label: alarmKey, priority: prio }, ...previous].slice(0, 8)); // eslint-disable-line react-hooks/set-state-in-effect
  }, [alarmKey, prio]);
  const chartPoints = (key, low, hiVal) => trend.map((point, index) => {
    const x = trend.length < 2 ? 0 : (index / (trend.length - 1)) * 100;
    const clamped = clampNum(point[key], low, hiVal);
    const y = 30 - ((clamped - low) / (hiVal - low)) * 24;
    return `${x},${y}`;
  }).join(' ');

  useEffect(() => {
    if (!alarmOn && !silence) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [alarmOn, silence]);
  const silentActive = !!silence && now < silence.until && !(high && silence.prio !== 'high');
  const secsLeft = silentActive ? Math.max(0, Math.ceil((silence.until - now) / 1000)) : 0;
  useEffect(() => { if (silence && now >= silence.until) setSilence(null); }, [now, silence]); // eslint-disable-line react-hooks/set-state-in-effect
  const silenceAlarm = () => setSilence({ until: Date.now() + 120000, prio });
  const mmss = `${Math.floor(secsLeft / 60)}:${String(secsLeft % 60).padStart(2, '0')}`;

  // ---- sesler ----
  // Nabız tonu kaynağı: "auto" → SpO₂ takılıysa SpO₂ tonu, değilse EKG (QRS) tonu.
  const pulseMode = settings.pulseSource === 'ecg' ? (sensors.ecg ? 'ecg' : null)
    : settings.pulseSource === 'spo2' ? (sensors.spo2 ? 'spo2' : null)
      : sensors.spo2 ? 'spo2' : sensors.ecg ? 'ecg' : null;
  const pulseRef = useLatest({ hr, spo2 });
  useEffect(() => {
    if (!soundEnabled || !pulseMode) return undefined;
    let id; let stopped = false;
    const tick = () => {
      if (stopped) return;
      const { hr: bpm, spo2: sat } = pulseRef.current;
      pulseBeep({ source: pulseMode, spo2: sat });
      id = setTimeout(tick, 60000 / clampNum(bpm, 25, 250));
    };
    tick();
    return () => { stopped = true; clearTimeout(id); };
  }, [soundEnabled, pulseMode, pulseRef]);

  useEffect(() => {
    if (!alarmOn || !soundEnabled || silentActive) return undefined;
    return startAlarm(prio);
  }, [alarmOn, prio, soundEnabled, silentActive]);

  const map = displayedSys !== null && displayedDia !== null ? Math.round((displayedSys + 2 * displayedDia) / 3) : null;
  const allOn = sensors.ecg && sensors.spo2 && sensors.nibp;
  const beatSec = (60 / Math.max(25, hr)).toFixed(2);

  return (
    <section className={`mon ${alarmOn ? (high ? 'is-alarm' : 'is-warn') : ''}`} style={{ '--beat': `${beatSec}s` }}>
      <header className="mon-head">
        <div className="mon-title"><span className="mon-dot" />ANESTEZİ MONİTÖRÜ<small>{title} · {stepLabel}</small></div>
        <div className="mon-chips">
          {alarmOn && <span className={`mon-alarm ${high ? '' : 'warn'}`}><BellRing size={13} />{alarms.map((a) => a.label).join(' · ')}</span>}
          {alarmOn && !silentActive && <button type="button" className="mon-silence" onClick={silenceAlarm}><BellOff size={14} />Sustur (2 dk)</button>}
          {silentActive && <button type="button" className="mon-silence on" onClick={() => setSilence(null)} title="Alarm sesini geri aç"><BellOff size={14} />Sessiz {mmss}</button>}
          {!lockSensors && (
            <>
              <button type="button" className={sensors.ecg ? 'on' : ''} onClick={() => onToggle?.('ecg')}><HeartPulse size={14} />EKG</button>
              <button type="button" className={sensors.spo2 ? 'on' : ''} onClick={() => onToggle?.('spo2')}><Activity size={14} />SpO₂</button>
              <button type="button" className={sensors.nibp ? 'on' : ''} onClick={() => onToggle?.('nibp')}><Gauge size={14} />NİBP</button>
              {!allOn && <button type="button" className="all" onClick={onConnectAll}><Zap size={14} />Hepsini bağla</button>}
            </>
          )}
          {onOpenVentilatorSettings && <button type="button" onClick={onOpenVentilatorSettings}><Wind size={14} />Ventilatör</button>}
          <button type="button" className={soundEnabled ? 'on' : ''} onClick={() => setSoundEnabled((v) => !v)} aria-label="Monitör sesi">{soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
        </div>
      </header>

      <div className="mon-grid">
        <div className="mon-row hr"><Trace kind="ecg" color="#4ade80" active={sensors.ecg} freq={rhythm === 'vt' || rhythm === 'vf' ? Math.max(150, hr) : hr} signal={hr} rhythm={rhythm} />
          <div className="mon-num" style={{ color: '#4ade80' }}><small>HR · bpm</small><strong>{sensors.ecg ? hr : '--'}</strong><HeartPulse className={`mon-heart ${sensors.ecg ? 'beat' : ''}`} size={18} /></div></div>
        <div className="mon-row spo2"><Trace kind="pleth" color="#22d3ee" active={sensors.spo2} freq={hr} signal={spo2} perfusion={vitals.systolic} />
          <div className="mon-num" style={{ color: '#22d3ee' }}><small>SpO₂ · %</small><strong>{sensors.spo2 ? spo2 : '--'}</strong><span className="mon-sub">PR {sensors.spo2 ? hr : '--'}</span></div></div>
        <div className="mon-row co2"><Trace kind="capno" color="#facc15" active={etco2Active} freq={live.rr} signal={co2} obstruction={obstructiveCapno ?? (ppeak > 32)} />
          <div className="mon-num" style={{ color: '#facc15' }}><small>EtCO₂ · mmHg</small><strong>{etco2Active ? co2 : '--'}</strong><span className="mon-sub">RR {etco2Active ? Math.round(live.rr) : '--'}</span></div></div>
        <div className="mon-row nibp">
          <div className="mon-nibp-box">
            <div className={`mon-cuff ${nibp.measuring ? 'inflating' : ''}`}><span /></div>
            <div className="mon-nibp-text"><small>NİBP · mmHg</small>{nibp.measuring ? <em>Ölçülüyor…</em> : <em>{synchronized ? 'simülasyon değeri' : nibp.at ? `son ölçüm ${nibp.at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : sensors.nibp ? 'bekleniyor' : 'manşon bağlı değil'}</em>}</div>
          </div>
          <div className="mon-num" style={{ color: '#f0abfc' }}><strong>{displayedSys !== null && displayedDia !== null ? `${displayedSys}/${displayedDia}` : '--/--'}</strong><span className="mon-sub">OAB {map ?? '--'}</span>
            {!synchronized && <button type="button" className="mon-measure" onClick={measure} disabled={!sensors.nibp || nibp.measuring}>Ölç</button>}</div>
        </div>
      </div>
      {extras && extras.length > 0 && (
        <div className="mon-extra">{(extras || []).map((x) => (
          <div key={x.label} className={`mon-extra-item ${x.warn ? 'warn' : ''}`}><small>{x.label}</small><strong style={{ color: x.color }}>{x.value}</strong><em>{x.unit}</em></div>
        ))}</div>
      )}
      <div className="mon-trend">
        <div><span>5 DK TREND</span><small>HR 30–180 · SpO₂ 70–100</small></div>
        <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-label="Son beş dakikalık nabız ve oksijen trendi">
          <line x1="0" y1="6" x2="100" y2="6" stroke="rgba(148,163,184,0.16)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          <line x1="0" y1="18" x2="100" y2="18" stroke="rgba(148,163,184,0.16)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          <line x1="0" y1="30" x2="100" y2="30" stroke="rgba(148,163,184,0.16)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {trend.length > 1 && <><polyline points={chartPoints('hr', 30, 180)} fill="none" stroke="#4ade80" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /><polyline points={chartPoints('spo2', 70, 100)} fill="none" stroke="#22d3ee" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></>}
        </svg>
        <details><summary>Alarm geçmişi {alarmHistory.length ? `· ${alarmHistory.length}` : '· boş'}</summary><ul>{alarmHistory.map((item, index) => <li key={`${item.at}-${index}`}><time>{item.at}</time><span className={item.priority}>{item.label}</span></li>)}</ul></details>
      </div>
      <footer className="mon-foot"><span><Waves size={13} /> {etco2Active ? 'Kapnografi aktif' : 'ETT/LMA seçilince kapnografi açılır'}</span><span><Thermometer size={13} /> {Number.isFinite(Number(vitals.temp)) ? Number(vitals.temp).toFixed(1) : '--'} °C</span></footer>
    </section>
  );
}
