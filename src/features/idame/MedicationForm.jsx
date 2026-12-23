import { Check, Plus, Trash2 } from 'lucide-react';
import { DRUG_OPTIONS } from '../../data/idameCases.js';
import { DRUG_REF, evaluateDose, medicationDoseUnit } from '../../DrugKnowledge.js';
import { applyClick } from '../../monitorSound.js';
import { parseLocalizedNumber } from '../../utils/numberInput.js';
import { MEDICATION_PHASES } from './constants.js';
import { medicationInput, newAdministrationId } from '../../engines/physio/medicationInput.js';

const UNIT_OPTIONS = ['mg', 'g', 'mcg', 'mg/kg', 'mcg/kg', 'mcg/kg/dk', 'mcg/kg/sa', 'mg/kg/sa', 'mg/sa', 'mg/dk', 'mL', 'mL/kg', 'mEq', '%'];

export default function MedicationForm({
  step,
  patient,
  medications,
  setMedications,
  detachedDrugNote,
  setDetachedDrugNote,
  onConfirmClock,
  onApplyMedication,
}) {
  const activeMedicationPhases = MEDICATION_PHASES[step] || [];
  const visibleMedications = medications
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => activeMedicationPhases.includes(item.phase));

  const addMedication = () => {
    const phase = step === 'induction' ? 'İndüksiyon' : step === 'maintenance' ? 'İdame' : 'Antagonizma';
    setMedications((previous) => [...previous, { drug: '', dose: '', unit: 'mg', phase }]);
  };

  return (
    <>
      <div className="idame-medication-list">
        {visibleMedications.map(({ item, index }) => {
          const parsedDose = parseLocalizedNumber(item.dose);
          const input = medicationInput({ ...item, dose: parsedDose }, Number(patient.weight));
          const ev = item.drug && parsedDose > 0 ? evaluateDose({ ...item, dose: parsedDose }, patient) : null;
          return (
            <div className="idame-medication-row" key={`medication-${index}`}>
              <label>İlaç
                <select
                  className="idame-input"
                  value={item.drug}
                  onChange={(event) => {
                    const name = event.target.value;
                    const ranges = DRUG_REF[name]?.ranges || [];
                    const allPh = ranges.flatMap((r) => r.phases);
                    const autoPhase = allPh.length && !allPh.includes(item.phase) ? allPh.find((p) => activeMedicationPhases.includes(p)) : null;
                    const phase = autoPhase || item.phase;
                    const unit = medicationDoseUnit(name, phase);
                    setMedications((previous) => previous.map((entry, entryIndex) => entryIndex === index ? { ...entry, confirmed: false, drug: name, unit, ...(autoPhase ? { phase: autoPhase } : {}) } : entry));
                  }}
                >
                  <option value="">İlaç seçin</option>
                  {DRUG_OPTIONS.map((drug) => <option key={drug}>{drug}</option>)}
                </select>
              </label>
              <label>Aşama
                <select
                  className="idame-input"
                  value={item.phase}
                  onChange={(event) => {
                    const phase = event.target.value;
                    const unit = medicationDoseUnit(item.drug, phase);
                    setMedications((previous) => previous.map((entry, entryIndex) => entryIndex === index ? { ...entry, confirmed: false, phase, unit } : entry));
                  }}
                >
                  <option>İndüksiyon</option><option>İdame</option><option>Analjezi</option><option>Rejyonal</option><option>Kas gevşetici</option><option>Antagonizma</option><option>Postop profilaksi</option>
                </select>
              </label>
              <label>Kaydettiğin doz
                <input
                  className="idame-input"
                  type="text"
                  inputMode="decimal"
                  value={item.dose}
                  onChange={(event) => {
                    if (item.confirmed) setDetachedDrugNote(`${item.drug} zaten hastaya uygulandı; satırı değiştirmen önceki dozun etkisini geri almaz.`);
                    setMedications((previous) => previous.map((entry, entryIndex) => entryIndex === index ? { ...entry, confirmed: false, dose: event.target.value } : entry));
                  }}
                  placeholder="Örn. 140"
                />
              </label>
              <label>Birim
                <select
                  className="idame-input"
                  value={item.unit}
                  onChange={(event) => {
                    if (item.confirmed) setDetachedDrugNote(`${item.drug} zaten hastaya uygulandı; birimi değiştirmen önceki dozun etkisini geri almaz.`);
                    setMedications((previous) => previous.map((entry, entryIndex) => entryIndex === index ? { ...entry, confirmed: false, unit: event.target.value } : entry));
                  }}
                >
                  {UNIT_OPTIONS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </label>
              <button
                type="button"
                className={`idame-confirm ${item.confirmed ? 'done' : ''}`}
                aria-label="Dozu onayla ve uygula"
                title="Dozu onayla ve uygula"
                disabled={item.confirmed || !input.valid}
                onClick={() => {
                  applyClick();
                  const appliedAt = onConfirmClock();
                  const applied = { ...item, dose: String(parsedDose), confirmed: true, appliedAt, applicationId: newAdministrationId() };
                  if (!onApplyMedication(applied)) return;
                  setMedications((previous) => previous.map((entry, entryIndex) => entryIndex === index ? applied : entry));
                }}
              >
                <Check size={17} />
              </button>
              <button
                type="button"
                className="idame-remove-med"
                aria-label="İlaç satırını kaldır"
                onClick={() => {
                  if (item.confirmed) setDetachedDrugNote(`${item.drug} satırı kaldırıldı; ancak daha önce hastaya uygulandığı için fizyolojik etkisi sürebilir.`);
                  setMedications((previous) => previous.filter((_, entryIndex) => entryIndex !== index));
                }}
                disabled={medications.length === 1}
              >
                <Trash2 size={16} />
              </button>
              {item.drug && parsedDose > 0 && !input.valid && <p className="idame-live-dose unit" role="status">{input.reason}</p>}
              {input.kind === 'record-only' && <p className="idame-device-note">Bu ilaç yalnızca eğitim kaydına eklenir. Fizyolojik modeli bulunmuyor.</p>}
              {ev && <div className={`idame-live-dose ${ev.status}`}>{item.confirmed ? '✔ Uygulandı · ' : '⏳ Önizleme, henüz uygulanmadı (✓ ile onayla) · '}{ev.text}</div>}
            </div>
          );
        })}
        {detachedDrugNote && <p className="idame-empty-note" role="status">{detachedDrugNote}</p>}
        {visibleMedications.length === 0 && <p className="idame-empty-note">Bu aşamada henüz ilaç kaydı yok.</p>}
      </div>
      <button type="button" className="idame-add-button" onClick={addMedication}><Plus size={15} /> Bu aşamaya ilaç ekle</button>
      <p className="idame-fluid-note">Doz, hastanın kilosuna ({patient.weight} kg) ve yaşına göre standart ders kitabı aralığıyla karşılaştırılır. Yaşlı/kırılgan hastada sedatif ve opioid dozları düşük tutulmalıdır.</p>
    </>
  );
}
