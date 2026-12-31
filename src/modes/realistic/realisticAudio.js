// Gerçekçi Mod için izole Web Audio API sentezleyicisi:
// 1) SpO2 değerine göre perdesi (pitch) kalınlaşan nabız bip sesi
// 2) Kritik vital değerler için ayırt edici klinik alarm tonu
// 3) Steteskop oskültasyonu için solunum / hışıltı / mide fokurdama sesleri

let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playPulseBeep(spo2 = 98) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const sat = Math.max(55, Math.min(100, Number(spo2) || 98));
  // Gerçek ameliyathane oksimetresi gibi: SpO2 düştükçe frekans kalınlaşır (680 Hz -> 260 Hz)
  const freq = 260 + ((sat - 55) / 45) * 420;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playAlarmTone(severity = 'warn') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = severity === 'critical' ? [880, 660, 880] : [587, 523];
  freqs.forEach((f, idx) => {
    const t0 = now + idx * 0.14;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = severity === 'critical' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(f, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  });
}

export function playAuscultationSound(kind = 'normal') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = kind === 'absent' ? 0.35 : 0.9;

  // Beyaz gürültü tamponu ile solunum sesi
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * 0.5;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  if (kind === 'gurgle') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.Q.setValueAtTime(4, now);
  } else if (kind === 'wheeze') {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(7, now);
  } else {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(1.4, now);
  }

  const gain = ctx.createGain();
  const peak = kind === 'absent' ? 0.015 : kind === 'diminished' ? 0.05 : 0.14;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + dur * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur);

  // Bronkospazmda ek müzikal hışıltı tonu
  if (kind === 'wheeze') {
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now + 0.1);
    osc.frequency.linearRampToValueAtTime(680, now + 0.7);
    og.gain.setValueAtTime(0.0001, now + 0.1);
    og.gain.exponentialRampToValueAtTime(0.045, now + 0.35);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now + 0.1);
    osc.stop(now + 0.82);
  }
}
