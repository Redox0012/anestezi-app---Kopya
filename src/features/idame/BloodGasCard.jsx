import { INTERVIEW_QUESTIONS } from './constants.js';

export function BloodGasCard({ bloodGas, hemoglobin, compact = false }) {
  const hasBloodGas = bloodGas && ['pH', 'paCO2', 'paO2', 'hco3', 'lactate']
    .every((key) => Number.isFinite(Number(bloodGas[key])));
  const hasHemoglobin = Number.isFinite(Number(hemoglobin));
  const shown = (value, digits = 0) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : '—';

  return (
    <div className={`idame-abg ${compact ? 'compact' : ''}`}>
      <div className="idame-abg-heading"><strong>Başlangıç kan gazı</strong><span>Kurgu eğitim verisi</span></div>
      <div className="idame-abg-values">
        <span>pH <b>{hasBloodGas ? shown(bloodGas.pH, 2) : '—'}</b></span>
        <span>PaCO₂ <b>{hasBloodGas ? `${shown(bloodGas.paCO2)} mmHg` : '—'}</b></span>
        <span>PaO₂ <b>{hasBloodGas ? `${shown(bloodGas.paO2)} mmHg` : '—'}</b></span>
        <span>HCO₃⁻ <b>{hasBloodGas ? `${shown(bloodGas.hco3)} mmol/L` : '—'}</b></span>
        <span>Laktat <b>{hasBloodGas ? `${shown(bloodGas.lactate, 1)} mmol/L` : '—'}</b></span>
        <span className="idame-hb">Hb <b>{hasHemoglobin ? `${shown(hemoglobin, 1)} g/dL` : '—'}</b></span>
      </div>
      <small>
        {hasBloodGas || hasHemoglobin
          ? 'Sentetik vaka verisidir; klinik referans veya ölçüm değildir.'
          : 'Bu vaka için başlangıç kan gazı ve hemoglobin verisi tanımlanmamış; eksik veriler tahmin edilmemiştir.'}
      </small>
    </div>
  );
}

const LABELS = {
  solid: 'Katı gıda',
  clear: 'Sıvı',
  smoking: 'Tütün/nikotin',
  medications: 'İlaçlar',
  allergies: 'Alerji',
  anesthesia: 'Önceki anestezi',
  history: 'Özgeçmiş',
};

export function AnamnesisContext({ intake }) {
  const recorded = INTERVIEW_QUESTIONS.filter((question) => intake[question.field]);
  return (
    <section className="idame-anamnesis-context">
      <div><strong>Anamnezden planlama notları</strong><span>{recorded.length} yanıt aktarıldı</span></div>
      {recorded.length
        ? <ul>{recorded.map((question) => <li key={question.id}><span><b>{LABELS[question.id]}:</b> {intake[question.field]}</span><small>{question.cue}</small></li>)}</ul>
        : <p>Anamnez görüşmesinde toplanan yanıtlar burada görünür.</p>}
      <small>Yanıtlar kararlarına bağlam sağlar; sistem ilaç, doz veya işlem önermez.</small>
    </section>
  );
}
