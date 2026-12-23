// Motorun kendi farmakokinetiğinden ilaç profili: etki bölgesi zirve zamanı ve etkinin yarıya inme süresi.
import { createPhysio, giveDrug, step } from './engines/physio/engine.js';
import { resolveDrug } from './engines/physio/drugs.js';

// 75 kg sağlıklı erişkin için tipik bolus (mg)
const STD_MG = {
  propofol: 150, etomidate: 20, ketamine: 140, thiopental: 300, rocuronium: 45, succinylcholine: 75, vecuronium: 7, atracurium: 35, cisatracurium: 11,
  atropine: 0.5, glycopyrrolate: 0.2, adrenaline: 0.05, noradrenaline: 0.02, ephedrine: 10, phenylephrine: 0.1, esmolol: 50, nitroglycerin: 0.1,
  fentanyl: 0.15, remifentanil: 0.075, morphine: 7, meperidine: 50, midazolam: 3.5, dexmedetomidine: 0.075, naloxone: 0.2, flumazenil: 0.2,
  labetalol: 10, metoprolol: 5, dobutamine: 1, vasopressin: 0.0042, calcium_chloride: 1000, dantrolene: 190, salbutamol: 2.5,
};
const cache = new Map();

export function modelProfile(id) {
  if (cache.has(id)) return cache.get(id);
  const key = resolveDrug(id);
  const mg = STD_MG[id];
  let out = null;
  if (key && mg) {
    const sim = createPhysio({ age: '35 yaş', sex: 'Erkek', weight: 75, height: 178, asa: 'ASA 1', history: '' }, { hr: 72, sbp: 122, dbp: 76 }, { seed: 1, noVariability: true });
    giveDrug(sim, key, mg);
    let peak = 0; let tPeak = 0; let tHalf = null;
    for (let t = 5; t <= 14400; t += 5) {
      step(sim, 5);
      const ce = sim.drugs[key]?.ce ?? 0;
      if (ce > peak) { peak = ce; tPeak = t; } else if (tHalf === null && peak > 0 && ce <= 0.5 * peak) tHalf = t;
      if (tHalf !== null) break;
    }
    out = { peakMin: tPeak / 60, halfMin: tHalf === null ? null : (tHalf - tPeak) / 60, mg };
  }
  cache.set(id, out);
  return out;
}
