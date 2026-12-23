import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

function CountUp({ value }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1100);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n}</>;
}

export default function IdameReview({ result, patient, eventResults, checks, footer }) {
  return (
    <section className="idame-card idame-planner">
      <div className="idame-section-heading">
        <div><span className="idame-kicker">AŞAMA 5 · ÖZET</span><h2><CheckCircle2 size={18} /> Simülasyon değerlendirmesi</h2></div>
        <span className="idame-learning-tag">Kayıt tamamlama</span>
      </div>
      <div className="idame-score-panel">
        <span>Genel eğitim puanı</span>
        <strong><CountUp value={result.total} /></strong>
        {result.total >= 85 && (
          <div className="idame-confetti" aria-hidden="true">
            {Array.from({ length: 26 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.12}s`, background: i % 3 === 0 ? '#a78bfa' : i % 3 === 1 ? '#fde047' : '#facc15' }} />
            ))}
          </div>
        )}
        <small>{result.total >= 85 ? 'Harika iş, kıdemli seviyesinde plan.' : result.total >= 65 ? 'İyi gidiyor; aşağıdaki eksikleri kapat.' : 'Geliştirilecek noktalar var, geri bildirimi incele.'}</small>
      </div>
      <div className="idame-parts">
        {result.parts.map((part) => (
          <div className="idame-part" key={part.key}>
            <span>{part.label}</span>
            <div className="idame-part-bar"><i style={{ width: `${(part.value / part.max) * 100}%` }} /></div>
            <b>{part.value}/{part.max}</b>
          </div>
        ))}
      </div>
      <div className="idame-subheading"><h3>Plan geri bildirimi</h3><span>Vaka verisine göre</span></div>
      <ul className="idame-fb">{result.planNotes.map((n, i) => <li key={i} className={n.ok === true ? 'ok' : n.ok === 'half' ? 'half' : 'bad'}>{n.text}</li>)}</ul>
      <div className="idame-subheading"><h3>İlaç kapsamı</h3><span>Bu vakada beklenenler</span></div>
      <ul className="idame-fb">{result.coverageNotes.map((n, i) => <li key={i} className={n.ok ? 'ok' : 'bad'}>{n.text}</li>)}{!result.coverageNotes.length && <li>Bu vaka için kapsam değerlendirmesi yok.</li>}</ul>
      <div className="idame-subheading"><h3>Doz kontrolü ({patient.weight} kg)</h3><span>Kabul aralığı ve tipik doz</span></div>
      <ul className="idame-fb">
        {result.rows.map(({ ev, applied }, i) => (
          <li key={i} className={!applied ? 'half' : ev.status === 'ok' ? 'ok' : ev.status === 'none' ? '' : ev.status === 'toxic' || ev.status === 'unit' ? 'bad' : 'half'}>
            {applied ? 'Uygulandı · ' : 'Seçildi ama uygulanmadı · '}{ev.text}
          </li>
        ))}
        {!result.rows.length && <li className="bad">Hiç ilaç girmedin; ilaç puanı alınamadı.</li>}
      </ul>
      {result.safetyNotes.length > 0 && (
        <>
          <div className="idame-subheading"><h3>Güvenlik uyarıları</h3><span>Puan kesintisi</span></div>
          <ul className="idame-fb">{result.safetyNotes.map((n, i) => <li key={i} className="bad">{n}</li>)}</ul>
        </>
      )}
      <div className="idame-subheading"><h3>Vaka sırasındaki olaylar</h3><span>{eventResults.length ? `${eventResults.length} olay` : 'olay yaşanmadı'}</span></div>
      <ul className="idame-fb">{result.eventNotes.map((n, i) => <li key={i} className={n.ok === true ? 'ok' : n.ok === 'half' ? 'half' : 'bad'}>{n.text}</li>)}{!result.eventNotes.length && <li className="ok">Bu vakada ameliyat sırasında beklenmedik bir olay yaşanmadı.</li>}</ul>
      <div className="idame-subheading"><h3>Eksik kontrol başlıkları</h3><span>{checks.filter((c) => !c.complete).length} eksik</span></div>
      <div className="idame-evaluation-grid">
        {checks.map((check) => (
          <div className={`idame-evaluation-item ${check.complete ? 'aligned' : 'missing'}`} key={check.label}>
            {check.complete ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <div><strong>{check.label}</strong></div>
          </div>
        ))}
      </div>
      {footer}
    </section>
  );
}
