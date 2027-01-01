import { useEffect, useRef } from 'react';
import { Activity, BellRing, Heart, Volume2, VolumeX } from 'lucide-react';

const gauss = (x, c, w, a) => a * Math.exp(-(((x - c) / w) ** 2));

// Dalga şekilleri (faz 0..1)
const ecgAt = (p) => gauss(p, 0.12, 0.035, 0.12) + gauss(p, 0.2, 0.012, -0.14) + gauss(p, 0.225, 0.014, 1) + gauss(p, 0.25, 0.014, -0.28) + gauss(p, 0.46, 0.06, 0.28);
const plethAt = (p) => gauss(p, 0.28, 0.1, 1) + gauss(p, 0.55, 0.09, 0.32) - gauss(p, 0.44, 0.025, 0.1);
const capnoAt = (p, shark) => {
  if (p < 0.08) return 0;
  if (p < 0.2) return (p - 0.08) / 0.12;
  if (p < 0.78) return 1 + (shark ? 0.5 : 0.1) * ((p - 0.2) / 0.58);
  if (p < 0.86) return (1 + (shark ? 0.5 : 0.1)) * (1 - (p - 0.78) / 0.08);
  return 0;
};

function Waves({ liveRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let W = 0; let H = 0; let raf; let last = performance.now();
    const ch = [
      { key: 'ecg', color: '#4ade80', label: 'II', phase: 0, x: 0, py: null },
      { key: 'pleth', color: '#22d3ee', label: 'PLETH', phase: 0, x: 0, py: null },
      { key: 'capno', color: '#fde047', label: 'CO₂', phase: 0, x: 0, py: null },
    ];
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ch.forEach((c) => { c.x = 0; c.py = null; });
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const SPEED = 70;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const L = liveRef.current;
      const rowH = H / 3;
      ch.forEach((c, i) => {
        const y0 = i * rowH;
        const adv = SPEED * dt;
        const hz = Math.max(0.3, (L.hr || 70) / 60);
        const bz = L.rr > 1 ? L.rr / 60 : 0;
        let val; let on;
        if (c.key === 'ecg') {
          c.phase = (c.phase + dt * hz) % 1;
          on = L.ecg;
          if (L.arrest) val = (Math.sin(now / 38) + Math.sin(now / 71)) * 0.28 * (L.vf ? 1 : 0.04);
          else val = ecgAt(c.phase) * (L.hr < 25 ? 0.6 : 1);
        } else if (c.key === 'pleth') {
          c.phase = (c.phase + dt * hz) % 1;
          on = L.spo2On;
          val = L.arrest ? 0 : plethAt(c.phase) * Math.min(1, Math.max(0.12, (L.pp || 40) / 45)) * 0.85;
        } else {
          c.phase = bz ? (c.phase + dt * bz) % 1 : 0;
          on = L.capno;
          val = bz ? capnoAt(c.phase, L.shark) * Math.min(1, (L.etco2 || 0) / 45) * 0.8 : 0;
        }
        const base = c.key === 'capno' ? y0 + rowH - 8 : y0 + rowH * 0.62;
        const amp = c.key === 'capno' ? rowH * 0.7 : rowH * 0.5;
        const y = on ? base - val * amp : base;
        const x1 = c.x + adv;
        ctx.clearRect(c.x, y0, adv + 16, rowH);
        if (c.py != null && c.x > 0) {
          ctx.strokeStyle = on ? c.color : 'rgba(148,163,184,.35)';
          ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.shadowColor = on ? c.color : 'transparent'; ctx.shadowBlur = on ? 6 : 0;
          ctx.beginPath(); ctx.moveTo(c.x, c.py); ctx.lineTo(x1, y); ctx.stroke();
          ctx.shadowBlur = 0;
        }
        c.py = y; c.x = x1;
        if (c.x >= W) { c.x = 0; c.py = null; }
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [liveRef]);
  return (
    <div className="tk-waves">
      <canvas ref={ref} />
      <span className="tk-wave-tag" style={{ top: 4, color: '#4ade80' }}>EKG II</span>
      <span className="tk-wave-tag" style={{ top: '33.3%', color: '#22d3ee' }}>PLETH</span>
      <span className="tk-wave-tag" style={{ top: '66.6%', color: '#fde047' }}>CO₂</span>
    </div>
  );
}

function Tile({ label, unit, value, color, alarm, sub, wide, small }) {
  return (
    <div className={`tk-tile ${alarm ? 'is-alarm' : ''} ${wide ? 'wide' : ''}`} style={{ '--c': color }}>
      <div className="tk-tile-h"><span>{label}</span><em>{unit}</em></div>
      <div className={`tk-tile-v ${small ? 'sm' : ''}`}>{value}</div>
      {sub && <div className="tk-tile-s">{sub}</div>}
    </div>
  );
}

export default function LiveMonitor({
  snap, sensors, capno, nibp, nibpInflating, spo2Blocked, nibpAuto, onToggleAuto, onNibp, soundOn, onToggleSound, alarms,
}) {
  const liveRef = useRef({});
  const spo2On = Boolean(sensors.spo2Side) && !spo2Blocked;
  useEffect(() => { liveRef.current = {
    hr: snap.hr, rr: snap.rr, etco2: snap.etco2, pp: snap.pp, ecg: sensors.ecg, spo2On, capno,
    arrest: snap.arrest, vf: snap.arrestState?.rhythm === 'vf' || snap.arrestState?.rhythm === 'pvt',
    shark: (snap.bronchospasm || 0) > 0.3,
  }; });
  const spo2 = Math.round(snap.spo2);
  const hr = Math.round(snap.hr);
  const aHR = sensors.ecg && (hr < 45 || hr > 120);
  const aSp = spo2On && spo2 < 92;
  const nibpAge = nibp ? Math.max(0, Math.round(snap.t - nibp.t)) : null;
  const aBp = nibp && (nibp.map < 60 || nibp.sbp > 170);
  const aCo = capno && (snap.etco2 > 50 || (snap.etco2 < 25 && snap.rr > 1));
  const worst = alarms.some((a) => a.level === 'crit') ? 'crit' : alarms.length ? 'warn' : 'ok';

  return (
    <section className={`tk-card tk-monitor lvl-${worst}`}>
      <header className="tk-monitor-head">
        <span className="tk-title"><Activity size={15} /> Hasta Monitörü</span>
        <div className="tk-monitor-actions">
          <button type="button" className={`tk-chip ${nibpAuto ? 'on' : ''}`} onClick={onToggleAuto} title="NIBP otomatik döngü (3 dk)">OTO {nibpAuto ? 'AÇIK' : 'KAPALI'}</button>
          <button type="button" className="tk-icon" onClick={onToggleSound} aria-label="Monitör sesi">{soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        </div>
      </header>
      <Waves liveRef={liveRef} />
      <div className="tk-tiles">
        <Tile label="HR" unit="/dk" color="#4ade80" alarm={aHR} value={sensors.ecg ? hr : '--'} sub={sensors.ecg ? (snap.arrest ? 'ARREST' : hr < 60 ? 'Bradikardi' : hr > 100 ? 'Taşikardi' : 'Sinüs ritmi') : 'EKG bağlı değil'} />
        <Tile label="SpO₂" unit="%" color="#22d3ee" alarm={aSp} value={spo2Blocked ? '!!' : spo2On ? spo2 : '--'} sub={spo2Blocked ? 'Manşonla parazit' : spo2On ? `PR ${hr}` : 'Prob takılı değil'} />
        <Tile label="NIBP" unit="mmHg" color="#fb7185" alarm={aBp} wide small value={nibpInflating ? 'ÖLÇÜLÜYOR…' : nibp ? `${nibp.sbp}/${nibp.dbp}` : '--/--'} sub={nibp ? `OAB ${nibp.map} · ${nibpAge < 60 ? `${nibpAge} sn` : `${Math.floor(nibpAge / 60)} dk`} önce` : 'Manşon bağla → ölç'} />
        <Tile label="EtCO₂" unit="mmHg" color="#fde047" alarm={aCo} value={capno ? Math.round(snap.etco2) : '--'} sub={capno ? `SS ${Math.round(snap.rr)}/dk` : 'Kapnografi yok'} />
        <Tile label="BIS" unit="" color="#c084fc" value={sensors.bis ? Math.round(snap.bis) : '--'} sub={sensors.bis ? (snap.bis > 60 ? 'Yüzeyel' : snap.bis > 40 ? 'Cerrahi' : 'Derin') : 'Sensör yok'} />
        <Tile label="TOF" unit="%" color="#a78bfa" value={sensors.tof ? `${Math.round((1 - snap.tof.block) * 100)}` : '--'} sub={sensors.tof ? `Sayı ${snap.tof.count}/4` : 'Sensör yok'} />
        <Tile label="MAC" unit="" color="#fb923c" value={Number(snap.mac || 0).toFixed(2)} sub={`FiSevo ${Number(snap.sevo?.fi || 0).toFixed(1)} · Et ${Number(snap.sevo?.et || 0).toFixed(1)}`} />
        <Tile label="TEMP" unit="°C" color="#f472b6" value={snap.temp.toFixed(1)} sub={snap.temp < 35.5 ? 'Hipotermi' : 'Normal'} />
      </div>
      <div className="tk-monitor-foot">
        <button type="button" className="tk-btn ghost" disabled={!sensors.nibpSide || nibpInflating} onClick={onNibp}><Heart size={14} /> {nibpInflating ? 'Şişiyor…' : 'NIBP Ölç'}</button>
        <div className="tk-alarms">
          {alarms.length === 0 ? <span className="tk-alarm ok">Alarm yok</span> : alarms.slice(0, 3).map((a) => (
            <span key={a.id} className={`tk-alarm ${a.level}`}><BellRing size={12} /> {a.text}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
