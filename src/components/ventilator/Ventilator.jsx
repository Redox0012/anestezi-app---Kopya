import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, BellOff, Minus, Plus, RotateCcw, Wind, X, Zap } from 'lucide-react';
import './Ventilator.css';
import Bellows from './Bellows.jsx';
import SevoVaporizer from './SevoVaporizer.jsx';
import { clamp, makeBreath } from './breathModel.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

// ───────────── Dalga formu tuvali (sweep) ─────────────
function Waves({ paramsRef, active }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const SR = 50; const SEC = 12; const N = SR * SEC;
    const buf = { p: new Float32Array(N), f: new Float32Array(N), v: new Float32Array(N) };
    let idx = 0; let phase = 0; let last = performance.now(); let acc = 0; let raf; let W = 0; let H = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const flowScale = (P) => Math.max(40, (P.fmax || 600) * 0.06 * 1.2);
    const channels = [
      { key: 'p', label: 'Paw', unit: 'cmH₂O', color: '#fde047', lo: () => -6, hi: (P) => Math.max(30, Math.ceil((P.ppeak + 6) / 10) * 10), k: 1 },
      { key: 'f', label: 'Akım', unit: 'L/dk', color: '#4ade80', lo: (P) => -flowScale(P), hi: (P) => flowScale(P), k: 0.06 },
      { key: 'v', label: 'Hacim', unit: 'mL', color: '#38bdf8', lo: () => 0, hi: (P) => Math.max(200, Math.ceil((P.vt * 1.25) / 100) * 100), k: 1 },
    ];
    const draw = () => {
      const P = paramsRef.current;
      ctx.clearRect(0, 0, W, H);
      const rowH = H / 3;
      channels.forEach((ch, i) => {
        const y0 = i * rowH; const lo = ch.lo(P); const hi = ch.hi(P);
        const yOf = (v) => y0 + rowH - 6 - ((clamp(v, lo, hi) - lo) / (hi - lo)) * (rowH - 14);
        ctx.strokeStyle = 'rgba(148,163,184,.12)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let g = 1; g < 4; g += 1) { const gy = y0 + (rowH * g) / 4; ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
        ctx.stroke();
        if (ch.key === 'f') { ctx.strokeStyle = 'rgba(148,163,184,.3)'; ctx.beginPath(); const zy = yOf(0); ctx.moveTo(0, zy); ctx.lineTo(W, zy); ctx.stroke(); }
        ctx.strokeStyle = ch.color; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.shadowColor = ch.color; ctx.shadowBlur = 6;
        ctx.beginPath();
        let pen = false;
        for (let s = 0; s < N; s += 1) {
          const gap = (s - idx + N) % N;
          if (gap > 0 && gap < 14) { pen = false; continue; }
          const x = (s / (N - 1)) * W; const y = yOf(buf[ch.key][s] * ch.k);
          if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
        }
        ctx.stroke(); ctx.shadowBlur = 0;
        ctx.fillStyle = ch.color; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillText(`${ch.label} ${ch.unit}`, 8, y0 + 13);
        ctx.fillStyle = 'rgba(148,163,184,.7)'; ctx.textAlign = 'right';
        ctx.fillText(String(Math.round(hi)), W - 6, y0 + 13); ctx.fillText(String(Math.round(lo)), W - 6, y0 + rowH - 4); ctx.textAlign = 'left';
      });
    };
    let breath = null; let key = '';
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const P = paramsRef.current;
      const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
      const k = `${P.mode}|${P.rr}|${P.ie}|${P.vt}|${P.ppeak}|${P.pplat}|${P.peepSet}|${P.peepTot}|${P.C}|${P.R}|${P.ps}`;
      if (k !== key || !breath) {
        breath = makeBreath(P); key = k;
        P.fmax = Math.max(P.vt / Math.max(0.3, breath.ti * 0.88), P.mode === 'PCV' ? (Math.max(1, P.ppeak - P.peepSet) / Math.max(1, P.R)) * 1000 : 0, P.mode === 'SPONT' ? (P.ps / Math.max(1, P.R)) * 1000 : 0, 200);
      }
      while (acc >= 1 / SR) {
        acc -= 1 / SR;
        let s = { p: P.peepSet, f: 0, v: 0 };
        if (active && P.rr > 0.5) { phase += 1 / SR; if (phase >= breath.ttot) phase -= breath.ttot; s = breath.sample(phase); }
        idx = (idx + 1) % N; buf.p[idx] = s.p; buf.f[idx] = s.f; buf.v[idx] = s.v;
      }
      draw();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [paramsRef, active]);
  return <canvas ref={ref} className="vx-waves" aria-label="Basınç, akım ve hacim dalga formları" />;
}

// ───────────── Ayar kartı (büyük sayı + −/+) ─────────────
function Param({ label, unit, value, min, max, step = 1, onChange, format, color = '#67e8f9', hint, disabled }) {
  const timer = useRef(null);
  const valueRef = useRef(value);
  useEffect(() => { valueRef.current = value; });
  const apply = useCallback((dir) => { const next = clamp(Math.round((valueRef.current + dir * step) / step) * step, min, max); valueRef.current = next; onChange(next); }, [onChange, step, min, max]);
  const stop = useCallback(() => { clearInterval(timer.current); clearTimeout(timer.current); timer.current = null; }, []);
  const start = (dir) => { stop(); apply(dir); timer.current = setTimeout(() => { timer.current = setInterval(() => apply(dir), 90); }, 420); };
  useEffect(() => stop, [stop]);
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={`vx-param ${disabled ? 'off' : ''}`} style={{ '--c': color }}>
      <div className="vx-param-top"><span>{label}</span><i>{unit}</i></div>
      <div className="vx-param-mid">
        <button type="button" aria-label={`${label} azalt`} disabled={disabled || value <= min} onPointerDown={() => start(-1)} onPointerUp={stop} onPointerLeave={stop}><Minus size={18} /></button>
        <output aria-live="polite">{format ? format(value) : value}</output>
        <button type="button" aria-label={`${label} artır`} disabled={disabled || value >= max} onPointerDown={() => start(1)} onPointerUp={stop} onPointerLeave={stop}><Plus size={18} /></button>
      </div>
      <div className="vx-bar"><i style={{ width: `${clamp(pct, 0, 100)}%` }} /></div>
      {hint && <small>{hint}</small>}
    </div>
  );
}

const MODES = [{ id: 'VCV', name: 'VCV', sub: 'Hacim kontrollü' }, { id: 'PCV', name: 'PCV', sub: 'Basınç kontrollü' }, { id: 'SPONT', name: 'PSV', sub: 'Spontan + destek' }];

export default function Ventilator(props) {
  const {
    modal = false, onClose, active, rr = 12, vt = 450, ppeak = 16, plateauPressure, autoPeep = 0, drivingPressure, peep = 5, minuteVentilation,
    agent = '', mode = 'VCV', settings, onSettingChange, onResetSettings, compliance, resistance, tau, pmean, etco2, spo2, recruit = 0, onRecruit,
    sevoInfo = null, title = 'Ventilatör',
  } = props;
  const set = settings || { mode, rate: rr, vt, peep, fio2: num(props.fio2, 50), inspiratoryPressure: 15, ie: 2 };
  const ieSet = num(set.ie, 2);
  const sevoDial = num(set.sevo, num(sevoInfo?.dial, 0));
  const peepSet = num(set.peep, peep);
  const peepTot = peepSet + num(autoPeep);
  const pplat = num(plateauPressure, peepTot + vt / 55);
  const C = Math.max(5, num(compliance, vt / Math.max(3, pplat - peepTot)));
  const R = Math.max(1, num(resistance, Math.max(2, (ppeak - pplat) / Math.max(0.1, vt / 1000 / (60 / Math.max(4, rr) / (1 + ieSet))))));
  const tauS = Math.max(0.15, num(tau, (R * C) / 1000));
  const mv = num(minuteVentilation, (rr * vt) / 1000);
  const dP = num(drivingPressure, Math.max(0, pplat - peepTot));
  const ps = Math.max(0, num(set.inspiratoryPressure, 15) - peepSet);

  const paramsRef = useRef({});
  useEffect(() => {
    paramsRef.current = { ...paramsRef.current, mode: set.mode, rr: active ? rr : 0, ie: ieSet, peepSet, peepTot, ppeak: set.mode === 'PCV' && !active ? peepSet + ps : ppeak, pplat, vt: Math.max(20, vt), C, R, tau: tauS, ps };
  });
  const [pmax, setPmax] = useState(40);
  const [silenced, setSilenced] = useState(false);
  const [flush, setFlush] = useState(null);
  const [recruiting, setRecruiting] = useState(0);
  const fio2Before = useRef(null);

  const alarms = useMemo(() => {
    if (!active) return [];
    const a = [];
    if (ppeak > pmax) a.push({ t: 'YÜKSEK TEPE BASINCI', hi: true });
    if (set.mode === 'SPONT' && rr < 1) a.push({ t: 'APNE', hi: true });
    else if (mv < 0.35 * ((set.mode === 'SPONT' ? 6 : (set.rate * set.vt) / 1000) || 1)) a.push({ t: 'DÜŞÜK MV', hi: false });
    if (autoPeep > 3) a.push({ t: `OTO-PEEP ${autoPeep.toFixed(1)}`, hi: autoPeep > 6 });
    if (dP > 15) a.push({ t: 'YÜKSEK SÜRÜCÜ BASINÇ', hi: false });
    if (Number.isFinite(spo2) && spo2 < 90) a.push({ t: `SpO₂ ${Math.round(spo2)}%`, hi: spo2 < 85 });
    if (Number.isFinite(etco2) && etco2 > 55) a.push({ t: 'EtCO₂ YÜKSEK', hi: false });
    return a;
  }, [active, ppeak, pmax, rr, mv, autoPeep, dP, spo2, etco2, set.mode, set.rate, set.vt]);
  useEffect(() => { if (!silenced) return undefined; const id = setTimeout(() => setSilenced(false), 60000); return () => clearTimeout(id); }, [silenced]);

  const change = (k, v) => { if (k === 'fio2') { setFlush(null); fio2Before.current = null; onSettingChange?.('o2Flush', false); } onSettingChange?.(k, v); };
  const doFlush = () => { if (flush) return; fio2Before.current = set.fio2; onSettingChange?.('fio2', 100); onSettingChange?.('o2Flush', true); setFlush(30); };
  useEffect(() => {
    if (!flush) return undefined;
    const id = setTimeout(() => {
      if (flush <= 1) { if (fio2Before.current !== null) onSettingChange?.('fio2', fio2Before.current); onSettingChange?.('o2Flush', false); fio2Before.current = null; setFlush(null); } else setFlush(flush - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [flush, onSettingChange]);
  useEffect(() => { if (!recruiting) return undefined; const id = setTimeout(() => setRecruiting((s) => (s > 0 ? s - 1 : 0)), 1000); return () => clearTimeout(id); }, [recruiting]);
  const doRecruit = () => { if (recruiting || !active) return; onRecruit?.(30); setRecruiting(30); };

  const alarmActive = alarms.length > 0 && !silenced;
  const ieText = `1:${Number.isInteger(ieSet) ? ieSet : ieSet.toFixed(1)}`;
  const spont = set.mode === 'SPONT';
  const fio2Shown = num(props.fio2, num(set.fio2, 50));

  const body = (
    <section className={`vx ${active ? 'on' : ''} ${alarms.some((a) => a.hi) && !silenced ? 'crit' : ''}`} role={modal ? 'dialog' : undefined} aria-modal={modal ? 'true' : undefined} aria-label={title}>
      <header className="vx-head">
        <div className="vx-brand"><Wind size={18} /><div><b>{title}</b><small>Anestezi ventilatörü · {MODES.find((m) => m.id === set.mode)?.sub}</small></div></div>
        <div className="vx-status"><span className={`vx-led ${active ? 'ok' : ''}`} />{active ? 'VENTİLASYON AKTİF' : 'BEKLEMEDE (havayolu aracı yok)'}</div>
        <div className="vx-head-actions">
          {alarms.length > 0 && <button type="button" className="vx-btn ghost" onClick={() => setSilenced(true)} title="Alarmı 60 sn sustur"><BellOff size={14} />{silenced ? 'Sessiz' : 'Sustur'}</button>}
          {modal && <button type="button" className="vx-close" onClick={onClose} aria-label="Ventilatörü kapat"><X size={18} /></button>}
        </div>
      </header>

      <div className={`vx-alarms ${alarmActive ? 'live' : ''}`} role="status">
        {alarms.length === 0 ? <span className="vx-ok">● Alarm yok</span> : alarms.map((a) => <span key={a.t} className={`vx-al ${a.hi ? 'hi' : ''}`}><AlertTriangle size={12} />{a.t}</span>)}
      </div>

      <div className="vx-main">
        <div className="vx-left">
          <Bellows paramsRef={paramsRef} active={active} agent={sevoDial > 0 ? 'Sevofluran' : agent} />
          <div className="vx-iebox"><span>İ:E</span><b>{active ? ieText : '--'}</b><span>Pmean</span><b>{active ? num(pmean, peepTot + dP * 0.35).toFixed(1) : '--'}</b></div>
        </div>
        <div className="vx-center">
          <Waves paramsRef={paramsRef} active={active} />
          <div className="vx-readouts">
            {[['Ppeak', ppeak, 'cmH₂O', '#fde047', 0], ['Pplat', pplat, 'cmH₂O', '#fde047', 0], ['PEEP', peepTot, 'cmH₂O', '#fbbf24', autoPeep > 0.4 ? 1 : 0], ['VTe', vt, 'mL', '#38bdf8', 0], ['MVe', mv, 'L/dk', '#38bdf8', 1], ['RR', rr, '/dk', '#e2e8f0', 0], ['FiO₂', fio2Shown, '%', '#4ade80', 0], ['EtCO₂', etco2, 'mmHg', '#f8fafc', 0], ['SpO₂', spo2, '%', '#22d3ee', 0], ['ΔP', dP, 'cmH₂O', '#f0abfc', 0]].map(([l, v, u, c, d]) => (
              <div key={l} className="vx-read" style={{ '--c': c }}><small>{l}</small><b>{active && v !== undefined && v !== null && Number.isFinite(Number(v)) ? Number(v).toFixed(d) : '--'}</b><i>{u}</i></div>
            ))}
          </div>
        </div>
        <SevoVaporizer
          dial={sevoDial}
          fi={num(sevoInfo?.fi, 0)}
          et={num(sevoInfo?.et, 0)}
          mac={num(sevoInfo?.mac, 0)}
          mac1={num(sevoInfo?.mac1, 2.0)}
          active={active}
          disabled={!onSettingChange}
          onChange={(v) => change('sevo', v)}
        />
        
      </div>

      {settings && onSettingChange && (
        <div className="vx-controls">
          <div className="vx-modes" role="radiogroup" aria-label="Ventilasyon modu">
            {MODES.map((m) => <button key={m.id} type="button" role="radio" aria-checked={set.mode === m.id} className={set.mode === m.id ? 'on' : ''} onClick={() => change('mode', m.id)}><b>{m.name}</b><small>{m.sub}</small></button>)}
          </div>
          <div className="vx-params">
            <Param label="Solunum hızı" unit="/dk" value={num(set.rate, 12)} min={4} max={40} onChange={(v) => change('rate', v)} color="#e2e8f0" hint={spont ? 'Spontanda hız hastaya aittir' : undefined} disabled={spont} />
            {set.mode === 'VCV'
              ? <Param label="Tidal hacim" unit="mL" value={num(set.vt, 450)} min={40} max={900} step={10} onChange={(v) => change('vt', v)} color="#38bdf8" />
              : <Param label={spont ? 'Basınç desteği (üst)' : 'Pinsp (üst)'} unit="cmH₂O" value={num(set.inspiratoryPressure, 15)} min={8} max={40} onChange={(v) => change('inspiratoryPressure', v)} color="#38bdf8" hint={`PEEP üzerine ${Math.max(0, num(set.inspiratoryPressure, 15) - peepSet)}`} />}
            <Param label="PEEP" unit="cmH₂O" value={peepSet} min={0} max={20} onChange={(v) => change('peep', v)} color="#fbbf24" />
            <Param label="FiO₂" unit="%" value={num(set.fio2, 50)} min={21} max={100} onChange={(v) => change('fio2', v)} color="#4ade80" hint={flush ? `O₂ flush: ${flush} sn` : undefined} />
            <Param label="Taze gaz (FGF)" unit="L/dk" value={num(set.fgf, 3)} min={0.5} max={10} step={0.5} onChange={(v) => change('fgf', v)} format={(v) => v.toFixed(1)} color="#facc15" hint="Yüksek FGF sevo atılımını hızlandırır" />
            <Param label="İnspirasyon : ekspirasyon" unit="1 : E" value={ieSet} min={0.5} max={4} step={0.5} onChange={(v) => change('ie', v)} format={(v) => `1:${Number.isInteger(v) ? v : v.toFixed(1)}`} color="#c084fc" disabled={spont} hint={spont ? 'Spontanda hasta belirler' : 'Ekspirasyonu uzatmak oto-PEEP’i azaltır'} />
            <Param label="Basınç sınırı" unit="cmH₂O" value={pmax} min={20} max={60} onChange={setPmax} color="#fb7185" hint="Aşılınca yüksek basınç alarmı" />
          </div>
          <div className="vx-actions">
            <button type="button" className={`vx-btn o2 ${flush ? 'busy' : ''}`} onClick={doFlush} disabled={!!flush}><Zap size={15} />O₂ flush (%100, 30 sn){flush ? ` · ${flush}` : ''}</button>
            <button type="button" className={`vx-btn rec ${recruiting ? 'busy' : ''}`} onClick={doRecruit} disabled={!active || !!recruiting || !onRecruit} title="30 sn yüksek basınçlı açma manevrası; atelektaziyi azaltır, hipotansiyon yapabilir"><Wind size={15} />Akciğer açma manevrası{recruiting ? ` · ${recruiting}` : ''}</button>
            {onResetSettings && <button type="button" className="vx-btn ghost" onClick={onResetSettings}><RotateCcw size={14} />Vaka varsayılanı</button>}
            {recruit > 0.05 && <span className="vx-chip">Açılmış akciğer %{Math.round(recruit * 100)}</span>}
          </div>
        </div>
      )}
    </section>
  );
  if (!modal) return body;
  return createPortal(<div className="vx-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>{body}</div>, document.body);
}
