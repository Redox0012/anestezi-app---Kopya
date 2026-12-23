import { useId } from 'react';

// İlaç görselleri: kategoriye uygun ampul, flakon, şırınga, sıvı torbası ve vaporizatör şişesi çizimleri (SVG).
const HUES = { cyan: '#22d3ee', purple: '#c084fc', emerald: '#34d399', amber: '#fbbf24', rose: '#fb7185', red: '#f87171', blue: '#60a5fa', sky: '#38bdf8', indigo: '#818cf8' };
const AGENT = { sevoflurane: '#facc15', desflurane: '#38bdf8', isoflurane: '#c084fc', nitrous_oxide: '#60a5fa' };

const shapeOf = (drug) => {
  const c = drug.category || ''; const id = drug.id || '';
  if (/İnhalasyon/.test(c)) return 'vaporizer';
  if (/Sıvı|Kristalloid/.test(c) || /fluid|plasmalyte|albumin|lipid|d5_/.test(id)) return 'bag';
  if (/Opioid|Vazoaktif|Antiaritmik|Glisemik/.test(c)) return 'syringe';
  if (/Kas Gevşetici|Lokal|Kortikosteroid|Antikoagülan|Antifibrino|Kardiyovasküler|Elektrolit|Metabolik|Obstetrik|Antiemetik|Diüretik|Bronko/.test(c)) return 'vial';
  return 'ampoule';
};
const hueOf = (drug, colors) => {
  const cls = colors?.[drug.category] || drug.categoryColor || '';
  const m = cls.match(/text-([a-z]+)-\d/);
  return HUES[m?.[1]] || '#94a3b8';
};
const abbr = (name) => name.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0].slice(0, 5).toUpperCase();

export default function DrugVisual({ drug, colors, size = 56, hero = false }) {
  const uid = useId().replace(/:/g, '');
  const color = AGENT[drug.id] || hueOf(drug, colors);
  const shape = shapeOf(drug);
  const label = abbr(drug.name);
  const g = (n) => `${n}${uid}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={`${drug.name} ilaç görseli`} className={hero ? 'dv dv-hero' : 'dv'}>
      <defs>
        <linearGradient id={g('glass')} x1="0" x2="1"><stop offset="0" stopColor="#e0f2fe" stopOpacity=".55" /><stop offset=".35" stopColor="#e0f2fe" stopOpacity=".12" /><stop offset=".8" stopColor="#bae6fd" stopOpacity=".1" /><stop offset="1" stopColor="#fff" stopOpacity=".4" /></linearGradient>
        <linearGradient id={g('liq')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".95" /><stop offset="1" stopColor={color} stopOpacity=".55" /></linearGradient>
        <linearGradient id={g('metal')} x1="0" x2="1"><stop offset="0" stopColor="#475569" /><stop offset=".4" stopColor="#e2e8f0" /><stop offset="1" stopColor="#475569" /></linearGradient>
        <radialGradient id={g('halo')}><stop offset="0" stopColor={color} stopOpacity=".38" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="32" cy="34" r="30" fill={`url(#${g('halo')})`} />
      {shape === 'vial' && (<g>
        <rect x="23" y="7" width="18" height="7" rx="2" fill={`url(#${g('metal')})`} stroke="#334155" strokeWidth=".6" />
        <rect x="25" y="13" width="14" height="4" fill="#0f172a" />
        <path d="M21 19h22v32a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5z" fill={`url(#${g('glass')})`} stroke="#bae6fd" strokeOpacity=".8" strokeWidth="1" />
        <path d="M22.5 31h19v19.5a4 4 0 0 1-4 4h-11a4 4 0 0 1-4-4z" fill={`url(#${g('liq')})`} />
        <rect x="22" y="33" width="20" height="14" rx="1.5" fill="#f8fafc" opacity=".95" />
        <rect x="22" y="33" width="20" height="3.2" fill={color} />
        <text x="32" y="44.6" textAnchor="middle" fontSize="6.2" fontWeight="900" fill="#0f172a" fontFamily="system-ui,sans-serif">{label}</text>
        <path d="M24 21v28" stroke="#fff" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" />
      </g>)}
      {shape === 'ampoule' && (<g>
        <path d="M29 6h6v9c0 2 1 3 3 5 3 3 5 6 5 10v21a6 6 0 0 1-6 6h-10a6 6 0 0 1-6-6V30c0-4 2-7 5-10 2-2 3-3 3-5z" fill={`url(#${g('glass')})`} stroke="#bae6fd" strokeOpacity=".85" strokeWidth="1" />
        <path d="M22.5 34h19v17a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5z" fill={`url(#${g('liq')})`} />
        <path d="M29.5 17h5" stroke="#fb7185" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="23" y="36" width="18" height="11" rx="1.5" fill="#f8fafc" opacity=".95" />
        <rect x="23" y="36" width="18" height="2.8" fill={color} />
        <text x="32" y="45" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#0f172a" fontFamily="system-ui,sans-serif">{label}</text>
        <path d="M25 24c-1 4-1 20-1 24" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </g>)}
      {shape === 'syringe' && (<g transform="rotate(35 32 32)">
        <rect x="29.5" y="3" width="5" height="9" rx="1.5" fill={`url(#${g('metal')})`} />
        <rect x="23" y="2" width="18" height="3.6" rx="1.8" fill="#cbd5e1" />
        <rect x="24" y="11" width="16" height="36" rx="3" fill={`url(#${g('glass')})`} stroke="#bae6fd" strokeOpacity=".85" strokeWidth="1" />
        <rect x="25.2" y="26" width="13.6" height="20" rx="2" fill={`url(#${g('liq')})`} />
        <path d="M24 17h4M24 22h3M24 27h4M24 32h3M24 37h4M24 42h3" stroke="#e2e8f0" strokeWidth=".8" opacity=".85" />
        <rect x="21" y="46" width="22" height="3.4" rx="1.7" fill="#cbd5e1" />
        <path d="M30 49h4l-1 4h-2z" fill="#64748b" /><path d="M32 53v9" stroke="#e2e8f0" strokeWidth="1.2" strokeLinecap="round" />
        <text x="32" y="39.5" textAnchor="middle" fontSize="5" fontWeight="900" fill="#0f172a" fontFamily="system-ui,sans-serif" transform="rotate(0 32 39)">{label.slice(0, 4)}</text>
      </g>)}
      {shape === 'bag' && (<g>
        <circle cx="32" cy="6.5" r="2.6" fill="none" stroke="#94a3b8" strokeWidth="1.4" />
        <path d="M17 10h30l3 7v28c0 4-3 7-7 7H21c-4 0-7-3-7-7V17z" fill={`url(#${g('glass')})`} stroke="#bae6fd" strokeOpacity=".85" strokeWidth="1" />
        <path d="M15.5 26h33v19c0 3.5-2.5 6-6 6H21.5c-3.5 0-6-2.5-6-6z" fill={`url(#${g('liq')})`} />
        <rect x="21" y="29" width="22" height="13" rx="2" fill="#f8fafc" opacity=".95" />
        <rect x="21" y="29" width="22" height="3" fill={color} />
        <text x="32" y="39.8" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#0f172a" fontFamily="system-ui,sans-serif">{label}</text>
        <path d="M29 52h6v8h-6z" fill="#64748b" /><path d="M32 60v3" stroke="#cbd5e1" strokeWidth="1.4" />
        <path d="M19 18v28" stroke="#fff" strokeOpacity=".45" strokeWidth="1.6" strokeLinecap="round" />
      </g>)}
      {shape === 'vaporizer' && (<g>
        <rect x="26" y="5" width="12" height="9" rx="2" fill={`url(#${g('metal')})`} stroke="#334155" strokeWidth=".6" />
        <rect x="22" y="13" width="20" height="6" rx="2" fill={color} opacity=".9" stroke="#0f172a" strokeWidth=".6" />
        <path d="M20 21h24c3 0 5 2 5 5v22c0 4-3 8-7 8H22c-4 0-7-4-7-8V26c0-3 2-5 5-5z" fill={`url(#${g('glass')})`} stroke="#bae6fd" strokeOpacity=".85" strokeWidth="1" />
        <path d="M16.5 33h31v15c0 3.6-2.4 6.5-6 6.5H22.5c-3.6 0-6-2.9-6-6.5z" fill={`url(#${g('liq')})`} />
        <path d="M16.5 33q7.7-3 15.5 0t15.5 0" stroke="#fff" strokeOpacity=".55" strokeWidth="1" fill="none" />
        <rect x="21" y="38" width="22" height="11" rx="2" fill="#f8fafc" opacity=".95" />
        <text x="32" y="46" textAnchor="middle" fontSize="5" fontWeight="900" fill="#0f172a" fontFamily="system-ui,sans-serif">{label}</text>
        <path d="M19 28v22" stroke="#fff" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" />
      </g>)}
    </svg>
  );
}
