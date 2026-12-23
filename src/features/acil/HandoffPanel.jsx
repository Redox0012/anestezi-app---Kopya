import { CheckCircle2, ClipboardList, Copy } from 'lucide-react';

export default function HandoffPanel({
  scenario,
  handoffOpen,
  setHandoffOpen,
  handoffReady,
  setHandoffReady,
  handoffAttempted,
  setHandoffAttempted,
  handoffCopied,
  setHandoffCopied,
  handoffCopyError,
  handoffPatientIdentifier,
  setHandoffPatientIdentifier,
  handoffCurrentStatus,
  setHandoffCurrentStatus,
  handoffPendingPlan,
  setHandoffPendingPlan,
  handoffChecklist,
  setHandoffChecklist,
  handoffMissingItems,
  handoffText,
  onPrepare,
  onCopy,
}) {
  return (
    <section className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-950/40 via-slate-900 to-indigo-950/30 p-4 md:p-5 shadow-inner">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-2.5 text-cyan-300">
            <ClipboardList className="h-6 w-6" />
          </div>
          <div>
            <h4 className="font-black text-cyan-100">İsteğe bağlı devir-teslim</h4>
            <p className="text-[11px] leading-relaxed text-slate-400">Özet; öykü, alerjiler, ilaçlar, müdahaleler, yanıt ve güncel ölçümleri bir araya getirir.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setHandoffOpen((open) => !open); setHandoffReady(false); setHandoffCopied(false); }}
            className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-extrabold text-cyan-100 transition hover:bg-cyan-500/25"
          >
            {handoffOpen ? 'Devir-teslim bölümünü kapat' : 'Devir-teslimi hazırla'}
          </button>
          <button
            type="button"
            onClick={() => { setHandoffOpen(false); setHandoffReady(false); setHandoffAttempted(false); }}
            className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-slate-500"
          >
            Şimdi atla
          </button>
        </div>
      </div>

      {handoffOpen && (
        <div className="mt-4 space-y-4 border-t border-cyan-500/20 pt-4">
          <div className="rounded-xl border border-violet-500/25 bg-violet-950/20 p-3 text-[11px] leading-relaxed text-violet-100">
            <strong className="text-violet-300">Aktarılacak vaka bilgileri:</strong> {scenario.title} · {scenario.patient.operation} · {scenario.patient.age} yaş / {scenario.patient.sex} · {scenario.patient.asa}. Aşağıdaki kutuları, bilgileri devralan kişiye aktardığında işaretle.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <label className="space-y-1.5 text-xs font-bold text-slate-300">
              Simülasyon hasta kodu <span className="text-rose-300">*</span>
              <input
                type="text"
                value={handoffPatientIdentifier}
                onChange={(event) => { setHandoffPatientIdentifier(event.target.value); setHandoffReady(false); setHandoffCopied(false); }}
                placeholder="Örn. Vaka-01 (gerçek hasta bilgisi girmeyin)"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="space-y-1.5 text-xs font-bold text-slate-300">
              Mevcut klinik durum <span className="text-rose-300">*</span>
              <textarea
                rows="2"
                value={handoffCurrentStatus}
                onChange={(event) => { setHandoffCurrentStatus(event.target.value); setHandoffReady(false); setHandoffCopied(false); }}
                placeholder="Hastanın şu anki durumu ve müdahaleye yanıtı..."
                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="space-y-1.5 text-xs font-bold text-slate-300 lg:col-span-2">
              Bekleyen işler / izlem planı <span className="text-rose-300">*</span>
              <textarea
                rows="2"
                value={handoffPendingPlan}
                onChange={(event) => { setHandoffPendingPlan(event.target.value); setHandoffReady(false); setHandoffCopied(false); }}
                placeholder="Örn. vital takibini sürdür, sonuç bekle; bekleyen iş yoksa “Yok” yaz."
                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {[
              { key: 'background', text: 'Alerjileri, ek hastalıkları ve düzenli ilaçları aktardım.' },
              { key: 'interventions', text: 'Uygulanan ilaçları/müdahaleleri, zamanlarını ve yanıtı gözden geçirip aktardım.' },
              { key: 'currentStatus', text: 'Güncel vital bulguları ve son kan gazı/laboratuvarı aktardım.' }
            ].map((item) => (
              <label key={item.key} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-[11px] leading-relaxed transition ${handoffChecklist[item.key] ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-100' : 'border-slate-700 bg-slate-950/70 text-slate-300'}`}>
                <input
                  type="checkbox"
                  checked={handoffChecklist[item.key]}
                  onChange={(event) => {
                    setHandoffChecklist((previous) => ({ ...previous, [item.key]: event.target.checked }));
                    setHandoffReady(false);
                    setHandoffCopied(false);
                  }}
                  className="mt-0.5 accent-emerald-400"
                />
                <span>{item.text}</span>
              </label>
            ))}
          </div>

          {handoffAttempted && handoffMissingItems.length > 0 && (
            <div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-100">
              <strong className="mb-1 block">Devir-teslim özeti eksik; tamamlamadan hazırlanamıyor:</strong>
              <ul className="list-inside list-disc space-y-1">
                {handoffMissingItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPrepare}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-cyan-950/40 transition hover:brightness-110"
            >
              Devir-teslim özetini oluştur
            </button>
            {handoffReady && (
              <button
                type="button"
                onClick={onCopy}
                className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/25"
              >
                <Copy className="h-3.5 w-3.5" />
                {handoffCopied ? 'Panoya kopyalandı' : 'Özeti kopyala'}
              </button>
            )}
            {handoffCopyError && <span role="alert" className="text-xs font-semibold text-rose-300">{handoffCopyError}</span>}
          </div>

          {handoffReady && (
            <div className="rounded-xl border border-emerald-500/35 bg-slate-950 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Devir-teslim özeti hazır · kontrol edip sözlü aktar
              </div>
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-slate-200">{handoffText}</pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
