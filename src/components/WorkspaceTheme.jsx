import { Activity, BookOpen, ChartNoAxesCombined, SlidersHorizontal } from 'lucide-react';
import './WorkspaceTheme.css';

const WORKSPACES = {
  acil: { icon: Activity, eyebrow: 'SİMÜLASYON / ACİL', title: 'Acil durum çalışma alanı', description: 'Vaka akışını, monitörü ve müdahaleleri tek ekranda izle.' },
  guide: { icon: BookOpen, eyebrow: 'KAYNAK / İLAÇ', title: 'İlaç bilgi arşivi', description: 'İlaç profillerini, eğitim notlarını ve pratik araçlarını keşfet.' },
  profile: { icon: ChartNoAxesCombined, eyebrow: 'EĞİTİM / GELİŞİM', title: 'Öğrenme profili', description: 'Tamamladığın vakaları ve gelişim eğilimlerini takip et.' },
  settings: { icon: SlidersHorizontal, eyebrow: 'TERCİHLER / KONSOL', title: 'Çalışma alanı ayarları', description: 'Ses, hareket ve yerel veri tercihlerini düzenle.' },
};

function WorkspaceArtwork({ variant }) {
  if (variant === 'acil') return (
    <svg viewBox="0 0 280 110" fill="none" aria-hidden="true">
      <defs><pattern id="acil-grid" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="currentColor" opacity=".18" /></pattern></defs>
      <rect x="1" y="1" width="278" height="108" rx="16" fill="url(#acil-grid)" stroke="currentColor" strokeOpacity=".22" />
      <path className="ws-wave" d="M8 58h49l8-9 8 9h15l8-34 12 64 13-47 9 17h26l9-8 8 8h24l8-23 10 39 10-16h47" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  if (variant === 'guide') return (
    <svg viewBox="0 0 280 110" fill="none" aria-hidden="true">
      <g transform="translate(47 15) rotate(-17 44 40)"><rect x="5" y="20" width="84" height="34" rx="17" stroke="currentColor" strokeWidth="2" /><path d="M47 20v34" stroke="currentColor" strokeWidth="2" /><path d="M22 27h18" stroke="currentColor" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" /></g>
      <g transform="translate(145 12)" stroke="currentColor"><circle cx="48" cy="43" r="34" strokeOpacity=".35" /><circle cx="48" cy="43" r="23" strokeOpacity=".6" /><circle cx="48" cy="43" r="7" fill="currentColor" /><path d="M48 3v12m0 56v12M8 43h12m56 0h12" strokeWidth="2" /></g>
    </svg>
  );
  if (variant === 'profile') return (
    <svg viewBox="0 0 280 110" fill="none" aria-hidden="true">
      <path d="M15 94h250M15 65h250M15 36h250" stroke="currentColor" strokeOpacity=".16" />
      <g fill="currentColor"><rect x="38" y="66" width="32" height="28" rx="5" opacity=".35" /><rect x="91" y="51" width="32" height="43" rx="5" opacity=".5" /><rect x="144" y="35" width="32" height="59" rx="5" opacity=".7" /><rect x="197" y="17" width="32" height="77" rx="5" opacity=".9" /></g>
      <path d="m35 49 55-16 53-10 78-17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 5" />
    </svg>
  );
  return (
    <svg viewBox="0 0 280 110" fill="none" aria-hidden="true">
      {[29, 55, 81].map((y, i) => <g key={y} stroke="currentColor" strokeWidth="2"><path d={`M28 ${y}h224`} strokeOpacity=".35" /><rect x={[77, 159, 111][i]} y={y - 8} width="25" height="16" rx="6" fill="#172743" /><circle cx={[89, 171, 123][i]} cy={y} r="3" fill="currentColor" /></g>)}
    </svg>
  );
}

export default function WorkspaceTheme({ variant, children }) {
  const { icon: Icon, eyebrow, title, description } = WORKSPACES[variant];
  return (
    <div className={`workspace workspace--${variant}`}>
      {variant !== 'acil' && variant !== 'guide' && <header className="ws-banner">
        <div className="ws-banner-copy">
          <div className="ws-eyebrow"><span className="ws-icon"><Icon size={17} /></span>{eyebrow}</div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="ws-art"><WorkspaceArtwork variant={variant} /></div>
      </header>}
      <div className="ws-content">{children}</div>
    </div>
  );
}
