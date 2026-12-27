import { useState } from 'react';
import { Activity, HeartPulse, Zap, Users, Timer, Syringe, RefreshCw, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';

const fmt = (sec) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, '0')}`;
const RHYTHM_TONE = { vf: 'text-rose-300', pvt: 'text-rose-300', pea: 'text-amber-300', asystole: 'text-slate-300' };

// ACLS arrest paneli:
//  - Arrest öncesi: vital değerlere bağlı risk uyarı çubuğu
//  - Arrest sırasında: adım adım rehberli ACLS şeridi, KPR kalitesi/EtCO₂/CPP/süre, tüm ACLS ilaçları ve 5H/5T hatırlatması
//  - ROSC sonrası: post-arrest stabilizasyon kontrol listesi
export default function ArrestPanel({ arrest, onAction, onDrug, disabled }) {
  const [showCauses, setShowCauses] = useState(false);

  if (!arrest?.occurred) {
    const riskPct = Math.round((arrest?.arrestRisk || 0) * 100);
    if (riskPct < 20) return null;
    const critical = riskPct >= 60;
    return (
      <div role="status" className={`mt-3 rounded-xl border-2 px-4 py-2.5 text-xs ${critical ? 'border-rose-500/80 bg-rose-950/60 text-rose-100' : 'border-amber-500/70 bg-amber-950/45 text-amber-100'}`}>
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="flex items-center gap-1.5 font-black uppercase tracking-wide text-[11px]">
            <AlertTriangle className={`w-4 h-4 ${critical ? 'text-rose-400 animate-pulse' : 'text-amber-400'}`} />
            {critical ? 'ARREST RİSKİ KRİTİK — HEMEN STABİLİZE ET' : 'Deteriorasyon / Arrest Riski Artıyor'}
          </span>
          <span className="font-mono font-black text-[11px]">%{riskPct}</span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden mb-1">
          <div className={`h-full transition-all duration-500 ${critical ? 'bg-rose-500' : 'bg-amber-400'}`} style={{ width: `${riskPct}%` }} />
        </div>
        {arrest?.riskReasons?.length > 0 && (
          <p className="text-[10px] opacity-90">
            Tetikleyen vitaller: <strong>{arrest.riskReasons.join(' · ')}</strong>. Değerler düzelirse risk geriler; hasta ille de arreste girmez.
          </p>
        )}
      </div>
    );
  }

  if (!arrest.active) {
    const rosc = arrest.outcome === 'rosc';
    return (
      <div role="status" className={`mt-3 rounded-xl border-2 px-4 py-3 text-xs ${rosc ? 'border-emerald-500 bg-emerald-950/60 text-emerald-100' : 'border-slate-500 bg-slate-900 text-slate-200'}`}>
        {rosc ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-black text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>ROSC Sağlandı — Post-Arrest Bakım</span>
            </div>
            <p className="text-[11px] text-emerald-100/90">
              1) SpO₂ %94–98 hedefle, aşırı oksijen/hiperventilasyondan kaçın · 2) OAB ≥ 65 mmHg (sıvı/vazopressör) · 3) Altta yatan nedeni kalıcı tedavi et · 4) Yeniden arrest riski yüksek, monitörü yakından izle.
            </p>
          </div>
        ) : (
          <p className="font-bold">Hasta kaybedildi (exitus). Vakayı sonlandırıp ayrıntılı ACLS değerlendirmesini incele.</p>
        )}
      </div>
    );
  }

  const cycleLeft = Math.max(0, arrest.cycleLimit - arrest.cycleSec);
  const cppPct = Math.max(0, Math.min(100, (arrest.cpp / 30) * 100));
  const cppOk = arrest.cpp >= 15;
  const epiDue = arrest.epiCount === 0 || (arrest.lastEpiAgoSec !== null && arrest.lastEpiAgoSec >= 180);
  const epiTooSoon = arrest.lastEpiAgoSec !== null && arrest.lastEpiAgoSec < 120;
  const rhythmKnown = arrest.rhythmChecks > 0;
  const etco2Val = Math.round(arrest.etco2 ?? 0);
  const etco2Ok = arrest.flow && etco2Val >= 10;
  const noFlowLeft = arrest.noFlowLeftSec ?? 0;

  const steps = [
    { label: '1. Kod çağır', done: arrest.codeCalled },
    { label: '2. KPR başlat', done: arrest.cprOn },
    { label: '3. Pedleri bağla', done: arrest.padsOn },
    { label: '4. Ritim kontrolü', done: rhythmKnown },
    { label: arrest.shockable && rhythmKnown ? '5. Şok + Adrenalin' : '5. Adrenalin / KPR', done: (arrest.shockable && arrest.shocks > 0) || (!arrest.shockable && arrest.epiCount > 0) },
    { label: '6. Nedeni düzelt', done: !!arrest.causeFixed },
  ];

  const btn = 'px-2.5 py-1.5 rounded-lg font-black text-[11px] uppercase tracking-wide transition disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <div role="alert" className="mt-3 rounded-xl border-2 border-rose-500 bg-rose-950/75 px-4 py-3 shadow-lg shadow-rose-950/50 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-rose-100 text-xs font-black">
          <HeartPulse className="w-5 h-5 text-rose-400 animate-pulse" />
          <span>KARDİYAK ARREST · {fmt(arrest.sec)}</span>
          <span className={`ml-1 font-mono px-2 py-0.5 rounded bg-slate-950/60 border border-slate-700/70 ${RHYTHM_TONE[arrest.rhythm] || ''}`}>
            {rhythmKnown ? `${arrest.rhythmLabel} · ${arrest.shockable ? 'ŞOKLANABİLİR' : 'ŞOKLANAMAZ'}` : 'Ritim bilinmiyor — kontrol et'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono text-slate-200">
          <span className="flex items-center gap-1"><Timer className="w-3 h-3 text-amber-300" /> döngü <b>{fmt(cycleLeft)}</b></span>
          <span>akışsız kalan <b className={noFlowLeft < 120 ? 'text-rose-300' : 'text-slate-200'}>{fmt(noFlowLeft)}</b></span>
          <span>CCF <b>%{Math.round(arrest.ccf * 100)}</b></span>
          <span>şok <b>{arrest.shocks}</b></span>
          <span className={epiDue ? 'text-emerald-300 font-bold' : epiTooSoon ? 'text-amber-300' : ''}>
            epi <b>{arrest.epiCount}</b>{arrest.lastEpiAgoSec !== null ? ` (${fmt(arrest.lastEpiAgoSec)} önce)` : ''}
          </span>
        </div>
      </div>

      {/* Adım adım ACLS rehber şeridi */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
        {steps.map((st) => (
          <div key={st.label} className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold ${st.done ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200' : 'border-slate-700/70 bg-slate-950/50 text-slate-400'}`}>
            <CheckCircle2 className={`w-3 h-3 shrink-0 ${st.done ? 'text-emerald-400' : 'text-slate-600'}`} />
            <span className="truncate">{st.label}</span>
          </div>
        ))}
      </div>

      {/* Canlı KPR kalitesi: CPP + EtCO2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="flex justify-between text-[10px] font-mono text-slate-300 mb-1">
            <span>Koroner perfüzyon basıncı (hedef ≥ 15 mmHg)</span>
            <span className={cppOk ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>{arrest.flow ? `${arrest.cpp.toFixed(0)} mmHg` : 'akış yok'}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
            <div className={`h-full transition-all ${cppOk ? 'bg-emerald-400' : 'bg-rose-500'}`} style={{ width: `${cppPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] font-mono text-slate-300 mb-1">
            <span>KPR EtCO₂ (kalite hedefi ≥ 10 mmHg; ani artış = ROSC)</span>
            <span className={etco2Ok ? 'text-cyan-300 font-bold' : 'text-amber-300 font-bold'}>{etco2Val} mmHg</span>
          </div>
          <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
            <div className={`h-full transition-all ${etco2Ok ? 'bg-cyan-400' : 'bg-amber-500'}`} style={{ width: `${Math.min(100, (etco2Val / 35) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="text-[10px] text-slate-300 space-y-1">
        <div>
          {!arrest.cprOn
            ? '⚠ KPR yapılmıyor: kan akışı yok, ilaçlar kalbe ulaşmıyor ve akışsız süre işliyor!'
            : !arrest.flow
              ? '⏸ Duraklama (şok/ritim kontrolü): kompresyonlara hemen dön.'
              : `KPR kalitesi %${Math.round(arrest.quality * 100)} · ${arrest.teamPresent ? 'Ekip burada (düşük yorgunluk)' : arrest.codeCalled ? `Ekip geliyor (${fmt(arrest.teamLeftSec || 0)})` : 'Tek kişi — ekip çağır'}`}
          {arrest.fatigueWarn ? ' · ⚠ Kompresör yoruldu — değiştir!' : ''}
          {arrest.ventTooFast ? ' · ⚠ Ventilasyon > 14/dk: hiperventilasyon KPP’yi düşürür (≈10/dk).' : ''}
        </div>
        {arrest.flow && (
          <div className={`font-semibold ${arrest.causeFixed && cppOk && (!arrest.shockable || arrest.shocks > 0) ? 'text-emerald-300' : 'text-amber-200'}`}>
            {arrest.shockable && arrest.shocks === 0
              ? '→ ROSC durumu: Şoklanabilir ritim — pedleri bağlayıp Şok (200 J) uygula.'
              : !cppOk
                ? '→ ROSC durumu: KPP < 15 mmHg — Adrenalin 1 mg IV ver, ekip çağır ve ventilasyon hızını ≈10/dk tut.'
                : !arrest.causeFixed
                  ? '→ ROSC durumu: KPR ve KPP iyi, ancak altta yatan geri döndürülebilir neden (5H/5T) henüz tam düzelmedi.'
                  : '→ ROSC durumu: KPR ve neden tedavisi yerinde — KPR’ye devam et / ritim kontrolü yap, ROSC bekleniyor.'}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={disabled || arrest.codeCalled} onClick={() => onAction('code')} className={`${btn} bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center gap-1`}>
          <Users className="w-3.5 h-3.5" />
          {arrest.codeCalled ? (arrest.teamPresent ? 'Ekip burada' : `Ekip yolda (${fmt(arrest.teamLeftSec || 0)})`) : 'Kod ekibini çağır'}
        </button>
        {arrest.cprOn
          ? <button type="button" disabled={disabled} onClick={() => onAction('cpr-stop')} className={`${btn} bg-slate-700 hover:bg-slate-600 text-slate-100`}>KPR durdur</button>
          : <button type="button" disabled={disabled} onClick={() => onAction('cpr')} className={`${btn} bg-rose-500 hover:bg-rose-400 text-slate-950 flex items-center gap-1 ring-2 ring-rose-300/70`}><Activity className="w-3.5 h-3.5" />KPR başlat</button>}
        <button type="button" disabled={disabled || !arrest.cprOn} onClick={() => onAction('rotate')} className={`${btn} ${arrest.fatigueWarn ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200' : 'bg-slate-700 hover:bg-slate-600 text-slate-100'} flex items-center gap-1`}>
          <RefreshCw className="w-3.5 h-3.5" />Kompresörü değiştir
        </button>
        <button type="button" disabled={disabled || arrest.padsOn} onClick={() => onAction('pads')} className={`${btn} bg-amber-500 hover:bg-amber-400 text-slate-950`}>
          {arrest.padsOn ? 'Pedler bağlı ✓' : 'Defibrilatörü hazırla'}
        </button>
        <button type="button" disabled={disabled} onClick={() => onAction('check')} className={`${btn} bg-violet-500 hover:bg-violet-400 text-slate-950`}>
          Ritim / nabız kontrolü
        </button>
        <button type="button" disabled={disabled} onClick={() => onAction('shock')} className={`${btn} ${rhythmKnown && arrest.shockable ? 'bg-yellow-400 hover:bg-yellow-300 ring-2 ring-yellow-200' : 'bg-yellow-500/70 hover:bg-yellow-400'} text-slate-950 flex items-center gap-1`}>
          <Zap className="w-3.5 h-3.5" />Şok 200 J
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={disabled} onClick={() => onDrug('adrenaline', 1, 'mg')} className={`${btn} ${epiDue ? 'bg-emerald-400 hover:bg-emerald-300 ring-2 ring-emerald-200/70' : 'bg-emerald-600 hover:bg-emerald-500'} text-slate-950 flex items-center gap-1`}>
          <Syringe className="w-3.5 h-3.5" />Adrenalin 1 mg IV
        </button>
        <button type="button" disabled={disabled} onClick={() => onDrug('amiodarone', 300, 'mg')} className={`${btn} bg-emerald-600 hover:bg-emerald-500 text-slate-950`}>Amiodaron 300 mg</button>
        <button type="button" disabled={disabled} onClick={() => onDrug('lidocaine', 100, 'mg')} className={`${btn} bg-teal-600 hover:bg-teal-500 text-slate-950`}>Lidokain 100 mg</button>
        <button type="button" disabled={disabled} onClick={() => onDrug('calcium_chloride', 1000, 'mg')} className={`${btn} bg-cyan-600 hover:bg-cyan-500 text-slate-950`}>CaCl₂ 1 g</button>
        <button type="button" disabled={disabled} onClick={() => onDrug('sodium_bicarbonate', 50, 'mEq')} className={`${btn} bg-cyan-700 hover:bg-cyan-600 text-slate-100`}>Bikarbonat 50 mEq</button>
        <button type="button" disabled={disabled} onClick={() => onDrug('fluid_ringer', 500, 'mL')} className={`${btn} bg-sky-600 hover:bg-sky-500 text-slate-950`}>RL 500 mL</button>
        <button type="button" disabled={disabled} onClick={() => onDrug('lipid_emulsion', 100, 'mL')} className={`${btn} bg-fuchsia-600 hover:bg-fuchsia-500 text-slate-100`}>Intralipid 100 mL</button>
      </div>

      <div className="pt-1 border-t border-rose-500/30">
        <button type="button" onClick={() => setShowCauses((v) => !v)} className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-200 hover:text-white">
          {showCauses ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          Geri Döndürülebilir Nedenler (5H / 5T) &amp; Kısa Kılavuz
        </button>
        {showCauses && (
          <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-slate-300 bg-slate-950/60 rounded-lg p-2.5 border border-rose-500/20">
            <div><strong className="text-rose-200">5H:</strong> Hipoksi (%100 O₂/ETT) · Hipovolemi (sıvı/kan) · Hidrojen/Asidoz (ventilasyon/bikarbonat) · Hipo/Hiperkalemi (Ca²⁺/insülin+dekstroz) · Hipotermi (ısıtma)</div>
            <div><strong className="text-rose-200">5T:</strong> Tansiyon pnömotoraks (iğne dekompresyon) · Tamponad · Toksinler (LAST → Intralipid) · Tromboz (pulmoner/koroner)</div>
            <div className="sm:col-span-2 text-slate-400">
              • Şoklanabilir (VF / nabızsız VT): <strong>Şok → 2 dk KPR → Ritim kontrolü → 2. şok sonrası adrenalin + amiodaron/lidokain</strong>.<br />
              • Şoklanamaz (NEA / asistoli): <strong>Şok verme! KPR + hemen adrenalin (3–5 dk’da bir) + nedeni tedavi et</strong>. İlaçlar yalnızca KPR varken kalbe ulaşır.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
