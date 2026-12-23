import { useRef, useState } from 'react';
import { Activity, Bell, Download, Gauge, HeartPulse, RotateCcw, Trash2, Upload, Volume2 } from 'lucide-react';
import { resetSettings, updateSettings, useSettings } from './settings.js';
import { getAudio, nibpCycle, playAlarmOnce, pulseBeep, tickClick } from './monitorSound.js';
import { clearAllData, downloadBackup, importAllData } from './dataBackup.js';

const pct = (v) => `${Math.round(v * 100)}%`;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function Section({ icon: Icon, title, hint, children }) {
  return (
    <section data-section={title} className="glass-card p-5 md:p-6">
      <div className="mb-4 flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
        <div>
          <h2 className="text-base font-black text-slate-100">{title}</h2>
          {hint && <p className="text-xs text-slate-400">{hint}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Slider({ id, label, value, onChange, onRelease }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex justify-between text-xs font-bold text-slate-300">
        <span>{label}</span><span className="tabular-nums text-cyan-300">{pct(value)}</span>
      </label>
      <input
        id={id} type="range" min="0" max="1" step="0.05" value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onRelease} onKeyUp={onRelease}
        className="w-full accent-cyan-400"
      />
    </div>
  );
}

function Segmented({ label, value, options, onChange }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="mb-1.5 text-xs font-bold text-slate-300">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={String(o.value)} type="button" role="radio" aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-black transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 ${
              value === o.value ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100' : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >{o.label}</button>
        ))}
      </div>
      {options.find((o) => o.value === value)?.hint && <p className="mt-1.5 text-[11px] text-slate-400">{options.find((o) => o.value === value).hint}</p>}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block text-xs font-bold text-slate-300">{label}</span>
        {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-cyan-400" />
    </label>
  );
}

function TestButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
      {children}
    </button>
  );
}

export default function SettingsTab() {
  const s = useSettings();
  const fileRef = useRef(null);
  const [status, setStatus] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const set = (key) => (value) => updateSettings({ [key]: value });

  const playPitchDemo = async () => {
    for (const sat of [100, 94, 88, 80]) { pulseBeep({ source: 'spo2', spo2: sat }); await wait(520); }
  };
  const onImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const result = importAllData(await file.text());
    if (result.ok) {
      setStatus(`${result.count} kayıt geri yüklendi. Sayfa yenileniyor…`);
      setTimeout(() => window.location.reload(), 900);
    } else setStatus(result.error);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5" onPointerDown={() => { void getAudio(); }}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-slate-100">Ayarlar</h1>
          <p className="text-xs text-slate-400">Değişiklikler anında uygulanır ve bu cihazda saklanır.</p>
        </div>
        <button type="button" onClick={resetSettings} className="btn-ghost-danger"><RotateCcw className="h-4 w-4" />Varsayılana dön</button>
      </header>

      <Section icon={Volume2} title="Ses düzeyi" hint="Kaydırıcıyı bıraktığında o kanaldan örnek ses çalar.">
        <Slider id="vol-master" label="Genel ses" value={s.masterVolume} onChange={set('masterVolume')} onRelease={() => pulseBeep({ source: 'spo2', spo2: 98 })} />
        <Slider id="vol-pulse" label="Nabız / SpO₂ tonu" value={s.pulseVolume} onChange={set('pulseVolume')} onRelease={() => pulseBeep({ source: 'spo2', spo2: 98 })} />
        <Slider id="vol-alarm" label="Alarm" value={s.alarmVolume} onChange={set('alarmVolume')} onRelease={() => playAlarmOnce('medium')} />
        <Slider id="vol-effects" label="İlaç, olay ve arayüz efektleri" value={s.effectsVolume} onChange={set('effectsVolume')} onRelease={tickClick} />
      </Section>

      <Section icon={HeartPulse} title="Monitör sesleri" hint="Gerçek hasta başı monitörlerinde olduğu gibi nabız tonu SpO₂ veya EKG kaynağından gelir.">
        <Segmented
          label="Nabız tonu kaynağı" value={s.pulseSource} onChange={set('pulseSource')}
          options={[
            { value: 'auto', label: 'Otomatik', hint: 'SpO₂ probu takılıysa SpO₂ tonu, değilse EKG tonu çalar.' },
            { value: 'spo2', label: 'SpO₂ tonu', hint: 'Yumuşak ton; saturasyon düştükçe perde alçalır.' },
            { value: 'ecg', label: 'EKG (QRS) tonu', hint: 'Kısa, sabit perdeli ve daha parlak bip.' },
          ]}
        />
        <Toggle label="SpO₂ düştükçe ton alçalsın" hint="Kapalıyken SpO₂ tonu her zaman aynı perdede çalar." checked={s.pulsePitchTracking} onChange={set('pulsePitchTracking')} />
        <div className="flex flex-wrap gap-2">
          <TestButton onClick={playPitchDemo}>SpO₂ perde örneği (%100 → %80)</TestButton>
          <TestButton onClick={() => pulseBeep({ source: 'ecg' })}>EKG tonu</TestButton>
          <TestButton onClick={() => nibpCycle(2.8)}>NİBP tıkları</TestButton>
        </div>
        <Toggle label="NİBP ölçüm sesi" hint="Kol bandı inerken vana tıkları ve son tahliye sesi duyulur." checked={s.nibpSound} onChange={set('nibpSound')} />
      </Section>

      <Section icon={Bell} title="Alarmlar" hint="Yüksek öncelik: 5 darbelik iki salvo. Orta: 3 darbe. Düşük: 2 darbe (IEC 60601-1-8 yapısı).">
        <Segmented
          label="Alarm sesi" value={s.alarmStyle} onChange={set('alarmStyle')}
          options={[
            { value: 'standard', label: 'Standart', hint: 'Keskin, harmonikten zengin darbeler.' },
            { value: 'soft', label: 'Yumuşak', hint: 'Daha alçak perde ve daha yuvarlak darbeler.' },
          ]}
        />
        <Segmented
          label="Tekrar sıklığı" value={s.alarmRepeat} onChange={set('alarmRepeat')}
          options={[
            { value: 'real', label: 'Gerçekçi', hint: 'Yüksek öncelik ~6 sn, orta öncelik ~9 sn arayla tekrarlar.' },
            { value: 'fast', label: 'Sık', hint: 'Eğitimde dikkat çekmesi için daha sık tekrarlar.' },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <TestButton onClick={() => playAlarmOnce('high')}>Yüksek öncelik</TestButton>
          <TestButton onClick={() => playAlarmOnce('medium')}>Orta öncelik</TestButton>
          <TestButton onClick={() => playAlarmOnce('low')}>Düşük öncelik</TestButton>
        </div>
      </Section>

      <Section icon={Gauge} title="Simülasyon ve görünüm">
        <Segmented
          label="Varsayılan simülasyon hızı" value={s.defaultSpeed} onChange={set('defaultSpeed')}
          options={[1, 2, 4].map((v) => ({ value: v, label: `${v}×` }))}
        />
        <Toggle label="Animasyonları azalt" hint="Hareketi ve geçişleri en aza indirir. İşletim sistemi ayarın zaten otomatik uygulanır." checked={s.reduceMotion} onChange={set('reduceMotion')} />
      </Section>

      <Section icon={Activity} title="Veriler" hint="Profil, skor geçmişi, favoriler ve ayarlar yalnızca bu cihazda saklanır. Yedek alarak başka cihaza taşıyabilirsin.">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadBackup} className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110"><Download className="mr-1.5 inline h-4 w-4" />Yedek indir</button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-black text-slate-200 hover:bg-slate-800"><Upload className="mr-1.5 inline h-4 w-4" />Yedekten yükle</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
          {!confirmClear ? (
            <button type="button" onClick={() => setConfirmClear(true)} className="btn-ghost-danger"><Trash2 className="h-4 w-4" />Tüm verileri sil</button>
          ) : (
            <span className="flex items-center gap-2 text-xs">
              <span className="text-rose-200">Profil, geçmiş ve ayarlar silinsin mi?</span>
              <button type="button" onClick={() => { clearAllData(); window.location.reload(); }} className="btn-ghost-danger">Evet, sil</button>
              <button type="button" onClick={() => setConfirmClear(false)} className="rounded-xl border border-slate-700 px-3 py-1.5 font-bold text-slate-300 hover:bg-slate-800">Vazgeç</button>
            </span>
          )}
        </div>
        {status && <p role="status" className="text-xs text-amber-200">{status}</p>}
      </Section>

    </div>
  );
}
