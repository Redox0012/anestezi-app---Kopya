import { Flame, Search, Shuffle } from 'lucide-react';

export default function ScenarioPicker({
  filteredScenarios,
  totalCount,
  currentScenarioIndex,
  searchQuery,
  onSearchChange,
  onSelectScenario,
  onPickRandom,
}) {
  return (
    <div className="case-panel bg-emerald-950/30 rounded-2xl border-2 border-emerald-500/40 p-4 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-emerald-400" />
          <span>Klinik Vakalar · İntraop / Derlenme</span>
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

      <div className="space-y-2 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
        {filteredScenarios.map(({ scenario: sc, index: idx }) => (
          <button
            key={sc.id}
            onClick={() => onSelectScenario(idx)}
            className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between ${
              currentScenarioIndex === idx
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold shadow-md shadow-emerald-500/20'
                : 'bg-slate-950/80 border-emerald-900/60 text-slate-400 hover:border-emerald-700 hover:text-slate-200'
            }`}
          >
            <div className="truncate pr-2">
              <div className="font-extrabold text-emerald-100">{sc.title}</div>
              <div className="text-[10px] text-emerald-400/80 truncate">{sc.patient.operation}</div>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded text-[9px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">
              {sc.badge}
            </span>
          </button>
        ))}
        {filteredScenarios.length === 0 && (
          <p className="scenario-empty-state">Aramanla eşleşen vaka yok. Farklı bir terim dene.</p>
        )}
      </div>
    </div>
  );
}
