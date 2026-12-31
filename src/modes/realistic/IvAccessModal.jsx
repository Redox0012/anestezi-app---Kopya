import { useState } from 'react';
import { Activity, Droplets, Gauge, Lock, Syringe, X } from 'lucide-react';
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
  ivState,
  patientWeight,
  infusionState,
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
  onStartInfusion,
  onStopInfusion,
  onStartFluid,
  onStopFluid,
  onGiveBolus,
  onClose,
}) {
  const [gauge, setGauge] = useState('18G');
  const [side, setSide] = useState(ivState.side || 'right');
  const [infDrugId, setInfDrugId] = useState(infusionState.drugId || 'propofol');
  const infMeta = INFUSION_DRUGS.find((d) => d.id === infDrugId) || INFUSION_DRUGS[0];
  const [infRate, setInfRate] = useState(String(infusionState.active ? infusionState.rate : infMeta.defaultRate));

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
              Periferik Damar Yolu Yönetimi
              {ivState.open && (
                <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Açık · {ivState.side === 'left' ? 'Sol' : 'Sağ'} Önkol ({ivState.gauge})
                </span>
              )}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!ivState.open ? (
          <div className="mt-4 bg-slate-950 border border-amber-500/35 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
              <Lock className="w-4 h-4 shrink-0" />
              IV ilaç, infüzyon pompası ve sıvı tedavisi uygulamak için önce hastada periferik damar yolu açmalısınız.
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Taraf</label>
                <div className="grid grid-cols-2 gap-2">
                  {[['left', 'Sol Önkol'], ['right', 'Sağ Önkol']].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSide(k)}
                      className={`py-2 rounded-xl border font-bold ${side === k ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 block mb-1">Kanül Çapı</label>
                <div className="grid grid-cols-3 gap-2">
                  {['20G', '18G', '16G'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGauge(g)}
                      className={`py-2 rounded-xl border font-bold ${gauge === g ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenIv(side, gauge)}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
            >
              Periferik Damar Yolu Aç ({side === 'left' ? 'Sol' : 'Sağ'} · {gauge})
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-950/70 px-3 py-2 rounded-xl border border-slate-800">
              <span>Üç kanal aynı damar yolu üzerinden <strong className="text-cyan-300">eşzamanlı</strong> çalışır.</span>
              <button type="button" onClick={onCloseIv} className="text-rose-400 hover:underline font-bold">
                Damar Yolunu Çıkar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* BÖLÜM 1: İNFÜZYON POMPASI */}
              <div className={`bg-slate-950 border rounded-2xl p-3.5 space-y-2.5 ${infusionState.active ? 'border-cyan-400/60' : 'border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4" /> 1. İnfüzyon Pompası
                  </span>
                  {infusionState.active && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 animate-pulse">
                      AKTİF · {infusionState.label} ({infusionState.rate} {infusionState.unit})
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">İnfüzyon İlacı</label>
                  <select
                    value={infDrugId}
                    onChange={(e) => handleSelectInfDrug(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {INFUSION_DRUGS.map((d) => (
                      <option key={d.id} value={d.id}>{d.label} ({d.unit})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">
                    Hız ({infMeta.unit}) · Hasta: {patientWeight} kg
                  </label>
                  <input
                    type="number"
                    step={infMeta.step}
                    min={infMeta.min}
                    max={infMeta.max}
                    value={infRate}
                    onChange={(e) => setInfRate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onStartInfusion(infMeta, Number(infRate))}
                    className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs"
                  >
                    {infusionState.active && infusionState.drugId === infMeta.id ? 'Hızı Güncelle' : 'İnfüzyonu Başlat'}
                  </button>
                  {infusionState.active && (
                    <button
                      type="button"
                      onClick={onStopInfusion}
                      className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold text-xs"
                    >
                      Durdur
                    </button>
                  )}
                </div>
              </div>

              {/* BÖLÜM 2: IV SIVI TEDAVİSİ */}
              <div className={`bg-slate-950 border rounded-2xl p-3.5 space-y-2.5 ${fluidState.active ? 'border-sky-400/60' : 'border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-300 flex items-center gap-1.5">
                    <Droplets className="w-4 h-4" /> 2. IV Sıvı Tedavisi
                  </span>
                  {fluidState.active && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 animate-pulse">
                      AKIYOR · {fluidState.rateMlHr} mL/sa
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Sıvı Türü</label>
                  <select
                    value={fluidId}
                    onChange={(e) => setFluidId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100"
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
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onStartFluid(FLUID_TYPES.find((f) => f.id === fluidId) || FLUID_TYPES[0], Number(fluidRate))}
                    className="flex-1 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs"
                  >
                    {fluidState.active ? 'Akışı Güncelle' : 'Sıvıyı Başlat'}
                  </button>
                  {fluidState.active && (
                    <button
                      type="button"
                      onClick={onStopFluid}
                      className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold text-xs"
                    >
                      Durdur
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* BÖLÜM 3: GENEL / BOLUS İLAÇ */}
            <form onSubmit={onGiveBolus} className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <Activity className="w-4 h-4" /> 3. Genel / Bolus İlaç Uygulama
                </span>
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
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Birim</label>
                  <select
                    value={drugUnit}
                    onChange={(e) => setDrugUnit(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100"
                  >
                    {(selectedDrug?.units || ['mg', 'mcg', 'mL']).map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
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
