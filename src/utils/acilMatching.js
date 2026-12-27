// Serbest metin komutlarının senaryo adımlarıyla eşleştirilmesi (saf fonksiyonlar, test edilebilir).
//  - Olumsuz komutlar ("ekip çağırma", "gazı kapatma") adım tamamlamaz.
//  - Doz içeren giriş ("propofol 100 mg") müdahale komutu değil ilaç girişidir; anahtar kelime eşleştirmez.
//  - "100", "o2", "gaz", "kapat" gibi aşırı genel kelimeler tek başına yeterli değildir
//    (ya özgül bir kelime ya da en az iki farklı anahtar kelime gerekir).
import { normalizeClinicalText, containsClinicalPhrase } from './acilHelpers.js';

const NEGATION = /\b(yapma|yapmayin|verme|vermeyin|etme|etmeyin|cagirma|cagirmayin|kapatma|baslatma|kesme|durdurma|istemiyorum|degil|hayir|gerek yok|vazgectim|iptal)\b/;
const DOSE_LIKE = /\b\d+([.,]\d+)?\s*(mg|mcg|ug|ml|cc|g|gr|iu|meq|mmol|kg)\b/;
export const GENERIC_KEYWORDS = new Set(['100', 'o2', 'kes', 'gaz', 'kapat', 'ver', 'yap', 'ekip', 'yardim', 'kan', 'sf', 'iv', 'maske', 'sivi']);

export const isNegatedCommand = (text) => NEGATION.test(normalizeClinicalText(text));
export const isDoseLikeText = (text) => DOSE_LIKE.test(normalizeClinicalText(text));

/** Bir serbest metin komutunun eşleştirdiği anahtar kelimeler (olumsuz/doz-benzeri ise boş). */
export function matchedPhrases(text, keywords = []) {
  if (!text || !Array.isArray(keywords)) return [];
  if (isNegatedCommand(text) || isDoseLikeText(text)) return [];
  const hits = [...new Set(keywords.filter((k) => containsClinicalPhrase(text, k)).map(normalizeClinicalText))];
  if (hits.length === 0) return [];
  const specific = hits.some((k) => !GENERIC_KEYWORDS.has(k));
  return specific || hits.length >= 2 ? hits : [];
}

/**
 * Serbest metin için, henüz tamamlanmamış anahtar-kelime/ventilatör adımları arasından en özgül eşleşmeyi döner.
 * @returns {{req, phrases}|null}
 */
export function matchFreeTextRequirement(text, requirements = [], doneIds = new Set()) {
  const best = requirements
    .filter((req) => !doneIds.has(req.id) && (req.type === 'keyword' || req.type === 'vent') && Array.isArray(req.keywords))
    .map((req) => ({ req, phrases: matchedPhrases(text, req.keywords) }))
    .filter((x) => x.phrases.length > 0)
    .sort((a, b) => Math.max(...b.phrases.map((p) => p.length)) - Math.max(...a.phrases.map((p) => p.length)))[0];
  return best || null;
}

/** Arrest protokol komutları (serbest metin). */
export function parseArrestCommand(text) {
  const t = normalizeClinicalText(text);
  if (!t || NEGATION.test(t)) return null;
  if (/\bmavi kod\b|\bkod\w* (mavi )?(cagir|ac|bildir|ver)\w*|\barrest ekib\w*|\bresusitasyon ekib\w*/.test(t)) return 'code';
  if (/\b(kpr|cpr)\b|\bkompresyon\w*|\bgogus masaj\w*|\bmasaj\b/.test(t)) return 'cpr';
  if (/\b(defibrilator\w*|pedler?|pad\w*)\b.*\b(hazirla\w*|bagla\w*|tak\w*)/.test(t)) return 'pads';
  if (/\bsok\b.*\b(ver\w*|yap\w*|uygula\w*)|\b(ver|yap|uygula)\w* sok\b|\bdefibrilasyon\w*|\b200 ?j\b/.test(t)) return 'shock';
  if (/\b(ritim|nabiz)\w*\s+(kontrol\w*|degerlendir\w*|bak\w*)/.test(t)) return 'check';
  return null;
}
