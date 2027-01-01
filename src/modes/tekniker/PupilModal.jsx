import { useState } from 'react';
import { Eye, Flashlight, X } from 'lucide-react';
import { computePupilState } from './pupilModel.js';

export default function PupilModal({ snap, onClose }) {
  const [lightOn, setLightOn] = useState(false);
  const pupil = computePupilState(snap);
  const shownMm = lightOn ? pupil.lightMm : pupil.baseMm;
  const radiusPx = Math.max(5, Math.min(22, shownMm * 2.6));

  return (
    <div className="tk-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tk-modal-card !max-w-md">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-sm font-black text-cyan-300 flex items-center gap-2">
            <Eye className="w-4 h-4" /> Pupilla & Işık Refleksi Muayenesi
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center gap-4">
          {/* Sol ve Sağ Göz Görselleştirmesi */}
          <div className="relative w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-around overflow-hidden">
            {lightOn && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(circle at 50% 45%, rgba(254, 240, 138, 0.28), transparent 65%)',
                }}
              />
            )}
            {['Sol Pupilla', 'Sağ Pupilla'].map((label) => (
              <div key={label} className="flex flex-col items-center gap-2 z-10">
                <svg viewBox="0 0 110 70" className="w-28 h-20">
                  <path
                    d="M 10 35 Q 55 5 100 35 Q 55 65 10 35 Z"
                    fill="#f8fafc"
                    stroke="#475569"
                    strokeWidth="2"
                  />
                  <circle cx="55" cy="35" r="22" fill="#3b5978" />
                  <circle
                    cx="55"
                    cy="35"
                    r={radiusPx}
                    fill="#020617"
                    style={{ transition: 'r 0.35s ease' }}
                  />
                  <circle cx={55 - radiusPx * 0.35} cy={35 - radiusPx * 0.35} r="2.2" fill="#ffffff" opacity="0.85" />
                </svg>
                <span className="text-[11px] font-bold text-slate-300">{label}</span>
              </div>
            ))}
          </div>

          <div className="w-full grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
              <span className="text-[10px] text-slate-400 block">Çap</span>
              <strong className="text-sm font-mono text-cyan-300">{shownMm.toFixed(1)} mm</strong>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
              <span className="text-[10px] text-slate-400 block">Işık Yanıtı</span>
              <strong className="text-xs text-amber-300">{pupil.reflex}</strong>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
              <span className="text-[10px] text-slate-400 block">Durum</span>
              <strong className="text-[11px] text-slate-100">{pupil.stateLabel}</strong>
            </div>
          </div>

          <button
            type="button"
            onMouseDown={() => setLightOn(true)}
            onMouseUp={() => setLightOn(false)}
            onMouseLeave={() => setLightOn(false)}
            onClick={() => setLightOn((v) => !v)}
            className={`w-full py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 border transition ${
              lightOn
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-400/30'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-400/40'
            }`}
          >
            <Flashlight className="w-4 h-4" />
            {lightOn ? 'Fener Açık (Kapatmak için tıklayın)' : 'Fener Tut (Işık Refleksini Test Et)'}
          </button>

          <p className="text-xs text-slate-400 bg-slate-950/70 border border-slate-800 rounded-xl p-3 w-full">
            {pupil.note}
          </p>
        </div>
      </div>
    </div>
  );
}
