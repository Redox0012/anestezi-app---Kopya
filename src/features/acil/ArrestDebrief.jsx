// Vaka sonu arrest değerlendirmesi: ACLS adımları, neden, sonuç
const OUTCOME = { rosc: 'ROSC sağlandı', exitus: 'Hasta kaybedildi (exitus)', ongoing: 'Arrest sürerken vaka sonlandı' };

export default function ArrestDebrief({ arrest }) {
  if (!arrest?.occurred) return null;
  return (
    <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-wider text-rose-300">Arrest Yönetimi (ACLS) · {arrest.score}/{arrest.max}</span>
        <span className="text-[10px] font-mono text-slate-300">{OUTCOME[arrest.outcome] || arrest.outcome}</span>
      </div>
      {(arrest.episodes || []).map((ep, i) => (
        <div key={i} className="space-y-1.5">
          <div className="text-[11px] text-slate-300">
            <strong className="text-rose-200">{arrest.episodes.length > 1 ? `Epizod ${i + 1}: ` : ''}Neden: {ep.causeLabel}</strong> · {ep.score}/{ep.max}
          </div>
          <div className="grid gap-1.5">
            {(ep.items || []).map((item) => (
              <div key={item.key} className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${item.got >= item.max ? 'border-emerald-500/40 bg-emerald-950/25' : item.got > 0 ? 'border-amber-500/40 bg-amber-950/20' : 'border-rose-500/40 bg-rose-950/25'}`}>
                <div className="flex justify-between"><span className="font-bold text-slate-200">{item.label}</span><span className="font-mono text-slate-400">{item.got}/{item.max}</span></div>
                <div className="text-[10px] text-slate-400">{item.note}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="text-[10px] text-slate-500">Arrest, hastaya canlı başlanan bir vakada önlenebilir bir sonuç sayılır (−8) ve diğer bileşenler ×0.8 ölçeklenir.</p>
    </div>
  );
}
