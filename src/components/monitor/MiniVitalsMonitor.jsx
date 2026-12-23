import { useEffect, useState } from 'react';
import './MiniVitalsMonitor.css';

/** Compact numeric monitor shown only while the full idame monitor is off-screen. */
export default function MiniVitalsMonitor({ vitals, rr, etco2Active, sensors, visible = true }) {
  const [fullMonitorVisible, setFullMonitorVisible] = useState(true);

  useEffect(() => {
    const target = document.querySelector('.idame-monitor-row');
    if (!target || !('IntersectionObserver' in window)) {
      const raf = requestAnimationFrame(() => setFullMonitorVisible(false));
      return () => cancelAnimationFrame(raf);
    }
    const observer = new IntersectionObserver(([entry]) => {
      setFullMonitorVisible(entry.isIntersecting);
    }, { threshold: 0.08 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [visible]);

  if (!visible || fullMonitorVisible) return null;

  const ecgOn = sensors ? Boolean(sensors.ecg) : true;
  const spo2On = sensors ? Boolean(sensors.spo2) : true;
  const nibpOn = sensors ? Boolean(sensors.nibp) : true;

  const items = [
    { label: 'HR', value: ecgOn ? Math.round(vitals?.hr ?? 0) : '--', unit: 'bpm', color: '#4ade80' },
    { label: 'SpO₂', value: spo2On ? `${Math.round(vitals?.spo2 ?? 0)}%` : '--', unit: '', color: '#22d3ee' },
    { label: 'NIBP', value: nibpOn ? `${Math.round(vitals?.systolic ?? 0)}/${Math.round(vitals?.diastolic ?? 0)}` : '--/--', unit: 'mmHg', color: '#fb7185' },
    { label: 'EtCO₂', value: etco2Active ? Math.round(vitals?.etco2 ?? 0) : '--', unit: 'mmHg', color: '#facc15' },
  ];

  return (
    <aside className="mini-vitals-monitor" aria-label="Küçük hasta monitörü">
      <div className="mini-vitals-header"><span className="mini-vitals-led" /> MONİTÖR <small>RR {etco2Active ? Math.round(rr ?? 0) : '--'}</small></div>
      <div className="mini-vitals-grid">
        {items.map((item) => (
          <div className={`mini-vitals-item ${item.label === 'HR' ? 'mini-vitals-item--hr' : ''}`} key={item.label} style={{ '--mini-vital-color': item.color }}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            {item.label === 'HR' && ecgOn && (
              <svg className="mini-vitals-ecg" viewBox="0 0 72 14" aria-hidden="true">
                <path d="M0 8 H13 L18 8 L22 2 L26 12 L31 5 L35 8 H45 L49 8 L53 2 L57 12 L61 8 H72" />
              </svg>
            )}
            {item.unit && <small>{item.unit}</small>}
          </div>
        ))}
      </div>
    </aside>
  );
}
