import { Activity, HeartPulse, Zap, Users, Timer, Syringe, RefreshCw } from 'lucide-react';

const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const RHYTHM_TONE = { vf: 'text-rose-300', pvt: 'text-rose-300', pea: 'text-amber-300', asystole: 'text-slate-300' };

// ACLS arrest paneli: KPR/kod/defibrilatör/ritim kontrolü + ACLS ilaçları. Neden gizlidir (tanı sınavın parçasıdır).
export default function ArrestPanel({ arrest, onAction, onDrug, disabled }) {
  if (!arrest?.occurred) return null;

  if (!arrest.active) {
    const rosc = arrest.outcome === 'rosc';
    return (
      <div role="status" className={`mt-3 rounded-xl border-2 px-4 py-3 text-xs font-bold ${rosc ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100' : 'border-slate-500 bg-slate-900 text-slate-200'}`}>
        {rosc
          ? 'ROSC sağlandı. Post-arrest bakım: oksijenasyon/ventilasyonu ayarla, hemodinamiyi destekle, nedeni tedavi et. Miyokard sersemlemesi ve yeniden arrest riski sürer.'
          : 'Hasta kaybedildi (exitus). Vakayı sonlandırıp değerlendirmeyi incele.'}
      </div>
    );
  }

  const cycleLeft = Math.max(0, arrest.cycleLimit - arrest.cycleSec);
  const cppPct = Math.max(0, Math.min(100, (arrest.cpp / 30) * 100));
  const cppOk = arrest.cpp >= 15;
  const btn = 'px-2.5 py-1.5 rounded-lg font-black text-[11px] uppercase tracking-wide transition disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <div role="alert" className="mt-3 rounded-xl border-2 border-rose-500 bg-rose-950/70 px-4 py-3 shadow-lg shadow-rose-950/50 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-rose-100 text-xs font-black">
          <HeartPulse className="w-5 h-5 text-rose-400 animate-pulse" />
          <span>KARDİYAK ARREST · {fmt(arrest.sec)}</span>
          <span className={`ml-2 font-mono ${RHYTHM_TONE[arrest.rhythm] || ''}`}>Son bilinen ritim: {arrest.rhythmChecks ? arrest.rhythmLabel : 'kontrol et'}</span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-300">
          <span className="flex items-center gap-1"><Timer className="w-3 h-3" /> döngü {fmt(cycleLeft)}</span>
          <span>kompresyon %{Math.round(arrest.ccf * 100)}</span>
          <span>şok {arrest.shocks}</span>
          <span>adrenalin {arrest.epiCount}{arrest.lastEpiAgoSec !== null ? ` (${fmt(arrest.lastEpiAgoSec)} önce)` : ''}</span>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-[10px] font-mono text-slate-300 mb-1">
          <span>Koroner perfüzyon basıncı (hedef ≥ 15 mmHg)</span>
          <span className={cppOk ? 'text-emerald-300' : 'text-rose-300'}>{arrest.flow ? `${arrest.cpp.toFixed(0)} mmHg` : 'akış yok'}</span>
        </div>
        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div className={`h-full transition-all ${cppOk ? 'bg-emerald-400' : 'bg-rose-500'}`} style={{ width: `${cppPct}%` }} />
        </div>
        <div className="mt-1 text-[10px] text-slate-400">
          {!arrest.cprOn ? 'KPR yapılmıyor: kan akışı yok, süre işliyor.' : !arrest.flow ? 'Duraklama (şok/ritim kontrolü): kompresyonlara hemen dön.' : `KPR kalitesi %${Math.round(arrest.quality * 100)}${arrest.teamPresent ? ' (ekip var)' : ' (tek kişi – yorulur, ekip çağır)'}`}
          {arrest.ventTooFast ? ' · Ventilasyon > 14/dk: hiperventilasyon KPP’yi düşürür (≈10/dk).' : ''}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={disabled || arrest.codeCalled} onClick={() => onAction('code')} className={`${btn} bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center gap-1`}><Users className="w-3.5 h-3.5" />{arrest.codeCalled ? (arrest.teamPresent ? 'Ekip burada' : 'Ekip geliyor') : 'Kod ekibini çağır'}</button>
        {arrest.cprOn
          ? <button type="button" disabled={disabled} onClick={() => onAction('cpr-stop')} className={`${btn} bg-slate-700 hover:bg-slate-600 text-slate-100`}>KPR durdur</button>
          : <button type="button" disabled={disabled} onClick={() => onAction('cpr')} className={`${btn} bg-rose-500 hover:bg-rose-400 text-slate-950 flex items-center gap-1`}><Activity className="w-3.5 h-3.5" />KPR başlat</button>}
        <button type="button" disabled={disabled || !arrest.cprOn} onClick={() => onAction('rotate')} className={`${btn} bg-slate-700 hover:bg-slate-600 text-slate-100 flex items-center gap-1`}><RefreshCw className="w-3.5 h-3.5" />Kompresörü değiştir</button>
        <button type="button" disabled={disabled || arrest.padsOn} onClick={() => onAction('pads')} className={`${btn} bg-amber-500 hover:bg-amber-400 text-slate-950`}>{arrest.padsOn ? 'Pedler bağlı' : 'Defibrilatörü hazırla'}</button>
        <button type="button" disabled={disabled} onClick={() => onAction('check')} className={`${btn} bg-violet-500 hover:bg-violet-400 text-slate-950`}>Ritim / nabız kontrolü</button>
        <button type="button" disabled={disabled} onClick={() => onAction('shock')} className={`${btn} bg-yellow-400 hover:bg-yellow-300 text-slate-950 flex items-center gap-1`}><Zap className="w-3.5 h-3.5" />Şok 200 J</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={disabled} onClick={() => onDrug('adrenaline', 1, 'mg')} className={`${btn} bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1`}><Syringe className="w-3.5 h-3.5" />Adrenalin 1 mg IV</button>
        <button type="button" disabled={disabled} onClick={() => onDrug('amiodarone', 300, 'mg')} className={`${btn} bg-emerald-600 hover:bg-emerald-500 text-slate-950`}>Amiodaron 300 mg IV</button>
      </div>
      <p className="text-[10px] text-slate-400 leading-snug">
        Ritim kontrolü her ~2 dk’da yapılır (≤10 sn). VF/pVT → şok; NEA/asistoli → KPR + adrenalin (3–5 dk). Geri döndürülebilir nedeni ara ve tedavi et:
        hipoksi, hipovolemi, hiperkalemi, asidoz, hipotermi, tansiyon pnömotoraks, tamponad, tromboz, toksinler (LAST, ilaçlar). İlaçlar ancak KPR ile dolaşıma ulaşır.
      </p>
    </div>
  );
}
