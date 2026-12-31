import { useState } from 'react';
import { Stethoscope, Volume2, Wrench, X } from 'lucide-react';
import { playAuscultationSound } from './realisticAudio.js';

export default function StethoscopeModal({
  snap,
  airway,
  tubePlacement = 'normal',
  onFixTube,
  onClose,
}) {
  const [activeZone, setActiveZone] = useState(null);
  const [finding, setFinding] = useState(null);

  const rr = snap?.rr ?? 0;
  const broncho = (snap?.bronchospasm ?? 0) > 0.25 || (snap?.mech?.R ?? 6) > 15;
  const isApneic = rr < 1.5;

  const listen = (zone) => {
    setActiveZone(zone);
    let soundKind = 'normal';
    let title = '';
    let detail = '';
    let tone = 'ok';

    if (zone === 'stomach') {
      if (airway === 'ETT' && tubePlacement === 'esophageal') {
        soundKind = 'gurgle';
        title = 'Midede Fokurdama / Hava Girişi!';
        detail = 'Özofageal entübasyon bulgusu! Kapnografide EtCO₂ kaybı beklenir — tüpü derhal çekip yeniden entübe edin.';
        tone = 'critical';
      } else {
        soundKind = 'absent';
        title = 'Midede Hava Sesi Yok';
        detail = 'Epigastrium sessiz; hava girişi trakeal yoldan gerçekleşiyor.';
        tone = 'ok';
      }
    } else if (isApneic) {
      soundKind = 'absent';
      title = `${zone === 'right' ? 'Sağ' : 'Sol'} Akciğer: Solunum Sesi Alınmıyor`;
      detail = 'Hasta apnede veya ventilasyon akışı yok.';
      tone = 'warn';
    } else if (airway === 'ETT' && tubePlacement === 'esophageal') {
      soundKind = 'absent';
      title = `${zone === 'right' ? 'Sağ' : 'Sol'} Akciğer: Havalanma Yok!`;
      detail = 'Akciğer sesleri alınmıyor — özofageal entübasyon şüphesi!';
      tone = 'critical';
    } else if (airway === 'ETT' && tubePlacement === 'right_mainstem' && zone === 'left') {
      soundKind = 'diminished';
      title = 'Sol Akciğer: Solunum Sesleri Çok Azalmış!';
      detail = 'Sağ ana bronş entübasyonu bulgusu! Sol hemitoraks yeterince havalanmıyor; tüpü 2–3 cm geri çekin.';
      tone = 'critical';
    } else if (broncho) {
      soundKind = 'wheeze';
      title = `${zone === 'right' ? 'Sağ' : 'Sol'} Akciğer: Ekspiratuar Hışıltı (Ronküs)`;
      detail = 'Yüksek havayolu direnci / bronkospazm bulgusu.';
      tone = 'warn';
    } else {
      soundKind = 'normal';
      title = `${zone === 'right' ? 'Sağ' : 'Sol'} Akciğer: Normal Veziküler Ses`;
      detail = 'Temiz ve yeterli alveoler havalanma duyuluyor.';
      tone = 'ok';
    }

    playAuscultationSound(soundKind);
    setFinding({ zone, title, detail, tone });
  };

  return (
    <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rm-modal-card !max-w-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-sm font-black text-sky-300 flex items-center gap-2">
            <Stethoscope className="w-4 h-4" /> Steteskop ile Oskültasyon (Zoom-In)
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mt-2">
          Dinlemek istediğiniz anatomik bölgeye (Sağ Akciğer, Sol Akciğer veya Epigastrium) tıklayın.
        </p>

        {/* Yakınlaştırılmış Göğüs & Epigastrium SVG */}
        <div className="mt-3 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col items-center">
          <svg viewBox="0 0 340 230" className="w-full max-w-sm h-auto select-none">
            {/* Göğüs silüeti */}
            <rect x="45" y="18" width="250" height="194" rx="40" fill="#164e63" stroke="#22d3ee" strokeOpacity="0.35" strokeWidth="2" />
            {/* Trakea */}
            <rect x="162" y="10" width="16" height="46" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M 170 55 L 125 85 M 170 55 L 215 85" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" opacity="0.65" />

            {/* Sağ Akciğer (ekranın sol tarafı, anatomik sağ) */}
            <g className="rm-hotspot" onClick={() => listen('right')}>
              <ellipse
                cx="116"
                cy="104"
                rx="44"
                ry="54"
                fill={activeZone === 'right' ? '#0ea5e9' : '#0f172a'}
                fillOpacity={activeZone === 'right' ? 0.35 : 0.72}
                stroke={activeZone === 'right' ? '#38bdf8' : '#475569'}
                strokeWidth="2"
              />
              <circle cx="116" cy="104" r="16" fill="#0284c7" fillOpacity="0.28" stroke="#38bdf8" strokeDasharray="3 2" />
              <text x="116" y="102" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="800">Sağ</text>
              <text x="116" y="114" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontWeight="700">Akciğer</text>
            </g>

            {/* Sol Akciğer (ekranın sağ tarafı, anatomik sol) */}
            <g className="rm-hotspot" onClick={() => listen('left')}>
              <ellipse
                cx="224"
                cy="104"
                rx="44"
                ry="54"
                fill={activeZone === 'left' ? '#0ea5e9' : '#0f172a'}
                fillOpacity={activeZone === 'left' ? 0.35 : 0.72}
                stroke={activeZone === 'left' ? '#38bdf8' : '#475569'}
                strokeWidth="2"
              />
              <circle cx="224" cy="104" r="16" fill="#0284c7" fillOpacity="0.28" stroke="#38bdf8" strokeDasharray="3 2" />
              <text x="224" y="102" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="800">Sol</text>
              <text x="224" y="114" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontWeight="700">Akciğer</text>
            </g>

            {/* Mide / Epigastrium */}
            <g className="rm-hotspot" onClick={() => listen('stomach')}>
              <ellipse
                cx="170"
                cy="178"
                rx="48"
                ry="24"
                fill={activeZone === 'stomach' ? '#f59e0b' : '#0f172a'}
                fillOpacity={activeZone === 'stomach' ? 0.3 : 0.75}
                stroke={activeZone === 'stomach' ? '#fbbf24' : '#475569'}
                strokeWidth="2"
              />
              <text x="170" y="181" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="800">Mide / Epigastrium</text>
            </g>
          </svg>
        </div>

        {finding && (
          <div
            className={`mt-3 rounded-xl p-3 border text-xs ${
              finding.tone === 'critical'
                ? 'bg-rose-950/50 border-rose-500/60 text-rose-200'
                : finding.tone === 'warn'
                  ? 'bg-amber-950/50 border-amber-500/60 text-amber-200'
                  : 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
            }`}
          >
            <div className="font-black flex items-center gap-1.5 mb-1">
              <Volume2 className="w-4 h-4 shrink-0" /> {finding.title}
            </div>
            <p>{finding.detail}</p>
            {tubePlacement !== 'normal' && airway === 'ETT' && (
              <button
                type="button"
                onClick={() => { onFixTube?.(); setFinding(null); }}
                className="mt-2 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5" /> Tüp Pozisyonunu Düzelt
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
