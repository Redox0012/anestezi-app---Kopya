import { Flame, Search, Shuffle } from 'lucide-react';

const DIFFICULTY_META = {
  easy: { label: 'Temel', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  medium: { label: 'Orta', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  hard: { label: 'İleri', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
};

const FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'easy', label: 'Temel' },
  { id: 'medium', label: 'Orta' },
  { id: 'hard', label: 'İleri' },
];

export default function ScenarioPicker({
  filteredScenarios,
  totalCount,
  currentScenarioIndex,
  searchQuery,
  onSearchChange,
  difficultyFilter = 'all',
  onDifficultyChange,
  onSelectScenario,
  onPickRandom,
}) {
  return (
    <div className="case-panel bg-emerald-950/30 rounded-2xl border-2 border-emerald-500/40 p-4 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-emerald-400" />
          <span>Klinik Vakalar · Acil Kriz</span>
        </span>
        <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-500/40 font-bold px-2 py-0.5 rounded-full">
          {filteredScenarios.length}/{totalCount} vaka
        </span>
      </div>

      <div className="scenario-toolbar">
        <label className="scenario-search">
          <Search className="w-4 h-4" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Vaka ara..."
            aria-label="Acil simülasyon vakalarında ara"
          />
        </label>
        <button
          type="button"
          className="scenario-random-button"
          onClick={onPickRandom}
        >
          <Shuffle className="w-4 h-4" /> Rastgele
        </button>
      </div>

      {onDifficultyChange && (
        <div className="flex flex-wrap gap-1.5 mb-2.5" role="group" aria-label="Zorluk filtresi">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onDifficultyChange(f.id)}
              className={`px-2.5 py-1 rounded-lg border text-[10px] font-black transition-all ${
                difficultyFilter === f.id
                  ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-sm'
                  : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:border-emerald-700 hover:text-emerald-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
        {filteredScenarios.map(({ scenario: sc, index: idx }) => {
          const diff = DIFFICULTY_META[sc.difficulty];
          return (
            <button
              key={sc.id}
              onClick={() => onSelectScenario(idx)}
              className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between gap-2 ${
                currentScenarioIndex === idx
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold shadow-md shadow-emerald-500/20'
                  : 'bg-slate-950/80 border-emerald-900/60 text-slate-400 hover:border-emerald-700 hover:text-slate-200'
              }`}
            >
              <div className="truncate pr-1">
                <div className="font-extrabold text-emerald-100 truncate">{sc.title}</div>
                <div className="text-[10px] text-emerald-400/80 truncate">{sc.patient.operation}</div>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                {diff && (
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${diff.cls}`}>
                    {diff.label}
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-900 text-slate-300 border border-slate-700">
                  {sc.badge}
                </span>
              </div>
            </button>
          );
        })}
        {filteredScenarios.length === 0 && (
          <p className="scenario-empty-state">Aramanla eşleşen vaka yok. Farklı bir terim veya seviye dene.</p>
        )}
      </div>
    </div>
  );
}
