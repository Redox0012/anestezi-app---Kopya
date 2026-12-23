import { useState } from 'react';
import { Award, Flame, Trophy, Target, Trash2, RotateCcw, TrendingUp } from 'lucide-react';
import { useProgress, resetProgress, currentStreak, getName, setName } from './progress.js';

const MODE = { acil: 'Acil', idame: 'İdame', sinav: 'Sınav', hesap: 'Hesap' };
const tone = (s) => (s >= 80 ? 'text-emerald-300' : s >= 60 ? 'text-amber-300' : 'text-rose-300');

export default function ProfileTab() {
  const { history, bestStreak = 0 } = useProgress();
  const [confirming, setConfirming] = useState(false);
  const [name, setNameState] = useState(getName());
  const [saved, setSaved] = useState(false);
  const saveName = () => { setName(name); setSaved(true); setTimeout(() => setSaved(false), 1800); };
  const n = history.length;
  const avg = n ? Math.round(history.reduce((a, h) => a + h.score, 0) / n) : 0;
  const best = n ? Math.max(...history.map((h) => h.score)) : 0;
  const streak = currentStreak(history);
  const peakStreak = Math.max(bestStreak || 0, streak);
  const level = Math.floor(n / 5) + 1;

  const byCase = {};
  history.forEach((h) => {
    const k = `${h.mode}:${h.title}`;
    (byCase[k] ||= { title: h.title, mode: h.mode, scores: [] }).scores.push(h.score);
  });
  const weak = Object.values(byCase)
    .map((c) => ({ ...c, avg: Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length) }))
    .sort((a, b) => a.avg - b.avg).slice(0, 5);
  const missCount = {};
  history.forEach((h) => (h.missed || []).forEach((m) => { missCount[m] = (missCount[m] || 0) + 1; }));
  const topMissed = Object.entries(missCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const last = history.slice(-14);

  const stats = [
    [Trophy, 'Seviye', level, 'text-violet-300'], [Target, 'Tamamlanan', n, 'text-cyan-300'],
    [TrendingUp, 'Ortalama', n ? `%${avg}` : '-', 'text-emerald-300'], [Award, 'En iyi', n ? `%${best}` : '-', 'text-amber-300'],
    [Flame, 'Günlük seri', `${streak} gün${peakStreak > streak ? ` (rekor ${peakStreak})` : ''}`, 'text-orange-300']
  ];

  return (
    <div className="space-y-6 fade-up">
      <section className="glass-card p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-fuchsia-500/10 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 text-xl font-black text-slate-950">{(name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR') || '?'}</div>
          <label className="min-w-[12rem] flex-1 text-[11px] font-bold text-slate-400">Adın (hasta seninle bu isimle konuşur)
            <input value={name} onChange={(e) => setNameState(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} maxLength={24} placeholder="Örn. Emin" className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-slate-100 focus:border-cyan-400 focus:outline-none" />
          </label>
          <button type="button" onClick={saveName} className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110">{saved ? 'Kaydedildi ✓' : 'Kaydet'}</button>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-100">{name ? `${name} · İlerleme Profili` : 'İlerleme Profili'}</h2>
            <p className="text-xs text-slate-400">Veriler yalnızca bu cihazın tarayıcısında saklanır.</p>
          </div>
          {!confirming ? (
            <button onClick={() => setConfirming(true)} disabled={!n} className="btn-ghost-danger"><Trash2 className="w-4 h-4" />Profili sıfırla</button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-rose-200">Tüm geçmiş silinsin mi?</span>
              <button onClick={() => { resetProgress(); setConfirming(false); }} className="btn-ghost-danger"><RotateCcw className="w-4 h-4" />Evet, sil</button>
              <button onClick={() => setConfirming(false)} className="rounded-xl border border-slate-700 px-3 py-1.5 font-bold text-slate-300 hover:bg-slate-800">Vazgeç</button>
            </div>
          )}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
          {stats.map(([Icon, label, value, color]) => (
            <div key={label} data-stat={label} className="stat-tile">
              <Icon className={`w-5 h-5 ${color}`} />
              <div className={`mt-2 text-2xl font-black ${color}`}>{value}</div>
              <div className="text-[11px] text-slate-400">{label}</div>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <div className="mb-1 flex justify-between text-[11px] text-slate-400"><span>Seviye {level} ilerlemesi</span><span>{n % 5}/5 vaka</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-300 transition-all duration-700" style={{ width: `${(n % 5) * 20}%` }} /></div>
        </div>
      </section>

      {!n ? (
        <section className="glass-card p-6 text-center text-sm text-slate-400">Henüz tamamlanmış vaka yok. Bir simülasyonu bitirdiğinde skorların burada görünür.</section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="glass-card p-5">
            <h3 className="mb-3 text-sm font-black text-slate-100">Son skorlar</h3>
            <div className="flex h-28 items-end gap-1.5">
              {last.map((h, i) => (
                <div key={h.t + i} className="group relative flex-1" title={`${h.title}: %${h.score}`}>
                  <div className={`bar-grow rounded-t-md ${h.score >= 80 ? 'bg-emerald-400' : h.score >= 60 ? 'bg-amber-400' : 'bg-rose-400'}`} style={{ height: `${Math.max(6, h.score)}%` }} />
                </div>
              ))}
            </div>
          </section>
          <section className="glass-card p-5">
            <h3 className="mb-3 text-sm font-black text-slate-100">Tekrar etmen gereken vakalar</h3>
            <ul className="space-y-2">
              {weak.map((c) => (
                <li key={c.mode + c.title} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
                  <span className="min-w-0 truncate text-slate-200"><span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">{MODE[c.mode]}</span>{c.title}</span>
                  <span className={`font-black ${tone(c.avg)}`}>%{c.avg}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass-card p-5">
            <h3 className="mb-3 text-sm font-black text-slate-100">En sık kaçırdığın adımlar</h3>
            {topMissed.length ? (
              <ul className="space-y-2">{topMissed.map(([m, c]) => <li key={m} className="flex justify-between gap-3 text-xs text-slate-300"><span>{m}</span><span className="font-black text-rose-300">{c}×</span></li>)}</ul>
            ) : <p className="text-xs text-slate-400">Kayıtlı eksik adım yok.</p>}
          </section>
          <section className="glass-card p-5">
            <h3 className="mb-3 text-sm font-black text-slate-100">Geçmiş</h3>
            <ul className="custom-scrollbar max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {[...history].reverse().slice(0, 30).map((h, i) => (
                <li key={h.t + i} className="flex justify-between gap-3 text-xs text-slate-400"><span className="truncate">{new Date(h.t).toLocaleDateString('tr-TR')} · {MODE[h.mode]} · {h.title}</span><span className={`font-black ${tone(h.score)}`}>%{h.score}</span></li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
