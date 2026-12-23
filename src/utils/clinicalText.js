// Legacy narrative fields may contain explicitly absent conditions.
// Structured case fields remain preferable for new scenarios.
export function withoutNegatedConditions(value = '') {
  return String(value)
    .replace(/\b(?:no|without)\s+(?:history of\s+)?(?:asthma|copd|diabetes|sepsis|hypertension)\b/gi, '')
    .replace(/(?:astım|astim|koah|copd|diyabet|sepsis|hipertansiyon|kronik böbrek hastalığı)(?:\s+(?:öyküsü|hikayesi|hikâyesi|bulgusu|hastalığı))?\s+(?:yok(?:tur)?|değil|saptanmadı)\b/giu, '');
}

export function isMale(value) {
  return /^(erkek|male|m|e)$/i.test(String(value || '').trim());
}
