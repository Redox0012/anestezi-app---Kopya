import test from 'node:test';
import assert from 'node:assert/strict';
import { CLINICAL_SCENARIOS as S, SCENARIO_CLINICAL_CONTEXT as C, QUICK_ACTION_GROUPS as Q } from './acilScenarios.js';
import { ANESTHESIA_DRUG_CABINET as D } from './drugCabinet.js';

test('senaryo verisi şeması: benzersiz id, bağlam, zorunlu alanlar', () => {
  assert.equal(new Set(S.map((s) => s.id)).size, S.length);
  for (const s of S) {
    assert.ok(C[s.id], `${s.id} klinik bağlamı yok`);
    for (const k of ['hr', 'bpSys', 'bpDia', 'spo2', 'etco2', 'ppeak', 'temp']) assert.ok(Number.isFinite(s.initialVitals[k]), `${s.id}.${k}`);
    assert.ok(s.requiredActions.length > 0 && s.pathology, s.id);
    const ids = s.requiredActions.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length, `${s.id} tekrarlı adım id'si`);
  }
});

test('zorunlu ilaç adımlarındaki ilaç id’leri dolapta vardır', () => {
  const ids = new Set(D.map((d) => d.id));
  for (const s of S) for (const a of s.requiredActions.filter((x) => x.type === 'drug')) {
    [a.drugId, ...(a.drugIds || [])].filter(Boolean).forEach((id) => assert.ok(ids.has(id), `${s.id}: ${id}`));
  }
});

test('arrest ilaçları ve hızlı eylemler tanımlı', () => {
  ['adrenaline', 'amiodarone', 'calcium_chloride', 'sodium_bicarbonate', 'lipid_emulsion', 'regular_insulin', 'dextrose'].forEach((id) => assert.ok(D.some((d) => d.id === id), id));
  ['code_call', 'cpr_start', 'defib_pads', 'defib_shock'].forEach((id) => assert.ok(Q.emergencyEquipment.some((q) => q.id === id), id));
});
