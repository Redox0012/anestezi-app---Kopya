import { Activity, AlertTriangle, CheckCircle2, Eye, Hand, Maximize2, MessageSquare, PauseCircle, PlayCircle, Scissors, Stethoscope, Volume2, VolumeX, Wind } from 'lucide-react';
import PatientSvg from './PatientSvg.jsx';
import {
  PixelAirwayCartIcon,
  PixelDrugCartIcon,
  PixelRecordBookIcon,
  PixelSuctionUnitIcon,
  PixelVitalMonitorIcon,
} from './PixelProps.jsx';

export const SURGERY_PHASES = [
  { id: 'prep', label: 'Hazırlık' },
  { id: 'incision', label: 'İnsizyon' },
  { id: 'exploration', label: 'Eksplorasyon' },
  { id: 'hemostasis', label: 'Hemostaz' },
  { id: 'closure', label: 'Kapatma' },
];

export default function OperatingRoomScene({
  caseData,
  snap,
  vent,
  airway,
  preoxActive,
  commandResponse,
  bolusFlash,
  drugToast,
  interactionFeedback,
  monitorSoundOn,
  onToggleMonitorSound,
  sensors,
  ivArms,
  ivActive,
  infusionCount = 0,
  suctionActive = false,
  nibpInflating,
  spo2Blocked,
  surgeryState,
  onCallSurgery,
  onToggleSurgeryPause,
  onOpenStethoscope,
  onCommandEye,
  onCommandHand,
  onTriggerNibp,
  onHotspot,
  onOpenHistory,
  onOpenMonitor,
  onOpenVentilator,
  onOpenRecord,
  onOpenDrugCart,
  onOpenSuction,
  onOpenAirwayTray,
}) {
  const ecgOn = Boolean(sensors.ecg);
  const spo2On = Boolean(sensors.spo2Side) && !spo2Blocked;
  const nibpOn = Boolean(sensors.nibpSide);
  const etco2On = airway === 'ETT' || airway === 'LMA';

  const hr = ecgOn ? Math.round(snap?.hr ?? caseData.initialVitals.hr) : null;
  const spo2 = spo2On ? Math.round(snap?.spo2 ?? 98) : null;
  const sbp = nibpOn ? Math.round(snap?.sbp ?? caseData.initialVitals.bpSys) : null;
  const dbp = nibpOn ? Math.round(snap?.dbp ?? caseData.initialVitals.bpDia) : null;
  const etco2 = etco2On ? Math.round(snap?.etco2 ?? 36) : null;
  const mac = etco2On ? Number(snap?.mac ?? 0).toFixed(2) : '--';

  const rr = snap?.rr ?? vent.rate;
  const breathDur = rr > 1 ? `${Math.max(1.3, Math.min(8, 60 / rr)).toFixed(2)}s` : '0s';
  const alarm = (spo2 !== null && spo2 < 90) || (hr !== null && (hr < 45 || hr > 130)) || (nibpOn && (snap?.map ?? 80) < 58);
  const pt = caseData.patient;
  const bgShort = caseData.bloodGas.slice(0, 3).map((b) => `${b.label} ${b.value}`).join(' · ');
  const sameArm = Boolean(sensors.spo2Side && sensors.nibpSide && sensors.spo2Side === sensors.nibpSide);
  const macVal = Number(snap?.mac ?? 0);
  const lowMacWarn = surgeryState?.active && !surgeryState?.paused && macVal < 0.55;
  const highMacWarn = macVal > 1.6;
  const critAlarm = (spo2 !== null && spo2 < 88) || (nibpOn && (snap?.map ?? 80) < 55) || (etco2On && (snap?.rr ?? 12) < 2);
  const stageBorder = critAlarm
    ? 'ring-2 ring-rose-500/80 shadow-[0_0_35px_rgba(244,63,94,0.35)]'
    : alarm
      ? 'ring-2 ring-amber-400/70'
      : '';
  const anyIvOpen = ivArms.left.open || ivArms.right.open;

  return (
    <div className={`rm-stage ${stageBorder}`}>
      <div className="rm-floor-grid" />

      {/* Üst Satır: Kompakt Hasta Özet Kartı + Köşe Mini Monitör */}
      <div className="rm-topbar">
        <button type="button" onClick={onOpenHistory} className="rm-patient-pill" title="Detaylı öykü ve kan gazı için tıklayın">
          <div className="w-9 h-9 rounded bg-cyan-500/20 border-2 border-cyan-400/50 flex items-center justify-center shrink-0">
            <Stethoscope className="w-5 h-5 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-slate-100 truncate">{pt.operation}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                {pt.age} · {pt.sex} · {pt.weight} kg · {pt.height} cm
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-400">
              <span><strong className="text-slate-300">Kan Gazı:</strong> {bgShort}</span>
              <span className={/yok/i.test(pt.allergy) ? 'text-emerald-300/90' : 'text-rose-300 font-bold'}>
                <strong>Alerjen:</strong> {pt.allergy}
              </span>
              <span className="text-cyan-400 underline decoration-dotted">Detaylı öykü →</span>
            </div>
          </div>
        </button>

        {/* Köşede sürekli açık küçük monitör */}
        <div className={`rm-mini-monitor ${alarm ? 'is-alarm' : ''}`}>
          <button
            type="button"
            onClick={onOpenMonitor}
            className="w-full text-left"
            title="Tam vital monitörü açmak için tıklayın"
          >
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              <span className="flex items-center gap-1 text-cyan-300">
                <Activity className="w-3.5 h-3.5 animate-pulse" /> Vital Monitör
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                Büyüt <Maximize2 className="w-3 h-3" />
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono">
              <div>
                <span className="text-[10px] text-emerald-400 font-bold block">HR</span>
                <span className="text-lg font-black text-emerald-300 leading-none">{hr ?? '--'}</span>
                <span className="text-[10px] text-emerald-500 ml-1">bpm</span>
              </div>
              <div>
                <span className="text-[10px] text-cyan-400 font-bold block">SpO₂</span>
                <span className={`text-lg font-black leading-none ${spo2Blocked ? 'text-amber-300' : 'text-cyan-300'}`}>
                  {spo2Blocked ? 'PARAZİT' : (spo2 ?? '--')}
                </span>
                {!spo2Blocked && <span className="text-[10px] text-cyan-500 ml-1">%</span>}
              </div>
              <div>
                <span className="text-[10px] text-rose-400 font-bold block">NIBP {nibpInflating ? '(Ölçüyor)' : ''}</span>
                <span className="text-sm font-black text-rose-300 leading-none">{nibpOn ? `${sbp}/${dbp}` : '--/--'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-300 font-bold block">EtCO₂ / MAC</span>
                <span className="text-sm font-black text-slate-100 leading-none">{etco2 ?? '--'}</span>
                <span className="text-[11px] font-bold text-amber-300 ml-1.5">{mac}</span>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 mt-1.5">
            {nibpOn && (
              <button
                type="button"
                onClick={onTriggerNibp}
                disabled={nibpInflating}
                className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-[10px] font-bold text-rose-300 border border-rose-500/30"
              >
                {nibpInflating ? 'Manşon Şişiyor...' : 'NIBP Ölç'}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMonitorSound}
              title={monitorSoundOn ? 'Nabız bip ve alarm sesini kapat' : 'Nabız bip ve alarm sesini aç'}
              className={`px-2 py-1 rounded text-[10px] font-bold border flex items-center gap-1 ${
                monitorSoundOn
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {monitorSoundOn ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              {monitorSoundOn ? 'Ses Açık' : 'Sessiz'}
            </button>
          </div>

          {sameArm && (
            <div className="mt-1.5 text-[10px] text-amber-300 bg-amber-500/15 border border-amber-500/40 rounded px-2 py-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>{spo2Blocked ? 'Aynı kol ölçümü: SpO₂ kesildi!' : 'Manşon & SpO₂ aynı kolda'}</span>
            </div>
          )}
          {(lowMacWarn || highMacWarn) && (
            <div className="mt-1.5 text-[10px] text-rose-200 bg-rose-500/20 border border-rose-500/40 rounded px-2 py-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>{lowMacWarn ? 'Düşük MAC · Farkındalık Riski' : 'Yüksek MAC · Hipotansiyon Riski'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Cerrahi Ekip Durum Çubuğu & Cerrah Replikleri */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 bg-slate-950/85 border-2 border-slate-800 rounded px-3 py-2 my-1">
        <div className="flex flex-wrap items-center gap-2">
          {!surgeryState?.active ? (
            <button
              type="button"
              onClick={onCallSurgery}
              className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition"
            >
              <Scissors className="w-3.5 h-3.5" /> Cerrahi Ekibi Çağır
            </button>
          ) : surgeryState.completed ? (
            <span className="px-3 py-1.5 rounded bg-emerald-500/20 border-2 border-emerald-400 text-emerald-200 font-black text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Ameliyat Tamamlandı (Uyandırma Fazı)
            </span>
          ) : (
            <button
              type="button"
              onClick={onToggleSurgeryPause}
              className={`px-3 py-1.5 rounded font-black text-xs flex items-center gap-1.5 border-2 transition ${
                surgeryState.paused
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 hover:bg-emerald-500/30'
                  : 'bg-rose-500/20 border-rose-400/60 text-rose-200 hover:bg-rose-500/30'
              }`}
            >
              {surgeryState.paused ? <PlayCircle className="w-4 h-4" /> : <PauseCircle className="w-4 h-4" />}
              {surgeryState.paused ? 'Cerrahiye Devam Et' : 'Cerrahiyi Durdur / Mola İste'}
            </button>
          )}

          {surgeryState?.active && (
            <div className="flex items-center gap-1 flex-wrap">
              {SURGERY_PHASES.map((ph, idx) => {
                const done = surgeryState.completed || idx < surgeryState.phaseIndex;
                const current = !surgeryState.completed && idx === surgeryState.phaseIndex;
                return (
                  <span
                    key={ph.id}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      current
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : done
                          ? 'bg-slate-800 border-slate-700 text-slate-400 line-through'
                          : 'bg-slate-950 border-slate-800/80 text-slate-500'
                    }`}
                  >
                    {ph.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {surgeryState?.remark && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200 bg-amber-500/15 border border-amber-400/40 rounded px-3 py-1">
            <MessageSquare className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Cerrah: “{surgeryState.remark}”</span>
          </div>
        )}
      </div>

      {/* Orta Alan: Pixel Anestezi Cihazı + Canlı Pixel Hasta + Sağ Ekipman Paneli */}
      <div className="rm-arena">
        {/* Sol: Pixel-Art Anestezi Cihazı & Yanındaki Vital Ekran */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onOpenVentilator}
            className="rm-prop-btn w-full max-w-[175px]"
            title="Ventilatör, körük ve sevofluran ayarlarını aç"
          >
            <svg viewBox="0 0 140 164" shapeRendering="crispEdges" className="rm-pixel-svg w-32 h-auto">
              {/* Pixel gövde */}
              <rect x="20" y="12" width="100" height="140" fill="#334155" />
              <rect x="24" y="16" width="92" height="132" fill="#1e293b" />
              {/* Ekran */}
              <rect x="28" y="20" width="56" height="40" fill="#020617" />
              <rect x="32" y="40" width="10" height="2" fill="#4ade80" />
              <rect x="42" y="32" width="4" height="10" fill="#4ade80" />
              <rect x="46" y="40" width="12" height="2" fill="#4ade80" />
              <rect x="58" y="28" width="4" height="14" fill="#4ade80" />
              <rect x="62" y="40" width="18" height="2" fill="#4ade80" />
              {/* Pixel Körük */}
              <rect x="88" y="20" width="24" height="44" fill="#0f172a" />
              <rect
                x="92"
                y="26"
                width="16"
                height="34"
                fill={etco2On ? '#38bdf8' : '#475569'}
                className={etco2On && rr > 1 ? 'rm-mini-bellows' : ''}
                style={{ '--breath-dur': breathDur }}
              />
              {/* Pixel Sevo Vaporizatör */}
              <rect x="30" y="70" width="32" height="42" fill="#0f172a" />
              <rect x="34" y="74" width="24" height="10" fill="#eab308" />
              <rect x="38" y="88" width="16" height="16" fill="#334155" />
              <rect x="44" y="92" width="4" height="8" fill="#facc15" />
              <text x="46" y="110" textAnchor="middle" fill="#fde047" fontSize="6.5" fontWeight="900">SEVO</text>
              {/* Pixel Akışmetre */}
              <rect x="68" y="70" width="44" height="42" fill="#0f172a" />
              <rect x="76" y="76" width="4" height="28" fill="#4ade80" />
              <rect x="88" y="76" width="4" height="28" fill="#38bdf8" />
              <rect x="100" y="76" width="4" height="28" fill="#e2e8f0" />
              {/* Çekmece & Tekerlek */}
              <rect x="28" y="118" width="84" height="24" fill="#334155" />
              <rect x="58" y="126" width="24" height="4" fill="#94a3b8" />
              <rect x="32" y="152" width="12" height="8" fill="#475569" />
              <rect x="96" y="152" width="12" height="8" fill="#475569" />
            </svg>
            <span className="rm-prop-label flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-cyan-400" /> Anestezi Cihazı
            </span>
            <span className="text-[10px] text-slate-400">
              {vent.mode} · Sevo {Number(vent.sevo || 0).toFixed(1)}% · FGF {Number(vent.fgf || 3).toFixed(1)} L
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMonitor}
            className="rm-prop-btn w-full max-w-[175px]"
            title="Acil / İdame tarzı tam vital monitörü aç"
          >
            <PixelVitalMonitorIcon alarm={alarm} hrOn={ecgOn} spo2On={spo2On} />
            <span className="rm-prop-label flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-emerald-400" /> Vital Monitör
            </span>
            <span className="text-[10px] text-slate-400">Tam Ekran Monitör →</span>
          </button>
        </div>

        {/* Merkez: 16-bit Pixel-Art Hasta */}
        <div className="relative flex flex-col items-center">
          {drugToast && (
            <div className="mb-1.5 px-3 py-1 rounded bg-emerald-500/25 border-2 border-emerald-400 text-emerald-200 text-xs font-black shadow-lg animate-bounce">
              {drugToast}
            </div>
          )}
          <PatientSvg
            caseData={caseData}
            snap={snap}
            airway={airway}
            preoxActive={preoxActive}
            commandResponse={commandResponse}
            bolusFlash={bolusFlash}
            sensors={sensors}
            ivArms={ivArms}
            ivActive={ivActive}
            nibpInflating={nibpInflating}
            spo2Blocked={spo2Blocked}
            surgeryActive={Boolean(surgeryState?.active)}
            surgeryPaused={Boolean(surgeryState?.paused)}
            surgeryCompleted={Boolean(surgeryState?.completed)}
            bleedingActive={Boolean(surgeryState?.bleedingActive)}
            onHotspot={onHotspot}
          />
        </div>

        {/* Sağ: Pixel-Art Ekipman Cihazları */}
        <div className="flex flex-col gap-2 w-full max-w-[175px]">
          <button type="button" onClick={onOpenAirwayTray} className="rm-prop-btn !border-violet-500/50">
            <PixelAirwayCartIcon active={etco2On} />
            <span className="rm-prop-label">Havayolu Arabası</span>
            <span className="text-[10px] text-violet-200 font-bold">
              {airway === 'Maske / Yok' ? 'Preoksijenasyon / ETT / LMA' : `Aktif: ${airway}`}
            </span>
          </button>

          <button type="button" onClick={onOpenDrugCart} className="rm-prop-btn">
            <PixelDrugCartIcon ivOpen={anyIvOpen} infCount={infusionCount} />
            <span className="rm-prop-label">İlaç & Pompa Kulesi</span>
            <span className="text-[10px] text-slate-400">
              {anyIvOpen ? `İnfüzyon (${infusionCount}) · Sıvı · Bolus` : 'Önce IV Damar Yolu Aç'}
            </span>
          </button>

          <button type="button" onClick={onOpenRecord} className="rm-prop-btn">
            <PixelRecordBookIcon />
            <span className="rm-prop-label">Anestezi Defteri</span>
            <span className="text-[10px] text-slate-400">Kayıt & Vaka Özeti</span>
          </button>

          <button type="button" onClick={onOpenSuction} className="rm-prop-btn !py-1.5">
            <PixelSuctionUnitIcon active={suctionActive} />
            <span className="text-[10px] font-bold text-slate-300">Aspiratör Ünitesi</span>
          </button>
        </div>
      </div>

      {/* Alt Etkileşim Paneli: Oskültasyon & Uyanma Komut Testleri (Havayolu sağ panelde tekilleştirildi) */}
      <div className="relative z-15 border-t-2 border-slate-800 pt-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenStethoscope}
            className="px-3 py-1.5 rounded text-[11px] font-bold border-2 bg-sky-950/80 hover:bg-sky-900/80 border-sky-500/60 text-sky-200 flex items-center gap-1.5"
          >
            <Stethoscope className="w-3.5 h-3.5" /> Akciğerleri Dinle (Steteskop)
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-black uppercase text-amber-300 mr-1">Uyanma Testleri:</span>
            <button
              type="button"
              onClick={onCommandEye}
              className="px-2.5 py-1.5 rounded text-[11px] font-bold border bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-200 flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5" /> Gözünü Aç
            </button>
            <button
              type="button"
              onClick={onCommandHand}
              className="px-2.5 py-1.5 rounded text-[11px] font-bold border bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-200 flex items-center gap-1"
            >
              <Hand className="w-3.5 h-3.5" /> Elini Sık
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className={interactionFeedback ? 'text-cyan-200 font-bold' : ''}>
            {interactionFeedback || 'Etkileşim: Göğüs (EKG), kol (NIBP), parmak (SpO₂), önkol (IV), alın (BIS), bilek (TOF) ve gözlere (Pupilla) tıklayın.'}
          </span>
          <span className="font-mono text-cyan-300">
            Havayolu: {airway} · OAB {nibpOn ? `${Math.round(snap?.map ?? 85)}` : '--'} · BIS {sensors.bis ? Math.round(snap?.bis ?? 45) : '--'} · TOF {sensors.tof ? `${Math.round((1 - (snap?.tof?.block ?? 0)) * 100)}%` : '--'}
          </span>
        </div>
      </div>
    </div>
  );
}
