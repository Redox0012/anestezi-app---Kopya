import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhysio, step, giveDrug, setInputs, giveSpinal, giveFluid, triggerReaction, setAlveolarOxygen } from './engine.js';
import { assessDrug, parseTags } from './risk.js';

const adult = { age: '35 yaş', sex: 'Erkek', weight: 75, height: 178, asa: 'ASA 1', history: 'Sağlıklı' };
const mk = (pt = adult, base = { hr: 72, sbp: 122, dbp: 76 }) => createPhysio(pt, base, { seed: 1, noVariability: true });
const vent = (s, extra = {}) => setInputs(s, { mode: 'VCV', rate: 12, vt: 6.5 * s.p.ibw, peep: 5, fio2: 0.5, device: 'ETT', ...extra });
const within = (v, lo, hi, label) => assert.ok(v >= lo && v <= hi, `${label}: ${v.toFixed(1)} beklenen ${lo}–${hi}`);

test('ilaçsız taban çizgisi dengede kalır', () => {
  const s = mk(); const v = step(s, 300);
  within(v.hr, 68, 76, 'HR'); within(v.map, 86, 94, 'MAP'); within(v.spo2, 95, 100, 'SpO2'); within(v.paco2, 38, 42, 'PaCO2');
});

test('propofol 2 mg/kg: tansiyon düşer, hasta apneye girer, yaklaşık 10 dk sonra uyanır', () => {
  const s = mk(); step(s, 20); const map0 = step(s, 1).map;
  giveDrug(s, 'propofol', 150);
  let minMap = 999; let apnea = false; let minBis = 99;
  for (let t = 0; t < 240; t += 10) {
    const v = step(s, 10); minMap = Math.min(minMap, v.map); minBis = Math.min(minBis, v.bis); if (v.rr === 0) apnea = true;
    if (t === 30) vent(s); // apne fark edilince maske/ventilatörle destek
  }
  within((map0 - minMap) / map0, 0.15, 0.4, 'MAP düşüşü oranı'); assert.ok(apnea, 'apne beklenir'); assert.ok(minBis < 35);
  step(s, 600); assert.ok(step(s, 1).bis > 75, 'bolus sonrası ~12 dk içinde uyanıklık');
});

test('hipovolemide ve kalp yetersizliğinde propofol çok daha belirgin hipotansiyon yapar', () => {
  const a = mk(); step(a, 20); vent(a); const ma = step(a, 60).map; giveDrug(a, 'propofol', 120); let da = 0; for (let i = 0; i < 18; i += 1) da = Math.max(da, (ma - step(a, 10).map) / ma);
  const b = mk(); step(b, 20); vent(b); b.cv.bv = b.p.bv0 * 0.8; const mb = step(b, 120).map; giveDrug(b, 'propofol', 120); let db = 0; for (let i = 0; i < 18; i += 1) db = Math.max(db, (mb - step(b, 10).map) / mb);
  assert.ok(db > da * 1.25, `hipovolemik düşüş (%${(db * 100).toFixed(0)}) normovolemikten (%${(da * 100).toFixed(0)}) belirgin büyük olmalı`);
});

test('ketamin taşikardi ve hipertansiyon yapar; etomidat hemodinamiyi korur', () => {
  const k = mk(); step(k, 20); vent(k); const k0 = step(k, 60); giveDrug(k, 'ketamine', 150); let kh = 0; for (let i = 0; i < 12; i += 1) kh = Math.max(kh, step(k, 10).map);
  assert.ok(kh > k0.map * 1.1, 'ketamin ortalama basıncı artırmalı');
  const e = mk(); step(e, 20); vent(e); const e0 = step(e, 60); giveDrug(e, 'etomidate', 22); let em = 999; for (let i = 0; i < 12; i += 1) em = Math.min(em, step(e, 10).map);
  assert.ok(em > e0.map * 0.88, 'etomidat MAP’i %12’den fazla düşürmemeli');
});

test('rokuronyum 0.6 mg/kg: ~2 dk içinde blok, 25–40 dk arası toparlanma başlar', () => {
  const s = mk(); step(s, 20); vent(s); giveDrug(s, 'rocuronium', 45); step(s, 150); assert.equal(step(s, 1).tof.count, 0);
  step(s, 20 * 60); assert.ok(step(s, 1).tof.count <= 1, '20. dk’da hâlâ derin blok');
  step(s, 25 * 60); assert.ok(step(s, 1).tof.count >= 2, '45. dk’da TOF dönmeli');
});

test('süksinilkolin kısa etkilidir; psödokolinesteraz eksikliğinde saatlerce sürer', () => {
  const n = mk(); step(n, 20); vent(n); giveDrug(n, 'succinylcholine', 75); step(n, 60); assert.equal(step(n, 1).tof.count, 0);
  step(n, 12 * 60); assert.ok(step(n, 1).tof.ratio > 0.6, 'normal hastada ~12 dk sonra toparlanma');
  const d = mk({ ...adult, tags: { pseudoChE: true } }); step(d, 20); vent(d); giveDrug(d, 'succinylcholine', 75); step(d, 30 * 60);
  assert.ok(step(d, 1).tof.block > 0.9, '30 dk sonra hâlâ tam blok');
});

test('sugammadeks orta blokta dakikalar içinde geri döndürür; derin blokta nöostigmin etkisizdir', () => {
  const s = mk(); step(s, 20); vent(s); giveDrug(s, 'rocuronium', 45); step(s, 33 * 60); giveDrug(s, 'sugammadex', 150); step(s, 300);
  assert.ok(step(s, 1).tof.ratio > 0.85, 'sugammadeks 5 dk içinde TOF oranı > 0.85');
  const d = mk(); step(d, 20); vent(d); giveDrug(d, 'rocuronium', 45); step(d, 300); giveDrug(d, 'neostigmine', 3.5); step(d, 300);
  assert.equal(step(d, 1).tof.count, 0, 'derin blokta neostigmin etkisiz');
});

test('fenilefrin tansiyonu yükseltir ve refleks bradikardi yapar', () => {
  const s = mk(); step(s, 20); vent(s); giveDrug(s, 'propofol', 120); step(s, 150); const b = step(s, 1);
  giveDrug(s, 'phenylephrine', 0.1); let mx = 0; let mnHr = 999; for (let i = 0; i < 12; i += 1) { const v = step(s, 10); mx = Math.max(mx, v.map); mnHr = Math.min(mnHr, v.hr); }
  assert.ok(mx > b.map + 8, 'MAP artmalı'); assert.ok(mnHr < b.hr - 4, 'refleks bradikardi');
});

test('solunum hızını artırınca EtCO2 düşer, azaltınca yükselir (dakikalar süren fizyolojik gecikmeyle)', () => {
  const s = mk(); step(s, 20); giveDrug(s, 'rocuronium', 80); vent(s, { rate: 12, vt: 7 * s.p.ibw }); step(s, 900); const base = step(s, 1).etco2; // kas gevşetici: hasta ventilatörün üstüne solumaz
  setInputs(s, { rate: 24 }); const early = step(s, 60).etco2; const late = step(s, 600).etco2;
  assert.ok(early < base - 1 && late < early - 3, `düşüş gecikmeli sürmeli: ${base.toFixed(0)} → ${early.toFixed(0)} → ${late.toFixed(0)}`);
  setInputs(s, { rate: 6 }); step(s, 900); assert.ok(step(s, 1).etco2 > base + 2, 'hipoventilasyonda EtCO2 yükselir');
});

test('apne desatürasyon süresi: preoksijenize sağlıklı ≈ 6–10 dk, obez ≈ 2–5 dk, preoksijenasyonsuz < 2 dk', () => {
  const timeToDesat = (pt, fao2, fio2) => {
    const s = mk(pt); step(s, 20); setAlveolarOxygen(s, fao2); giveDrug(s, 'propofol', pt.weight * 2); giveDrug(s, 'rocuronium', pt.weight * 0.7);
    setInputs(s, { fio2, mode: 'SPONT', device: 'none' });
    for (let t = 10; t <= 900; t += 10) if (step(s, 10).spo2 < 90) return t;
    return 900;
  };
  within(timeToDesat(adult, 0.88, 1), 360, 600, 'sağlıklı'); within(timeToDesat({ ...adult, weight: 142, height: 174, history: 'Obezite' }, 0.85, 1), 120, 300, 'obez');
  assert.ok(timeToDesat(adult, 0.14, 0.21) < 120, 'preoksijenasyonsuz');
});

test('spinal anestezi gebede hipotansiyon yapar; fenilefrin düzeltir', () => {
  const s = mk({ age: '29 yaş', sex: 'Kadın', weight: 82, height: 166, asa: 'ASA 2', operation: 'Elektif sezaryen', history: '38 haftalık gebelik' }, { hr: 88, sbp: 118, dbp: 72 });
  step(s, 20); const b = step(s, 1); giveSpinal(s, 10); const v = step(s, 600);
  assert.ok(v.map < b.map * 0.85, `spinal hipotansiyonu: ${b.map.toFixed(0)} → ${v.map.toFixed(0)}`);
  giveDrug(s, 'phenylephrine', 0.1); let mx = 0; for (let i = 0; i < 12; i += 1) mx = Math.max(mx, step(s, 10).map); assert.ok(mx > v.map + 8);
});

test('anafilaksi: hipotansiyon, bronkospazm; adrenalin ve sıvı düzeltir', () => {
  const s = mk(); step(s, 20); vent(s); const b = step(s, 60); triggerReaction(s, 'anaphylaxis', 0.9); const v = step(s, 240);
  assert.ok(v.map < b.map * 0.8 && v.bronchospasm > 0.4 && v.ppeak > b.ppeak + 5, 'tipik anafilaksi tablosu');
  giveDrug(s, 'epinephrine', 0.05); giveFluid(s, 1000, 'crystalloid'); let best = 0; for (let i = 0; i < 12; i += 1) best = Math.max(best, step(s, 10).map); assert.ok(best > v.map + 10);
});

test('uçucu ajan: BIS düşer, vazodilatasyon yapar ve kapatınca birkaç dakikada uyanılır', () => {
  const s = mk(); step(s, 20); vent(s); const b = step(s, 60); giveDrug(s, 'sevoflurane', 2.5); const v = step(s, 600);
  assert.ok(v.bis < 55 && v.map < b.map * 0.95); giveDrug(s, 'sevoflurane', 0); step(s, 600); assert.ok(step(s, 1).bis > 80);
});

test('KOAH/bronkospazmda yüksek solunum hızı oto-PEEP ve basınç artışı yapar', () => {
  const s = mk({ age: '68 yaş', sex: 'Erkek', weight: 75, height: 172, asa: 'ASA 3', history: 'KOAH' }); step(s, 20); vent(s, { rate: 12 }); step(s, 120);
  const slow = step(s, 120); setInputs(s, { rate: 24 }); const fast = step(s, 120);
  assert.ok(fast.peepi > slow.peepi + 0.6 && fast.peepi > 1, `oto-PEEP: ${slow.peepi.toFixed(1)} → ${fast.peepi.toFixed(1)}`);
});

test('alerji kuralları: yumurta/soya → propofol, aile MH → uçucu ajan, antikoagülan → spinal', () => {
  const egg = parseTags({ allergy: 'Yumurta alerjisi: çocukken kızarıklık ve nefes darlığı.' });
  const p = assessDrug(egg, 'Propofol');
  assert.equal(p[0].level, 'contra'); assert.equal(p[0].reaction.kind, 'anaphylaxis'); assert.ok(p[0].teach.includes('kılavuz'));
  assert.equal(assessDrug(egg, 'Etomidat').length, 0);
  assert.equal(assessDrug(parseTags({ allergy: 'Bilinen alerji yok.' }), 'Propofol').length, 0);
  const mh = parseTags({ history: 'Ailede malign hipertermi şüphesi: amca ameliyatta yüksek ateş' });
  assert.equal(assessDrug(mh, 'Sevofluran')[0].reaction.kind, 'mh'); assert.ok(assessDrug(mh, 'Süksinilkolin').some((x) => x.reaction?.kind === 'mh'));
  assert.equal(assessDrug(parseTags({ history: 'Klopidogrel ve aspirin kullanıyor; son klopidogrel dozu dün sabah.' }), 'Bupivakain', { technique: 'spinal' })[0].level, 'contra');
  assert.ok(parseTags({ history: 'Plazma kolinesteraz eksikliği öyküsü' }).pseudoChE);
});

test('ilaç adı çözümleme: remifentanil fentanile karışmaz, noradrenalin adrenalinden ayrılır', async () => {
  const { resolveDrug } = await import('./drugs.js');
  assert.equal(resolveDrug('Remifentanil (Ultiva)'), 'remifentanil'); assert.equal(resolveDrug('Fentanil (50 mcg/mL)'), 'fentanyl');
  assert.equal(resolveDrug('Noradrenalin (Nörepinefrin)'), 'norepinephrine'); assert.equal(resolveDrug('Adrenalin (Epinefrin)'), 'epinephrine');
  assert.equal(resolveDrug('Sisatrakuryum (Nimbex)'), 'cisatracurium'); assert.equal(resolveDrug('Atrakuryum (Tracrium)'), 'atracurium');
  assert.equal(resolveDrug('Rokuronyum (Esmeron)'), 'rocuronium'); assert.equal(resolveDrug('Deksmedetomidin'), 'dexmedetomidine');
});

test('I:E oranı: ekspirasyonu uzatmak oto-PEEP’i azaltır', () => {
  const run = (ie) => { const s = mk({ age: '68 yaş', sex: 'Erkek', weight: 75, height: 172, asa: 'ASA 3', history: 'KOAH' }); step(s, 20); giveDrug(s, 'rocuronium', 80); vent(s, { rate: 20, ie }); step(s, 200); return step(s, 60).peepi; };
  assert.ok(run(3) < run(1) - 1, 'İ:E 1:3 oto-PEEP’i belirgin azaltmalı');
});

test('akciğer açma manevrası obez hastada oksijenasyonu geçici olarak düzeltir', async () => {
  const { startRecruitment } = await import('./engine.js');
  const s = mk({ ...adult, weight: 150, height: 172, history: 'Morbid obezite' }); step(s, 20); giveDrug(s, 'propofol', 200); giveDrug(s, 'rocuronium', 100); vent(s, { fio2: 0.4, peep: 5 }); step(s, 300);
  const before = step(s, 1).pao2; startRecruitment(s, 30); step(s, 120); const after = step(s, 1).pao2;
  assert.ok(after > before + 5, `PaO2: ${before.toFixed(0)} → ${after.toFixed(0)}`);
});
