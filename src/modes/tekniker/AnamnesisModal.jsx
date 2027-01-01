import { useState } from 'react';
import { AlertTriangle, FlaskConical, MessageCircle, ShieldAlert, User, X } from 'lucide-react';

export default function AnamnesisModal({ caseData, snap, onClose }) {
  const [tab, setTab] = useState('summary'); // 'summary' | 'abg' | 'interview'
  const [liveSamples, setLiveSamples] = useState([]);
  const pt = caseData.patient;
  const ana = caseData.anamnesis;
  const hasAllergy = !/yok/i.test(pt.allergy);

  const collectSample = () => {
    const t = Math.round(snap?.t || 0);
    const mm = String(Math.floor(t / 60)).padStart(2, '0');
    const ss = String(t % 60).padStart(2, '0');
    const ph = (snap?.pH ?? 7.4).toFixed(2);
    const paco2 = Math.round(snap?.paco2 ?? 40);
    const pao2 = Math.round(snap?.pao2 ?? 95);
    const hb = (snap?.hb ?? 13).toFixed(1);
    const k = (snap?.K ?? 4.1).toFixed(1);
    setLiveSamples((prev) => [
      { id: `${Date.now()}`, at: `${mm}:${ss}`, ph, paco2, pao2, hb, k },
      ...prev,
    ].slice(0, 5));
  };

  return (
    <div className="tk-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tk-modal-card !max-w-3xl">
        <div className="flex items-center justify-between pb-3 border-b border-amber-500/30">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-amber-100">Hasta Anamnez, Öykü & Preop Değerlendirme</h2>
              <p className="text-[11px] text-slate-400">
                {pt.age} · {pt.sex} · {pt.weight} kg · {pt.height} cm · <strong className="text-amber-300">{pt.asa}</strong>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sekmeler */}
        <div className="flex flex-wrap gap-2 mt-3">
          {[
            ['summary', 'Klinik Öykü & Havayolu'],
            ['abg', 'Kan Gazı & Laboratuvar'],
            ['interview', 'Hasta Görüşmesi (Soru-Cevap)'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded text-xs font-bold border transition ${
                tab === id
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'summary' && (
          <div className="mt-3 space-y-3 text-xs">
            {/* Alerji Güvenlik Kontrolü (Acil PatientCard tarzı) */}
            <div className={`rounded border px-3 py-2.5 flex items-start gap-2 ${
              hasAllergy
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-100'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-100'
            }`}>
              <ShieldAlert className={`w-4 h-4 shrink-0 mt-0.5 ${hasAllergy ? 'text-rose-400' : 'text-emerald-400'}`} />
              <div>
                <strong className={hasAllergy ? 'text-rose-300' : 'text-emerald-300'}>ALERJİ GÜVENLİK KONTROLÜ: </strong>
                {pt.allergy}
                <span className="block text-[10px] opacity-80 mt-0.5">
                  İlaç veya materyal uygulamadan önce reaksiyon türü ve kayıt doğrulanmalıdır.
                </span>
              </div>
            </div>

            <div className="bg-slate-950/90 border border-slate-800 rounded p-3 space-y-2">
              <div>
                <span className="text-[10px] font-black uppercase text-amber-400 block">Planlanan Operasyon</span>
                <strong className="text-slate-100">{pt.operation}</strong>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-amber-400 block">Klinik Öykü</span>
                <p className="text-slate-200 leading-relaxed">{ana.story}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <p><strong className="text-violet-300">Ek Hastalıklar:</strong> <span className="text-slate-300">{pt.history}</span></p>
                <p><strong className="text-cyan-300">Düzenli İlaçlar:</strong> <span className="text-slate-300">{pt.medications}</span></p>
                <p><strong className="text-amber-300">Katı / Sıvı Açlık:</strong> <span className="text-slate-300">{ana.fastingSolid} · {ana.fastingClear}</span></p>
                <p><strong className="text-sky-300">Sigara / Alışkanlık:</strong> <span className="text-slate-300">{ana.smoking}</span></p>
                <p className="sm:col-span-2"><strong className="text-emerald-300">Önceki Anestezi & Aile:</strong> <span className="text-slate-300">{ana.previousAnesthesia} {pt.family}</span></p>
              </div>
            </div>

            <div className="bg-slate-950/90 border border-cyan-500/30 rounded p-3">
              <span className="text-[10px] font-black uppercase text-cyan-300 block mb-1">Preoperatif Havayolu Muayenesi</span>
              <p className="text-slate-200 font-medium">{ana.airwayExam}</p>
              <p className="text-amber-300/90 mt-1.5 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{caseData.clinicalNote}</span>
              </p>
            </div>
          </div>
        )}

        {tab === 'abg' && (
          <div className="mt-3 space-y-3 text-xs">
            <div className="bg-slate-950 border border-cyan-500/30 rounded p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black uppercase text-cyan-300 flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5" /> Başlangıç Arteriyel Kan Gazı
                </span>
                <button
                  type="button"
                  onClick={collectSample}
                  className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[11px]"
                >
                  + Canlı Kan Gazı Al
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {caseData.bloodGas.map((b) => (
                  <div key={b.label} className="bg-slate-900 border border-slate-800 rounded p-2 text-center">
                    <span className="text-[10px] text-slate-400 block">{b.label}</span>
                    <strong className="text-xs font-mono text-slate-100">{b.value}</strong>
                    {b.unit && <span className="text-[9px] text-slate-500 ml-0.5">{b.unit}</span>}
                  </div>
                ))}
              </div>
            </div>

            {liveSamples.length > 0 && (
              <div className="bg-slate-950 border border-emerald-500/30 rounded p-3">
                <span className="text-[10px] font-black uppercase text-emerald-300 block mb-2">İntraoperatif Alınan Kan Gazı Örnekleri</span>
                <div className="space-y-1.5 font-mono">
                  {liveSamples.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-1.5 rounded border border-slate-800 text-[11px]">
                      <span className="text-cyan-400 font-bold">T+{s.at}</span>
                      <span>pH <b>{s.ph}</b></span>
                      <span>PaCO₂ <b>{s.paco2}</b></span>
                      <span>PaO₂ <b>{s.pao2}</b></span>
                      <span>Hb <b>{s.hb}</b></span>
                      <span>K⁺ <b>{s.k}</b></span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-slate-950 border border-slate-800 rounded p-3">
              <span className="text-[10px] font-black uppercase text-slate-400 block mb-2">Preoperatif Biyokimya & Hemogram</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ana.labs.map((l) => (
                  <div key={l.label} className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 flex items-center justify-between">
                    <span className="text-slate-400">{l.label}</span>
                    <strong className="font-mono text-slate-100">{l.value} <small className="text-slate-500">{l.unit}</small></strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'interview' && (
          <div className="mt-3 space-y-2.5 text-xs">
            <p className="text-slate-400">Hastayla ameliyat öncesi yapılan kısa anamnez görüşmesi kayıtları:</p>
            {ana.interviewQA.map((item, idx) => (
              <div key={idx} className="bg-slate-950 border border-slate-800 rounded p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                  <MessageCircle className="w-3.5 h-3.5" /> Siz: {item.q}
                </div>
                <div className="text-slate-200 pl-5">
                  <strong className="text-amber-300">Hasta:</strong> “{item.a}”
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
