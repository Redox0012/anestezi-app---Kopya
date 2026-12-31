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
 * 16-bit Pixel-Art Oyun Karakteri stilinde etkileşimli hasta & ameliyat masası SVG sahnesi.
 */
function PatientSvg({
  caseData,
  snap,
  airway = 'Maske / Yok',
  preoxActive = false,
  commandResponse = null,
  bolusFlash = null,
  sensors = { ecg: false, spo2Side: null, nibpSide: null, bis: false, tof: false },
  ivArms = { left: { open: false, gauge: '18G' }, right: { open: false, gauge: '18G' } },
  ivActive = false,
  nibpInflating = false,
  spo2Blocked = false,
  surgeryActive = false,
  surgeryPaused = false,
  surgeryCompleted = false,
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
  const eyesWideOpen = (bis > 76 && nmbBlock < 0.7) || commandResponse === 'eyes';
  const eyesDrowsy = !eyesWideOpen && bis >= 60 && nmbBlock < 0.85;
  const handActive = eyesWideOpen || commandResponse === 'hand';
  const grimace = (bis > 58 && sym > 1.18) || cyanosis > 0.45;

  const skinColor = useMemo(() => {
    let c = vp.skinBase;
    if (pallor > 0.05) c = mixColor(c, '#d8dde6', pallor * 0.65);
    if (cyanosis > 0.05) c = mixColor(c, '#8b93c9', cyanosis * 0.42);
    return c;
  }, [vp.skinBase, pallor, cyanosis]);

  const skinShadow = useMemo(() => mixColor(vp.skinBase, '#6b4c3b', 0.25), [vp.skinBase]);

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

  // Pixel ızgara ölçeği (4px adımlı bloklar)
  const wScale = vp.bodyScale;
  const torsoH = Math.round((96 * wScale) / 4) * 4;
  const torsoY = 160 - torsoH / 2;
  const leftArmY = torsoY - 24;
  const rightArmY = torsoY + torsoH + 4;
  const anyIvOpen = ivArms.left.open || ivArms.right.open;

  return (
    <div className="rm-patient-wrap">
      <svg
        viewBox="0 0 560 320"
        shapeRendering="crispEdges"
        className="rm-pixel-svg w-full h-auto drop-shadow-[0_12px_20px_rgba(2,6,23,0.85)] select-none"
        role="img"
        aria-label={`${caseData.patient.age} ${caseData.patient.sex} hasta`}
      >
        {/* Pixel Ameliyat Lambası Işık Halesi (basamaklı daireler) */}
        <rect x="76" y="36" width="408" height="248" fill="#bae6fd" fillOpacity="0.04" />
        <rect x="116" y="56" width="328" height="208" fill="#bae6fd" fillOpacity="0.05" />

        {/* Pixel Ameliyat Masası */}
        <rect x="64" y="40" width="432" height="240" fill="#0f172a" />
        <rect x="68" y="44" width="424" height="232" fill="#334155" />
        <rect x="76" y="52" width="408" height="216" fill="#1e293b" />
        {/* Masa çarşaf gölgesi */}
        <rect x="84" y="60" width="392" height="200" fill="#0f172a" />
        <rect x="88" y="64" width="384" height="192" fill="#162032" />

        {/* Pixel Kol Destek Tahtaları */}
        <rect x="172" y="16" width="144" height="28" fill="#334155" />
        <rect x="176" y="20" width="136" height="20" fill="#1e293b" />
        <rect x="172" y="276" width="144" height="28" fill="#334155" />
        <rect x="176" y="280" width="136" height="20" fill="#1e293b" />

        {/* Pixel Serum Askısı & Torbası (IV açıkken belirir) */}
        {anyIvOpen && (
          <g>
            <rect x="364" y="8" width="4" height="36" fill="#94a3b8" />
            <rect x="372" y="12" width="24" height="32" fill="#0284c7" />
            <rect x="376" y="16" width="16" height="20" fill={ivActive ? '#38bdf8' : '#7dd3fc'} />
            <rect x="380" y="44" width="4" height="8" fill="#e2e8f0" />
          </g>
        )}

        {/* Pixel Baş Yastığı */}
        <rect x="88" y="116" width="68" height="88" fill="#475569" />
        <rect x="92" y="120" width="60" height="80" fill="#334155" />

        {/* Pixel Bacaklar & Örtü */}
        <g>
          <rect x="308" y={160 - 28} width="148" height="20" fill={skinColor} />
          <rect x="308" y={160 + 8} width="148" height="20" fill={skinColor} />
          {/* Hasta önlük/örtü */}
          <rect x="272" y={torsoY} width="188" height={torsoH} fill="#0e7490" />
          <rect x="276" y={torsoY + 4} width="180" height={torsoH - 8} fill={vp.drapeColor} />
          <rect x="292" y={torsoY + 8} width="4" height={torsoH - 16} fill="#e2e8f0" fillOpacity="0.25" />

          {/* Cerrahi ekip çağrıldığında Pixel Yeşil Steril Örtü; kapatınca steril pansuman */}
          {surgeryActive && !surgeryCompleted && (
            <g>
              <rect x="232" y={torsoY - 8} width="236" height={torsoH + 16} fill="#14532d" />
              <rect x="236" y={torsoY - 4} width="228" height={torsoH + 8} fill="#15803d" />
              <rect x="284" y="136" width="68" height="48" fill={bleedingActive && !surgeryPaused ? '#ef4444' : '#86efac'} />
              <rect x="288" y="140" width="60" height="40" fill={skinColor} />
              <rect x="296" y="158" width="44" height="4" fill="#991b1b" />
              {bleedingActive && !surgeryPaused && (
                <g className="animate-pulse">
                  <rect x="300" y="152" width="16" height="12" fill="#dc2626" />
                  <rect x="320" y="156" width="12" height="12" fill="#b91c1c" />
                </g>
              )}
              {surgeryPaused && (
                <rect x="288" y="140" width="60" height="40" fill="#0f172a" fillOpacity="0.45" />
              )}
              {/* Pixel Cerrahi Mayo Alet Masası */}
              <rect x="442" y="218" width="48" height="32" fill="#334155" />
              <rect x="446" y="222" width="40" height="24" fill="#0284c7" />
              <rect x="452" y="226" width="18" height="3" fill="#e2e8f0" />
              <rect x="452" y="232" width="24" height="3" fill="#cbd5e1" />
              <rect x="452" y="238" width="14" height="3" fill="#e2e8f0" />
            </g>
          )}
          {surgeryCompleted && (
            <g>
              {/* Kapatma sonrası steril gazlı bez pansuman */}
              <rect x="290" y="148" width="52" height="24" fill="#f8fafc" />
              <rect x="294" y="152" width="44" height="16" fill="#e2e8f0" />
              <rect x="302" y="158" width="28" height="4" fill="#94a3b8" />
            </g>
          )}
        </g>

        {/* Pixel Gövde + Göğüs Solunumu + EKG Hotspot */}
        <g
          className={`${isApneic ? 'rm-chest-apnea' : 'rm-chest-active'} rm-hotspot`}
          style={{ '--breath-dur': breathDur, '--breath-scale': breathScale }}
          onClick={() => onHotspot?.('ecg')}
        >
          <title>{sensors.ecg ? 'EKG Elektrotları Takılı (Çıkarmak için tıklayın)' : 'EKG Elektrotlarını Tak (Tıklayın)'}</title>
          <rect x="168" y={torsoY} width="128" height={torsoH} fill="#0e7490" />
          <rect x="172" y={torsoY + 4} width="120" height={torsoH - 8} fill="#155e75" />
          {/* Omuz/yaka pixel detayı */}
          <rect x="168" y={144} width="12" height="32" fill={skinShadow} />

          {sensors.ecg ? (
            <g>
              <rect x="200" y={torsoY + 12} width="12" height="12" fill="#f8fafc" />
              <rect x="202" y={torsoY + 14} width="8" height="8" fill="#ef4444" />
              <rect x="200" y={torsoY + torsoH - 24} width="12" height="12" fill="#f8fafc" />
              <rect x="202" y={torsoY + torsoH - 22} width="8" height="8" fill="#eab308" />
              <rect x="248" y={torsoY + torsoH - 28} width="12" height="12" fill="#f8fafc" />
              <rect x="250" y={torsoY + torsoH - 26} width="8" height="8" fill="#22c55e" />
              {/* Pixel kablolar */}
              <rect x="148" y="36" width="56" height="2" fill="#ef4444" />
              <rect x="148" y="40" width="56" height="2" fill="#eab308" />
              <rect x="148" y="44" width="104" height="2" fill="#22c55e" />
            </g>
          ) : (
            <g className="rm-hotspot-ring">
              <rect x="206" y="144" width="36" height="32" fill="#10b981" fillOpacity="0.22" stroke="#34d399" strokeWidth="2" />
              <text x="224" y="163" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="900">+EKG</text>
            </g>
          )}
        </g>

        {/* SOL KOL (Üst) & SAĞ KOL (Alt) */}
        {[
          { side: 'left', y: leftArmY, isLeft: true },
          { side: 'right', y: rightArmY, isLeft: false },
        ].map(({ side, y, isLeft }) => {
          const hasNibp = sensors.nibpSide === side;
          const hasSpo2 = sensors.spo2Side === side;
          const hasIv = ivArms[side]?.open;
          return (
            <g key={side}>
              {/* Pixel Kol */}
              <rect x="180" y={y} width="100" height="20" fill={skinShadow} />
              <rect x="182" y={y + 2} width="96" height="16" fill={skinColor} />

              {/* NIBP Manşon Hotspot */}
              <g className="rm-hotspot" onClick={() => onHotspot?.('nibp', side)}>
                <title>{hasNibp ? `${isLeft ? 'Sol' : 'Sağ'} Kol NIBP Manşonu Takılı` : `${isLeft ? 'Sol' : 'Sağ'} Kola NIBP Manşonu Bağla`}</title>
                {hasNibp ? (
                  <g className={nibpInflating ? 'rm-cuff-inflating' : ''}>
                    <rect x="192" y={y - 4} width="36" height="28" fill={nibpInflating ? '#0284c7' : '#334155'} />
                    <rect x="196" y={y} width="28" height="20" fill={nibpInflating ? '#38bdf8' : '#475569'} />
                    <rect x="120" y={isLeft ? 12 : 304} width="92" height="4" fill="#64748b" />
                  </g>
                ) : (
                  <g className="rm-hotspot-ring">
                    <rect x="196" y={y + 2} width="28" height="16" fill="#fb7185" fillOpacity="0.2" stroke="#fb7185" strokeWidth="1.5" />
                    <text x="210" y={y + 13} textAnchor="middle" fill="#fda4af" fontSize="6.5" fontWeight="900">NIBP</text>
                  </g>
                )}
              </g>

              {/* Önkol Damar Yolu (IV) Hotspot */}
              <g className="rm-hotspot" onClick={() => onHotspot?.('iv', side)}>
                <title>{hasIv ? `${isLeft ? 'Sol' : 'Sağ'} Kol IV Açık (Yönetmek için tıklayın)` : `${isLeft ? 'Sol' : 'Sağ'} Koldan IV Damar Yolu Aç`}</title>
                {hasIv ? (
                  <g>
                    <rect x="244" y={y + 4} width="16" height="12" fill={bolusFlash === side ? '#4ade80' : ivActive ? '#22d3ee' : '#38bdf8'} />
                    <rect x="248" y={y + 6} width="8" height="8" fill="#f8fafc" />
                    <rect x="252" y={isLeft ? 20 : y + 16} width="3" height={isLeft ? y - 16 : 308 - (y + 16)} fill={bolusFlash === side ? '#4ade80' : '#38bdf8'} />
                    {bolusFlash === side && (
                      <rect x="238" y={y} width="28" height="20" fill="#4ade80" fillOpacity="0.45" className="animate-ping" />
                    )}
                  </g>
                ) : (
                  <g className="rm-hotspot-ring">
                    <rect x="242" y={y + 2} width="20" height="16" fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.5" />
                    <text x="252" y={y + 13} textAnchor="middle" fill="#7dd3fc" fontSize="7" fontWeight="900">IV</text>
                  </g>
                )}
              </g>

              {/* Sağ Bilek TOF Hotspot */}
              {!isLeft && (
                <g className="rm-hotspot" onClick={() => onHotspot?.('tof')}>
                  <title>{sensors.tof ? 'TOF Sensörü Takılı' : 'TOF Sensörü Tak'}</title>
                  {sensors.tof ? (
                    <rect x="268" y={y + 2} width="8" height="16" fill="#a855f7" />
                  ) : (
                    <g className="rm-hotspot-ring">
                      <rect x="266" y={y + 3} width="14" height="14" fill="#a855f7" fillOpacity="0.2" stroke="#c084fc" strokeWidth="1" />
                      <text x="273" y={y + 12} textAnchor="middle" fill="#d8b4fe" fontSize="5.5" fontWeight="900">TOF</text>
                    </g>
                  )}
                </g>
              )}

              {/* Pixel El + Parmaklar + SpO2 Hotspot */}
              <g className={`${handActive ? 'rm-hand-awake' : ''} rm-hotspot`} onClick={() => onHotspot?.('spo2', side)}>
                <title>{hasSpo2 ? `${isLeft ? 'Sol' : 'Sağ'} Parmak SpO₂ Probu Takılı` : `${isLeft ? 'Sol' : 'Sağ'} Parmağa SpO₂ Probu Tak`}</title>
                <rect x="280" y={y + 2} width="16" height="16" fill={skinColor} />
                {[0, 1, 2, 3].map((f) => (
                  <rect key={f} x="296" y={y + 1 + f * 5} width="8" height="3" fill={nailColor} />
                ))}
                {hasSpo2 ? (
                  <g>
                    <rect x="296" y={y + 5} width="12" height="10" fill={spo2Blocked ? '#f59e0b' : '#0ea5e9'} />
                    <rect x="308" y={y + 9} width="44" height="2" fill={spo2Blocked ? '#f59e0b' : '#0ea5e9'} />
                  </g>
                ) : (
                  <g className="rm-hotspot-ring">
                    <rect x="294" y={y + 2} width="20" height="16" fill="#06b6d4" fillOpacity="0.22" stroke="#22d3ee" strokeWidth="1.2" />
                    <text x="304" y={y + 13} textAnchor="middle" fill="#67e8f9" fontSize="6" fontWeight="900">O₂</text>
                  </g>
                )}
              </g>
            </g>
          );
        })}

        {/* Pixel Boyun & Baş */}
        <rect x="148" y="148" width="20" height="24" fill={skinShadow} />
        <g>
          {/* Saç */}
          {vp.hairStyle === 'long' ? (
            <rect x="88" y="124" width="60" height="72" fill={vp.hairColor} />
          ) : (
            <rect x="92" y="128" width="48" height="64" fill={vp.hairColor} />
          )}

          {/* Pixel Kafa */}
          <rect x="100" y="132" width="52" height="56" fill={skinShadow} />
          <rect x="104" y="136" width="44" height="48" fill={skinColor} />

          {/* Saç ön */}
          {vp.hairStyle === 'long' ? (
            <rect x="100" y="132" width="24" height="56" fill={vp.hairColor} />
          ) : (
            <rect x="100" y="132" width="12" height="56" fill={vp.hairColor} />
          )}

          {/* Yaşlı kırışıklık */}
          {vp.ageLines && (
            <g fill="#64748b" fillOpacity="0.55">
              <rect x="116" y="144" width="2" height="8" />
              <rect x="116" y="168" width="2" height="8" />
            </g>
          )}

          {/* Alın BIS Sensörü Hotspot */}
          <g className="rm-hotspot" onClick={() => onHotspot?.('bis')}>
            <title>{sensors.bis ? 'BIS Sensörü Takılı' : 'Alına BIS Sensörü Tak'}</title>
            {sensors.bis ? (
              <rect x="112" y="144" width="6" height="32" fill="#eab308" />
            ) : (
              <g className="rm-hotspot-ring">
                <rect x="111" y="148" width="8" height="24" fill="#eab308" fillOpacity="0.25" stroke="#facc15" strokeWidth="1" />
              </g>
            )}
          </g>

          {/* Kaşlar */}
          <rect x="122" y={grimace ? 146 : 144} width="6" height="3" fill="#334155" />
          <rect x="122" y={grimace ? 171 : 173} width="6" height="3" fill="#334155" />

          {/* Gözler: Tıklanınca Pupilla Işık Refleksi */}
          <g className="rm-hotspot" onClick={() => onHotspot?.('pupil')}>
            <title>Pupilla & Işık Refleksi Muayenesi</title>
            <rect x="120" y="140" width="18" height="40" fill="transparent" />
            {eyesWideOpen ? (
              <g className="rm-eyes-open">
                <rect x="126" y="148" width="6" height="6" fill="#ffffff" />
                <rect x="128" y="150" width="3" height="3" fill="#0f172a" />
                <rect x="126" y="166" width="6" height="6" fill="#ffffff" />
                <rect x="128" y="168" width="3" height="3" fill="#0f172a" />
              </g>
            ) : eyesDrowsy ? (
              <g>
                <rect x="126" y="149" width="5" height="3" fill="#e2e8f0" />
                <rect x="128" y="150" width="2" height="2" fill="#0f172a" />
                <rect x="126" y="167" width="5" height="3" fill="#e2e8f0" />
                <rect x="128" y="168" width="2" height="2" fill="#0f172a" />
              </g>
            ) : (
              <g fill="#1e293b">
                <rect x="127" y="148" width="3" height="6" />
                <rect x="127" y="166" width="3" height="6" />
              </g>
            )}
          </g>

          {/* Pixel Dudaklar */}
          <rect x="140" y="154" width="4" height={grimace ? 14 : 12} fill={lipColor} />

          {/* Havayolu Aracı */}
          {airway === 'ETT' && (
            <g>
              <rect x="142" y="156" width="8" height="8" fill="#e2e8f0" />
              <rect x="144" y="164" width="6" height="48" fill="#38bdf8" />
              <rect x="64" y="212" width="86" height="6" fill="#38bdf8" />
            </g>
          )}
          {airway === 'LMA' && (
            <g>
              <rect x="140" y="152" width="10" height="16" fill="#c084fc" />
              <rect x="144" y="168" width="6" height="44" fill="#a855f7" />
              <rect x="64" y="212" width="86" height="6" fill="#a855f7" />
            </g>
          )}
          {airway === 'Maske' && (
            <g>
              <rect x="134" y="146" width="14" height="28" fill="#38bdf8" fillOpacity="0.4" stroke="#38bdf8" strokeWidth="2" />
              {preoxActive && (
                <g className="animate-pulse">
                  <rect x="150" y="150" width="4" height="4" fill="#bae6fd" />
                  <rect x="154" y="158" width="5" height="5" fill="#7dd3fc" />
                  <rect x="150" y="166" width="4" height="4" fill="#bae6fd" />
                </g>
              )}
            </g>
          )}

          {/* Terleme */}
          {sweating && (
            <g className="rm-sweat-drop">
              <rect x="114" y="140" width="4" height="6" fill="#38bdf8" />
              <rect x="114" y="174" width="4" height="6" fill="#38bdf8" />
            </g>
          )}
        </g>
      </svg>

      {/* Hastanın altında canlı görsel durum rozetleri */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
        <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${isApneic ? 'bg-rose-500/20 border-rose-500/50 text-rose-300' : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'}`}>
          {isApneic ? 'Apne / Solunum Durdu' : `Solunum: ${Math.round(rr)} /dk · VT ${Math.round(vt)} mL`}
        </span>
        {cyanosis > 0.15 && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-indigo-500/25 border border-indigo-400/60 text-indigo-200 animate-pulse">
            Siyanoz Belirtisi
          </span>
        )}
        {pallor > 0.15 && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-slate-500/25 border border-slate-400/50 text-slate-200">
            Solgunluk / Hipoperfüzyon
          </span>
        )}
        {sweating && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-200">
            Terleme / Sempatik Yanıt
          </span>
        )}
        {eyesWideOpen && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-cyan-500/20 border border-cyan-400/50 text-cyan-200">
            Uyanık / Yüzeyel (Göz Açık · Parmak Hareketi)
          </span>
        )}
        {eyesDrowsy && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-200">
            İndüksiyon / Dalıyor (Göz Kapakları Ağırlaştı)
          </span>
        )}
        {surgeryActive && mac < 0.55 && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-200">
            Düşük MAC ({mac.toFixed(2)}) · Farkındalık Riski
          </span>
        )}
        {mac > 1.6 && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 border border-rose-400/50 text-rose-200">
            Yüksek MAC ({mac.toFixed(2)}) · Hipotansiyon Riski
          </span>
        )}
        {bleedingActive && !surgeryPaused && (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-600/30 border border-rose-400 text-rose-200 animate-pulse">
            Aktif Cerrahi Kanama!
          </span>
        )}
      </div>
    </div>
  );
}

export default memo(PatientSvg);
