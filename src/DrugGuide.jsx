import { useMemo, useRef, useState } from 'react';
import { Pill, Search, Shuffle } from 'lucide-react';
import { DRUG_INFO, CATEGORY_INFO } from './data/drugInfo.js';
import { modelProfile } from './drugModelProfile.js';
import FluidCalculator from './FluidCalculator.jsx';
import DrugVisual from './DrugVisual.jsx';
import PracticeHub from './PracticeHub.jsx';
import './DrugGuide.css';

const norm = (s) => String(s || '').toLocaleLowerCase('tr');
const fmtMin = (m) => (m < 1 ? `${Math.round(m * 60)} sn` : `${m < 10 ? m.toFixed(1).replace('.', ',') : Math.round(m)} dk`);

function Section({ title, items, tone }) {
  if (!items?.length) return null;
  return (
    <section className={`dg-sec ${tone || ''}`}>
      <h4>{title}</h4>
      <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  );
}

function Detail({ drug, favorite, onFav, doseInfo, simEffect, scenarios, colors, iconFor }) {
  const info = DRUG_INFO[drug.id];
  const cat = CATEGORY_INFO[drug.category] || {};
  const profile = useMemo(() => modelProfile(drug.id), [drug.id]);
  const moa = info?.moa || cat.moa;
  const effects = info?.effects || cat.effects;
  const cautions = info?.cautions || cat.cautions;
  const interactions = info?.interactions || cat.interactions;
  const pearls = info?.pearls || cat.pearls;
  return (
    <article className="dg-detail" aria-live="polite">
      <div className="dg-head">
        <div>
          <h3 className="dg-name">{drug.name}</h3>
          <span className={`dg-pill ${colors[drug.category] || drug.categoryColor}`}><span aria-hidden="true">{iconFor(drug.category)}</span> {drug.category}</span>
        </div>
        <div className="dg-hero-vis"><DrugVisual drug={drug} colors={colors} size={112} hero /></div>
        <button type="button" className={`dg-fav ${favorite ? 'on' : ''}`} onClick={() => onFav(drug.id)} aria-label={favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'} aria-pressed={favorite}>{favorite ? '★' : '☆'}</button>
      </div>

      <p className="dg-lead"><b className="text-slate-400 text-[10px] uppercase tracking-wider block mb-0.5">Endikasyon</b>{drug.indications}</p>

      <div className="dg-tiles">
        {info?.onset && <div className="dg-tile"><i>Başlangıç</i><p>{info.onset}</p></div>}
        {info?.duration && <div className="dg-tile"><i>Etki süresi</i><p>{info.duration}</p></div>}
        {info?.elim && <div className="dg-tile"><i>Eliminasyon</i><p>{info.elim}</p></div>}
        {profile && <div className="dg-tile"><i>Simülatör modeli</i><p>Etki bölgesi zirvesi ≈ {fmtMin(profile.peakMin)}{profile.halfMin ? `, zirvenin yarısına iniş ≈ ${fmtMin(profile.halfMin)}` : ''}</p></div>}
        {doseInfo && <div className="dg-tile dose"><i>Bilgilendirici doz (erişkin, standart kaynak)</i><p>{doseInfo}</p></div>}
        {info?.prep && <div className="dg-tile dose" style={{ borderColor: 'rgba(34,211,238,.3)', background: 'rgba(8,145,178,.08)' }}><i style={{ color: '#67e8f9' }}>Hazırlık ve uygulama</i><p>{info.prep}</p></div>}
      </div>

      {moa && <section className="dg-sec"><h4>Nasıl etki eder</h4><p className="text-[13px] text-slate-300 leading-relaxed">{moa}</p></section>}
      <Section title="Hasta üzerindeki etkiler" items={effects} />
      <Section title="Uyarılar ve kontrendikasyonlar" items={cautions} tone="warn" />
      <Section title="Etkileşimler" items={interactions} />
      <Section title="Klinik ipuçları" items={pearls} tone="tip" />

      <div className="dg-note tech"><b>Tekniker notu</b>{drug.notes}</div>
      {simEffect && <div className="dg-note sim"><b>Simülatörün gösterdiği olası etki</b>{simEffect}</div>}
      {scenarios && (
        <section className="dg-sec">
          <h4>Bu ilaç şu vakalarda gerekir</h4>
          <div className="dg-tags">{[...scenarios].map((t) => <span key={t}>{t}</span>)}</div>
        </section>
      )}
      <p className="dg-foot">Eğitim amaçlıdır; gerçek kullanımda ürün bilgisi ve kurum protokolüyle doğrula. Süreler tipik erişkin değerleridir, hasta ve doza göre değişir.</p>
    </article>
  );
}

export default function DrugGuide({ drugs, doseInfo, simEffects, scenarioMap, favIds, toggleFav, colors, iconFor }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tümü');
  const [favOnly, setFavOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(drugs[0]?.id);
  const [practice, setPractice] = useState(false);
  const detailRef = useRef(null);

  const categories = useMemo(() => {
    const counts = {};
    drugs.forEach((d) => { counts[d.category] = (counts[d.category] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  }, [drugs]);

  const filtered = useMemo(() => drugs.filter((d) => {
    const q = norm(query);
    const text = norm(`${d.name} ${d.indications} ${d.category} ${DRUG_INFO[d.id]?.moa || ''}`);
    return (!q || text.includes(q)) && (category === 'Tümü' || d.category === category) && (!favOnly || favIds.includes(d.id));
  }), [drugs, query, category, favOnly, favIds]);

  const selected = drugs.find((d) => d.id === selectedId) || filtered[0];
  const select = (id) => {
    setSelectedId(id);
    if (window.innerWidth < 960) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };
  const random = () => { const d = drugs[Math.floor(Math.random() * drugs.length)]; setQuery(''); setCategory('Tümü'); setFavOnly(false); select(d.id); };

  return (
    <div className="dg">
      <header className="dg-hero">
        <h2 className="dg-title"><Pill className="w-5 h-5 text-cyan-300" aria-hidden="true" />Anestezi İlaç Rehberi <span className="text-xs font-bold text-slate-400">({filtered.length}/{drugs.length} ilaç)</span></h2>
        <p className="dg-sub">Her ilaç için endikasyon, doz, etki mekanizması, başlangıç ve süre, hastaya etkileri, uyarılar, etkileşimler ve simülatördeki davranışı. Eğitim amaçlıdır; gerçek kullanımda ürün bilgisi ve kurum protokolüyle doğrula.</p>
        <div className="dg-toolbar">
          <label className="dg-search"><Search aria-hidden="true" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="İlaç, endikasyon veya etki mekanizması ara…" aria-label="İlaç ara" /></label>
          <button type="button" className="dg-btn accent" onClick={() => setPractice(true)}>🎯 Sınav &amp; Hesap Pratiği</button>
          <button type="button" className="dg-btn" onClick={random}><Shuffle className="w-4 h-4" aria-hidden="true" />Rastgele ilaç</button>
          <button type="button" className={`dg-btn ${favOnly ? 'on' : ''}`} onClick={() => setFavOnly((v) => !v)} aria-pressed={favOnly}>★ Favoriler ({favIds.length})</button>
        </div>
        <div className="dg-chips" role="tablist" aria-label="Kategoriler">
          <button type="button" role="tab" aria-selected={category === 'Tümü'} className={`dg-chip ${category === 'Tümü' ? 'on' : ''}`} onClick={() => setCategory('Tümü')}>Tümü<small>{drugs.length}</small></button>
          {categories.map(([name, count]) => <button type="button" role="tab" aria-selected={category === name} key={name} className={`dg-chip ${category === name ? 'on' : ''}`} onClick={() => setCategory(name)}>{name}<small>{count}</small></button>)}
        </div>
      </header>

      <FluidCalculator />
      {practice && <PracticeHub drugs={drugs} doseInfo={doseInfo} onClose={() => setPractice(false)} />}

      {!filtered.length ? <p className="dg-empty">Eşleşen ilaç yok. Aramayı veya filtreyi değiştir.</p> : (
        <div className="dg-layout">
          <ul className="dg-list" aria-label="İlaç listesi">
            {filtered.map((d) => (
              <li key={d.id}>
                <button type="button" className={`dg-item ${selected?.id === d.id ? 'sel' : ''}`} onClick={() => select(d.id)} aria-current={selected?.id === d.id}>
                  <span className="dg-ico" aria-hidden="true"><DrugVisual drug={d} colors={colors} size={48} /></span>
                  <span><b>{d.name}</b><span>{d.category}</span></span>
                  {favIds.includes(d.id) && <span className="dg-star" aria-label="Favori">★</span>}
                </button>
              </li>
            ))}
          </ul>
          <div ref={detailRef}>
            {selected && <Detail drug={selected} favorite={favIds.includes(selected.id)} onFav={toggleFav} doseInfo={doseInfo[selected.id]} simEffect={simEffects[selected.id]?.note} scenarios={scenarioMap[selected.id]} colors={colors} iconFor={iconFor} />}
          </div>
        </div>
      )}
    </div>
  );
}
