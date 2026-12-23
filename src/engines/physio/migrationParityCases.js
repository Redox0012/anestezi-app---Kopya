import { createAcilPhysio, acilGive, acilStep } from '../../acilPhysio.js';
import { CLINICAL_SCENARIOS } from '../../data/acilScenarios.js';
import { ANESTHESIA_DRUG_CABINET } from '../../data/drugCabinet.js';
import { createAcuteVentSettings } from '../../utils/acilHelpers.js';
import { drugVitalShift } from '../../DrugKnowledge.js';
import { scenarioBreathPreview, integrateVitals, calculateHemodynamics, deriveAnestheticPharmacodynamics, doseResponse, effectSiteExposure } from './index.js';

// Fixed seeds make the existing scenario adapter reproducible for regression tests.
export function collectMigrationCases() {
  const random = Math.random;
  let seed = 314159;
  Math.random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  try {
    const cases = [];
    for (const index of [0, 7, CLINICAL_SCENARIOS.length - 1]) {
      const sc = CLINICAL_SCENARIOS[index];
      const vent = createAcuteVentSettings(sc.patient);
      const sim = createAcilPhysio(sc, vent, 1);
      const targets = { spo2: sc.initialVitals.spo2, etco2: sc.initialVitals.etco2, ppeak: sc.initialVitals.ppeak };
      const select = (x) => ({ hr: x.hr, bpSys: x.bpSys, bpDia: x.bpDia, bis: x.bis, tof: x.tof, abs: x.abs });
      cases.push(select(acilStep(sim, 30, vent, 0, targets)));
      const drug = ANESTHESIA_DRUG_CABINET.find((d) => d.id === 'propofol');
      cases.push(acilGive(sim, drug, 100, 'mg', sc.patient.weight));
      vent.fio2 = 80; vent.peep += 3; vent.rate += 4;
      cases.push(select(acilStep(sim, 60, vent, 0.1, targets)));
      cases.push(select(acilStep(sim, 120, vent, 0.1, targets)));
    }
    const patient = { weight: 76, age: '34 yaş', asa: 'ASA 1', history: '' };
    cases.push(drugVitalShift([{ drug: 'Rokuronyum (Esmeron)', dose: '0.6', unit: 'mg/kg', phase: 'Kas gevşetici', confirmed: true, appliedAt: 0 }], patient, 3, 60000));
    cases.push(deriveAnestheticPharmacodynamics([
      { drugId: 'propofol', group: 'hypnotic', strength: 0.8, startedAt: 0 },
      { drugId: 'fentanyl', group: 'opioid', strength: 0.8, startedAt: 0 },
    ], 60000));
    cases.push([0, 0.2, 0.6, 1.2, 4].map(doseResponse));
    cases.push([0, 10000, 60000, 600000].map((t) => effectSiteExposure(0, t, 'propofol')));
    cases.push({ rate: scenarioBreathPreview({ rate: 18, tidalVolume: 450, suppression: 0.3 }).rate });
    cases.push(integrateVitals({ hr: 70, bis: 80 }, { hr: 90, bis: 50 }, { dt: 0.5 }));
    cases.push(calculateHemodynamics({ heartRate: 70, systolic: 70, diastolic: 40, baselineMap: 80 }));
    return cases;
  } finally { Math.random = random; }
}
