import { useId } from 'react';

const mix = (a, b, t) => {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, '0')).join('')}`;
};

function Hot({ x, y, r = 16, label, on, warn, onClick }) {
  return (
    <g className={`tk-hot ${on ? 'on' : ''} ${warn ? 'warn' : ''}`} onClick={onClick} role="button" tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick?.()}>
      <circle cx={x} cy={y} r={r + 7} className="halo" />
      <circle cx={x} cy={y} r={r} className="core" />
      <text x={x} y={y - r - 10} textAnchor="middle" className="lbl">{label}</text>
    </g>
  );
}

// Hastanın SAĞ kolu izleyicinin SOLUNDA (baş yukarıda, sırtüstü). side='right'|'left' hasta perspektifidir.
const armGeo = (side) => {
  const m = side === 'right' ? (x) => x : (x) => 600 - x;
  return { m, path: `M${m(214)} 212 L${m(140)} 232 L${m(70)} 236`, cuff: [m(180), 221], iv: [m(112), 234], tof: [m(86), 236], hand: [m(58), 238], dir: side === 'right' ? -1 : 1 };
};

export default function PatientStage({
  visual = {}, female, snap, sensors, iv, airway, tube, eyesOpen, pupilMm, signs, surgery, preox, flash, suction, onHot,
}) {
  const uid = useId().replace(/:/g, '');
  const hair = visual.hairColor || '#3b2418';
  const baseSkin = visual.skinBase || '#ecbd9c';
  const cyan = snap.spo2 < 94 ? Math.min(1, (94 - snap.spo2) / 22) : 0;
  const pale = snap.map < 65 ? Math.min(0.6, (65 - snap.map) / 45) : 0;
  let skin = mix(baseSkin, '#7f8fd6', cyan * 0.85);
  skin = mix(skin, '#f1e4dc', pale);
  if (signs.flush) skin = mix(skin, '#ef8d86', 0.5);
  const lips = mix('#c9736f', '#4f5fb8', cyan);
  const breathing = snap.rr > 1 && !snap.arrest;
  const breathDur = breathing ? Math.max(1.2, 60 / snap.rr) : 0;
  const amp = Math.min(1, Math.max(0.35, (snap.vt || 300) / 550));
  const pr = Math.max(2.2, Math.min(7.2, 1.3 + (pupilMm || 3.5) * 0.85));
  const inc = surgery.phaseIdx >= 1 && surgery.phaseIdx <= 3;
  const closed = surgery.phaseIdx === 4;
  const lap = surgery.lap;
  const bleed = Math.min(1, (snap.bleedPct || 0) / 22);
  const arms = ['right', 'left'].map((s) => ({ side: s, g: armGeo(s) }));
  const drapeCol = visual.drapeColor || '#2e7ea8';

  return (
    <svg className="tk-stage-svg" viewBox="0 0 600 640" role="img" aria-label="Ameliyat masasındaki hasta">
      <defs>
        <linearGradient id={`tbl${uid}`} x1="0" x2="1"><stop offset="0" stopColor="#1e293b" /><stop offset="0.5" stopColor="#334155" /><stop offset="1" stopColor="#1e293b" /></linearGradient>
        <linearGradient id={`gown${uid}`} x1="0" x2="1"><stop offset="0" stopColor="#3aa7a0" /><stop offset="1" stopColor="#1f7a85" /></linearGradient>
        <radialGradient id={`face${uid}`} cx="0.5" cy="0.4" r="0.7"><stop offset="0" stopColor={mix(skin, 'ffffff', 0.12)} /><stop offset="1" stopColor={skin} /></radialGradient>
        <radialGradient id={`lamp${uid}`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff7d6" stopOpacity="0.5" /><stop offset="1" stopColor="#fff7d6" stopOpacity="0" /></radialGradient>
        <filter id={`sh${uid}`} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#000" floodOpacity="0.5" /></filter>
      </defs>

      {/* masa */}
      <g filter={`url(#sh${uid})`}>
        <rect x="150" y="14" width="300" height="612" rx="44" fill={`url(#tbl${uid})`} stroke="#475569" strokeWidth="2" />
        <rect x="52" y="196" width="104" height="58" rx="16" fill="#273449" stroke="#475569" />
        <rect x="444" y="196" width="104" height="58" rx="16" fill="#273449" stroke="#475569" />
      </g>
      <ellipse cx="300" cy="104" rx="86" ry="74" fill="#475569" opacity="0.9" />

      {/* kollar */}
      {arms.map(({ side, g }) => {
        const sensorHere = (k) => sensors[k] === side;
        const movementClass = signs.movement ? 'tk-twitch' : '';
        return (
          <g key={side} className={movementClass}>
            <path d={g.path} stroke={skin} strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d={g.path} stroke="rgba(0,0,0,.08)" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" fill="none" transform="translate(0 6)" opacity="0.35" />
            <ellipse cx={g.hand[0]} cy={g.hand[1]} rx="20" ry="17" fill={skin} />
            {/* gown kolu */}
            <path d={`M${g.m(214)} 212 L${g.m(176)} 222`} stroke="url(#gown${uid})" strokeWidth="44" strokeLinecap="round" fill="none" />
            {/* NIBP manşon */}
            {sensorHere('nibpSide') && (
              <g className={signs.nibpInflating ? 'tk-cuff-inflate' : ''}>
                <rect x={g.cuff[0] - 16} y={g.cuff[1] - 26} width="34" height="52" rx="8" fill="#ef4444" stroke="#7f1d1d" transform={`rotate(-14 ${g.cuff[0]} ${g.cuff[1]})`} />
                <path d={`M${g.cuff[0]} ${g.cuff[1] - 26} q ${g.dir * -20} -28 ${g.dir * -20} -56`} stroke="#94a3b8" strokeWidth="3" fill="none" />
              </g>
            )}
            {/* SpO2 probu */}
            {sensorHere('spo2Side') && (
              <g>
                <rect x={g.hand[0] - 12} y={g.hand[1] - 9} width="24" height="18" rx="6" fill="#1e293b" stroke="#64748b" />
                <circle cx={g.hand[0]} cy={g.hand[1]} r="4" className={signs.spo2Blocked ? '' : 'tk-led'} fill="#ef4444" />
                <path d={`M${g.hand[0] + g.dir * -6} ${g.hand[1] - 9} q ${g.dir * 10} -50 ${g.dir * 2} -90`} stroke="#94a3b8" strokeWidth="2.5" fill="none" />
              </g>
            )}
            {/* TOF elektrotları */}
            {sensorHere('tofSide') && (
              <g>
                <circle cx={g.tof[0] - 8} cy={g.tof[1] + 4} r="6" fill="#a78bfa" stroke="#4c1d95" />
                <circle cx={g.tof[0] + 10} cy={g.tof[1] + 4} r="6" fill="#a78bfa" stroke="#4c1d95" />
                <path d={`M${g.tof[0]} ${g.tof[1] + 10} q ${g.dir * 10} 42 ${g.dir * 5} 70`} stroke="#a78bfa" strokeWidth="2" fill="none" />
              </g>
            )}
            {/* IV kanül */}
            {iv[side] && (
              <g>
                <rect x={g.iv[0] - 13} y={g.iv[1] - 10} width="26" height="20" rx="4" fill="#e0f2fe" opacity="0.92" />
                <circle cx={g.iv[0]} cy={g.iv[1]} r="5" fill="#38bdf8" stroke="#0369a1" />
                <path d={`M${g.iv[0]} ${g.iv[1] - 8} q ${g.dir * 26} -70 ${g.dir * 10} -140`} stroke="#bae6fd" strokeWidth="3" fill="none" className={flash ? 'tk-iv-flash' : ''} />
              </g>
            )}
          </g>
        );
      })}

      {/* gövde + nefes */}
      <g className={breathing ? 'tk-breath' : ''} style={breathing ? { animationDuration: `${breathDur}s`, '--amp': 1 + 0.035 * amp } : undefined}>
        <path d="M208 196 Q300 176 392 196 L404 352 Q300 372 196 352 Z" fill={`url(#gown${uid})`} stroke="#155e63" strokeWidth="2" />
        <path d="M250 198 Q300 222 350 198" stroke="#166b73" strokeWidth="3" fill="none" />
        {sensors.ecg && (
          <g>
            {[[252, 236], [348, 236], [278, 318]].map(([x, y], i) => (
              <g key={i}><circle cx={x} cy={y} r="9" fill="#f8fafc" stroke="#94a3b8" /><circle cx={x} cy={y} r="3" fill="#64748b" /></g>
            ))}
            <path d="M348 236 Q470 214 600 200" stroke="#4ade80" strokeWidth="2.5" fill="none" />
            <path d="M252 236 Q380 170 600 186" stroke="#facc15" strokeWidth="2.5" fill="none" />
            <path d="M278 318 Q440 300 600 214" stroke="#f87171" strokeWidth="2.5" fill="none" />
          </g>
        )}
      </g>

      {/* drape + operasyon alanı */}
      <path d="M196 352 Q300 372 404 352 L430 620 L170 620 Z" fill={drapeCol} stroke="#1b5878" strokeWidth="2" />
      <path d="M196 352 Q300 372 404 352" stroke="#7dd3fc" strokeWidth="2" opacity="0.4" fill="none" />
      {(surgery.phaseIdx >= 0 || surgery.prepped) && (
        <g>
          <rect x="252" y="392" width="96" height="104" rx="18" fill={surgery.prepped ? '#d49a72' : '#e9c2a3'} stroke="#1b5878" strokeWidth="3" />
          {surgery.prepped && <rect x="252" y="392" width="96" height="104" rx="18" fill="#b45309" opacity="0.28" />}
          {inc && !lap && <path d="M300 408 L300 482" stroke="#dc2626" strokeWidth={4 + bleed * 7} strokeLinecap="round" />}
          {inc && lap && [[300, 418], [270, 444], [330, 444], [300, 472]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#0f172a" stroke="#dc2626" strokeWidth="2" />)}
          {closed && <path d="M300 408 L300 482" stroke="#fda4af" strokeWidth="3" strokeDasharray="4 5" strokeLinecap="round" />}
          {bleed > 0.15 && <ellipse cx="300" cy="462" rx={10 + bleed * 22} ry={6 + bleed * 12} fill="#b91c1c" opacity="0.5" />}
        </g>
      )}
      {surgery.phaseIdx >= 0 && <ellipse cx="300" cy="444" rx="170" ry="140" fill={`url(#lamp${uid})`} pointerEvents="none" />}

      {/* baş */}
      <g className={signs.cough ? 'tk-cough' : ''}>
        {female && <ellipse cx="300" cy="92" rx="74" ry="84" fill={hair} />}
        <ellipse cx="300" cy="106" rx="56" ry="68" fill={`url(#face${uid})`} stroke="rgba(0,0,0,.15)" />
        <ellipse cx="244" cy="110" rx="8" ry="16" fill={skin} />
        <ellipse cx="356" cy="110" rx="8" ry="16" fill={skin} />
        <path d={female ? 'M242 90 Q300 16 358 90 Q340 58 300 56 Q262 58 242 90Z' : 'M246 84 Q300 30 354 84 Q336 62 300 60 Q266 62 246 84Z'} fill={hair} />
        {/* kaşlar */}
        <path d="M268 82 q10 -6 20 -1" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M312 81 q10 -5 20 1" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* gözler */}
        {[278, 322].map((cx) => (eyesOpen ? (
          <g key={cx}>
            <ellipse cx={cx} cy="97" rx="11" ry="7" fill="#f8fafc" />
            <circle cx={cx} cy="97" r="6.2" fill="#6b4a2f" />
            <circle cx={cx} cy="97" r={pr * 0.78} fill="#020617" className="tk-pupil" />
            <circle cx={cx - 2} cy="95" r="1.4" fill="#fff" opacity="0.9" />
          </g>
        ) : (
          <g key={cx}><path d={`M${cx - 11} 97 q11 7 22 0`} stroke={hair} strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
        )))}
        <path d="M300 100 q-6 14 -2 20 q5 3 9 0" stroke="rgba(0,0,0,.22)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M282 140 q18 9 36 0 q-18 -6 -36 0Z" fill={lips} />
        {signs.sweat && [[262, 70], [338, 72], [300, 64], [270, 120]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q4 6 0 9 q-4 -3 0 -9Z`} fill="#bae6fd" opacity="0.85" className="tk-sweat" style={{ animationDelay: `${i * 0.4}s` }} />)}

        {/* BIS sensörü */}
        {sensors.bis && (
          <g>
            <path d="M270 66 Q300 58 330 66 L330 78 Q300 70 270 78Z" fill="#fde68a" stroke="#92400e" opacity="0.95" />
            {[278, 300, 322].map((x) => <circle key={x} cx={x} cy="71" r="3.4" fill="#78350f" />)}
            <path d="M330 72 Q420 70 440 30" stroke="#c084fc" strokeWidth="2.5" fill="none" />
          </g>
        )}

        {/* havayolu */}
        {(airway === 'mask' || airway === 'bvm') && (
          <g className={airway === 'bvm' ? 'tk-bvm' : ''}>
            <path d="M268 94 Q300 84 332 94 Q344 126 300 158 Q256 126 268 94Z" fill="#7dd3fc" opacity="0.5" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="300" cy="150" r="9" fill="#0ea5e9" />
            <path d="M246 104 q-14 6 -20 22 M354 104 q14 6 20 22" stroke="#94a3b8" strokeWidth="3" fill="none" />
            {airway === 'mask' && preox && <path d="M300 158 Q320 200 380 200" stroke="#7dd3fc" strokeWidth="6" fill="none" className="tk-flow" />}
            {airway === 'bvm' && <ellipse cx="396" cy="168" rx="30" ry="24" fill="#22c55e" stroke="#14532d" strokeWidth="2" className="tk-bag" />}
          </g>
        )}
        {airway === 'lma' && (
          <g>
            <ellipse cx="300" cy="140" rx="17" ry="11" fill="#f1f5f9" stroke="#94a3b8" />
            <path d="M300 130 Q334 104 346 50 L346 6" stroke="#e2e8f0" strokeWidth="9" fill="none" strokeLinecap="round" />
            <rect x="338" y="2" width="16" height="14" rx="3" fill="#38bdf8" />
          </g>
        )}
        {airway === 'ett' && (
          <g>
            <path d="M300 140 Q342 126 352 62 L352 6" stroke="#cbd5e1" strokeWidth="8" fill="none" strokeLinecap="round" />
            <path d="M300 140 Q342 126 352 62 L352 6" stroke="#f8fafc" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
            <rect x="344" y="2" width="16" height="14" rx="3" fill="#38bdf8" />
            <rect x="286" y="134" width="30" height="12" rx="3" fill="#e2e8f0" opacity="0.9" />
            {tube === 'esophageal' && <circle cx="300" cy="140" r="3" fill="#fb7185" className="tk-led" />}
          </g>
        )}
        {suction && <path d="M300 146 Q250 170 210 150 L170 150" stroke="#fde68a" strokeWidth="7" fill="none" strokeLinecap="round" className="tk-suction" />}
      </g>

      {/* Etkileşim noktaları */}
      <Hot x={300} y={246} r={17} label="EKG" on={sensors.ecg} onClick={() => onHot('ecg')} />
      <Hot x={300} y={70} r={13} label="BIS" on={sensors.bis} onClick={() => onHot('bis')} />
      <Hot x={300} y={104} r={12} label="Göz / Pupilla" onClick={() => onHot('eyes')} />
      <Hot x={300} y={150} r={13} label="Havayolu" warn={airway === 'none'} on={airway !== 'none'} onClick={() => onHot('airway')} />
      {arms.map(({ side, g }) => (
        <g key={side}>
          <Hot x={g.cuff[0]} y={g.cuff[1]} r={13} label={side === 'right' ? 'Sağ kol' : 'Sol kol'} on={sensors.nibpSide === side || sensors.spo2Side === side || sensors.tofSide === side || iv[side]} onClick={() => onHot('arm', side)} />
        </g>
      ))}
      <text x="24" y="28" className="tk-axis">SAĞ ◄</text>
      <text x="576" y="28" textAnchor="end" className="tk-axis">► SOL</text>
    </svg>
  );
}
