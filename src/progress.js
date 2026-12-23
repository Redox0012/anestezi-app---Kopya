import { useSyncExternalStore } from 'react';

const KEY = 'anestezi-konsolu-profil-v1';
const EMPTY = { history: [], bestStreak: 0 };
let cache = null;

const load = () => {
  if (cache) return cache;
  try { cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { cache = { ...EMPTY }; }
  return cache;
};
const listeners = new Set();
const save = (data) => {
  cache = data;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* depolama kapalı olabilir */ }
  listeners.forEach((l) => l());
};

export const dayKey = (t) => new Date(t).toLocaleDateString('sv-SE');

export function recordResult({ mode, caseId, title, score, seconds = 0, missed = [] }) {
  const data = load();
  const entry = { t: Date.now(), mode, caseId, title, score: Math.round(score), seconds, missed };
  const history = [...data.history, entry].slice(-500);
  const streak = currentStreak(history);
  save({ ...data, history, bestStreak: Math.max(data.bestStreak || 0, streak) });
}
export const resetProgress = () => save({ ...EMPTY, history: [] });

export const currentStreak = (history) => {
  const days = new Set(history.map((h) => dayKey(h.t)));
  let n = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
};

export const useProgress = () =>
  useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, load, load);

const NAME_KEY = 'anestezi-konsolu-isim';
export const getName = () => { try { return (localStorage.getItem(NAME_KEY) || '').trim(); } catch { return ''; } };
export const setName = (n) => { try { localStorage.setItem(NAME_KEY, n.trim()); } catch { /* yoksay */ } };
