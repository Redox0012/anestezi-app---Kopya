import { useMemo, useState } from 'react';
import { Droplets, Info, Pill, Plus, Search, Syringe, Trash2, Play, Pause, Syringe as Inject } from 'lucide-react';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { playInfusionStartSound } from './teknikerAudio.js';
import { BOLUS_UNITS, FLUID_TYPES, INFUSION_DRUGS, SYRINGE_ML, defaultBolus } from './teknikerData.js';

const CATS = ['Tümü', ...Array.from(new Set(ANESTHESIA_DRUG_CABINET.map((d) => d.category)))];
const FAVS = ['propofol', 'fentanyl', 'remifentanil', 'rocuronium', 'sugammadex', 'neostigmine', 'atropine', 'ephedrine', 'phenylephrine', 'ondansetron', 'midazolam', 'ketamine'];

export function BolusPanel({ weight, hasIv, onGive, lastGiven }) {
  const [sel, setSel] = useState(() => ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'propofol') || ANESTHESIA_DRUG_CABINET[0]);
  const [dose, setDose] = useState(() => defaultBolus(ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'propofol'), weight));
  const [cat, setCat] = useState('Tümü');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return ANESTHESIA_DRUG_CABINET.filter((d) => (cat === 'Tümü' || d.category === cat) && (!term || d.name.toLowerCase().includes(term) || d.id.includes(term)));
  }, [cat, q]);
  const favs = FAVS.map((id) => ANESTHESIA_DRUG_CABINET.find((d) => d.id === id)).filter(Boolean);
  const pick = (d) => { setSel(d); setDose(defaultBolus(d, weight)); };
  const base = defaultBolus(sel, weight);
  const scale = (k) => setDose({ unit: base.unit, dose: Math.max(0.01, Math.round(base.dose * k * 100) / 100) });
  const perKg = /\/kg$/.test(dose.unit) ? Number(dose.dose) : null;
  const total = perKg != null ? `${(perKg * weight).toFixed(1)} ${dose.unit.replace('/kg', '')} toplam` : `${(Number(dose.dose) / weight).toFixed(2)} ${dose.unit}/kg`;

  return (
    <div className="tk-bolus">
      <div className="tk-favs">
        {favs.map((d) => (
          <button key={d.id} type="button" className={`tk-fav ${sel.id === d.id ? 'on' : ''}`} onClick={() => pick(d)}>{d.name.split(' (')[0]}</button>
        ))}
      </div>
      <div className="tk-search"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İlaç ara…" /></div>
      <div className="tk-cats">
        {CATS.map((c) => <button key={c} type="button" className={`tk-cat ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <div className="tk-druglist">
        {list.map((d) => (
          <button key={d.id} type="button" className={`tk-drug ${sel.id === d.id ? 'on' : ''}`} onClick={() => pick(d)}>
            <Pill size={13} /><span>{d.name}</span><em>{d.category.split(' /')[0]}</em>
          </button>
        ))}
        {list.length === 0 && <p className="tk-note">Eşleşen ilaç yok.</p>}
      </div>

      <div className="tk-dosecard">
        <div className="tk-dose-head">
          <b>{sel.name}</b>
          <span className="tk-badge">{sel.category}</span>
        </div>
        {sel.indications && <p className="tk-note"><Info size={12} /> {String(sel.indications).slice(0, 170)}</p>}
        <div className="tk-dose-row">
          <input type="number" inputMode="decimal" min="0" step="any" value={dose.dose} onChange={(e) => setDose((d) => ({ ...d, dose: e.target.value }))} />
          <select value={dose.unit} onChange={(e) => setDose((d) => ({ ...d, unit: e.target.value }))}>
            {BOLUS_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
          <button type="button" className="tk-btn primary" disabled={!hasIv || !(Number(dose.dose) > 0)} onClick={() => onGive(sel, Number(dose.dose), dose.unit)}>
            <Inject size={15} /> IV Uygula
          </button>
        </div>
        <div className="tk-dose-quick">
          <span>Önerilen: <b>{base.dose} {base.unit}</b></span>
          {[0.5, 1, 1.5, 2].map((k) => <button key={k} type="button" onClick={() => scale(k)}>×{k}</button>)}
          <em>{total}</em>
        </div>
        {!hasIv && <p className="tk-note warn">İlaç vermek için önce bir kola damar yolu açın (hastanın koluna tıklayın).</p>}
        {lastGiven && <p className="tk-note ok">Son: {lastGiven}</p>}
      </div>
    </div>
  );
}

function SyringeGfx({ pct, color, running }) {
  return (
    <div className={`tk-syr ${running ? 'run' : ''}`} aria-hidden>
      <div className="tk-syr-barrel"><i style={{ width: `${Math.max(0, pct)}%`, background: color }} /></div>
      <div className="tk-syr-plunger" style={{ left: `calc(${Math.max(0, pct)}% - 2px)` }} />
    </div>
  );
}

export function PumpsPanel({ pumps, setPumps, fluid, setFluid, onFluidBolus, hasIv }) {
  const [add, setAdd] = useState(INFUSION_DRUGS[0].id);
  const addPump = () => {
    if (pumps.length >= 4) return;
    const d = INFUSION_DRUGS.find((x) => x.id === add);
    setPumps((p) => [...p, { id: `pump-${Date.now()}`, drugId: d.id, rate: d.defaultRate, running: false, volLeft: SYRINGE_ML }]);
  };
  const patch = (id, ch) => setPumps((p) => p.map((x) => (x.id === id ? { ...x, ...ch } : x)));
  const fl = FLUID_TYPES.find((f) => f.id === fluid.typeId) || FLUID_TYPES[0];
  return (
    <div className="tk-pumps">
      <div className="tk-pumps-add">
        <select value={add} onChange={(e) => setAdd(e.target.value)}>{INFUSION_DRUGS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select>
        <button type="button" className="tk-btn ghost" onClick={addPump} disabled={pumps.length >= 4}><Plus size={14} /> Şırınga pompası tak ({pumps.length}/4)</button>
      </div>
      {!hasIv && <p className="tk-note warn">İnfüzyon başlatmak için damar yolu gerekli.</p>}
      <div className="tk-pump-grid">
        {pumps.map((p) => {
          const d = INFUSION_DRUGS.find((x) => x.id === p.drugId);
          const pct = (p.volLeft / SYRINGE_ML) * 100;
          const low = p.volLeft < 5;
          return (
            <div key={p.id} className={`tk-pump ${p.running ? 'run' : ''} ${low ? 'low' : ''}`} style={{ '--pc': d.color }}>
              <header><Syringe size={14} /><b>{d.label}</b><button type="button" className="tk-icon" onClick={() => setPumps((a) => a.filter((x) => x.id !== p.id))} aria-label="Pompayı çıkar"><Trash2 size={13} /></button></header>
              <div className="tk-lcd">
                <div className="tk-lcd-rate">{Number(p.rate)}<small>{d.unit}</small></div>
                <div className="tk-lcd-sub">{p.volLeft.toFixed(1)} / {SYRINGE_ML} mL · {(d.conc >= 1 ? d.conc : d.conc * 1000)} {d.conc >= 1 ? 'mg/mL' : 'mcg/mL'}</div>
              </div>
              <SyringeGfx pct={pct} color={d.color} running={p.running && !low} />
              <input type="range" min={d.min} max={d.max} step={d.step} value={p.rate} onChange={(e) => patch(p.id, { rate: Number(e.target.value) })} />
              <div className="tk-pump-btns">
                <button type="button" className="tk-btn ghost sm" onClick={() => patch(p.id, { rate: Math.max(d.min, +(Number(p.rate) - d.step).toFixed(3)) })}>−</button>
                <button type="button" className={`tk-btn sm ${p.running ? 'danger' : 'primary'}`} disabled={!hasIv || low} onClick={() => { if (!p.running) playInfusionStartSound(); patch(p.id, { running: !p.running }); }}>{p.running ? <><Pause size={13} /> Durdur</> : <><Play size={13} /> Başlat</>}</button>
                <button type="button" className="tk-btn ghost sm" onClick={() => patch(p.id, { rate: Math.min(d.max, +(Number(p.rate) + d.step).toFixed(3)) })}>+</button>
                <button type="button" className="tk-btn ghost sm" onClick={() => patch(p.id, { volLeft: SYRINGE_ML })} title="Yeni şırınga">↻</button>
              </div>
              {low && <div className="tk-pump-alarm">ŞIRINGA BİTTİ / BİTİYOR</div>}
            </div>
          );
        })}
        {pumps.length === 0 && <p className="tk-note">Henüz pompa takılı değil. Propofol (TIVA), remifentanil veya vazopresör infüzyonu için pompa ekleyin.</p>}
      </div>

      <div className="tk-fluid">
        <header><Droplets size={15} /> <b>Sıvı Tedavisi</b><span>Toplam verilen: {Math.round(fluid.given)} mL</span></header>
        <div className="tk-fluid-body">
          <div className="tk-bag" style={{ '--tint': fl.tint }}>
            <div className="tk-bag-liq" style={{ height: `${Math.max(4, (fluid.bagLeft / 1000) * 100)}%` }} />
            <span>{Math.round(fluid.bagLeft)} mL</span>
            {fluid.rate > 0 && hasIv && fluid.bagLeft > 0 && <i className="tk-drip" />}
          </div>
          <div className="tk-fluid-ctl">
            <select value={fluid.typeId} onChange={(e) => setFluid((f) => ({ ...f, typeId: e.target.value }))}>{FLUID_TYPES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
            <div className="tk-rate-chips">
              {[0, 100, 250, 500, 1000].map((r) => <button key={r} type="button" className={fluid.rate === r ? 'on' : ''} disabled={!hasIv} onClick={() => setFluid((f) => ({ ...f, rate: r }))}>{r === 0 ? 'Kapalı' : `${r} mL/sa`}</button>)}
            </div>
            <div className="tk-fluid-btns">
              <button type="button" className="tk-btn ghost sm" disabled={!hasIv} onClick={() => onFluidBolus(250)}>250 mL hızlı bolus</button>
              <button type="button" className="tk-btn ghost sm" onClick={() => setFluid((f) => ({ ...f, bagLeft: 1000 }))}>Yeni torba</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
