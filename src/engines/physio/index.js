// Uygulamanın ortak fizyoloji API'si. Hasta durumu engine.js tarafından yönetilir.
export * from './engine.js';
export * from './exposure.js';
export * from './teachingResponse.js';
export * from './teachingDoseResponse.js';
export * from './scenarioDynamics.js';
export { buildPatient, parseAge } from './patient.js';
export { resolveDrug } from './drugs.js';
export { assessDrug, parseTags } from './risk.js';
export { medicationInput, infusionMgPerMin, newAdministrationId } from './medicationInput.js';
export { ventilatorInputs } from './ventilatorInputs.js';
export * from './ventilation.js';
export * from './arrest.js';
