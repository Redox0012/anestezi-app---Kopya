// Ortak monitör ses motoru.
// Tüm sesler Web Audio ile sentezlenir (ses dosyası yok, tamamen çevrimdışı) ve ortak bir
// sıkıştırıcıdan geçer. Seviyeler ve stiller Ayarlar sayfasından (settings.js) okunur.
//
// - Nabız tonu: SpO₂ tonu (SpO₂ düştükçe perde alçalır) veya sabit perdeli EKG/QRS tonu.
// - Alarmlar: IEC 60601-1-8 yapısı. Yüksek öncelik 5 darbelik iki salvo (3+2 ritim),
//   orta öncelik 3 darbe, düşük öncelik 2 darbe; her darbe birkaç harmonikten oluşur.
// - NİBP: vana tıkları ve son tahliye hışırtısı.
import { getSettings } from './settings.js';

let ctx = null;
let bus = null;
let noiseBuffer = null;
const waveCache = new Map();

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const getAudio = async () => {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ctx) {
    ctx = new C({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 4;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    bus = ctx.createGain();
    bus.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') await ctx.resume();
  return ctx;
};

/** kind: 'pulse' | 'alarm' | 'effects' → 0–1 arası genlik çarpanı (algısal eğri). */
const volume = (kind) => {
  const s = getSettings();
  return clamp(s.masterVolume * s[`${kind}Volume`], 0, 1) ** 1.5;
};

const run = async (kind, fn) => {
  try {
    const level = volume(kind);
    if (level <= 0.0005) return;
    const c = await getAudio();
    if (c) fn(c, c.currentTime + 0.01, level);
  } catch { /* ses izni yok */ }
};

const wave = (c, partials) => {
  const key = partials.join(',');
  if (!waveCache.has(key)) {
    waveCache.set(key, c.createPeriodicWave(new Float32Array(partials.length + 1), Float32Array.from([0, ...partials])));
  }
  return waveCache.get(key);
};

const SAW = [1, 0.5, 0.33, 0.25, 0.2, 0.16];
const SINE = [1];
const TRI = [1, 0, 0.11, 0, 0.04];

const voice = (c, { t, freq, dur, vol, partials = SINE, attack = 0.005, release = 0.03, glideTo }) => {
  const o = c.createOscillator();
  const g = c.createGain();
  o.setPeriodicWave(wave(c, partials));
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  const end = t + dur;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, Math.max(t + attack, end - release));
  g.gain.linearRampToValueAtTime(0, end);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(end + 0.02);
  o.onended = () => { o.disconnect(); g.disconnect(); };
};

const noise = (c, t, dur, { type = 'bandpass', freq = 1000, q = 1, vol = 0.05, attack = 0.01 }) => {
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = noiseBuffer; s.loop = true;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t); s.stop(t + dur + 0.02);
  s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
};

// ───────────────────────── Nabız tonları ─────────────────────────

/** SpO₂ nabız tonunun perdesi: %100'de 880 Hz, her %1 düşüşte ~0,7 yarım ton alçalır. */
export const spo2Frequency = (spo2, track = true) => {
  if (!track) return 880;
  const value = clamp(Number(spo2) || 100, 60, 100);
  return 880 * 2 ** ((-(100 - value) * 0.7) / 12);
};

/**
 * Tek nabız tonu. source: 'spo2' → yumuşak, perdesi SpO₂'ye göre değişen ton;
 * 'ecg' → kısa, sabit perdeli ve daha parlak QRS tonu.
 */
export const pulseBeep = ({ source = 'spo2', spo2 = 98 } = {}) => run('pulse', (c, t, level) => {
  if (source === 'ecg') {
    voice(c, { t, freq: 1000, dur: 0.075, vol: 0.3 * level, partials: [1, 0, 0.33, 0, 0.18, 0, 0.1], attack: 0.002, release: 0.03 });
  } else {
    voice(c, { t, freq: spo2Frequency(spo2, getSettings().pulsePitchTracking), dur: 0.12, vol: 0.32 * level, partials: [1, 0.16, 0.05], attack: 0.004, release: 0.08 });
  }
});

// ───────────────────────── Alarmlar (IEC 60601-1-8) ─────────────────────────

const ALARM_STYLES = {
  standard: { partials: [1, 0.6, 0.45, 0.3, 0.2, 0.12], pulse: 0.1, freq: { high: 784, medium: 659, low: 523 } },
  soft: { partials: [1, 0.3, 0.12, 0.06, 0.03], pulse: 0.13, freq: { high: 659, medium: 523, low: 440 } },
};
const BURST_5 = [0, 0.15, 0.3, 0.62, 0.77]; // üç darbe + boşluk + iki darbe
const ALARM_PATTERNS = {
  high: { bursts: [BURST_5, BURST_5.map((o) => o + 1.5)], cycle: { real: 6000, fast: 3600 }, vol: 0.42 },
  medium: { bursts: [[0, 0.22, 0.44]], cycle: { real: 9000, fast: 5000 }, vol: 0.34 },
  low: { bursts: [[0, 0.3]], cycle: { real: 20000, fast: 12000 }, vol: 0.26 },
};

/** Alarm desenini bir kez çalar. priority: 'high' | 'medium' | 'low' */
export const playAlarmOnce = (priority = 'medium') => run('alarm', (c, t, level) => {
  const style = ALARM_STYLES[getSettings().alarmStyle] || ALARM_STYLES.standard;
  const pattern = ALARM_PATTERNS[priority] || ALARM_PATTERNS.medium;
  const freq = style.freq[priority] || style.freq.medium;
  pattern.bursts.flat().forEach((offset) => {
    voice(c, { t: t + offset, freq, dur: style.pulse, vol: pattern.vol * level, partials: style.partials, attack: 0.01, release: 0.03 });
  });
});

/** Alarmı kurala uygun aralıklarla tekrarlar. Dönen fonksiyon alarmı durdurur. */
export function startAlarm(priority = 'medium') {
  const pattern = ALARM_PATTERNS[priority] || ALARM_PATTERNS.medium;
  let timer = null;
  let stopped = false;
  const loop = () => {
    if (stopped) return;
    playAlarmOnce(priority);
    timer = setTimeout(loop, pattern.cycle[getSettings().alarmRepeat] || pattern.cycle.real);
  };
  loop();
  return () => { stopped = true; clearTimeout(timer); };
}

// ───────────────────────── NİBP ─────────────────────────

/** Kol bandı ölçümü: yavaş tahliye sırasında vana tıkları ve son kısa boşaltma hışırtısı (motor sesi yok). */
export const nibpCycle = (durationSec = 2.8) => run('effects', (c, t, level) => {
  if (!getSettings().nibpSound) return;
  const start = durationSec * 0.45;
  for (let i = 0; i < 7; i += 1) {
    noise(c, t + start + i * 0.12, 0.014, { type: 'highpass', freq: 2500, vol: 0.09 * level * (1 - i * 0.07), attack: 0.002 });
  }
  noise(c, t + durationSec - 0.35, 0.3, { type: 'highpass', freq: 1800, vol: 0.07 * level, attack: 0.02 });
});

// ───────────────────────── Efektler ─────────────────────────

/** Olay başladığında: alçalan siren + alçak vuruş. */
export const sting = () => run('effects', (c, t, level) => {
  voice(c, { t, freq: 980, glideTo: 320, dur: 0.55, vol: 0.16 * level, partials: SAW });
  voice(c, { t, freq: 70, dur: 0.4, vol: 0.28 * level });
  voice(c, { t: t + 0.6, freq: 980, glideTo: 300, dur: 0.45, vol: 0.14 * level, partials: SAW });
});
export const chime = () => run('effects', (c, t, level) => {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => voice(c, { t: t + i * 0.13, freq: f, dur: 0.45, vol: 0.16 * level, partials: TRI, release: 0.3 }));
});
export const buzz = () => run('effects', (c, t, level) => {
  voice(c, { t, freq: 150, dur: 0.5, vol: 0.2 * level, partials: SAW });
  voice(c, { t: t + 0.6, freq: 130, dur: 0.7, vol: 0.2 * level, partials: SAW });
});
/** İlaç uygulama onayı: kısa iki notalı "tık-tink". */
export const applyClick = () => run('effects', (c, t, level) => {
  voice(c, { t, freq: 740, dur: 0.07, vol: 0.14 * level, partials: TRI });
  voice(c, { t: t + 0.075, freq: 1109, dur: 0.12, vol: 0.14 * level, partials: TRI });
});
/** Hızlı komut / işlem: tek yumuşak tık. */
export const tickClick = () => run('effects', (c, t, level) => voice(c, { t, freq: 520, dur: 0.06, vol: 0.1 * level }));
