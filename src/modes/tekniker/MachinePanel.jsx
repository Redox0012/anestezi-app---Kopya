import { Wind, Zap, Gauge } from 'lucide-react';
import SevoVaporizer from '../../components/ventilator/SevoVaporizer.jsx';
import '../../components/ventilator/Ventilator.css';
import { AIRWAYS } from './teknikerSim.js';

const MODES = [
  { id: 'VCV', label: 'VCV · Volüm' },
  { id: 'PCV', label: 'PCV · Basınç' },
  { id: 'SPONT', label: 'Spontan / CPAP' },
];

function Stepper({ label, unit, value, min, max, step = 1, onChange, disabled, hint }) {
  const v = Number(value);
  const set = (n) => onChange(Math.min(max, Math.max(min, Math.round(n * 100) / 100)));
  return (
    <div className={`tk-step ${disabled ? 'dis' : ''}`} title={hint}>
      <span className="tk-step-l">{label}</span>
      <div className="tk-step-c">
        <button type="button" disabled={disabled} onClick={() => set(v - step)} aria-label={`${label} azalt`}>−</button>
        <b>{v}<small>{unit}</small></b>
        <button type="button" disabled={disabled} onClick={() => set(v + step)} aria-label={`${label} arttır`}>+</button>
      </div>
    </div>
  );
}

function Bellows({ snap, airway }) {
  const moving = snap.rr > 1 && (airway === 'ett' || airway === 'lma' || airway === 'bvm');
  const dur = moving ? Math.max(1.2, 60 / snap.rr) : 0;
  return (
    <div className="tk-bellows" aria-hidden>
      <div className={`tk-bellows-fill ${moving ? 'go' : ''}`} style={moving ? { animationDuration: `${dur}s` } : undefined} />
      <span>{moving ? `${Math.round(snap.rr)}/dk` : 'Devre bağlı değil'}</span>
    </div>
  );
}

function Readout({ label, value, unit, tone }) {
  return (
    <div className={`tk-ro ${tone || ''}`}><span>{label}</span><b>{value}<small>{unit}</small></b></div>
  );
}

export default function MachinePanel({ vent, setVent, airway, snap, onFlush, flushOn, onRecruit, sevoOn, canVentilate }) {
  const controlled = airway === 'ett' || airway === 'lma';
  const bvm = airway === 'bvm';
  const sevoDial = Number(vent.sevo) || 0;
  const mac = Number(snap.mac || 0);
  const ppeakTone = snap.ppeak > 35 ? 'crit' : snap.ppeak > 28 ? 'warn' : '';
  return (
    <div className="tk-machine">
      <div className="tk-machine-top">
        <div>
          <div className="tk-sub">Bağlı havayolu</div>
          <div className="tk-airway-pill"><Wind size={14} /> {AIRWAYS[airway]?.label}</div>
          {!canVentilate && <p className="tk-note warn">Hasta ventilatöre bağlı değil: ETT veya LMA takıp cihaza bağlayın ya da maske-balon ile ventile edin. Hasta apneikse oksijen düşer, uçucu ajan alınamaz.</p>}
          {bvm && <p className="tk-note">Balon-maske ventilasyonu: 10/dk, manuel sıkma. Ayarlar ETT/LMA'da geçerli olur.</p>}
        </div>
        <Bellows snap={snap} airway={airway} />
      </div>

      <div className="tk-modes">
        {MODES.map((m) => (
          <button key={m.id} type="button" className={`tk-seg ${vent.mode === m.id ? 'on' : ''}`} disabled={!controlled && m.id !== 'SPONT' && false} onClick={() => setVent((v) => ({ ...v, mode: m.id }))}>{m.label}</button>
        ))}
      </div>

      <div className="tk-grid-steppers">
        {vent.mode === 'PCV'
          ? <Stepper label="Pinsp" unit="cmH₂O" value={vent.inspiratoryPressure} min={8} max={35} onChange={(x) => setVent((v) => ({ ...v, inspiratoryPressure: x }))} hint="Tepe basınç hedefi (PEEP dahil)" />
          : <Stepper label="Vt" unit="mL" value={vent.vt} min={150} max={900} step={25} onChange={(x) => setVent((v) => ({ ...v, vt: x }))} disabled={vent.mode === 'SPONT'} hint="Hedef 6-8 mL/kg ideal kilo" />}
        <Stepper label="SS" unit="/dk" value={vent.rate} min={4} max={35} onChange={(x) => setVent((v) => ({ ...v, rate: x }))} disabled={vent.mode === 'SPONT'} />
        <Stepper label="PEEP" unit="cmH₂O" value={vent.peep} min={0} max={20} onChange={(x) => setVent((v) => ({ ...v, peep: x }))} />
        <Stepper label="FiO₂" unit="%" value={vent.fio2} min={21} max={100} step={5} onChange={(x) => setVent((v) => ({ ...v, fio2: x }))} />
        <Stepper label="I:E" unit="1:" value={vent.ie} min={1} max={4} step={0.5} onChange={(x) => setVent((v) => ({ ...v, ie: x }))} disabled={vent.mode === 'SPONT'} />
        <Stepper label="FGF" unit="L/dk" value={vent.fgf} min={0.5} max={10} step={0.5} onChange={(x) => setVent((v) => ({ ...v, fgf: x }))} hint="Taze gaz akımı: yüksek FGF uçucu dengelenmeyi hızlandırır" />
      </div>

      <div className="tk-ro-row">
        <Readout label="Ppeak" value={Math.round(snap.ppeak)} unit="" tone={ppeakTone} />
        <Readout label="Pplato" value={Math.round(snap.pplat)} unit="" tone={snap.pplat > 30 ? 'warn' : ''} />
        <Readout label="VM" value={Number(snap.mv).toFixed(1)} unit="L" />
        <Readout label="Vt" value={Math.round(snap.vt)} unit="mL" />
        <Readout label="Compl." value={Math.round(snap.vt / Math.max(1, snap.pplat - vent.peep)) || '--'} unit="mL/cmH₂O" />
        <Readout label="AutoPEEP" value={Number(snap.peepi || 0).toFixed(1)} unit="" tone={snap.peepi > 3 ? 'warn' : ''} />
      </div>

      <div className="tk-actions-row">
        <button type="button" className={`tk-btn ${flushOn ? 'danger' : 'ghost'}`} onClick={onFlush}><Zap size={14} /> O₂ Flush</button>
        <button type="button" className="tk-btn ghost" onClick={onRecruit} disabled={!controlled}><Gauge size={14} /> Recruitment</button>
      </div>

      <div className="tk-vapor">
        <div className="tk-vapor-dial">
          <SevoVaporizer dial={sevoDial} fi={snap.sevo?.fi || 0} et={snap.sevo?.et || 0} mac={mac} mac1={snap.sevo?.mac1 || 2} active={sevoOn} disabled={airway === 'none'} onChange={(v) => setVent((x) => ({ ...x, sevo: v }))} />
        </div>
        <div className="tk-vapor-info">
          <div className="tk-sub">Sevofluran</div>
          <div className="tk-macbar"><i style={{ width: `${Math.min(100, (mac / 2) * 100)}%` }} /><span style={{ left: '50%' }}>1 MAC</span></div>
          <div className="tk-ro-row small">
            <Readout label="Kadran" value={sevoDial.toFixed(1)} unit="%" />
            <Readout label="FiSevo" value={Number(snap.sevo?.fi || 0).toFixed(1)} unit="%" />
            <Readout label="EtSevo" value={Number(snap.sevo?.et || 0).toFixed(1)} unit="%" />
            <Readout label="MAC" value={mac.toFixed(2)} unit="" tone={mac > 1.6 ? 'warn' : ''} />
          </div>
          <p className="tk-note">Ajan, alveoler ventilasyona ve FGF'ye bağlı dolar; FiSevo ≠ EtSevo (gecikme). MAC yükseldikçe BIS ve tansiyon düşer. Etkiyi "Etki & Trend" sekmesinden izleyin.</p>
        </div>
      </div>
    </div>
  );
}
