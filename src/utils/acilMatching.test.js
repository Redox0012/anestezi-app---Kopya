import test from 'node:test';
import assert from 'node:assert/strict';
import { matchFreeTextRequirement, parseArrestCommand, isNegatedCommand, isDoseLikeText } from './acilMatching.js';
import { CLINICAL_SCENARIOS as S } from '../data/acilScenarios.js';

const byId = (id) => S.find((s) => s.id === id).requiredActions;
const hit = (text, id) => matchFreeTextRequirement(text, byId(id))?.req?.id ?? null;

test('doz içeren giriş veya tek başına genel kelime müdahale sayılmaz', () => {
  assert.equal(hit('propofol 100 mg', 'mh_crisis'), null);
  assert.equal(hit('100', 'mh_crisis'), null);
  assert.equal(hit('o2', 'last_toxicity'), null);
  assert.equal(hit('gaz', 'mh_crisis'), null);
  assert.equal(hit('kapat', 'mh_crisis'), null);
  assert.ok(isDoseLikeText('adrenalin 1 mg'));
});

test('olumsuz komutlar adım tamamlamaz', () => {
  ['ekip çağırma', 'gazı kapatma', 'sevo kapatma', 'oksijen verme'].forEach((t) => {
    assert.ok(isNegatedCommand(t), t);
  });
  assert.equal(hit('sevo kapatma', 'mh_crisis'), null);
  assert.equal(hit('oksijen verme', 'mh_crisis'), null);
});

test('doğru komutlar hâlâ eşleşir (özgül kelime veya iki farklı anahtar kelime)', () => {
  assert.equal(hit('sevo kapat', 'mh_crisis'), 'stop_gas');
  assert.equal(hit('%100 o2', 'mh_crisis'), 'o2_100');
  assert.equal(hit('oksijen ver', 'mh_crisis'), 'o2_100');
});

test('her anahtar-kelime adımı kendi etiketiyle veya ilk iki anahtar kelimesiyle eşleşir', () => {
  for (const sc of S) {
    for (const r of sc.requiredActions.filter((a) => a.type === 'keyword')) {
      const ok = matchFreeTextRequirement(r.label, [r]) || matchFreeTextRequirement(r.keywords.slice(0, 2).join(' '), [r]);
      assert.ok(ok, `${sc.id}/${r.id} etiketle veya ilk iki anahtar kelimeyle eşleşmiyor`);
    }
  }
});

test('arrest protokol komutları ayrıştırılır; olumsuzlar yok sayılır', () => {
  assert.equal(parseArrestCommand('kpr başlat'), 'cpr');
  assert.equal(parseArrestCommand('mavi kod'), 'code');
  assert.equal(parseArrestCommand('kod çağır'), 'code');
  assert.equal(parseArrestCommand('defibrilatörü hazırla'), 'pads');
  assert.equal(parseArrestCommand('şok ver'), 'shock');
  assert.equal(parseArrestCommand('ritim kontrolü'), 'check');
  assert.equal(parseArrestCommand('kpr yapma'), null);
  assert.equal(parseArrestCommand('şok verme'), null);
});
