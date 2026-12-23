import { clamp } from './util.js';
import { getPharmacologyProfile, effectSiteExposure, interactionFactor } from './exposure.js';

// Shared, concentration-shaped anesthesia response used by both simulators.
// Loads are relative effect-site exposures, not measured drug concentrations.
export function deriveAnestheticPharmacodynamics(events = [], now = Date.now()) {
  let propofol = 0, otherHypnotic = 0, opioid = 0, sedative = 0, volatile = 0, ketamine = 0, dexmedetomidine = 0, block = 0, nondepolarizingBlock = 0, suxBlock = 0, neostigmine = 0, sugammadex = 0, naloxone = 0, flumazenil = 0, antimuscarinic = 0;
  let alphaTone = 0, indirectSympathetic = 0, betaBlockade = 0, betaAgonism = 0, volumeExpansion = 0;
  let hasRocuronium = false, hasSugammadex = false, hasNeostigmine = false;
  const activeGroups = [];
  events.forEach((event) => {
    const id = String(event.drugId || event.drug || '').toLocaleLowerCase('tr-TR');
    const group = event.group || getPharmacologyProfile(event.drugId || event.drug).group;
    const level = Math.max(0, Number(event.strength) || 0) * effectSiteExposure(event.startedAt, now, event.drugId || event.drug);
    if (level < 0.001) return;
    activeGroups.push(group);
    if (id.includes('propofol')) propofol += level;
    else if (group === 'hypnotic') otherHypnotic += level;
    if (group === 'opioid') opioid += level;
    if (group === 'sedative') sedative += level;
    if (group === 'volatile') volatile += level;
    if (group === 'dissociative') ketamine += level;
    if (id.includes('deksmedetomidin') || id.includes('dexmedetomidine')) dexmedetomidine += level;
    if (/neostigmin/.test(id)) neostigmine += level;
    if (/atropin|glikopirolat|glycopyrrolate/.test(id)) antimuscarinic += level;
    if (/fenilefrin|phenylephrine|noradrenalin|norepinephrine|vasopressin/.test(id)) alphaTone += level;
    if (/efedrin|ephedrine/.test(id)) indirectSympathetic += level;
    if (/(?<!nor)(?:adrenalin|epinephrine)/.test(id)) { alphaTone += level * 0.65; indirectSympathetic += level * 0.8; betaAgonism += level; }
    if (/esmolol|metoprolol|labetalol/.test(id)) betaBlockade += level;
    if (/salbutamol|albuterol/.test(id)) betaAgonism += level;
    if (/ringer|plasmalyte|albumin/.test(id)) volumeExpansion += level;
    if (group === 'neuromuscular') {
      const currentBlock = Math.min(0.99, 1 - Math.exp(-level * 2.7));
      block = Math.max(block, currentBlock);
      if (/süksinilkolin|succinylcholine/.test(id)) suxBlock = Math.max(suxBlock, currentBlock);
      else nondepolarizingBlock = Math.max(nondepolarizingBlock, currentBlock);
    }
    if (/rokuronyum|rocuronium/.test(id)) hasRocuronium = true;
    if (/sugammadeks|sugammadex/.test(id)) { hasSugammadex = true; sugammadex += level; }
    if (/neostigmin/.test(id)) hasNeostigmine = true;
    if (/nalokson|naloxone/.test(id)) naloxone += level;
    if (/flumazenil/.test(id)) flumazenil += level;
  });
  const interaction = interactionFactor([...new Set(activeGroups)]);
  const reversedOpioid = Math.max(0, opioid - naloxone * 1.15);
  const reversedSedative = Math.max(0, sedative - flumazenil * 0.95);
  const opioidHypnoticSynergy = Math.min(1.4, Math.min(reversedOpioid, propofol + otherHypnotic + volatile) * interaction);
  const sedation = Math.min(0.98, 1 - Math.exp(-1.7 * (propofol + otherHypnotic * 0.82 + volatile * 0.9 + reversedSedative * 0.55 + reversedOpioid * 0.18 + ketamine * 0.38 + opioidHypnoticSynergy * 0.55)));
  const analgesia = Math.min(0.98, 1 - Math.exp(-1.35 * (reversedOpioid + ketamine * 0.55 + propofol * 0.12)));
  const residualBlock = Math.max(suxBlock, nondepolarizingBlock * (1 - (hasSugammadex && hasRocuronium ? Math.min(1, sugammadex * 0.82) : hasNeostigmine ? Math.min(1, neostigmine * 0.82) : 0)));
  const respiratoryDepression = Math.min(0.95, 0.48 * propofol + 0.28 * otherHypnotic + 0.38 * volatile + 0.2 * reversedSedative + 0.34 * reversedOpioid + 0.52 * opioidHypnoticSynergy + 0.95 * residualBlock);
  const vascularRelaxation = Math.min(0.9, 0.38 * propofol + 0.34 * volatile + 0.14 * reversedSedative + 0.12 * reversedOpioid);
  const myocardialDepression = Math.min(0.65, 0.1 * propofol + 0.08 * volatile + 0.04 * reversedSedative);
  const vagalTone = clamp(0.12 * propofol + 0.18 * reversedOpioid + 0.4 * dexmedetomidine + 0.3 * neostigmine - 0.58 * antimuscarinic, -0.8, 1.5);
  const sympatheticTone = Math.min(0.8, ketamine * 0.62 + naloxone * Math.min(opioid, 0.6) * 0.45);
  const pressorTone = Math.min(1.4, alphaTone + indirectSympathetic * 0.55 + volumeExpansion * 0.18);
  return {
    sedation, analgesia, respiratoryDepression, vascularRelaxation, myocardialDepression, vagalTone, sympatheticTone,
    alphaTone, indirectSympathetic, betaBlockade, betaAgonism, volumeExpansion, pressorTone,
    neuromuscularBlock: Math.min(0.99, residualBlock),
    baroreflexGain: Math.max(0.25, Math.min(1, 1 - 0.48 * propofol - 0.28 * volatile - 0.2 * opioid)),
    opioidHypnoticSynergy, interaction
  };
}

