import { useState } from 'react';
import { Award, ClipboardList, Plus, X } from 'lucide-react';

export default function AnesthesiaRecordModal({
  caseData,
  records,
  vitalLogs,
  summaryStats,
  onAddNote,
  onClose,
}) {
  const [tab, setTab] = useState('events'); // 'events' | 'vitals' | 'summary'
  const [note, setNote] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) return;
    onAddNote(trimmed);
    setNote('');
  };

  return (
    <div className="tk-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tk-modal-card !max-w-3xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-amber-300" />
            <h2 className="text-sm font-black text-amber-300">Anestezi Defteri & Kayıt Formu</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sekmeler */}
        <div className="flex items-center gap-2 mt-3">
          {[
            ['events', `Olay Kayıtları (${records.length})`],
            ['vitals', `Periyodik Vitaller (${vitalLogs.length})`],
            ['summary', 'Vaka & Performans Özeti'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                tab === id
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'events' && (
          <div className="mt-3 space-y-3">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Manuel anestezi notu veya olay ekle..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Ekle
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {['Hasta hemodinamik stabil', 'Cerrahi ile iletişim kuruldu', 'Ekstübasyon planlanıyor'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onAddNote(preset)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700"
                >
                  + {preset}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 max-h-72 overflow-y-auto text-xs pr-1">
              {records.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-start gap-2.5 rounded-xl px-3 py-2 border ${
                    r.type === 'critical'
                      ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                      : r.type === 'drug'
                        ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                        : r.type === 'surgeon'
                          ? 'bg-sky-950/30 border-sky-500/30 text-sky-200'
                          : 'bg-slate-950/80 border-slate-800 text-slate-200'
                  }`}
                >
                  <span className="font-mono text-cyan-400 shrink-0">{r.at}</span>
                  <span>{r.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'vitals' && (
          <div className="mt-3 max-h-80 overflow-y-auto">
            {vitalLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Henüz periyodik vital kaydı oluşmadı (her 30 sn'de bir kaydedilir).</p>
            ) : (
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                    <th className="py-1.5 px-2">Zaman</th>
                    <th className="py-1.5 px-2">HR</th>
                    <th className="py-1.5 px-2">NIBP</th>
                    <th className="py-1.5 px-2">SpO₂</th>
                    <th className="py-1.5 px-2">EtCO₂</th>
                    <th className="py-1.5 px-2">MAC</th>
                    <th className="py-1.5 px-2">BIS</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {vitalLogs.map((v, idx) => (
                    <tr key={idx} className="border-b border-slate-800/60 text-slate-200">
                      <td className="py-1.5 px-2 text-cyan-300">{v.at}</td>
                      <td className="py-1.5 px-2">{v.hr}</td>
                      <td className="py-1.5 px-2">{v.nibp}</td>
                      <td className="py-1.5 px-2">{v.spo2}</td>
                      <td className="py-1.5 px-2">{v.etco2}</td>
                      <td className="py-1.5 px-2 text-amber-300">{v.mac}</td>
                      <td className="py-1.5 px-2">{v.bis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'summary' && (
          <div className="mt-3 space-y-3 text-xs">
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-amber-300 font-black mb-2">
                <Award className="w-4 h-4" /> Vaka Performans & Kayıt Özeti · {caseData.patient.operation}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Anestezi Süresi</span>
                  <strong className="text-sm font-mono text-cyan-300">{summaryStats.durationText}</strong>
                </div>
                <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Cerrahi Aşama</span>
                  <strong className="text-xs text-emerald-300">{summaryStats.surgeryPhaseLabel}</strong>
                </div>
                <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Toplam IV Sıvı</span>
                  <strong className="text-sm font-mono text-sky-300">{summaryStats.totalFluidMl} mL</strong>
                </div>
                <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Tahmini Kanama</span>
                  <strong className="text-sm font-mono text-rose-300">{summaryStats.bloodLossMl} mL</strong>
                </div>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
              <div className="font-bold text-slate-200 mb-1">Klinik Kontrol Listesi</div>
              {summaryStats.checks.map((c) => (
                <div key={c.label} className="flex items-center justify-between py-1 border-b border-slate-800/60 last:border-0">
                  <span className="text-slate-300">{c.label}</span>
                  <span className={`font-bold ${c.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {c.ok ? 'Tamamlandı' : 'Bekliyor / Eksik'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
