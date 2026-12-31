import { Clock, FastForward, Pause, Play } from 'lucide-react';
import IdameMonitor from '../../IdameMonitor.jsx';
import MiniVitalsMonitor from '../../components/monitor/MiniVitalsMonitor.jsx';
import Ventilator from '../../Ventilator.jsx';
import { createAcuteVentSettings } from '../../utils/acilHelpers.js';
import ScenarioPicker from './ScenarioPicker.jsx';
import PatientCard from './PatientCard.jsx';
import DrugCabinetForm from './DrugCabinetForm.jsx';
import ArrestPanel from './ArrestPanel.jsx';
import AcilDebrief from './AcilDebrief.jsx';
import { formatTime, useAcilSim } from './useAcilSim.js';

export default function AcilPage({ isActive, audioMuted, setAudioMuted, doseInfo }) {
  const sim = useAcilSim({ isActive, audioMuted });
  const { currentScenario, vitals, ventSettings, ventMech, scenarioStarted, scenarioFinished } = sim;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <MiniVitalsMonitor
        vitals={{ hr: vitals.hr, systolic: vitals.bpSys, diastolic: vitals.bpDia, spo2: vitals.spo2, etco2: vitals.etco2 }}
        rr={vitals.rr || ventSettings.rate}
        etco2Active
        sensors={{ ecg: true, spo2: true, nibp: true }}
        visible={isActive && scenarioStarted && !scenarioFinished}
      />

      <div className="lg:col-span-4 flex flex-col gap-4">
        <ScenarioPicker
          filteredScenarios={sim.filteredScenarios}
          totalCount={sim.totalScenarios}
          currentScenarioIndex={sim.currentScenarioIndex}
          searchQuery={sim.scenarioSearchQuery}
          onSearchChange={sim.setScenarioSearchQuery}
          difficultyFilter={sim.difficultyFilter}
          onDifficultyChange={sim.setDifficultyFilter}
          onSelectScenario={sim.handleSelectScenario}
          onPickRandom={sim.pickRandomScenario}
        />
        <PatientCard
          scenario={currentScenario}
          clinicalContext={sim.clinicalContext}
          bloodGasSamples={sim.bloodGasSamples}
          displayedBloodGas={sim.displayedBloodGas}
          scenarioStarted={scenarioStarted}
          onStart={sim.handleStartScenario}
        />
      </div>

      <div className="lg:col-span-8 flex flex-col gap-4">
        <div className="monitor-panel acil-monitor-panel bg-slate-950 rounded-2xl border-2 border-cyan-500/40 p-4 shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs flex-wrap gap-2">
            <div className="flex items-center space-x-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="font-mono text-cyan-400 font-black tracking-widest text-[11px]">ANESTHESIA MONITOR SYSTEM</span>
              {scenarioStarted && (
                <>
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                    {sim.completedMandatoryActions.length}/{sim.mandatoryActions.length} adım
                  </span>
                  {(() => {
                    const stab = sim.scoreReport?.stabilization?.score ?? 0;
                    const cls = sim.isArrest || stab < 8
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                      : stab < 15
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300';
                    const text = sim.isArrest ? 'ARREST' : stab < 8 ? 'KRİTİK' : stab < 15 ? 'RİSKLİ' : 'STABİL';
                    const riskPct = Math.round((sim.arrestUi?.arrestRisk || 0) * 100);
                    return (
                      <>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${cls}`}>
                          {text} · {stab}/20
                        </span>
                        {!sim.isArrest && riskPct >= 20 && (
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${riskPct >= 60 ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-pulse' : 'bg-amber-500/20 border-amber-400/60 text-amber-200'}`}>
                            Arrest riski %{riskPct}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </>
              )}
            </div>

            <div className="flex items-center space-x-4 font-mono text-slate-400 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-cyan-300">
                <Clock className="w-3.5 h-3.5" />
                {formatTime(sim.realElapsedSec)} <small className="sim-clock-tag">SIM T+{formatTime(Math.floor(sim.simulationTimeMs / 1000))}</small>
              </span>
              {scenarioStarted && !scenarioFinished && (
                <div className="sim-toolbar">
                  <button type="button" onClick={() => sim.setSimulationPaused((value) => !value)} className="sim-toggle-btn">
                    {sim.simulationPaused ? <Play size={13} /> : <Pause size={13} />}
                    {sim.simulationPaused ? 'Sürdür' : 'Duraklat'}
                  </button>
                  <label className="sim-speed-select">
                    <FastForward size={13} />
                    <select value={sim.simulationSpeed} onChange={(event) => sim.setSimulationSpeed(Number(event.target.value))} aria-label="Simülasyon hızı">
                      <option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
                    </select>
                  </label>
                  <button type="button" onClick={sim.endCaseNow} className="end-case-btn">Vakayı sonlandır</button>
                </div>
              )}
            </div>
          </div>

          <ArrestPanel arrest={sim.arrestUi} onAction={sim.handleArrestAction} onDrug={sim.handleArrestDrug} disabled={!scenarioStarted || scenarioFinished} />

          <div className="mt-3">
            <IdameMonitor
              vitals={{ hr: vitals.hr, systolic: vitals.bpSys, diastolic: vitals.bpDia, spo2: vitals.spo2, etco2: vitals.etco2, temp: vitals.temp }}
              rr={vitals.rr || ventSettings.rate}
              limits={{ hr: [45, 140], sys: [70, 170] }}
              sensors={{ ecg: true, spo2: !sim.isArrest, nibp: true }}
              lockSensors
              synchronized
              rhythm={sim.ecgRhythm}
              onOpenVentilatorSettings={() => sim.setVentSettingsOpen(true)}
              soundEnabled={!audioMuted && scenarioStarted && !scenarioFinished}
              setSoundEnabled={(v) => setAudioMuted((m) => { const cur = !m; const nxt = typeof v === 'function' ? v(cur) : v; return !nxt; })}
              etco2Active
              stepLabel={currentScenario.title}
              title="Acil vaka"
              ppeak={vitals.ppeak}
              obstructiveCapno={(ventMech?.bronchospasm ?? 0) > 0.25}
              extras={[
                { label: 'Ppeak', value: scenarioStarted ? Math.round(vitals.ppeak) : '--', unit: 'cmH₂O', color: '#c4b5fd', warn: vitals.ppeak > 32 },
                { label: 'MAC', value: scenarioStarted ? (ventMech?.mac ?? 0).toFixed(2) : '--', unit: `Sevo ${(ventSettings.sevo ?? 0).toFixed(1)}%`, color: '#fde047', warn: (ventMech?.mac ?? 0) > 2.2 },
                { label: 'SICAKLIK', value: scenarioStarted ? `${vitals.temp}` : '--', unit: '°C', color: '#fb923c', warn: vitals.temp > 38.5 || vitals.temp < 35.5 },
                { label: 'BIS', value: scenarioStarted ? Math.round(vitals.bis) : '--', unit: 'hedef 40–60', color: '#5eead4', warn: false },
                { label: 'TOF', value: scenarioStarted ? `${Math.round(vitals.tof)}%` : '--', unit: 'ratio', color: '#fb7185', warn: scenarioStarted && vitals.tof < 90 },
                { label: 'OAB', value: scenarioStarted ? Math.round((vitals.bpSys + 2 * vitals.bpDia) / 3) : '--', unit: 'mmHg', color: '#f0abfc', warn: Math.round((vitals.bpSys + 2 * vitals.bpDia) / 3) < 60 },
              ]}
            />
          </div>

          {sim.ventSettingsOpen && (
            <Ventilator
              modal title="Anestezi ventilatörü" onClose={() => sim.setVentSettingsOpen(false)}
              active={scenarioStarted && !scenarioFinished}
              rr={ventMech?.rr ?? vitals.rr} vt={ventMech?.vt ?? ventSettings.vt} ppeak={vitals.ppeak}
              plateauPressure={ventMech?.pplat} autoPeep={ventMech?.peepi ?? 0} minuteVentilation={ventMech?.mv}
              compliance={ventMech?.mech?.C} resistance={ventMech?.mech?.R} tau={ventMech?.mech?.tau} pmean={ventMech?.pmean}
              etco2={vitals.etco2} spo2={vitals.spo2} recruit={ventMech?.recruit ?? 0}
              peep={ventSettings.peep} fio2={ventSettings.fio2} mode={ventSettings.mode} settings={ventSettings}
              sevoInfo={ventMech?.sevo}
              onSettingChange={(key, value) => sim.setVentSettings((previous) => ({ ...previous, [key]: value }))}
              onResetSettings={() => sim.setVentSettings(createAcuteVentSettings(currentScenario.patient, currentScenario))}
              onRecruit={sim.recruitVent}
            />
          )}

          {!scenarioStarted && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-10">
              <div className="text-center p-6 max-w-sm">
                <Play className="w-12 h-12 text-cyan-400 mx-auto mb-2 opacity-80" />
                <h3 className="text-slate-100 font-bold text-sm">Vaka Başlatılmayı Bekliyor</h3>
                <p className="text-slate-400 text-xs mt-1 mb-4">Sol panelden vakayı seçip başlat butonuna basın.</p>
                <button
                  onClick={sim.handleStartScenario}
                  className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg hover:brightness-110 transition-all uppercase tracking-wider"
                >
                  Simülasyonu Başlat
                </button>
              </div>
            </div>
          )}
        </div>

        <DrugCabinetForm
          doseInfo={doseInfo}
          scenario={currentScenario}
          scenarioStarted={scenarioStarted}
          scenarioFinished={scenarioFinished}
          consultationUsed={sim.consultationUsed}
          consultationMessage={sim.consultationMessage}
          onConsultSenior={sim.handleConsultSenior}
          bloodGasSamples={sim.bloodGasSamples}
          onCollectBloodGas={sim.handleCollectBloodGas}
          selectedCabinetDrug={sim.selectedCabinetDrug}
          selectedCabinetDrugId={sim.selectedCabinetDrugId}
          setSelectedCabinetDrugId={sim.setSelectedCabinetDrugId}
          drugDoseInput={sim.drugDoseInput}
          setDrugDoseInput={sim.setDrugDoseInput}
          drugUnitInput={sim.drugUnitInput}
          setDrugUnitInput={sim.setDrugUnitInput}
          onApplyCabinetDrug={sim.handleApplyCabinetDrug}
          quickOpen={sim.quickOpen}
          setQuickOpen={sim.setQuickOpen}
          onApplyQuickAction={sim.handleApplyQuickAction}
          simulatedRbcUnits={sim.simulatedRbcUnits}
          customCommandInput={sim.customCommandInput}
          setCustomCommandInput={sim.setCustomCommandInput}
          onApplyCustomCommand={sim.handleApplyCustomCommand}
          drugSuggestions={sim.drugSuggestions}
          quickActionSuggestions={sim.quickActionSuggestions}
          onPickDrugFromSearch={sim.pickDrugFromSearch}
          logMessages={sim.logMessages}
        />
      </div>

      {scenarioFinished && (
        <AcilDebrief
          scenario={currentScenario}
          clinicalContext={sim.clinicalContext}
          displayedBloodGas={sim.displayedBloodGas}
          latestBloodGasSample={sim.latestBloodGasSample}
          finalScore={sim.finalScore}
          completionPercentage={sim.completionPercentage}
          completedMandatoryActions={sim.completedMandatoryActions}
          mandatoryActions={sim.mandatoryActions}
          missingRequiredActions={sim.missingRequiredActions}
          medicationScore={sim.medicationScore}
          speedScore={sim.speedScore}
          scoreReport={sim.scoreReport}
          firstActionSec={sim.firstActionSec}
          elapsedTime={sim.elapsedTime}
          realElapsedSec={sim.realElapsedSec}
          formatTime={formatTime}
          riskPenaltyTotal={sim.riskPenaltyTotal}
          incorrectActionCount={sim.incorrectActionCount}
          offlineDebrief={sim.offlineDebrief}
          appliedInterventions={sim.appliedInterventions}
          rawActionLog={sim.rawActionLog}
          onRestart={sim.handleStartScenario}
          handoffProps={sim.handoffProps}
        />
      )}
    </div>
  );
}
