import { useCallback, useRef } from 'react';
import { Minus, Plus, Power } from 'lucide-react';
import { clamp } from './breathModel.js';

const MAX_SEVO = 8;
const MIN_DEG = -135;
const MAX_DEG = 135;
const TICKS = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8];

const pctToDeg = (v) => MIN_DEG + (clamp(v, 0, MAX_SEVO) / MAX_SEVO) * (MAX_DEG - MIN_DEG);
const degToPct = (deg) => {
  const ratio = clamp((deg - MIN_DEG) / (MAX_DEG - MIN_DEG), 0, 1);
  return Math.round((ratio * MAX_SEVO) / 0.1) * 0.1;
};

function macStatus(mac) {
  if (mac < 0.25) return { label: 'Uyanık / Sıfır', cls: 'idle' };
  if (mac < 0.75) return { label: 'Yüzeyel', cls: 'light' };
  if (mac <= 1.5) return { label: 'Cerrahi Anestezi', cls: 'opt' };
  if (mac <= 2.2) return { label: 'Derin Anestezi', cls: 'deep' };
  return { label: 'Aşırı Derin · Hipotansiyon Riski', cls: 'crit' };
}

export default function SevoVaporizer({ dial = 0, fi = 0, et = 0, mac = 0, mac1 = 2.0, active = true, disabled = false, onChange }) {
  const dialRef = useRef(null);
  const draggingRef = useRef(false);
  const val = clamp(Number(dial) || 0, 0, MAX_SEVO);
  const deg = pctToDeg(val);
  const st = macStatus(mac);

  const updateFromPointer = useCallback((clientX, clientY) => {
    if (disabled || !dialRef.current) return;
    const rect = dialRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rad = Math.atan2(clientY - cy, clientX - cx);
    let angleDeg = (rad * 180) / Math.PI + 90; // 0 deg = top (12 o'clock)
    if (angleDeg > 180) angleDeg -= 360;
    const clamped = clamp(angleDeg, MIN_DEG, MAX_DEG);
    const next = Number(degToPct(clamped).toFixed(1));
    onChange?.(next);
  }, [disabled, onChange]);

  const onPointerDown = (e) => {
    if (disabled) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };
  const onPointerMove = (e) => {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };
  const onPointerUp = () => { draggingRef.current = false; };
  const onWheel = (e) => {
    if (disabled) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.2 : -0.2;
    const next = Number(clamp(val + step, 0, MAX_SEVO).toFixed(1));
    onChange?.(next);
  };

  const stepBy = (delta) => {
    if (disabled) return;
    onChange?.(Number(clamp(val + delta, 0, MAX_SEVO).toFixed(1)));
  };

  // SVG arc for active fill
  const R = 64;
  const C = 2 * Math.PI * R;
  const sweepFrac = ((MAX_DEG - MIN_DEG) / 360) * (val / MAX_SEVO);
  const bgFrac = (MAX_DEG - MIN_DEG) / 360;

  return (
    <aside className={`vx-vap ${val > 0 ? 'lit' : ''} ${disabled ? 'off' : ''}`} aria-label="Sevofluran vaporizatörü ve MAC monitörü">
      <div className="vx-vap-head">
        <span className="vx-vap-badge">SEVOFLURAN</span>
        <span className={`vx-vap-led ${val > 0 && active ? 'on' : ''}`} title={val > 0 ? 'Vaporizatör açık' : 'Kapalı'} />
      </div>

      <div
        ref={dialRef}
        className="vx-dial-wrap"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Sevofluran konsantrasyonu (%)"
        aria-valuemin={0}
        aria-valuemax={MAX_SEVO}
        aria-valuenow={val}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); stepBy(0.2); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); stepBy(-0.2); }
        }}
      >
        <svg viewBox="0 0 170 170" className="vx-dial-svg">
          <defs>
            <radialGradient id="vxKnob" cx="40%" cy="35%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="65%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          {/* Scale track */}
          <circle
            cx="85" cy="85" r={R}
            fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="7" strokeLinecap="round"
            strokeDasharray={`${bgFrac * C} ${C}`}
            transform="rotate(135 85 85)"
          />
          {/* Active yellow arc */}
          {val > 0 && (
            <circle
              cx="85" cy="85" r={R}
              fill="none" stroke="#facc15" strokeWidth="7" strokeLinecap="round"
              strokeDasharray={`${sweepFrac * C} ${C}`}
              transform="rotate(135 85 85)"
              style={{ filter: 'drop-shadow(0 0 6px rgba(250,204,21,0.65))' }}
            />
          )}
          {/* Ticks */}
          {TICKS.map((t) => {
            const a = ((pctToDeg(t) - 90) * Math.PI) / 180;
            const x1 = 85 + Math.cos(a) * 53;
            const y1 = 85 + Math.sin(a) * 53;
            const x2 = 85 + Math.cos(a) * 59;
            const y2 = 85 + Math.sin(a) * 59;
            const tx = 85 + Math.cos(a) * 76;
            const ty = 85 + Math.sin(a) * 76;
            const isActiveTick = Math.abs(val - t) < 0.15;
            return (
              <g key={t}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={isActiveTick ? '#facc15' : '#64748b'} strokeWidth={t % 1 === 0 ? 2 : 1.2} />
                <text x={tx} y={ty + 3} textAnchor="middle" fontSize="9" fontWeight="800" fill={isActiveTick ? '#fde047' : '#94a3b8'} fontFamily="ui-monospace, monospace">{t}</text>
              </g>
            );
          })}
          {/* Rotary knob */}
          <g transform={`rotate(${deg} 85 85)`}>
            <circle cx="85" cy="85" r="42" fill="url(#vxKnob)" stroke={val > 0 ? '#eab308' : '#475569'} strokeWidth="2.5" />
            <circle cx="85" cy="85" r="34" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            {/* Pointer notch */}
            <rect x="82.5" y="45" width="5" height="16" rx="2.5" fill="#facc15" style={{ filter: 'drop-shadow(0 0 4px rgba(250,204,21,0.8))' }} />
          </g>
        </svg>
        <div className="vx-dial-readout">
          <strong>{val.toFixed(1)}</strong>
          <span>%</span>
        </div>
      </div>

      <div className="vx-vap-btns">
        <button type="button" onClick={() => stepBy(-0.2)} disabled={disabled || val <= 0} aria-label="Sevofluran azalt"><Minus size={14} /></button>
        <button type="button" className="vx-vap-off" onClick={() => onChange?.(0)} disabled={disabled || val === 0}><Power size={12} />KAPAT</button>
        <button type="button" onClick={() => stepBy(0.2)} disabled={disabled || val >= MAX_SEVO} aria-label="Sevofluran artır"><Plus size={14} /></button>
      </div>

      {/* MAC Readout directly below the vaporizer */}
      <div className={`vx-mac-box ${st.cls}`}>
        <div className="vx-mac-top">
          <span>MAC</span>
          <b>{mac.toFixed(2)}</b>
        </div>
        <div className="vx-mac-status">{st.label}</div>
        <div className="vx-mac-sub">
          <div><small>FiSevo</small><span>{fi.toFixed(2)}%</span></div>
          <div><small>EtSevo</small><span>{et.toFixed(2)}%</span></div>
        </div>
        <div className="vx-mac-foot">
          1 MAC ≈ {mac1.toFixed(1)}% · FiO₂/MV atılımı hızlandırır
        </div>
      </div>
    </aside>
  );
}
