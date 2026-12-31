import { useState } from 'react';
import { Activity, Droplets, Gauge, Lock, Plus, Syringe, Trash2, X } from 'lucide-react';
import DrugPicker from '../../DrugPicker.jsx';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { categoryIcon } from '../../utils/acilHelpers.js';

export const INFUSION_DRUGS = [
  { id: 'propofol', label: 'Propofol', unit: 'mg/saat', defaultRate: 300, min: 50, max: 1200, step: 25, toMgPerMin: (r) => r / 60 },
  { id: 'remifentanil', label: 'Remifentanil', unit: 'mcg/kg/dk', defaultRate: 0.15, min: 0.02, max: 1.0, step: 0.02, toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'norepinephrine', label: 'Noradrenalin', unit: 'mcg/kg/dk', defaultRate: 0.08, min: 0.01, max: 1.0, step: 0.02, toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'epinephrine', label: 'Adrenalin', unit: 'mcg/kg/dk', defaultRate: 0.05, min: 0.01, max: 0.5, step: 0.01, toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'esmolol', label: 'Esmolol', unit: 'mcg/kg/dk', defaultRate: 100, min: 25, max: 300, step: 25, toMgPerMin: (r, wt) => (r * wt) / 1000 },
  { id: 'nitroglycerin', label: 'Nitrogliserin', unit: 'mcg/dk', defaultRate: 40, min: 5, max: 200, step: 5, toMgPerMin: (r) => r / 1000 },
  { id: 'ketamine', label: 'Ketamin', unit: 'mg/saat', defaultRate: 40, min: 10, max: 200, step: 10, toMgPerMin: (r) => r / 60 },
];

export const FLUID_TYPES = [
  { id: 'crystalloid_sf', label: '%0.9 NaCl (İzotonik)', kind: 'crystalloid' },
  { id: 'crystalloid_rl', label: 'Ringer Laktat', kind: 'crystalloid' },
  { id: 'colloid', label: 'Kolloid (Gelofusine)', kind: 'colloid' },
  { id: 'dextrose5', label: '%5 Dekstroz', kind: 'dextrose' },
];

export default function IvAccessModal({
  ivArms,
  activeArm,
  setActiveArm,
  patientWeight,
  infusions,
  fluidState,
  doseInfo,
  selectedDrugId,
  setSelectedDrugId,
  drugDose,
  setDrugDose,
  drugUnit,
  setDrugUnit,
  selectedDrug,
  onOpenIv,
  onCloseIv,
  onAddInfusion,
  onUpdateInfusionRate,
  onStopInfusion,
  onStartFluid,
  onStopFluid,
  onGiveBolus,
  onClose,
}) {
  const anyOpen = ivArms.left.open || ivArms.right.open;
  const openArms = ['left', 'right'].filter((k) => ivArms[k].open);
  const selectedArm = ivArms[activeArm]?.open ? activeArm : (openArms[0] || activeArm || 'right');

  const [newSide, setNewSide] = useState(activeArm || 'right');
  const [gauge, setGauge] = useState('18G');

  const [infDrugId, setInfDrugId] = useState('propofol');
  const infMeta = INFUSION_DRUGS.find((d) => d.id === infDrugId) || INFUSION_DRUGS[0];
  const [infRate, setInfRate] = useState(String(infMeta.defaultRate));

  const [fluidId, setFluidId] = useState(fluidState.fluidId || 'crystalloid_rl');
  const [fluidRate, setFluidRate] = useState(String(fluidState.rateMlHr || 500));

  const handleSelectInfDrug = (id) => {
    setInfDrugId(id);
    const meta = INFUSION_DRUGS.find((d) => d.id === id);
    if (meta) setInfRate(String(meta.defaultRate));
  };

  return (
    <div className="rm-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rm-modal-card !max-w-3xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Syringe className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-black text-slate-100">
              Periferik Damar Yolu & Çoklu İnfüzyon Yönetimi
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kol & Damar Yolu Durum Çubuğu */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {[['left', 'Sol Önkol'], ['right', 'Sağ Önkol']].map(([armKey, armLabel]) => {
            const arm = ivArms[armKey];
            const isSelected = selectedArm === armKey && arm.open;
            return (
              <div
                key={armKey}
                className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-400'
                    : arm.open
                      ? 'bg-slate-950 border-emerald-500/40'
                      : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div>
                  <div className="font-bold text-slate-200">{armLabel}</div>
                  <div className="text-[10px] text-slate-400">
                    {arm.open ? `Açık (${arm.gauge}) · Uygulama için seçilebilir` : 'Damar yolu kapalı'}
                  </div>
                </div>
                {arm.open ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveArm(armKey)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-black border ${
                        isSelected
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-slate-800 text-slate-200 border-slate-700'
                      }`}
                    >
                      {isSelected ? 'Seçili Kol' : 'Bu Kolu Seç'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCloseIv(armKey)}
                      className="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold"
                    >
                      Çıkar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenIv(armKey, gauge)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10px]"
                  >
                    + Damar Yolu Aç ({gauge})
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {!anyOpen ? (
          <div className="mt-3 bg-slate-950 border border-amber-500/35 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
              <Lock className="w-4 h-4 shrink-0" />
              IV ilaç, infüzyon pompası ve sıvı tedavisi uygulamak için yukarıdan Sol veya Sağ önkola damar yolu açın.
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold">Kanül Çapı:</span>
              {['20G', '18G', '16G'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGauge(g)}
                  className={`px-3 py-1 rounded-lg border font-bold ${gauge === g ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                >
                  {g}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onOpenIv(newSide, gauge)}
                className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
              >
                Hızlı Aç ({newSide === 'left' ? 'Sol' : 'Sağ'} · {gauge})
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* BÖLÜM 1: ÇOKLU İNFÜZYON POMPASI */}
              <div className={`bg-slate-950 border rounded-xl p-3.5 space-y-2.5 ${infusions.length > 0 ? 'border-cyan-400/60' : 'border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4" /> 1. İnfüzyon Pompaları ({infusions.length} aktif)
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    Kol: {selectedArm === 'left' ? 'Sol' : 'Sağ'}
                  </span>
                </div>

                {/* Aktif infüzyonlar listesi */}
                {infusions.length > 0 && (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {infusions.map((inf) => (
                      <div key={inf.id} className="flex items-center justify-between gap-2 bg-slate-900 border border-cyan-500/35 rounded-lg px-2.5 py-1.5 text-[11px]">
                        <div className="min-w-0">
                          <strong className="text-cyan-200 block truncate">{inf.label}</strong>
                          <span className="text-[10px] text-slate-400">{inf.arm === 'left' ? 'Sol Kol' : 'Sağ Kol'} · {inf.unit}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            step={inf.step}
                            min={inf.min}
                            max={inf.max}
                            value={inf.rate}
                            onChange={(e) => onUpdateInfusionRate(inf.id, Number(e.target.value))}
                            className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-slate-100 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => onStopInfusion(inf.id)}
                            title="Bu infüzyonu durdur"
                            className="p-1 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-12 gap-2 items-end pt-1 border-t border-slate-800/80">
                  <div className="col-span-7">
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Ekstra İnfüzyon İlacı</label>
                    <select
                      value={infDrugId}
                      onChange={(e) => handleSelectInfDrug(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100"
                    >
                      {INFUSION_DRUGS.map((d) => (
                        <option key={d.id} value={d.id}>{d.label} ({d.unit})</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-5">
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Hız ({infMeta.unit})</label>
                    <input
                      type="number"
                      step={infMeta.step}
                      min={infMeta.min}
                      max={infMeta.max}
                      value={infRate}
                      onChange={(e) => setInfRate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAddInfusion(infMeta, Number(infRate), selectedArm)}
                  className="w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Ekstra İnfüzyon Ekle ({selectedArm === 'left' ? 'Sol' : 'Sağ'} Kol)
                </button>
              </div>

              {/* BÖLÜM 2: IV SIVI TEDAVİSİ */}
              <div className={`bg-slate-950 border rounded-xl p-3.5 space-y-2.5 ${fluidState.active ? 'border-sky-400/60' : 'border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-300 flex items-center gap-1.5">
                    <Droplets className="w-4 h-4" /> 2. IV Sıvı Tedavisi
                  </span>
                  {fluidState.active && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 animate-pulse">
                      {fluidState.rateMlHr} mL/sa · {fluidState.arm === 'left' ? 'Sol' : 'Sağ'}
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Sıvı Türü</label>
                  <select
                    value={fluidId}
                    onChange={(e) => setFluidId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {FLUID_TYPES.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">
                    Akış Hızı (mL/saat) · Verilen: {Math.round(fluidState.totalMl || 0)} mL
                  </label>
                  <input
                    type="number"
                    step={50}
                    min={50}
                    max={2500}
                    value={fluidRate}
                    onChange={(e) => setFluidRate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onStartFluid(FLUID_TYPES.find((f) => f.id === fluidId) || FLUID_TYPES[0], Number(fluidRate), selectedArm)}
                    className="flex-1 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs"
                  >
                    {fluidState.active ? 'Akışı Güncelle' : `Sıvıyı Başlat (${selectedArm === 'left' ? 'Sol' : 'Sağ'})`}
                  </button>
                  {fluidState.active && (
                    <button
                      type="button"
                      onClick={onStopFluid}
                      className="px-3 py-2 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold text-xs"
                    >
                      Durdur
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* BÖLÜM 3: GENEL / BOLUS İLAÇ (KOL SEÇİMLİ) */}
            <form onSubmit={(e) => onGiveBolus(e, selectedArm)} className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <Activity className="w-4 h-4" /> 3. Genel / Bolus İlaç Uygulama ({selectedArm === 'left' ? 'Sol Kol' : 'Sağ Kol'})
                </span>
                <div className="flex items-center gap-1">
                  {openArms.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveArm(k)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        selectedArm === k
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {k === 'left' ? 'Sol Kol' : 'Sağ Kol'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-6">
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">İlaç Seç</label>
                  <DrugPicker
                    id="realistic-bolus-picker"
                    drugs={ANESTHESIA_DRUG_CABINET}
                    value={selectedDrugId}
                    onChange={setSelectedDrugId}
                    doseInfo={doseInfo}
                    iconFor={categoryIcon}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Doz</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={drugDose}
                    onChange={(e) => setDrugDose(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Birim</label>
                  <select
                    value={drugUnit}
                    onChange={(e) => setDrugUnit(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100"
                  >
                    {(selectedDrug?.units || ['mg', 'mcg', 'mL']).map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                    Bolus Ver
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
