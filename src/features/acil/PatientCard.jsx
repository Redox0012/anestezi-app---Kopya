import { Play, RotateCcw, User } from 'lucide-react';

export default function PatientCard({
  scenario,
  clinicalContext,
  bloodGasSamples,
  displayedBloodGas,
  scenarioStarted,
  onStart,
}) {
  const latestBloodGasSample = bloodGasSamples[bloodGasSamples.length - 1] || null;

  return (
    <div className="patient-panel bg-amber-950/30 rounded-2xl border-2 border-amber-500/40 p-4 shadow-xl flex-1 flex flex-col justify-between backdrop-blur-md">
      <div>
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-amber-500/30">
          <div className="flex items-center space-x-2">
            <User className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-amber-100 text-sm">Hasta Anamnez & Öykü</h2>
          </div>
          <span className="text-xs font-black px-2.5 py-0.5 bg-amber-950 text-amber-300 rounded-lg border border-amber-500/40">
            {scenario.patient.asa}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-amber-500/20">
            <span className="text-amber-400/70 block text-[10px] font-bold">Hasta Profil</span>
            <span className="font-bold text-amber-100">{scenario.patient.age} Yaş / {scenario.patient.sex}</span>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-amber-500/20">
            <span className="text-amber-400/70 block text-[10px] font-bold">Kilo / Boy</span>
            <span className="font-black text-amber-300">{scenario.patient.weight} kg / {scenario.patient.height} cm</span>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div>
            <span className="text-amber-400/80 text-[10px] font-bold uppercase tracking-wider block mb-1">Ameliyat</span>
            <p className="text-slate-200 bg-slate-950/80 p-2.5 rounded-xl border border-amber-500/20 font-medium">{scenario.patient.operation}</p>
          </div>
          <div>
            <span className="text-amber-400 font-black uppercase tracking-wider block mb-1">Aniden Gelişen İntraoperatif Olay</span>
            <p className="text-amber-200 bg-amber-500/10 p-3 rounded-xl border border-amber-500/40 font-semibold leading-relaxed shadow-inner">
              {scenario.symptoms}
            </p>
          </div>
          <div className="bg-slate-950/70 p-3 rounded-xl border border-amber-500/20">
            <span className="text-amber-300 text-[10px] font-black uppercase tracking-wider block mb-1">Kısa Öykü</span>
            <p className="text-slate-200 leading-relaxed">{clinicalContext.story}</p>
            <div className="mb-2 rounded-lg border border-rose-400/25 bg-rose-500/5 px-3 py-2 text-[10px] leading-relaxed text-rose-100">
              <strong className="text-rose-300">ALERJİ GÜVENLİK KONTROLÜ:</strong> {clinicalContext.allergies} <span className="text-rose-200/70">· İlaç veya materyal uygulamadan önce reaksiyon türü ve kayıt doğrulanmalı.</span>
            </div>
            <div className="grid gap-1.5 mt-2 text-[11px]">
              <p><span className="text-rose-300 font-bold">Alerji:</span> <span className="text-slate-300">{clinicalContext.allergies}</span></p>
              <p><span className="text-violet-300 font-bold">Hastalıklar:</span> <span className="text-slate-300">{clinicalContext.comorbidities}</span></p>
              <p><span className="text-cyan-300 font-bold">İlaçlar:</span> <span className="text-slate-300">{clinicalContext.medications}</span></p>
            </div>
          </div>
          <div className="bg-slate-950/80 p-3 rounded-xl border border-cyan-500/20">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-cyan-300 text-[10px] font-black uppercase tracking-wider">Simülasyon Kan Gazı & Laboratuvar</span>
              <span className="text-[9px] text-slate-500">
                {latestBloodGasSample ? `Son örnek · ${latestBloodGasSample.time}` : 'Başlangıç örneği'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {displayedBloodGas.map((item) => (
                <div key={item.label} className="rounded-lg bg-slate-900 px-2 py-1.5 border border-slate-800">
                  <span className="block text-[9px] font-bold text-slate-500">{item.label}</span>
                  <span className="font-mono font-black text-slate-100">{item.value} <span className="text-[9px] text-slate-500">{item.unit}</span></span>
                </div>
              ))}
            </div>
            {bloodGasSamples.length > 1 && (
              <div className="mt-2 border-t border-slate-800 pt-2">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Önceki kan gazı örnekleri</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {bloodGasSamples.slice(0, -1).slice(-2).reverse().map((sample) => (
                    <span key={sample.number} className="rounded bg-slate-900 px-2 py-1 text-[9px] font-mono text-slate-400">
                      #{sample.number} · {sample.time}
                      {['pH', 'PaCO₂', 'Laktat', 'Hb'].map((label) => {
                        const result = sample.items.find((item) => item.label === label);
                        return result ? ` · ${label} ${result.value}` : '';
                      }).join('')}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <p className="mt-2 text-[10px] leading-relaxed text-slate-400">{clinicalContext.interpretation}</p>
            <p className="mt-2 border-t border-slate-800 pt-2 text-[10px] leading-relaxed text-amber-200/90">
              <span className="font-bold text-amber-300">Öğrenme odağı: </span>{clinicalContext.actionFocus}
            </p>
            <p className="mt-2 text-[9px] leading-relaxed text-slate-500">
              Eğitim için hazırlanmış kurgusal değerlerdir; gerçek hasta verisi, tanı veya tedavi önerisi değildir.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-amber-500/30">
        {!scenarioStarted ? (
          <button
            onClick={onStart}
            className="w-full py-3 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 text-slate-950 font-black rounded-xl shadow-lg shadow-emerald-500/30 hover:brightness-110 transition-all flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Simülasyonu Başlat</span>
          </button>
        ) : (
          <button
            onClick={onStart}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold rounded-xl border border-amber-500/40 transition-all flex items-center justify-center space-x-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sıfırla & Yeniden Başlat</span>
          </button>
        )}
      </div>
    </div>
  );
}
