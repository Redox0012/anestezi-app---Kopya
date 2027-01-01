import { CLASS_COLOR, ENGINE_CLASS, ENGINE_LABEL } from './teknikerData.js';

function Spark({ data, k, color, label, unit, min, max, lines = [], fmt = (v) => Math.round(v), marks }) {
  const W = 300; const H = 64;
  const tmin = data.length ? data[0].t : 0;
  const tmax = data.length ? Math.max(data[data.length - 1].t, tmin + 60) : 60;
  const x = (t) => ((t - tmin) / (tmax - tmin)) * W;
  const y = (v) => H - 4 - ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (H - 10);
  const pts = data.map((d) => `${x(d.t).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ');
  const last = data.length ? data[data.length - 1][k] : null;
  return (
    <div className="tk-spark">
      <div className="tk-spark-h"><span style={{ color }}>{label}</span><b>{last == null ? '--' : fmt(last)}<small>{unit}</small></b></div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        {lines.map((l) => <line key={l} x1="0" x2={W} y1={y(l)} y2={y(l)} stroke="rgba(148,163,184,.25)" strokeDasharray="3 4" />)}
        {marks.filter((m) => m.t >= tmin).map((m, i) => <line key={i} x1={x(m.t)} x2={x(m.t)} y1="0" y2={H} stroke="rgba(250,250,250,.16)" />)}
        {pts && <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
      </svg>
    </div>
  );
}

export default function EffectsPanel({ snap, history, marks, cePeak }) {
  const ce = snap.ce || {};
  const rows = Object.entries(ce)
    .filter(([, v]) => Number(v) > 1e-4)
    .map(([key, v]) => ({ key, v: Number(v), cls: ENGINE_CLASS[key] || 'vaso' }))
    .sort((a, b) => a.cls.localeCompare(b.cls));
  return (
    <div className="tk-effects">
      <div className="tk-eff-blocks">
        <div className="tk-eff-card"><span>Hipnoz</span><b>{Math.round(snap.bis)}<small>BIS</small></b><div className="bar"><i style={{ width: `${Math.min(100, (1 - snap.bis / 100) * 100)}%`, background: '#22d3ee' }} /></div></div>
        <div className="tk-eff-card"><span>Analjezi</span><b>{Math.round((snap.analgesia || 0) * 100)}<small>%</small></b><div className="bar"><i style={{ width: `${Math.min(100, (snap.analgesia || 0) * 100)}%`, background: '#fb7185' }} /></div></div>
        <div className="tk-eff-card"><span>Nöromusküler blok</span><b>{Math.round((snap.tof?.block || 0) * 100)}<small>%</small></b><div className="bar"><i style={{ width: `${(snap.tof?.block || 0) * 100}%`, background: '#a78bfa' }} /></div></div>
        <div className="tk-eff-card"><span>Uçucu (MAC)</span><b>{Number(snap.mac || 0).toFixed(2)}<small>MAC</small></b><div className="bar"><i style={{ width: `${Math.min(100, (snap.mac || 0) * 50)}%`, background: '#fb923c' }} /></div></div>
      </div>

      <h4 className="tk-h4">Etki yeri konsantrasyonları (aktif ilaçlar)</h4>
      <div className="tk-ce-list">
        {rows.length === 0 && <p className="tk-note">Hastada aktif ilaç etkisi yok.</p>}
        {rows.map((r) => (
          <div key={r.key} className="tk-ce">
            <span><i style={{ background: CLASS_COLOR[r.cls] }} />{ENGINE_LABEL[r.key] || r.key}</span>
            <div className="bar"><i style={{ width: `${Math.min(100, (r.v / (cePeak[r.key] || r.v)) * 100)}%`, background: CLASS_COLOR[r.cls] }} /></div>
            <em>{Math.round((r.v / (cePeak[r.key] || r.v)) * 100)}% zirve</em>
          </div>
        ))}
      </div>

      <h4 className="tk-h4">Trend (simülasyon zamanı) <small>dikey çizgiler = ilaç/olay</small></h4>
      <div className="tk-sparks">
        <Spark data={history} k="hr" color="#4ade80" label="Kalp hızı" unit="/dk" min={30} max={160} lines={[60, 100]} marks={marks} />
        <Spark data={history} k="map" color="#fb7185" label="OAB" unit="mmHg" min={30} max={140} lines={[65]} marks={marks} />
        <Spark data={history} k="spo2" color="#22d3ee" label="SpO₂" unit="%" min={70} max={100} lines={[92]} marks={marks} />
        <Spark data={history} k="etco2" color="#fde047" label="EtCO₂" unit="mmHg" min={0} max={70} lines={[35, 45]} marks={marks} />
        <Spark data={history} k="bis" color="#c084fc" label="BIS" unit="" min={0} max={100} lines={[40, 60]} marks={marks} />
        <Spark data={history} k="tofPct" color="#a78bfa" label="TOF (T4/T1)" unit="%" min={0} max={100} lines={[90]} marks={marks} />
        <Spark data={history} k="mac" color="#fb923c" label="MAC" unit="" min={0} max={2.5} lines={[1]} fmt={(v) => v.toFixed(2)} marks={marks} />
      </div>
    </div>
  );
}
