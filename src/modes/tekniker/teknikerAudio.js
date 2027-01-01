// Tekniker Modu için izole Web Audio API sentezleyicisi:
// 1) SpO2 değerine göre perdesi (pitch) kalınlaşan nabız bip sesi
// 2) Kritik vital değerler için ayırt edici klinik alarm tonu
// 3) Steteskop oskültasyonu (solunum / hışıltı / mide fokurdama)
// 4) İlaç bolus, infüzyon pompası, IV sıvı ve aspiratör sesleri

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
  const freq = 260 + ((sat - 55) / 45) * 420;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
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
    gain.gain.exponentialRampToValueAtTime(0.085, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  });
}

export function playDrugBolusSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Kısa enjektör piston sesi + iki notalı onay tonu
  [523.25, 659.25].forEach((freq, idx) => {
    const t0 = now + idx * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  });
}

export function playInfusionStartSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [784, 987.77].forEach((freq, idx) => {
    const t0 = now + idx * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.075, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.1);
  });
}

export function playFluidStartSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 587.33].forEach((freq, idx) => {
    const t0 = now + idx * 0.08;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.065, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.13);
  });
}

export function playSuctionSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.55;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i += 1) data[i] = (Math.random() * 2 - 1) * 0.4;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.Q.setValueAtTime(2.5, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur);
}

export function playAuscultationSound(kind = 'normal') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = kind === 'absent' ? 0.35 : 0.9;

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
