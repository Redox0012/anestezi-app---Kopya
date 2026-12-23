// Tüm yerel verileri (profil, favoriler, sınav geçmişi, ayarlar) yedekleme / geri yükleme.
const PREFIX = 'anestezi-';
const FORMAT = 'anestezi-konsolu-yedek';

const ownKeys = () => {
  const keys = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX)) keys.push(k);
  }
  return keys;
};

export function exportAllData() {
  const data = {};
  ownKeys().forEach((k) => { data[k] = localStorage.getItem(k); });
  return JSON.stringify({ format: FORMAT, version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function downloadBackup() {
  const blob = new Blob([exportAllData()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `anestezi-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** @returns {{ok: boolean, count?: number, error?: string}} */
export function importAllData(text) {
  try {
    const parsed = JSON.parse(text);
    if (parsed?.format !== FORMAT || typeof parsed.data !== 'object') return { ok: false, error: 'Bu dosya bir Anestezi Konsolu yedeği değil.' };
    const entries = Object.entries(parsed.data).filter(([k, v]) => k.startsWith(PREFIX) && typeof v === 'string');
    entries.forEach(([k, v]) => localStorage.setItem(k, v));
    return { ok: true, count: entries.length };
  } catch {
    return { ok: false, error: 'Dosya okunamadı. Geçerli bir yedek dosyası seçtiğinden emin ol.' };
  }
}

export function clearAllData() {
  ownKeys().forEach((k) => localStorage.removeItem(k));
}
