import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ChevronDown, Clock, X, Star } from 'lucide-react';

const norm = (s = '') => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const RECENT_KEY = 'anestezi-acil-son-ilaclar';
const loadRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; } };

function Highlight({ text, q }) {
  const i = q ? norm(text).indexOf(q) : -1;
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export default function DrugPicker({ id, drugs, value, onChange, disabled, doseInfo = {}, iconFor = () => '💊' }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Tümü');
  const [hi, setHi] = useState(0);
  const [recent, setRecent] = useState(loadRecent);
  const root = useRef(null);
  const input = useRef(null);
  const listRef = useRef(null);
  const selected = drugs.find((d) => d.id === value);
  const nq = norm(q.trim());
  const cats = useMemo(() => ['Tümü', ...[...new Set(drugs.map((d) => d.category))].sort()], [drugs]);

  const results = useMemo(() => {
    const out = [];
    drugs.forEach((d) => {
      if (cat !== 'Tümü' && d.category !== cat) return;
      if (!nq) { out.push({ d, score: 0, via: '' }); return; }
      const name = norm(d.name);
      let score = -1; let via = '';
      if (name.startsWith(nq)) score = 100;
      else if (name.split(/[\s(/-]/).some((w) => w.startsWith(nq))) score = 80;
      else if (name.includes(nq) || norm(d.id).includes(nq)) score = 60;
      else if (norm(d.category).includes(nq)) { score = 30; via = 'grup'; }
      else if (norm(d.indications || '').includes(nq)) { score = 20; via = 'endikasyon'; }
      if (score >= 0) out.push({ d, score, via });
    });
    return out.sort((a, b) => b.score - a.score || a.d.name.localeCompare(b.d.name, 'tr')).slice(0, 60);
  }, [drugs, nq, cat]);

  useEffect(() => { setHi(0); }, [nq, cat, open]); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => {
    const off = (e) => { if (root.current && !root.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 30); }, [open]);
  useEffect(() => { listRef.current?.querySelector('.dp-row.hi')?.scrollIntoView({ block: 'nearest' }); }, [hi]);

  const choose = (d) => {
    onChange(d.id);
    const next = [d.id, ...recent.filter((x) => x !== d.id)].slice(0, 6);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* yoksay */ }
    setOpen(false); setQ('');
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(results.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (results[hi]) choose(results[hi].d); }
    else if (e.key === 'Escape') setOpen(false);
  };
  const recentDrugs = recent.map((r) => drugs.find((d) => d.id === r)).filter(Boolean);

  return (
    <div className="dp" id={id} ref={root}>
      <button type="button" className={`dp-trigger ${open ? 'open' : ''}`} disabled={disabled} onClick={() => setOpen((o) => !o)}>
        <span className="dp-ico">{selected ? iconFor(selected.category) : '💉'}</span>
        <span className="dp-sel">
          <b>{selected ? selected.name : 'İlaç seç…'}</b>
          <small>{selected ? `${selected.category} · ${selected.concentrationMgMl ? `${selected.concentrationMgMl} mg/mL · ` : ''}birim: ${selected.defaultUnit}` : 'Ada, grup veya endikasyona göre ara'}</small>
        </span>
        <ChevronDown size={16} className="dp-chev" />
      </button>
      {selected && doseInfo[selected.id] && !open && <div className="dp-dose">📋 {doseInfo[selected.id]}</div>}

      {open && (
        <div className="dp-panel">
          <div className="dp-search"><Search size={15} /><input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="İlaç adı, grup veya endikasyon… (örn. rok, adre, anafilaksi, MH)" />{q && <button type="button" onClick={() => setQ('')} aria-label="Temizle"><X size={14} /></button>}</div>
          {recentDrugs.length > 0 && !q && (
            <div className="dp-recent"><span><Clock size={11} /> Son kullanılan</span>{recentDrugs.map((d) => <button type="button" key={d.id} onClick={() => choose(d)}>{iconFor(d.category)} {d.name.replace(/\s*\(.*\)/, '')}</button>)}</div>
          )}
          <div className="dp-cats">{cats.map((c) => <button type="button" key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
          <div className="dp-list" ref={listRef} role="listbox">
            {results.map(({ d, via }, i) => (
              <button type="button" role="option" key={d.id} aria-selected={d.id === value} className={`dp-row ${i === hi ? 'hi' : ''} ${d.id === value ? 'cur' : ''}`} onMouseEnter={() => setHi(i)} onClick={() => choose(d)}>
                <span className="dp-ico">{iconFor(d.category)}</span>
                <span className="dp-main"><b><Highlight text={d.name} q={nq} /></b><small>{d.category}{d.concentrationMgMl ? ` · ${d.concentrationMgMl} mg/mL` : ''}</small></span>
                {via && <em className="dp-via">{via}</em>}
                {d.id === value && <Star size={13} className="dp-star" />}
              </button>
            ))}
            {!results.length && <p className="dp-empty">Eşleşen ilaç yok. Yazımı değiştir ya da grubu “Tümü” yap.</p>}
          </div>
          <div className="dp-foot">{results.length} sonuç · ↑↓ gez · Enter seç · Esc kapat</div>
        </div>
      )}
    </div>
  );
}
