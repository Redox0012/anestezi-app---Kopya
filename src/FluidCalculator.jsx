import { useState } from 'react';
import { Droplets, Calculator, Baby } from 'lucide-react';

const BLOOD_VOL = { 'Yenidoğan (85 mL/kg)': 85, 'Süt çocuğu (80 mL/kg)': 80, 'Çocuk (75 mL/kg)': 75, 'Erişkin erkek (70 mL/kg)': 70, 'Erişkin kadın (65 mL/kg)': 65 };
const SURGERY = { 'Minimal doku travması (2 mL/kg/sa)': 2, 'Orta (4 mL/kg/sa)': 4, 'Majör / açık batın (6 mL/kg/sa)': 6 };
const r0 = (n) => Math.round(n);

export default function FluidCalculator() {
  const [w, setW] = useState(70);
  const [group, setGroup] = useState('Erişkin erkek (70 mL/kg)');
  const [npo, setNpo] = useState(8);
  const [surg, setSurg] = useState('Orta (4 mL/kg/sa)');
  const [hb, setHb] = useState(13);
  const [hbTarget, setHbTarget] = useState(8);
  const [open, setOpen] = useState(false);

  const kg = Math.max(0.5, Number(w) || 0);
  const maint = kg <= 10 ? 4 * kg : kg <= 20 ? 40 + 2 * (kg - 10) : 60 + (kg - 20);
  const deficit = maint * Math.max(0, Number(npo) || 0);
  const third = SURGERY[surg] * kg;
  const ebv = BLOOD_VOL[group] * kg;
  const mabl = Math.max(0, ebv * ((Number(hb) - Number(hbTarget)) / Number(hb || 1)));
  const urine = group.startsWith('Erişkin') ? [0.5, 1] : [1, 2];
  const hours = [
    ['1. saat', maint + deficit * 0.5 + third, 'bakım + açığın %50’si + cerrahi kayıp'],
    ['2. saat', maint + deficit * 0.25 + third, 'bakım + açığın %25’i + cerrahi kayıp'],
    ['3. saat', maint + deficit * 0.25 + third, 'bakım + açığın %25’i + cerrahi kayıp'],
    ['4. saat ve sonrası', maint + third, 'bakım + cerrahi kayıp']
  ];
  const num = 'w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none';

  return (
    <section className="fluid-calc glass-card p-4 md:p-5 mb-5 fade-up">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-left">
        <span className="flex items-center gap-2 text-sm font-black text-slate-100"><Droplets className="h-5 w-5 text-sky-300" />Sıvı hesaplayıcı: saatte ne kadar sıvı?<span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200">4-2-1</span></span>
        <span className="text-xs font-bold text-fuchsia-300">{open ? 'Kapat ▲' : 'Aç ▼'}</span>
      </button>
      {open && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <label className="text-[11px] text-slate-400">Kilo (kg)<input type="number" min="0.5" step="0.1" value={w} onChange={(e) => setW(e.target.value)} className={num} /></label>
            <label className="text-[11px] text-slate-400">Hasta grubu<select value={group} onChange={(e) => setGroup(e.target.value)} className={num}>{Object.keys(BLOOD_VOL).map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="text-[11px] text-slate-400">Açlık süresi (saat)<input type="number" min="0" step="0.5" value={npo} onChange={(e) => setNpo(e.target.value)} className={num} /></label>
            <label className="text-[11px] text-slate-400">Cerrahi tipi<select value={surg} onChange={(e) => setSurg(e.target.value)} className={num}>{Object.keys(SURGERY).map((k) => <option key={k}>{k}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2"><label className="text-[11px] text-slate-400">Hb<input type="number" step="0.1" value={hb} onChange={(e) => setHb(e.target.value)} className={num} /></label><label className="text-[11px] text-slate-400">Hedef Hb<input type="number" step="0.1" value={hbTarget} onChange={(e) => setHbTarget(e.target.value)} className={num} /></label></div>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            {[['Bakım (4-2-1)', `${r0(maint)} mL/sa`, 'text-cyan-300', `${kg <= 10 ? `${kg} kg × 4` : kg <= 20 ? `10×4 + ${kg - 10}×2` : `10×4 + 10×2 + ${r0(kg - 20)}×1`}`],
              ['Açlık açığı', `${r0(deficit)} mL`, 'text-amber-300', `${r0(maint)} × ${npo} saat`],
              ['Cerrahi (3. boşluk)', `${r0(third)} mL/sa`, 'text-fuchsia-300', SURGERY[surg] + ' mL/kg/sa'],
              ['İzin verilen kan kaybı', `${r0(mabl)} mL`, 'text-rose-300', `KBH ${r0(ebv)} mL · Hb ${hb} → ${hbTarget}`]].map(([t, v, c, s]) => (
              <div key={t} className="stat-tile"><div className="text-[11px] text-slate-400">{t}</div><div className={`mt-1 text-xl font-black ${c}`}>{v}</div><div className="text-[10px] text-slate-500">{s}</div></div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-black text-slate-200"><Calculator className="h-4 w-4 text-sky-300" />Saatlik sıvı planı (kristalloid)</div>
            {hours.map(([h, v, note]) => (
              <div key={h} className="flex items-center justify-between gap-3 border-b border-slate-800/70 px-3 py-2 text-xs last:border-0">
                <span className="font-bold text-slate-200">{h}</span><span className="hidden flex-1 text-[11px] text-slate-500 md:block">{note}</span>
                <span className="font-black text-sky-300">{r0(v)} mL/sa <span className="text-slate-500">({(v / kg).toFixed(1)} mL/kg/sa)</span></span>
              </div>
            ))}
          </div>

          <ul className="grid gap-1.5 text-[11px] text-slate-300 md:grid-cols-2">
            <li className="flex gap-2"><Baby className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fuchsia-300" />Bolus: 10 mL/kg (≈ {r0(10 * kg)} mL); şokta 20 mL/kg ({r0(20 * kg)} mL) tekrar değerlendirmeyle.</li>
            <li className="flex gap-2"><Droplets className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />Kan kaybı: kristalloid 3:1 ({r0(mabl * 3)} mL), kolloid/albümin 1:1. MABL aşılınca kan ürünü düşün.</li>
            <li className="flex gap-2"><Droplets className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />İdrar çıkışı hedefi: {urine[0]}–{urine[1]} mL/kg/sa ≈ {r0(urine[0] * kg)}–{r0(urine[1] * kg)} mL/sa.</li>
            <li className="flex gap-2"><Droplets className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />Çocukta idame için %5 dekstroz + %0,45 NaCl; yenidoğanda glukozu izle.</li>
          </ul>
          <p className="text-[10px] text-slate-500">Eğitim amaçlı klasik formüllerdir (4-2-1, 2/4/6 mL/kg/sa 3. boşluk, KBH × Hb oranı). Kalp/böbrek yetmezliği, sepsis ve laparoskopide ihtiyaç değişir; hemodinami ve idrar çıkışına göre ayarlanır. Obezde ideal kilo kullanılır.</p>
        </div>
      )}
    </section>
  );
}
