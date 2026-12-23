import { useEffect, useRef } from 'react';
import { clamp, makeBreath } from './breathModel.js';

function Bellows({ paramsRef, active, agent }) {
  const folds = useRef([]);
  const plate = useRef(null); const readout = useRef(null); const glow = useRef(null); const phaseLabel = useRef(null);
  useEffect(() => {
    const N = 16; const BASE = 318; const TOP = 70; const XL = 62; const XR = 178;
    let raf; let h = 0.95; let last = performance.now(); let phase = 0;
    const draw = (height) => {
      const yPlate = BASE - height * (BASE - TOP);
      const span = BASE - yPlate;
      const bulge = 7 + 5 * (1 - height * 0.6);
      for (let i = 0; i < N; i += 1) {
        const y1 = BASE - (i / N) * span; const y2 = BASE - ((i + 1) / N) * span; const mid = (y1 + y2) / 2;
        folds.current[i]?.setAttribute('d', `M${XL} ${y1.toFixed(1)} Q${XL - bulge} ${mid.toFixed(1)} ${XL} ${y2.toFixed(1)} L${XR} ${y2.toFixed(1)} Q${XR + bulge} ${mid.toFixed(1)} ${XR} ${y1.toFixed(1)} Z`);
      }
      plate.current?.setAttribute('transform', `translate(0 ${(yPlate - 52).toFixed(1)})`);
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const P = paramsRef.current; const dt = Math.min(0.08, (now - last) / 1000); last = now;
      const amp = clamp(P.vt / 1000, 0.1, 0.95);
      let target = 0.12; let inspiring = false;
      if (active && P.rr > 0.5) {
        const b = makeBreath(P); phase += dt; if (phase >= b.ttot) phase -= b.ttot;
        inspiring = phase < b.ti;
        const frac = inspiring ? phase / b.ti : (phase - b.ti) / (b.ttot - b.ti);
        // inspirasyonda körük iner (gaz hastaya gider), ekspirasyonda yeniden dolar
        const fill = inspiring ? 1 - (amp * (1 - Math.exp(-3.2 * frac))) / (1 - Math.exp(-3.2)) : (1 - amp) + amp * (1 - Math.exp(-4 * frac));
        target = clamp(0.1 + fill * 0.85, 0.1, 0.97);
      }
      h += (target - h) * (1 - Math.exp(-dt * 14));
      draw(h);
      if (readout.current) {
        const remainingFraction = clamp((h - 0.1) / 0.85, 0, 1);
        const strokeFraction = clamp((1 - remainingFraction) / Math.max(0.1, amp), 0, 1);
        const delivered = strokeFraction * P.vt;
        readout.current.textContent = active ? `${Math.round(delivered)}` : '--';
      }
      if (phaseLabel.current) { phaseLabel.current.textContent = !active ? 'BEKLEMEDE' : inspiring ? 'İNSPİRASYON' : 'EKSPİRASYON'; phaseLabel.current.setAttribute('fill', inspiring ? '#67e8f9' : '#a7f3d0'); }
      if (glow.current) glow.current.style.opacity = String(active ? (inspiring ? 0.9 : 0.35) : 0.12);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paramsRef, active]);
  const ticks = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg viewBox="0 0 240 400" className="vx-bellows" role="img" aria-label="Anestezi cihazı körüğü">
      <defs>
        <linearGradient id="vxGlass" x1="0" x2="1"><stop offset="0" stopColor="#38bdf8" stopOpacity=".28" /><stop offset=".18" stopColor="#e0f2fe" stopOpacity=".1" /><stop offset=".82" stopColor="#bae6fd" stopOpacity=".05" /><stop offset="1" stopColor="#a78bfa" stopOpacity=".26" /></linearGradient>
        <linearGradient id="vxRubber" x1="0" x2="1"><stop offset="0" stopColor="#0b1220" /><stop offset=".3" stopColor="#334155" /><stop offset=".5" stopColor="#64748b" /><stop offset=".7" stopColor="#334155" /><stop offset="1" stopColor="#0b1220" /></linearGradient>
        <linearGradient id="vxMetal" x1="0" x2="1"><stop offset="0" stopColor="#1e293b" /><stop offset=".35" stopColor="#e2e8f0" /><stop offset=".6" stopColor="#94a3b8" /><stop offset="1" stopColor="#1e293b" /></linearGradient>
        <radialGradient id="vxLed"><stop offset="0" stopColor="#67e8f9" /><stop offset="1" stopColor="#0891b2" stopOpacity="0" /></radialGradient>
        <clipPath id="vxClip"><rect x="52" y="52" width="136" height="276" rx="14" /></clipPath>
      </defs>
      <rect x="34" y="368" width="172" height="20" rx="8" fill="url(#vxMetal)" stroke="#475569" />
      <rect x="44" y="334" width="152" height="38" rx="10" fill="#0f172a" stroke="#334155" />
      <circle ref={glow} cx="120" cy="353" r="26" fill="url(#vxLed)" opacity=".4" />
      <text x="120" y="357" textAnchor="middle" fontSize="9" fontWeight="800" fill="#e0f2fe" fontFamily="ui-monospace,monospace">{agent ? agent.toUpperCase().slice(0, 9) : 'O₂ / HAVA'}</text>
      <rect x="44" y="40" width="152" height="296" rx="20" fill="url(#vxGlass)" stroke="#7dd3fc" strokeOpacity=".7" strokeWidth="2" />
      <g clipPath="url(#vxClip)">
        {Array.from({ length: 16 }, (_, i) => <path key={i} ref={(el) => { folds.current[i] = el; }} fill={i % 2 ? '#1e293b' : 'url(#vxRubber)'} stroke="#0b1220" strokeWidth=".8" />)}
      </g>
      <g ref={plate}>
        <rect x="56" y="43" width="128" height="14" rx="6" fill="url(#vxMetal)" stroke="#64748b" />
        <rect x="66" y="49" width="108" height="4" rx="2" fill="#e0f2fe" opacity=".5" />
        <rect x="104" y="32" width="32" height="12" rx="6" fill="#cbd5e1" stroke="#475569" />
      </g>
      <path d="M52 60 Q48 190 52 320" stroke="#fff" strokeOpacity=".22" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M196 71h22c10 0 12 14 0 14h-22M44 330h-24c-10 0-10 20 0 20h24" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" opacity=".55" />
      <path className="vx-gasflow" d="M196 78h22M44 340h-24" stroke="#ecfeff" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      {ticks.map((i) => { const y = 318 - (i / 10) * 248; return (<g key={i}><line x1="200" x2={i % 5 ? 206 : 212} y1={y} y2={y} stroke="#94a3b8" strokeWidth={i % 5 ? 1 : 1.6} /><text x="217" y={y + 3} fontSize="8" fill="#94a3b8" fontFamily="ui-monospace,monospace">{i * 100}</text></g>); })}
      <text x="120" y="22" textAnchor="middle" fontSize="9" fontWeight="800" fill="#94a3b8" fontFamily="ui-monospace,monospace">TİDAL HACİM · mL</text>
      <text ref={phaseLabel} x="120" y="398" textAnchor="middle" fontSize="10" fontWeight="800" fill="#67e8f9" fontFamily="ui-monospace,monospace">BEKLEMEDE</text>
      <text ref={readout} x="120" y="204" textAnchor="middle" fontSize="30" fontWeight="900" fill="#f8fafc" opacity=".92" fontFamily="ui-monospace,monospace" style={{ paintOrder: 'stroke', stroke: '#020617', strokeWidth: 4 }}>--</text>
    </svg>
  );
}

export default Bellows;

