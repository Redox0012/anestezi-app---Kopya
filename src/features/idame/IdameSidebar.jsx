import { Play, RotateCcw, Search, Shuffle, UserRound } from 'lucide-react';
import { AnamnesisContext, BloodGasCard } from './BloodGasCard.jsx';

export default function IdameSidebar({
  filteredCases,
  totalCases,
  caseIndex,
  caseSearchQuery,
  setCaseSearchQuery,
  onSelectCase,
  onChooseRandom,
  patient,
  bloodGas,
  hemoglobin,
  intake,
  started,
  step,
  onStart,
  onReset,
}) {
  return (
    <aside className="idame-sidebar">
      <section className="idame-card idame-case-list">
        <div className="idame-section-heading">
          <div><span className="idame-kicker">VAKA KÜTÜPHANESİ</span><h2>İndüksiyon & İdame</h2></div>
          <span className="idame-count">{filteredCases.length}/{totalCases} vaka</span>
        </div>
        <div className="idame-case-toolbar">
          <label className="idame-case-search">
            <Search size={15} />
            <input type="search" value={caseSearchQuery} onChange={(event) => setCaseSearchQuery(event.target.value)} placeholder="Vaka ara..." aria-label="İdame vakalarında ara" />
          </label>
          <button type="button" className="idame-random-case" onClick={onChooseRandom} disabled={!filteredCases.length}>
            <Shuffle size={14} /> Rastgele
          </button>
        </div>
        <div className="idame-case-scroll">
          {filteredCases.map(({ item, index }) => (
            <button type="button" key={item.id} className={`idame-case-button ${index === caseIndex ? 'is-selected' : ''}`} onClick={() => onSelectCase(index)} aria-pressed={index === caseIndex}>
              <span className="idame-case-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="idame-case-copy"><strong>{item.title}</strong><small>{item.age} · {item.weight} kg · {item.operation}</small></span>
            </button>
          ))}
          {filteredCases.length === 0 && <p className="idame-empty-note">Eşleşen vaka yok; farklı bir arama dene.</p>}
        </div>
      </section>

      <section className="idame-card idame-story">
        <div className="idame-section-heading">
          <div><span className="idame-kicker">VAKA ÖYKÜSÜ</span><h2><UserRound size={17} /> Hasta profili</h2></div>
          <span className="idame-asa">{patient.asa}</span>
        </div>
        <div className="idame-profile-grid">
          <div><small>Yaş / cinsiyet</small><strong>{patient.age} · {patient.sex}</strong></div>
          <div><small>Kilo / boy</small><strong>{patient.weight} kg · {patient.height} cm</strong></div>
          <div><small>BMI (yaklaşık)</small><strong>{(patient.weight / ((patient.height / 100) ** 2)).toFixed(1)}</strong></div>
          <div><small>ASA (senaryo)</small><strong>{patient.asa}</strong></div>
        </div>
        <div className="idame-story-block"><small>Ameliyat</small><p>{patient.operation}</p></div>
        <details className="idame-profile-details">
          <summary>Vaka bilgisi ve tartışma odağı</summary>
          <div className="idame-story-block"><small>Vaka bilgisi</small><p>{patient.story}</p></div>
          <div className="idame-reference"><strong>Tartışma odağı</strong><p>{patient.rationale}</p></div>
        </details>
        <div className="idame-history-points">
          <p className={/bilinen alerji yok/i.test(patient.allergy) ? '' : 'idame-allergy-alert'}><b>Alerji / duyarlılık:</b> {patient.allergy}</p>
          <p><b>Özgeçmiş:</b> {patient.history}</p>
          <small>Hasta beyanı simülasyon verisidir; reaksiyon tipi ve kayıt anamnez görüşmesinde ayrıca doğrulanır.</small>
        </div>
        <BloodGasCard bloodGas={bloodGas} hemoglobin={hemoglobin} compact />
        {started && step !== 'anamnesis' && <AnamnesisContext intake={intake} />}
        {!started
          ? <button type="button" className="idame-start-button" onClick={onStart}><Play size={17} /> Simülasyonu başlat</button>
          : <button type="button" className="idame-reset-button" onClick={onReset}><RotateCcw size={15} /> Vakayı baştan başlat</button>}
      </section>
    </aside>
  );
}
