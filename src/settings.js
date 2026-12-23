// Kullanıcı ayarları: tek yerde, kalıcı ve React dışından da okunabilir.
import { useSyncExternalStore } from 'react';

const KEY = 'anestezi-konsolu-ayarlar-v1';

export const DEFAULT_SETTINGS = {
  masterVolume: 0.8,   // 0–1 genel ses
  pulseVolume: 0.7,    // nabız / SpO₂ / QRS tonu
  alarmVolume: 0.8,    // alarm sesleri
  effectsVolume: 0.7,  // ilaç, olay ve arayüz efektleri
  pulseSource: 'auto', // auto | spo2 | ecg
  pulsePitchTracking: true, // SpO₂ düştükçe ton alçalsın
  alarmStyle: 'standard',   // standard | soft
  alarmRepeat: 'real',      // real | fast
  nibpSound: true,     // kol bandı pompa sesi
  reduceMotion: false, // animasyonları azalt
  defaultSpeed: 1,     // 1 | 2 | 4
};

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v)));
const sanitize = (raw) => {
  const s = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  ['masterVolume', 'pulseVolume', 'alarmVolume', 'effectsVolume'].forEach((k) => {
    s[k] = Number.isFinite(Number(s[k])) ? clamp01(s[k]) : DEFAULT_SETTINGS[k];
  });
  if (!['auto', 'spo2', 'ecg'].includes(s.pulseSource)) s.pulseSource = DEFAULT_SETTINGS.pulseSource;
  if (!['standard', 'soft'].includes(s.alarmStyle)) s.alarmStyle = DEFAULT_SETTINGS.alarmStyle;
  if (!['real', 'fast'].includes(s.alarmRepeat)) s.alarmRepeat = DEFAULT_SETTINGS.alarmRepeat;
  if (![1, 2, 4].includes(Number(s.defaultSpeed))) s.defaultSpeed = 1;
  s.defaultSpeed = Number(s.defaultSpeed);
  ['pulsePitchTracking', 'nibpSound', 'reduceMotion'].forEach((k) => { s[k] = Boolean(s[k]); });
  return s;
};

let cache = null;
const listeners = new Set();

const applyToDocument = (s) => {
  if (typeof document !== 'undefined') document.documentElement.dataset.reduceMotion = s.reduceMotion ? 'on' : 'off';
};

const readStored = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
};

export const getSettings = () => {
  if (cache) return cache;
  cache = sanitize(readStored());
  applyToDocument(cache);
  return cache;
};

export const updateSettings = (patch) => {
  cache = sanitize({ ...getSettings(), ...patch });
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* depolama kapalı olabilir */ }
  applyToDocument(cache);
  listeners.forEach((l) => l());
};

export const resetSettings = () => updateSettings({ ...DEFAULT_SETTINGS });

export const useSettings = () =>
  useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, getSettings, getSettings);
