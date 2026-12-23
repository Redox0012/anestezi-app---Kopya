/** Parse a number typed with either Turkish decimal comma or dot notation. */
export function parseLocalizedNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  let normalized = String(value ?? '').trim().replace(/\s+/g, '');
  if (!normalized) return NaN;

  // Turkish grouping + decimal format: 1.234,56 -> 1234.56
  if (normalized.includes(',') && normalized.includes('.')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }

  // Reject malformed input instead of accepting a partial parse (e.g. "1,5abc").
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}
