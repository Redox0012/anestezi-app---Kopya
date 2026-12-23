// Senaryo hedeflerinin gösterim ve geçiş yardımcıları.
import { clamp } from './util.js';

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

// Yalnızca Acil'in başlangıç hedefi ve monitör önizlemesi için kullanılan iki alan.
export function scenarioBreathPreview({ rate, tidalVolume, mode = 'VCV', inspiratoryPressure = 15, compliance = 45, peep = 5, suppression = 0, obstruction = 0 }) {
  const lungCompliance = clamp(Number(compliance) || 45, 5, 120);
  const blocked = clamp(Number(obstruction), 0, 1);
  const suppressed = clamp(Number(suppression), 0, 0.9);
  const effectiveRate = clamp(Number(rate) * (1 - suppressed), 2, 80);
  const pressureMode = mode === 'PCV' || mode === 'SPONT';
  const drivingPressure = pressureMode ? Math.max(0, Number(inspiratoryPressure) - Number(peep)) : Number(tidalVolume) / lungCompliance;
  const setTidalVolume = pressureMode ? drivingPressure * lungCompliance : Number(tidalVolume);
  let volume = clamp(setTidalVolume * (1 - suppressed * 0.55), 0, 1000);
  const expiratorySeconds = (60 / Math.max(2, effectiveRate)) * (2 / 3);
  const autoPeep = clamp(blocked * Math.max(0, (0.35 + blocked * 1.45) * 3 - expiratorySeconds) * 2.2, 0, 14);
  if (pressureMode) volume *= clamp(1 - autoPeep * 0.018, 0.68, 1);
  return { rate: Math.round(effectiveRate), tidalVolume: Math.round(volume) };
}
