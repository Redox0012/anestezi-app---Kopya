import { memo, useMemo } from 'react';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(hexA, hexB, t) {
  const k = clamp(t, 0, 1);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return `rgb(${Math.round(r1 + (r2 - r1) * k)}, ${Math.round(g1 + (g2 - g1) * k)}, ${Math.round(b1 + (b2 - b1) * k)})`;
}

/**
 * 2D oyun karakteri stilinde etkileşimli hasta & ameliyat masası SVG sahnesi.
 * Hotspotlar: göğüs (EKG), sağ/sol kol (NIBP), sağ/sol parmak (SpO2), önkol (IV), alın (BIS), bilek (TOF), göz (Pupilla).
 */
function PatientSvg({
  caseData,
  snap,
  airway = 'ETT',
  preoxActive = false,
  commandResponse = null,
  sensors = { ecg: false, spo2Side: null, nibpSide: null, bis: false, tof: false },
  ivState = { open: false, side: 'right', infusionActive: false, fluidActive: false },
  nibpInflating = false,
  spo2Blocked = false,
  surgeryActive = false,
  surgeryPaused = false,
  bleedingActive = false,
  onHotspot,
}) {
  const vp = caseData.visualProfile;
  const rr = snap?.rr ?? 12;
  const vt = snap?.vt ?? 420;
  const spo2 = snap?.spo2 ?? 98;
  const map = snap?.map ?? 85;
  const bis = snap?.bis ?? 45;
  const hr = snap?.hr ?? 78;
  const sym = snap?.S ?? 1;
  const mac = snap?.mac ?? 0;
  const nmbBlock = snap?.tof?.block ?? 0;

  const isApneic = rr < 1.5 || vt < 40;
  const breathDur = isApneic ? '0s' : `${clamp(60 / rr, 1.3, 8).toFixed(2)}s`;
  const breathScale = isApneic ? 1 : 1 + clamp((vt / 500) * 0.045, 0.018, 0.075);

  const cyanosis = clamp((92 - spo2) / 18, 0, 1);
  const pallor = clamp((68 - map) / 28, 0, 1);
  const sweating = sym > 1.28 || (bis > 60 && hr > 105);
  const lightAnesthesia = (bis > 65 && nmbBlock < 0.7) || commandResponse === 'eyes';
  const handActive = lightAnesthesia || commandResponse === 'hand';
  const grimace = (bis > 58 && sym > 1.18) || cyanosis > 0.45;

  const skinColor = useMemo(() => {
    let c = vp.skinBase;
    if (pallor > 0.05) c = mixColor(c, '#d8dde6', pallor * 0.65);
    if (cyanosis > 0.05) c = mixColor(c, '#8b93c9', cyanosis * 0.42);
    return c;
  }, [vp.skinBase, pallor, cyanosis]);

  const lipColor = useMemo(() => {
    const baseLip = '#c96f73';
    if (cyanosis > 0.05) return mixColor(baseLip, '#5b4ca8', cyanosis * 0.85);
    if (pallor > 0.15) return mixColor(baseLip, '#b49ba0', pallor * 0.5);
    return baseLip;
  }, [cyanosis, pallor]);

  const nailColor = useMemo(() => {
    if (cyanosis > 0.05) return mixColor('#f2c2c2', '#4f46a5', cyanosis * 0.9);
    if (pallor > 0.15) return mixColor('#f2c2c2', '#e2e8f0', pallor * 0.55);
    return '#f2c2c2';
  }, [cyanosis, pallor]);

  const bodyW = vp.bodyScale;
  const torsoRx = 52 * bodyW;
  const armOffset = 58 * bodyW;
  const leftArmY = 160 - armOffset - 16;
  const rightArmY = 160 + armOffset - 6;

  return (
    <div className="rm-patient-wrap">
      <svg
        viewBox="0 0 560 320"
        className="w-full h-auto drop-shadow-[0_18px_35px_rgba(2,6,23,0.75)] select-none"
        role="img"
        aria-label={`${caseData.patient.age} ${caseData.patient.sex} hasta`}
      >
        <defs>
          <linearGradient id="rm-table-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="rm-sheet-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="rm-drape-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={vp.drapeColor} />
            <stop offset="100%" stopColor="#0b132b" stopOpacity="0.92" />
          </linearGradient>
          <radialGradient id="rm-or-spot" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="280" cy="160" rx="250" ry="135" fill="url(#rm-or-spot)" />

        {/* Ameliyat Masası */}
        <rect x="65" y="42" width="430" height="236" rx="24" fill="url(#rm-table-grad)" stroke="#334155" strokeWidth="3" />
        <rect x="78" y="54" width="404" height="212" rx="18" fill="url(#rm-sheet-grad)" stroke="#475569" strokeWidth="1.2" />
        <rect x="172" y="16" width="136" height="32" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
        <rect x="172" y="272" width="136" height="32" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
        <ellipse cx="122" cy="160" rx="34" ry="44" fill="#334155" stroke="#64748b" strokeWidth="1.5" />

        {/* Bacaklar & Örtü */}
        <g>
          <rect x="315" y={160 - 30 * bodyW} width="142" height={24 * bodyW} rx="12" fill={skinColor} opacity="0.88" />
          <rect x="315" y={160 + 6 * bodyW} width="142" height={24 * bodyW} rx="12" fill={skinColor} opacity="0.88" />
          <rect x="275" y={160 - 54 * bodyW} width="192" height={108 * bodyW} rx="18" fill="url(#rm-drape-grad)" stroke="#38bdf8" strokeOpacity="0.25" strokeWidth="1.5" />
          <line x1="295" y1={160 - 46 * bodyW} x2="295" y2={160 + 46 * bodyW} stroke="#e2e8f0" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="6 6" />

          {/* Cerrahi ekip çağrıldığında yeşil steril cerrahi örtü ve ameliyat bölgesi */}
          {surgeryActive && (
            <g>
              <rect
                x="232"
                y={160 - 62 * bodyW}
                width="242"
                height={124 * bodyW}
                rx="16"
                fill="#15803d"
                fillOpacity="0.92"
                stroke="#4ade80"
                strokeWidth="2"
              />
              {/* Steril fenestrasyon (ameliyat penceresi) */}
              <rect
                x="278"
                y={160 - 24 * bodyW}
                width="74"
                height={48 * bodyW}
                rx="10"
                fill={skinColor}
                stroke={bleedingActive && !surgeryPaused ? '#ef4444' : '#bbf7d0'}
                strokeWidth="2.2"
              />
              <line x1="292" y1="160" x2="338" y2="160" stroke="#991b1b" strokeWidth="2.5" strokeLinecap="round" />
              {bleedingActive && !surgeryPaused && (
                <g className="animate-pulse">
                  <ellipse cx="315" cy="160" rx="18" ry="11" fill="#dc2626" fillOpacity="0.68" />
                  <circle cx="305" cy="154" r="4" fill="#ef4444" />
                  <circle cx="326" cy="165" r="5" fill="#b91c1c" />
                </g>
              )}
              {surgeryPaused && (
                <rect x="278" y={160 - 24 * bodyW} width="74" height={48 * bodyW} rx="10" fill="#0f172a" fillOpacity="0.45" />
              )}
            </g>
          )}
        </g>

        {/* Gövde + EKG Hotspot */}
        <g
          className={`${isApneic ? 'rm-chest-apnea' : 'rm-chest-active'} rm-hotspot`}
          style={{ '--breath-dur': breathDur, '--breath-scale': breathScale }}
          onClick={() => onHotspot?.('ecg')}
        >
          <title>{sensors.ecg ? 'EKG Elektrotları Takılı (Çıkarmak için tıklayın)' : 'EKG Elektrotlarını Tak (Tıklayın)'}</title>
          <rect
            x="166"
            y={160 - torsoRx}
            width="136"
            height={torsoRx * 2}
            rx={34 * bodyW}
            fill="#164e63"
            stroke="#22d3ee"
            strokeOpacity="0.35"
            strokeWidth="2"
          />
          {sensors.ecg ? (
            <g>
              <path d={`M 205 ${160 - 26 * bodyW} Q 150 ${160 - 65 * bodyW} 90 36`} fill="none" stroke="#ef4444" strokeWidth="1.6" opacity="0.7" />
              <path d={`M 205 ${160 + 26 * bodyW} Q 155 ${160 + 60 * bodyW} 90 42`} fill="none" stroke="#eab308" strokeWidth="1.6" opacity="0.7" />
              <path d={`M 252 ${160 + 22 * bodyW} Q 180 ${160 + 70 * bodyW} 90 48`} fill="none" stroke="#22c55e" strokeWidth="1.6" opacity="0.7" />
              <circle cx="205" cy={160 - 26 * bodyW} r="6" fill="#f8fafc" stroke="#ef4444" strokeWidth="2.2" />
              <circle cx="205" cy={160 + 26 * bodyW} r="6" fill="#f8fafc" stroke="#eab308" strokeWidth="2.2" />
              <circle cx="252" cy={160 + 22 * bodyW} r="6" fill="#f8fafc" stroke="#22c55e" strokeWidth="2.2" />
            </g>
          ) : (
            <g className="rm-hotspot-ring">
              <circle cx="222" cy="160" r="16" fill="#10b981" fillOpacity="0.16" stroke="#34d399" strokeWidth="1.8" strokeDasharray="4 3" />
              <text x="222" y="163" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="800">+ EKG</text>
            </g>
          )}
        </g>

        {/* SOL KOL (Üst taraf) & SAĞ KOL (Alt taraf) */}
        {[
          { side: 'left', y: leftArmY, handY: leftArmY + 11, cuffEdge: -2 },
          { side: 'right', y: rightArmY, handY: rightArmY + 11, cuffEdge: -2 },
        ].map(({ side, y, handY }) => {
          const hasNibp = sensors.nibpSide === side;
          const hasSpo2 = sensors.spo2Side === side;
          const hasIv = ivState.open && ivState.side === side;
          const isLeft = side === 'left';
          return (
            <g key={side}>
              {/* Kol gövdesi */}
              <rect x="182" y={y} width="98" height="22" rx="11" fill={skinColor} stroke="#0f172a" strokeOpacity="0.25" strokeWidth="1.5" />

              {/* NIBP Manşon Hotspot */}
              <g className="rm-hotspot" onClick={() => onHotspot?.('nibp', side)}>
                <title>{hasNibp ? `${isLeft ? 'Sol' : 'Sağ'} Kol NIBP Manşonu Takılı (Çıkarmak için tıklayın)` : `${isLeft ? 'Sol' : 'Sağ'} Kola NIBP Manşonu Bağla`}</title>
                {hasNibp ? (
                  <g className={nibpInflating ? 'rm-cuff-inflating' : ''}>
                    <rect x="193" y={y - 3} width="36" height="28" rx="5" fill={nibpInflating ? '#0284c7' : '#334155'} stroke="#94a3b8" strokeWidth="1.4" />
                    <path d={`M 211 ${isLeft ? y - 3 : y + 25} Q 170 ${isLeft ? 8 : 312} 95 ${isLeft ? 14 : 306}`} fill="none" stroke="#64748b" strokeWidth="2.5" />
                  </g>
                ) : (
                  <g className="rm-hotspot-ring">
                    <rect x="196" y={y + 2} width="30" height="18" rx="5" fill="#fb7185" fillOpacity="0.14" stroke="#fb7185" strokeWidth="1.2" strokeDasharray="3 2" />
                    <text x="211" y={y + 14} textAnchor="middle" fill="#fda4af" fontSize="6.5" fontWeight="800">NIBP</text>
                  </g>
                )}
              </g>

              {/* Önkol Damar Yolu (IV) Hotspot */}
              <g className="rm-hotspot" onClick={() => onHotspot?.('iv', side)}>
                <title>{hasIv ? 'Periferik Damar Yolu Açık (İnfüzyon/Sıvı/Bolus için tıklayın)' : `${isLeft ? 'Sol' : 'Sağ'} Önkoldan Damar Yolu Aç`}</title>
                {hasIv ? (
                  <g>
                    <rect x="246" y={y + 6} width="16" height="10" rx="2.5" fill={ivState.infusionActive || ivState.fluidActive ? '#22d3ee' : '#38bdf8'} stroke="#f8fafc" strokeWidth="1.1" />
                    <path d={`M 254 ${isLeft ? y + 6 : y + 16} Q 254 ${isLeft ? 12 : 308} 348 ${isLeft ? 10 : 310}`} fill="none" stroke={ivState.fluidActive || ivState.infusionActive ? '#22d3ee' : '#38bdf8'} strokeWidth="2.2" strokeDasharray={ivState.fluidActive || ivState.infusionActive ? '4 2' : undefined} />
                  </g>
                ) : !ivState.open ? (
                  <g className="rm-hotspot-ring">
                    <circle cx="254" cy={y + 11} r="9" fill="#38bdf8" fillOpacity="0.15" stroke="#38bdf8" strokeWidth="1.3" strokeDasharray="3 2" />
                    <text x="254" y={y + 13.5} textAnchor="middle" fill="#7dd3fc" fontSize="6.5" fontWeight="800">IV</text>
                  </g>
                ) : null}
              </g>

              {/* El Bileği TOF Hotspot (yalnızca sağ kolda göster) */}
              {!isLeft && (
                <g className="rm-hotspot" onClick={() => onHotspot?.('tof')}>
                  <title>{sensors.tof ? 'TOF Sensörü Takılı (Çıkarmak için tıklayın)' : 'TOF (Nöromüsküler) Sensörü Tak'}</title>
                  {sensors.tof ? (
                    <g>
                      <rect x="268" y={y + 3} width="8" height="16" rx="2" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1" />
                    </g>
                  ) : (
                    <g className="rm-hotspot-ring">
                      <circle cx="272" cy={y + 11} r="7" fill="#a855f7" fillOpacity="0.15" stroke="#c084fc" strokeWidth="1.1" strokeDasharray="2 2" />
                      <text x="272" y={y + 13} textAnchor="middle" fill="#d8b4fe" fontSize="5.5" fontWeight="800">TOF</text>
                    </g>
                  )}
                </g>
              )}

              {/* El + Parmaklar + SpO2 Hotspot */}
              <g className={`${handActive ? 'rm-hand-awake' : ''} rm-hotspot`} onClick={() => onHotspot?.('spo2', side)}>
                <title>{hasSpo2 ? `${isLeft ? 'Sol' : 'Sağ'} Parmak SpO₂ Probu Takılı (Çıkarmak için tıklayın)` : `${isLeft ? 'Sol' : 'Sağ'} Parmağa SpO₂ Probu Tak`}</title>
                <ellipse cx="286" cy={handY} rx="13" ry="10" fill={skinColor} />
                {[0, 1, 2, 3].map((f) => (
                  <rect
                    key={f}
                    x={292 + (f === 0 ? -2 : 0)}
                    y={handY - 8 + f * 4.5}
                    width="10"
                    height="3.5"
                    rx="1.8"
                    fill={nailColor}
                  />
                ))}
                {hasSpo2 ? (
                  <g>
                    <rect
                      x="295"
                      y={handY - 4}
                      width="12"
                      height="8"
                      rx="2.5"
                      fill={spo2Blocked ? '#f59e0b' : '#0ea5e9'}
                      stroke="#e0f2fe"
                      strokeWidth="1"
                    />
                    <path d={`M 307 ${handY} Q 340 ${handY} 360 ${isLeft ? 18 : 302}`} fill="none" stroke={spo2Blocked ? '#f59e0b' : '#0ea5e9'} strokeWidth="1.8" opacity="0.75" />
                  </g>
                ) : (
                  <g className="rm-hotspot-ring">
                    <circle cx="301" cy={handY} r="8" fill="#06b6d4" fillOpacity="0.18" stroke="#22d3ee" strokeWidth="1.3" strokeDasharray="3 2" />
                    <text x="301" y={handY + 2.5} textAnchor="middle" fill="#67e8f9" fontSize="5.5" fontWeight="800">SpO₂</text>
                  </g>
                )}
              </g>
            </g>
          );
        })}

        {/* Boyun & Baş + Pupilla & BIS Hotspot */}
        <rect x="148" y="146" width="24" height="28" rx="8" fill={skinColor} />
        <g>
          {vp.hairStyle === 'long' ? (
            <ellipse cx="118" cy="160" rx="34" ry="36" fill={vp.hairColor} />
          ) : (
            <ellipse cx="114" cy="160" rx="28" ry="29" fill={vp.hairColor} opacity="0.85" />
          )}

          <ellipse cx="126" cy="160" rx="28" ry="26" fill={skinColor} stroke="#0f172a" strokeOpacity="0.22" strokeWidth="1.5" />

          {vp.hairStyle === 'long' ? (
            <path d="M 102 142 Q 124 128 145 144 Q 128 136 102 142 Z" fill={vp.hairColor} />
          ) : (
            <path d="M 100 144 Q 112 134 126 138 Q 112 140 100 144 Z" fill={vp.hairColor} />
          )}

          {vp.ageLines && (
            <g stroke="#64748b" strokeOpacity="0.45" strokeWidth="1" fill="none">
              <path d="M 113 145 Q 116 150 113 155" />
              <path d="M 113 165 Q 116 170 113 175" />
            </g>
          )}

          {/* Alın BIS Sensörü Hotspot */}
          <g className="rm-hotspot" onClick={() => onHotspot?.('bis')}>
            <title>{sensors.bis ? 'BIS Sensörü Takılı (Çıkarmak için tıklayın)' : 'Alına BIS Sensörü Tak'}</title>
            {sensors.bis ? (
              <rect x="112" y="146" width="6" height="28" rx="2" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
            ) : (
              <g className="rm-hotspot-ring">
                <rect x="111" y="151" width="8" height="18" rx="2" fill="#eab308" fillOpacity="0.2" stroke="#facc15" strokeWidth="1" strokeDasharray="2 2" />
              </g>
            )}
          </g>

          {/* Kaşlar */}
          <path d={grimace ? 'M 119 144 L 125 148' : 'M 120 145 L 125 145'} stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <path d={grimace ? 'M 119 176 L 125 172' : 'M 120 175 L 125 175'} stroke="#334155" strokeWidth="2" strokeLinecap="round" />

          {/* Gözler: Tıklanınca Pupilla Işık Refleksi Modalı açılır */}
          <g className="rm-hotspot" onClick={() => onHotspot?.('pupil')}>
            <title>Pupilla & Işık Refleksi Muayenesi için gözlere tıklayın</title>
            <circle cx="127" cy="160" r="18" fill="transparent" />
            {lightAnesthesia ? (
              <g className="rm-eyes-open">
                <ellipse cx="127" cy="149" rx="3.6" ry="2.8" fill="#ffffff" />
                <circle cx="127.5" cy="149" r="1.6" fill="#0f172a" />
                <ellipse cx="127" cy="171" rx="3.6" ry="2.8" fill="#ffffff" />
                <circle cx="127.5" cy="171" r="1.6" fill="#0f172a" />
              </g>
            ) : (
              <g stroke="#1e293b" strokeWidth="2" strokeLinecap="round" fill="none">
                <path d="M 125 146 Q 129 149 125 152" />
                <path d="M 125 168 Q 129 171 125 174" />
              </g>
            )}
          </g>

          {/* Dudaklar */}
          <ellipse cx="141" cy="160" rx="3.5" ry={grimace ? 6.5 : 5} fill={lipColor} />

          {/* Havayolu aracı */}
          {airway === 'ETT' && (
            <g>
              <path d="M 142 160 C 154 160 156 198 136 220 C 118 238 82 238 56 232" fill="none" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" opacity="0.88" />
              <circle cx="143" cy="160" r="4" fill="#e2e8f0" stroke="#0284c7" strokeWidth="1.5" />
            </g>
          )}
          {airway === 'LMA' && (
            <g>
              <path d="M 142 160 C 156 160 158 194 136 218 C 116 236 82 238 56 232" fill="none" stroke="#a855f7" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
              <ellipse cx="142" cy="160" rx="6" ry="8" fill="#c084fc" fillOpacity="0.45" stroke="#e9d5ff" strokeWidth="1.3" />
            </g>
          )}
          {airway === 'Maske' && (
            <g>
              <ellipse cx="139" cy="160" rx="11" ry="15" fill="#38bdf8" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="2" />
              {preoxActive && (
                <g className="animate-pulse">
                  <circle cx="147" cy="153" r="3" fill="#bae6fd" fillOpacity="0.6" />
                  <circle cx="152" cy="160" r="4" fill="#7dd3fc" fillOpacity="0.5" />
                  <circle cx="146" cy="167" r="3" fill="#bae6fd" fillOpacity="0.6" />
                </g>
              )}
            </g>
          )}

          {/* Terleme */}
          {sweating && (
            <g className="rm-sweat-drop">
              <path d="M 114 140 Q 111 145 114 147 Q 117 145 114 140 Z" fill="#38bdf8" />
              <path d="M 111 175 Q 108 180 111 182 Q 114 180 111 175 Z" fill="#38bdf8" />
            </g>
          )}
        </g>
      </svg>

      {/* Hastanın altında canlı görsel durum rozetleri */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${isApneic ? 'bg-rose-500/20 border-rose-500/50 text-rose-300' : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'}`}>
          {isApneic ? 'Apne / Solunum Durdu' : `Solunum: ${Math.round(rr)} /dk · VT ${Math.round(vt)} mL`}
        </span>
        {cyanosis > 0.15 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/25 border border-indigo-400/60 text-indigo-200 animate-pulse">
            Siyanoz Belirtisi
          </span>
        )}
        {pallor > 0.15 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-500/25 border border-slate-400/50 text-slate-200">
            Solgunluk / Hipoperfüzyon
          </span>
        )}
        {sweating && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-200">
            Terleme / Sempatik Yanıt
          </span>
        )}
        {lightAnesthesia && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/20 border border-cyan-400/50 text-cyan-200">
            Yüzeyel Anestezi (Göz Kırpma / Parmak Hareketi)
          </span>
        )}
        {surgeryActive && mac < 0.55 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-200">
            Düşük MAC ({mac.toFixed(2)}) · Farkındalık Riski
          </span>
        )}
        {mac > 1.6 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 border border-rose-400/50 text-rose-200">
            Yüksek MAC ({mac.toFixed(2)}) · Hipotansiyon Riski
          </span>
        )}
        {bleedingActive && !surgeryPaused && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-600/30 border border-rose-400 text-rose-200 animate-pulse">
            Aktif Cerrahi Kanama!
          </span>
        )}
      </div>
    </div>
  );
}

export default memo(PatientSvg);
