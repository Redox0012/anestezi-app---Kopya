// Shared deterministic teaching physiology helpers used by both simulation screens.
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function integrateVitals(current, targets, { rates = {}, dt = 0.35, drift = 0.4, bounds = {} } = {}) {
  const next = { ...current };
  Object.keys(targets).forEach((key) => {
    const [min, max, decimals = 0] = bounds[key] || [-Infinity, Infinity, 0];
    const goal = targets[key] ?? current[key];
    const value = current[key] + (goal - current[key]) * dt + (rates[key] || 0) * drift;
    next[key] = decimals ? Number(clamp(value, min, max).toFixed(decimals)) : Math.round(clamp(value, min, max));
  });
  return next;
}

export function calculateMap(systolic, diastolic) {
  return Math.round((Number(systolic) + 2 * Number(diastolic)) / 3);
}

export function calculateHemodynamics({ heartRate, systolic, diastolic, baselineMap, baroreflex = true, baroreflexGain = 1 }) {
  const map = calculateMap(systolic, diastolic);
  const reflex = baroreflex ? clamp((Number(baselineMap) - map) * 0.18 * clamp(Number(baroreflexGain), 0, 1.5), -12, 18) : 0;
  return { heartRate: Math.round(clamp(Number(heartRate) + reflex, 20, 220)), map, reflex };
}

// Relative ventilation/perfusion relationship for waveform and monitor training only.
export function deriveRespiratoryState({ rate, tidalVolume, mode = 'VCV', inspiratoryPressure = 15, compliance = 45, etco2 = 36, spo2 = 98, fio2 = 50, peep = 5, suppression = 0, obstruction = 0, baselineRate = rate, baselineTidalVolume = tidalVolume }) {
  const lungCompliance = clamp(Number(compliance) || 45, 5, 120);
  const blocked = clamp(Number(obstruction), 0, 1);
  const suppressed = clamp(Number(suppression), 0, 0.9);
  const effectiveRate = clamp(Number(rate) * (1 - suppressed), 2, 80);
  // In pressure modes, pressure above PEEP is the driving pressure. In VCV,
  // delivered volume is set and pressure follows compliance and airway resistance.
  const pressureMode = mode === 'PCV' || mode === 'SPONT';
  const drivingPressure = pressureMode
    ? Math.max(0, Number(inspiratoryPressure) - Number(peep))
    : Number(tidalVolume) / lungCompliance;
  const setTidalVolume = pressureMode ? drivingPressure * lungCompliance : Number(tidalVolume);
  let effectiveTidalVolume = clamp(setTidalVolume * (1 - suppressed * 0.55), 0, 1000);
  const cycleSeconds = 60 / Math.max(2, effectiveRate);
  const expiratorySeconds = cycleSeconds * (2 / 3);
  const expiratoryTimeConstant = 0.35 + blocked * 1.45;
  const autoPeep = clamp(blocked * Math.max(0, expiratoryTimeConstant * 3 - expiratorySeconds) * 2.2, 0, 14);
  if (pressureMode) effectiveTidalVolume *= clamp(1 - autoPeep * 0.018, 0.68, 1);
  const deadSpace = Math.min(effectiveTidalVolume * 0.8, Math.max(25, Number(baselineTidalVolume) * 0.32));
  const baselineDeadSpace = Math.min(Number(baselineTidalVolume) * 0.8, Math.max(25, Number(baselineTidalVolume) * 0.32));
  const baselineVentilation = Math.max(1, Number(baselineRate) * (Number(baselineTidalVolume) - baselineDeadSpace));
  const currentVentilation = Math.max(1, effectiveRate * (effectiveTidalVolume - deadSpace) * clamp(1 - autoPeep * 0.025, 0.65, 1));
  const ventilationRatio = currentVentilation / baselineVentilation;
  const trend = Number(etco2) / Math.max(0.25, ventilationRatio);
  const plateauPressure = Number(peep) + drivingPressure + autoPeep;
  const peakPressure = plateauPressure + blocked * 18 + (pressureMode ? 0 : blocked * drivingPressure * 0.35);
  const lowVentilation = Math.max(0, 1 - ventilationRatio);
  // Saturating oxygen response; FiO2/PEEP help, while obstruction and poor
  // alveolar ventilation cause a larger fall than the prior linear shortcut.
  const oxygenation = clamp(Number(spo2)
    + (Number(fio2) - 50) * 0.075 * (1 - (Number(spo2) - 70) / 35)
    + (Number(peep) - 5) * 0.95
    - blocked * 6.4
    - lowVentilation * 10, 40, 100);
  return {
    rate: Math.round(effectiveRate), tidalVolume: Math.round(effectiveTidalVolume),
    minuteVentilation: Number((effectiveRate * effectiveTidalVolume / 1000).toFixed(1)),
    etco2: Math.round(clamp(trend, 5, 100)), spo2: Math.round(oxygenation), peakPressure: Math.round(clamp(peakPressure, 5, 55)),
    plateauPressure: Math.round(clamp(plateauPressure, 0, 45)), drivingPressure: Math.round(clamp(plateauPressure - Number(peep), 0, 40)),
    autoPeep: Number(autoPeep.toFixed(1)), cardiacReturnPenalty: Math.round(clamp(Math.max(0, Number(peep) - 7) * 0.35 + autoPeep * 0.65, 0, 12)),
    obstruction: blocked, ventilationRatio: Number(ventilationRatio.toFixed(2))
  };
}
