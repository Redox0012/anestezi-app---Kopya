import { HelpCircle, Search, Send, Syringe, Zap } from 'lucide-react';
import DrugPicker from '../../DrugPicker.jsx';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { QUICK_ACTION_GROUPS } from '../../data/acilScenarios.js';
import { categoryIcon } from '../../utils/acilHelpers.js';

const UNIT_OPTIONS = ['mg', 'mcg', 'mL', 'mEq', 'g', 'IU', 'mcg/kg/dk', 'mg/kg/sa', 'mg/sa', '%'];

const GROUP_META = [
  { key: 'airway', title: 'Havayolu & Ventilasyon', panel: 'bg-violet-950/20 border-violet-500/30', summary: 'text-violet-300', btn: 'hover:bg-violet-900/50 text-violet-300 border-violet-500/30' },
  { key: 'gasAndPhysical', title: 'Gazlar, Pozisyon & Fiziksel Müdahale', panel: 'bg-sky-950/20 border-sky-500/30', summary: 'text-sky-300', btn: 'hover:bg-sky-900/50 text-sky-300 border-sky-500/30' },
  { key: 'hemorrhageAndResus', title: 'Kanama, Volüm & Transfüzyon', panel: 'bg-rose-950/20 border-rose-500/30', summary: 'text-rose-300', btn: 'hover:bg-rose-900/50 text-rose-300 border-rose-500/30' },
  { key: 'emergencyEquipment', title: 'Resüsitasyon & Defibrilasyon', panel: 'bg-amber-950/20 border-amber-500/30', summary: 'text-amber-300', btn: 'hover:bg-amber-900/50 text-amber-300 border-amber-500/30' },
];

const GROUP_LABEL = {
  airway: 'Havayolu',
  gasAndPhysical: 'Gaz / Pozisyon',
  hemorrhageAndResus: 'Kanama / Sıvı',
  emergencyEquipment: 'Resüsitasyon',
  scenario: 'Vaka Özel',
};

export default function DrugCabinetForm({
  doseInfo,
  scenario,
  scenarioStarted,
  scenarioFinished,
  consultationUsed,
  consultationMessage,
  onConsultSenior,
  bloodGasSamples,
  onCollectBloodGas,
  selectedCabinetDrug,
  selectedCabinetDrugId,
  setSelectedCabinetDrugId,
  drugDoseInput,
  setDrugDoseInput,
  drugUnitInput,
  setDrugUnitInput,
  onApplyCabinetDrug,
  quickOpen,
  setQuickOpen,
  onApplyQuickAction,
  simulatedRbcUnits,
  customCommandInput,
  setCustomCommandInput,
  onApplyCustomCommand,
  drugSuggestions,
  quickActionSuggestions,
  onPickDrugFromSearch,
  logMessages,
}) {
  const toggleGroup = (key) => setQuickOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const unitChoices = UNIT_OPTIONS.includes(selectedCabinetDrug.defaultUnit)
    ? UNIT_OPTIONS
    : [...UNIT_OPTIONS, selectedCabinetDrug.defaultUnit];

  return (
    <div className="action-panel bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl flex-1 flex flex-col justify-between backdrop-blur-md">
      <div>
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Syringe className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-100">
              Anestezi İlaç Dolabı & Doğrudan Müdahaleler
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onConsultSenior}
              disabled={!scenarioStarted || scenarioFinished || consultationUsed}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center space-x-1.5 ${
                consultationUsed
                  ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30 shadow-md shadow-amber-500/10'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>{consultationUsed ? 'İpucu Açıldı' : 'Vaka İpucu (1 Hak)'}</span>
            </button>
            <button
              type="button"
              disabled={!scenarioStarted}
              onClick={onCollectBloodGas}
              className="px-3 py-1.5 bg-cyan-950/70 hover:bg-cyan-900/70 text-cyan-200 border border-cyan-500/40 rounded-xl text-xs font-bold transition-all disabled:opacity-40"
            >
              Kan gazı al{bloodGasSamples.length > 0 ? ` · ${bloodGasSamples.length}` : ''}
            </button>
          </div>
        </div>

        {consultationMessage && (
          <div className="mb-3 bg-amber-500/10 border border-amber-500/40 p-3 rounded-xl text-xs text-amber-200 flex items-start space-x-2">
            <Zap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold text-amber-400 block">Vaka İpucu:</span>
              {consultationMessage}
            </div>
          </div>
        )}

        <form onSubmit={onApplyCabinetDrug} className="mb-4 bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <div className="sm:col-span-6">
              <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                İlaç Dolabından İlaç Seç
              </label>
              <DrugPicker id="acil-drug-select" drugs={ANESTHESIA_DRUG_CABINET} value={selectedCabinetDrugId} onChange={setSelectedCabinetDrugId} disabled={!scenarioStarted || scenarioFinished} doseInfo={doseInfo} iconFor={categoryIcon} />
            </div>

            <div className="sm:col-span-3">
              <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                Uygulanacak Doz
              </label>
              <input
                type="text"
                inputMode="decimal"
                disabled={!scenarioStarted || scenarioFinished}
                value={drugDoseInput}
                onChange={(e) => setDrugDoseInput(e.target.value)}
                placeholder="Doz"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                Birim
              </label>
              <select
                disabled={!scenarioStarted || scenarioFinished}
                value={drugUnitInput}
                onChange={(e) => setDrugUnitInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 font-bold"
              >
                {unitChoices.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 gap-2">
            <span className="text-[10px] text-slate-500 font-medium truncate">
              {Number.isFinite(selectedCabinetDrug.recPerKg) && selectedCabinetDrug.recPerKg > 0
                ? `Referans: ~${(selectedCabinetDrug.recPerKg * (scenario.patient.weight || 70)) < 1 ? (selectedCabinetDrug.recPerKg * (scenario.patient.weight || 70)).toFixed(2) : Math.round(selectedCabinetDrug.recPerKg * (scenario.patient.weight || 70))} ${selectedCabinetDrug.defaultUnit}`
                : 'Klinik doz ve birimi kontrol ederek uygula'}
            </span>
            <button
              type="submit"
              disabled={!scenarioStarted || scenarioFinished}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black rounded-lg text-xs shadow-md hover:brightness-110 transition-all flex items-center space-x-1.5 uppercase tracking-wider shrink-0"
            >
              <Syringe className="w-3.5 h-3.5" />
              <span>İlacı Uygula</span>
            </button>
          </div>
        </form>

        <div className="mb-3 space-y-2">
          <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
            Hızlı Müdahaleler <span className="font-medium normal-case tracking-normal text-slate-500">· tümü hastayı doğrudan etkiler</span>
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {GROUP_META.map(({ key, title, panel, summary, btn }) => (
              <details key={key} open={!!quickOpen[key]} className={`p-2 rounded-xl border ${panel}`}>
                <summary onClick={(event) => { event.preventDefault(); toggleGroup(key); }} className={`cursor-pointer list-none text-[9px] font-black uppercase tracking-wider mb-1 ${summary}`}>
                  {title}
                </summary>
                <div className="flex flex-wrap gap-1">
                  {(QUICK_ACTION_GROUPS[key] || []).map((item) => (
                    <button
                      key={item.id || item.label}
                      type="button"
                      disabled={!scenarioStarted || scenarioFinished}
                      onClick={() => onApplyQuickAction(item.label, item.keywords, item.id)}
                      className={`px-2.5 py-1 bg-slate-950 border rounded text-[11px] font-bold transition-all disabled:opacity-40 ${btn}`}
                    >
                      + {item.label}{item.id === 'rbc_unit' && simulatedRbcUnits > 0 ? ` · ${simulatedRbcUnits} ünite` : ''}
                    </button>
                  ))}
                </div>
              </details>
            ))}

            {Array.isArray(scenario.quickActions) && scenario.quickActions.length > 0 && (
              <details open className="md:col-span-2 p-2 rounded-xl border bg-emerald-950/20 border-emerald-500/35">
                <summary className="cursor-pointer list-none text-[9px] font-black uppercase tracking-wider text-emerald-300 mb-1">
                  Bu Vakaya Özel Müdahaleler
                </summary>
                <div className="flex flex-wrap gap-1">
                  {scenario.quickActions.map((item) => (
                    <button
                      key={item.id || item.label}
                      type="button"
                      disabled={!scenarioStarted || scenarioFinished}
                      onClick={() => onApplyQuickAction(item.label, item.keywords, item.id)}
                      className="px-2.5 py-1 bg-slate-950 hover:bg-emerald-900/50 text-emerald-300 border border-emerald-500/35 rounded text-[11px] font-bold transition-all disabled:opacity-40"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              </details>
            )}
          </div>
        </div>

        <form onSubmit={onApplyCustomCommand} className="mb-3">
          <div className="relative">
            <input
              type="text"
              disabled={!scenarioStarted || scenarioFinished}
              value={customCommandInput}
              onChange={(e) => setCustomCommandInput(e.target.value)}
              placeholder="İlaç veya müdahale ara… (Örn: adrenalin, iğne, eritrosit, cpap)"
              className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-all pr-10 font-medium"
            />
            <button
              type="submit"
              disabled={!scenarioStarted || scenarioFinished || !customCommandInput.trim()}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-cyan-500 text-slate-950 font-black rounded-lg text-xs transition-all flex items-center justify-center"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          {customCommandInput.trim().length > 1 && scenarioStarted && !scenarioFinished && (
            <div className="mt-2 rounded-xl border border-cyan-500/25 bg-slate-950/80 p-2.5" role="region" aria-label="Arama önerileri">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                  <Search className="h-3.5 w-3.5" />
                  Eşleşen ilaç ve müdahaleler
                </span>
              </div>
              {drugSuggestions.length > 0 && (
                <div className="mb-2">
                  <span className="mb-1 block text-[9px] font-black uppercase tracking-wider text-fuchsia-300">İlaçlar · tıkla ve uygula</span>
                  <div className="flex flex-wrap gap-1.5">
                    {drugSuggestions.map((d) => (
                      <button key={d.id} type="button" onClick={() => onPickDrugFromSearch(d)} className="drug-pick-chip">
                        <span>💉 {d.name}</span><span className="text-[9px] opacity-70">{d.category}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {quickActionSuggestions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {quickActionSuggestions.map((item) => (
                    <button
                      key={`${item.group}-${item.label}`}
                      type="button"
                      disabled={!scenarioStarted || scenarioFinished}
                      onClick={() => {
                        onApplyQuickAction(item.label, item.keywords, item.id);
                        setCustomCommandInput('');
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/40 px-2.5 py-1.5 text-left text-[11px] font-bold text-cyan-100 transition hover:border-cyan-400/60 hover:bg-cyan-900/50 disabled:opacity-40"
                    >
                      <span>+ {item.label}</span>
                      <span className="rounded bg-slate-950/70 px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">
                        {GROUP_LABEL[item.group] || 'Müdahale'}
                      </span>
                    </button>
                  ))}
                </div>
              ) : drugSuggestions.length > 0 ? null : (
                <p className="text-[11px] leading-relaxed text-slate-400">
                  Eşleşen ilaç veya müdahale yok. Enter’a basarak serbest komut gönderebilirsin.
                </p>
              )}
            </div>
          )}
        </form>
      </div>

      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 h-28 overflow-y-auto custom-scrollbar">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
          Anlık Müdahale Akış Kaydı
        </span>
        {logMessages.length === 0 ? (
          <p className="text-xs text-slate-600 italic">Müdahale yapıldıkça kayıtlar burada görünecektir.</p>
        ) : (
          <div className="space-y-1">
            {logMessages.map((log, index) => (
              <div key={index} className="text-[11px] flex items-start space-x-2">
                <span className="font-mono text-slate-500 text-[10px] shrink-0 font-bold">[{log.time}]</span>
                <span
                  className={
                    log.type === 'success'
                      ? 'text-emerald-400 font-bold'
                      : log.type === 'warning'
                        ? 'text-amber-400 font-bold'
                        : 'text-slate-300 font-medium'
                  }
                >
                  {log.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
