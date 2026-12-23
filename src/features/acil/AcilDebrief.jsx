import { AlertCircle, Award, CheckCircle2, FileCheck, XCircle, Zap } from 'lucide-react';
import HandoffPanel from './HandoffPanel.jsx';

export default function AcilDebrief({
  scenario,
  clinicalContext,
  displayedBloodGas,
  latestBloodGasSample,
  finalScore,
  completionPercentage,
  completedMandatoryActions,
  mandatoryActions,
  missingRequiredActions,
  medicationScore,
  speedScore,
  elapsedTime,
  formatTime,
  riskPenaltyTotal,
  incorrectActionCount,
  offlineDebrief,
  appliedInterventions,
  rawActionLog,
  onRestart,
  handoffProps,
}) {
  return (
    <div className="acil-debrief lg:col-span-12 bg-slate-900 border-2 border-emerald-400/60 rounded-2xl p-5 md:p-6 shadow-2xl relative space-y-6 overflow-hidden">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-emerald-400/25 to-cyan-500/20 text-emerald-300 rounded-xl border border-emerald-400/40 shadow-lg shadow-emerald-950/30">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
              <span>Vaka Sonuç Raporu & Müdahale Analizi</span>
              <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full">
                Tamamlandı
              </span>
            </h3>
            <p className="text-xs text-slate-400">Adımlar bu eğitim senaryosunun kurallarına göre sınıflandırıldı; gerçek protokole uygunluk anlamına gelmez.</p>
          </div>
        </div>

        <button
          onClick={onRestart}
          className="px-4 py-2 bg-gradient-to-r from-emerald-400 to-cyan-500 text-slate-950 text-xs font-black rounded-xl hover:brightness-110 transition-all uppercase tracking-wider"
        >
          Yeniden Başlat
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3">
        <div className="rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-950/80 to-slate-950 p-3 shadow-lg shadow-cyan-950/25">
          <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">Vaka puanı</span>
          <div className="mt-1 text-3xl font-black text-cyan-100">{finalScore}<span className="text-sm text-cyan-400">/100</span></div>
          <span className="text-[10px] text-slate-400">eğitim simülasyonu puanı</span>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/70 to-slate-950 p-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">Klinik adımlar · 60 puan</span>
          <div className="mt-1 flex items-end gap-2">
            <strong className="text-2xl font-black text-emerald-200">{Math.round(completionPercentage * 0.6)}</strong>
            <span className="pb-1 text-[10px] text-slate-400">{completedMandatoryActions.length}/{mandatoryActions.length} zorunlu</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all" style={{ width: `${completionPercentage}%` }} />
          </div>
        </div>
        <div className="rounded-xl border border-teal-500/30 bg-gradient-to-br from-teal-950/50 to-slate-950 p-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-teal-300">İlaç / doz kaydı · 10 puan</span>
          <div className="mt-1 text-2xl font-black text-teal-200">{medicationScore}<span className="text-xs text-teal-400">/10</span></div>
          <span className="text-[10px] text-slate-400">Senaryo referans bandı ve birim</span>
        </div>
        <div className="rounded-xl border border-violet-500/30 bg-gradient-to-br from-violet-950/50 to-slate-950 p-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-violet-300">Hız · 30 puan</span>
          <div className="mt-1 text-2xl font-black text-violet-200">{speedScore}<span className="text-xs text-violet-400">/30</span></div>
          <span className="text-[10px] text-slate-400">süre: {formatTime(elapsedTime)}</span>
        </div>
        <div className="rounded-xl border border-rose-500/30 bg-gradient-to-br from-rose-950/50 to-slate-950 p-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-rose-300">Risk kesintisi</span>
          <div className="mt-1 text-2xl font-black text-rose-200">-{riskPenaltyTotal}</div>
          <span className="text-[10px] text-slate-400">yanlış ilaç / riskli giriş</span>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-950/50 to-slate-950 p-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">Eksik zorunlu adım</span>
          <div className="mt-1 text-2xl font-black text-amber-200">{missingRequiredActions.length}</div>
          <span className="text-[10px] text-slate-400">isteğe bağlı ekip çağrısı hariç</span>
        </div>
        <div className="rounded-xl border border-rose-500/30 bg-gradient-to-br from-rose-950/50 to-slate-950 p-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-rose-300">Eşleşmeyen giriş</span>
          <div className="mt-1 text-2xl font-black text-rose-200">{incorrectActionCount}</div>
          <span className="text-[10px] text-slate-400">simülasyon hedefiyle eşleşmedi</span>
        </div>
      </div>

      <section className="rounded-2xl border border-violet-400/30 bg-gradient-to-br from-violet-950/40 via-slate-900 to-cyan-950/20 p-4 md:p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="rounded-lg bg-violet-400/15 p-2 text-violet-200"><Zap className="w-5 h-5" /></div>
          <div>
            <h4 className="font-black text-violet-100">Çevrimdışı Akıllı Eğitmen</h4>
            <p className="text-[10px] text-violet-200/70">Kural tabanlı vaka analizi · internet/API gerekmez</p>
          </div>
        </div>
        <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
          {offlineDebrief.map((line, index) => <li key={index} className="flex gap-2"><span className="text-violet-300 font-black">•</span><span>{line}</span></li>)}
        </ul>
      </section>

      <p className="text-[10px] leading-relaxed text-slate-500">
        Puan eğitim simülasyonu içindir: zorunlu adımlar 60 puan, ilaç/doz kayıt bandı 10 puan, süre 30 puandır; eşleşmeyen ilaç/birim ve belirli tehlikeli işlem ifadeleri puan kesintisi oluşturur. İsteğe bağlı ekip/uzman çağrıları puan ve tamamlanma şartına dahil edilmez. Bu puan gerçek klinik yeterlilik ölçümü değildir.
      </p>

      <HandoffPanel scenario={scenario} {...handoffProps} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="rounded-xl border border-violet-500/30 bg-violet-950/20 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-violet-300 mb-2">Öykü, riskler ve öğrenme odağı</h4>
          <p className="text-xs leading-relaxed text-slate-200">{clinicalContext.story}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{clinicalContext.actionFocus}</p>
          <p className="mt-3 border-t border-violet-500/20 pt-2 text-[10px] leading-relaxed text-amber-200/90">
            Yapay zekâ desteğiyle hazırlanmış kurgusal eğitim içeriğidir; uzman doğrulaması yapılmamıştır. Gerçek hasta verisi veya klinik karar desteği değildir. Öyküler uygulama içinde sabittir; dış servise veri gönderilmez.
          </p>
          {clinicalContext.references?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
              {clinicalContext.references.map((reference) => (
                <a
                  key={reference.url}
                  href={reference.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] font-bold text-cyan-300 underline decoration-cyan-500/40 underline-offset-2 hover:text-cyan-200"
                >
                  {reference.label}
                </a>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-cyan-500/30 bg-cyan-950/15 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300 mb-2">
            {latestBloodGasSample ? `Son kan gazı örneği · ${latestBloodGasSample.time}` : 'Başlangıç kan gazı / laboratuvar yorumu'}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {displayedBloodGas.map((item) => (
              <span key={item.label} className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] font-mono text-slate-200">
                <span className="text-slate-500">{item.label} </span>{item.value} {item.unit}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-300">{clinicalContext.interpretation}</p>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Bu kurgusal sonuçlar eğitim içindir; laboratuvar referans aralıkları ve hasta başı kararlar klinik bağlama göre uzman ekipçe değerlendirilir.
          </p>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl p-4">
          <h4 className="font-extrabold text-emerald-300 text-xs uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Doğru Uygulanan Adımlar</span>
          </h4>
          <div className="space-y-2 text-xs">
            {appliedInterventions.length === 0 ? (
              <p className="text-slate-500 italic">Doğru adım uygulanmadı.</p>
            ) : (
              appliedInterventions.map((item) => (
                <div key={item.id} className="bg-slate-950 p-2.5 rounded-lg border border-emerald-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-200">{item.label}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded ${item.optional ? 'bg-slate-700 text-slate-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                      {item.optional ? 'İsteğe bağlı' : 'Doğru'}
                    </span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-slate-400 mt-1">
                    {scenario.idealSteps.find((step) => step.step === scenario.requiredActions.findIndex((action) => action.id === item.id) + 1)?.rationale
                      || 'Bu adım senaryonun ekip koordinasyonu ve yeniden değerlendirme hedeflerini destekler.'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-rose-950/30 border border-rose-500/40 rounded-xl p-4">
          <h4 className="font-extrabold text-rose-300 text-xs uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <XCircle className="w-4 h-4 text-rose-400" />
            <span>Eşleşmeyen / Etkisiz Girişler</span>
          </h4>
          <p className="mb-3 text-[10px] leading-relaxed text-slate-400">
            “Etkisiz” yalnızca bu simülasyonun beklenen adımlarıyla eşleşmediğini belirtir; gerçek klinik uygunluk değerlendirmesi değildir.
          </p>
          <div className="space-y-2 text-xs">
            {incorrectActionCount === 0 ? (
              <p className="text-slate-500 italic">Gereksiz hamle yapılmadı.</p>
            ) : (
              rawActionLog.filter((action) => !action.isCorrect).map((item, idx) => (
                <div key={idx} className="bg-slate-950 p-2.5 rounded-lg border border-rose-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-rose-200">{item.label}</span>
                    <span className="text-[10px] font-black bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded">Etkisiz</span>
                  </div>
                  {item.riskPenalty > 0 && (
                    <p className="mt-1 text-[10px] text-rose-300">
                      -{item.riskPenalty} puan · {item.riskReason}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-amber-950/30 border border-amber-500/40 rounded-xl p-4">
          <h4 className="font-extrabold text-amber-300 text-xs uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>Eksik Kalan İdeal Adımlar</span>
          </h4>
          <div className="space-y-2 text-xs">
            {scenario.requiredActions.filter((r) => !appliedInterventions.some((a) => a.id === r.id)).length === 0 ? (
              <p className="text-emerald-400 font-bold">Tüm kritik adımlar eksiksiz tamamlandı!</p>
            ) : (
              scenario.requiredActions.filter((r) => !appliedInterventions.some((a) => a.id === r.id)).map((item) => (
                <div key={item.id} className="bg-slate-950 p-2.5 rounded-lg border border-amber-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-200">{item.label}</span>
                    <span className="text-[10px] font-black bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">Eksik</span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-slate-400 mt-1">
                    {scenario.idealSteps.find((step) => step.step === scenario.requiredActions.findIndex((action) => action.id === item.id) + 1)?.rationale
                      || 'Bu adım vaka hedefleri kapsamında yeniden gözden geçirilmelidir.'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
        <h4 className="font-bold text-cyan-400 mb-3 flex items-center gap-1.5 text-xs uppercase tracking-wider">
          <FileCheck className="w-4 h-4" />
          <span>İdeal Klinik Müdahale Protokol Sırası & Fizyolojik Gerekçeleri</span>
        </h4>
        <div className="space-y-2 text-xs">
          {scenario.idealSteps.map((step) => (
            <div key={step.step} className="bg-slate-900 p-3 rounded-lg border border-slate-800 flex items-start space-x-3">
              <span className="bg-cyan-500 text-slate-950 font-black rounded-full w-5 h-5 flex items-center justify-center shrink-0 text-[10px]">
                {step.step}
              </span>
              <div>
                <span className="font-bold text-slate-100 block">{step.action}</span>
                <span className="text-slate-400 text-[11px]">{step.rationale}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
