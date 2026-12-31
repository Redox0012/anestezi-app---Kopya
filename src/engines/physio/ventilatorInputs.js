// Shared translation from the ventilator controls to the existing physiology model.
export function ventilatorInputs(settings = {}, device = 'ETT') {
  const number = (value, fallback) => value !== '' && value != null && Number.isFinite(Number(value)) ? Number(value) : fallback;
  const peep = Math.max(0, number(settings.peep, 5));
  const connected = device === 'ETT' || device === 'LMA';
  return {
    mode: connected ? (settings.mode || 'VCV') : 'SPONT',
    rate: number(settings.rate, 12), vt: number(settings.vt, 450),
    peep: connected ? peep : 0, fio2: connected ? number(settings.fio2, 50) / 100 : 0.35,
    pInsp: connected ? Math.max(0, number(settings.inspiratoryPressure, 15) - peep) : 0,
    ie: number(settings.ie, 2), device: connected ? device : 'none',
    fgf: Math.max(0.5, number(settings.fgf, 3)),
    o2Flush: Boolean(settings.o2Flush),
  };
}
