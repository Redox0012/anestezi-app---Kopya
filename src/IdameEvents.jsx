/* eslint-disable react-refresh/only-export-components -- olay verisi ve yardımcıları bileşenle aynı dosyada tutulur (yalnızca geliştirme sırasındaki hızlı yenilemeyi etkiler) */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Stethoscope, Syringe, Zap, CheckCircle2, Clock, Lightbulb, Search } from 'lucide-react';
import IdameMonitor from './IdameMonitor.jsx';
import { convert } from './DrugKnowledge.js';
import { parseLocalizedNumber } from './utils/numberInput.js';
import { sting, chime, buzz, applyClick, tickClick } from './monitorSound.js';

/* ---------- Ortak işlem havuzu ---------- */
const ACTIONS = {
  volatil_azalt: 'Volatil ajan dozunu azalt', derinlik_artir: 'Anestezi derinliğini artır', uyaran_durdur: 'Cerrahi uyaranı / insüflasyonu durdur',
  sivi_hizli: 'Sıvı hızını artır', trendelenburg: 'Bacakları yükselt (Trendelenburg)', o2_100: '%100 O₂ ver', tup_pozisyon: 'Tüp/LMA pozisyonunu kontrol et',
  oskultasyon: 'Akciğerleri dinle (oskültasyon)', aspirasyon: 'Havayolunu aspire et', kan_hazir: 'Kan ürünü hazırla', cerraha_haber: 'Cerraha haber ver, kanamayı kontrol ettir',
  ventilasyon_artir: 'Dakika ventilasyonunu artır', devre_kontrol: 'Devre ve soda lime kontrol et', tof_kontrol: 'TOF ile blok derinliğini kontrol et',
  isitma: 'Aktif ısıtma başlat', cpap: 'Çene itme + CPAP uygula', agri_kontrol: 'Ağrı / uyaran düzeyini değerlendir', hasta_sakinlestir: 'Hastayı sakinleştir, yönlendir',
  // dikkat dağıtıcılar (yanlış)
  ekstube: 'Hemen ekstübe et', sivi_kis: 'Sıvı hızını azalt', derinlik_azalt: 'Anesteziyi hızla yüzeyelleştir', bekle: 'Gözlemle, müdahale etme', pozisyon_degis: 'Hastayı yan çevir'
};
const WRONG = ['ekstube', 'sivi_kis', 'derinlik_azalt', 'bekle', 'pozisyon_degis'];

/* ---------- Olay tanımları ----------
 dev: hr/sys/dia taban değerin oranı, spo2/etco2/temp mutlak fark. steps: hepsi tamamlanınca olay çözülür. */
const d = (n, unit, lo, hi) => ({ n, unit, lo, hi });
export const EVENTS = [
  { id: 'hypotension', phase: 'maintenance', title: 'Hipotansiyon', needsAirway: false,
    story: 'İdame sırasında kan basıncı ani düşüyor. Cerrahi sakin, belirgin kanama yok. Hasta sıcak ve derin anestezide.',
    cues: ['Tansiyon belirgin düştü', 'Nabız hafif arttı', 'SpO₂ ve EtCO₂ stabil'], dev: { hr: 0.1, sys: -0.32, dia: -0.3 },
    steps: [
      { vague: 'Tansiyonu destekle', drugs: [d('Efedrin', 'mg/kg', 0.05, 0.2), d('Fenilefrin', 'mcg/kg', 0.5, 2.5), d('Ringer Laktat', 'mL/kg', 5, 20), d('Noradrenalin (Nörepinefrin)', 'mcg/kg/dk', 0.02, 0.2)], hint: 'Önce hızlı hemodinamik destek: vazopressör bolusu (efedrin/fenilefrin) ya da kristalloid yükü düşün.', ok: 'Tansiyon yükselmeye başladı.' },
      { vague: 'Nedeni düzelt', actions: ['volatil_azalt', 'sivi_hizli', 'trendelenburg'], hint: 'Neden genelde derin anestezi veya volüm açığı: volatili azaltmak, sıvıyı hızlandırmak ya da bacakları yükseltmek işe yarar.', ok: 'Neden ele alındı.' }],
    bad: ['Propofol', 'Fentanil', 'Midazolam'] },
  { id: 'bradycardia', phase: 'maintenance', title: 'Bradikardi', needsAirway: false,
    story: 'Cerrah peritonu geriyor / göz ve karın traksiyonu yapıyor. Nabız hızla düşüyor, tansiyon yavaşça iniyor.',
    cues: ['Nabız belirgin düştü', 'Tansiyon hafif düştü', 'Vagal refleks düşündürüyor'], dev: { hr: -0.42, sys: -0.18, dia: -0.15 },
    steps: [
      { vague: 'Vagal uyarıyı kes', actions: ['uyaran_durdur'], hint: 'Önce tetikleyiciyi kes: cerrahi traksiyon ya da insüflasyon durdurulmalı.', ok: 'Vagal uyarı durdu.' },
      { vague: 'Nabzı yükselt', drugs: [d('Atropin', 'mg/kg', 0.005, 0.03), d('Glikopirolat', 'mcg/kg', 3, 10), d('Efedrin', 'mg/kg', 0.05, 0.2)], hint: 'Antikolinerjik (atropin/glikopirolat) kısa sürede nabzı toparlar.', ok: 'Nabız toparlanıyor.' }],
    bad: ['Neostigmin', 'Deksmedetomidin', 'Esmolol'] },
  { id: 'tachycardia', phase: 'maintenance', title: 'Taşikardi', needsAirway: false,
    story: 'Cerrahi uyaran arttı, hastanın nabzı hızla yükseliyor. Kan kaybı yok görünüyor.',
    cues: ['Nabız yüksek', 'Tansiyon hafif yüksek', 'Yüzeyel anestezi / ağrı olabilir'], dev: { hr: 0.45, sys: 0.15, dia: 0.12 },
    steps: [
      { vague: 'Nedeni ara', actions: ['agri_kontrol', 'derinlik_artir', 'cerraha_haber'], hint: 'Taşikardide önce neden: ağrı, yüzeyel anestezi, kanama, hipoksi. Derinliği ve uyaranı değerlendir.', ok: 'Neden değerlendirildi.' },
      { vague: 'Nabzı kontrol et', drugs: [d('Fentanil', 'mcg/kg', 0.5, 2), d('Esmolol', 'mg/kg', 0.3, 1.5), d('Labetalol', 'mg/kg', 0.05, 0.3), d('Propofol', 'mg/kg', 0.3, 1)], hint: 'Analjezi (fentanil) ya da kısa etkili beta bloker (esmolol) uygun.', ok: 'Nabız düşüyor.' }],
    bad: ['Atropin', 'Efedrin', 'Adrenalin'] },
  { id: 'hypertension', phase: 'maintenance', title: 'Hipertansiyon', needsAirway: false,
    story: 'Ağrılı cerrahi uyaran sırasında tansiyon yükseliyor. Hasta yüzeyel olabilir.',
    cues: ['Tansiyon yüksek', 'Nabız hafif arttı'], dev: { hr: 0.2, sys: 0.35, dia: 0.3 },
    steps: [
      { vague: 'Derinlik ve ağrı', actions: ['derinlik_artir', 'agri_kontrol'], hint: 'Önce anestezi derinliği ve analjezi yeterli mi diye bak.', ok: 'Derinlik gözden geçirildi.' },
      { vague: 'Tansiyonu düşür', drugs: [d('Fentanil', 'mcg/kg', 0.5, 2), d('Esmolol', 'mg/kg', 0.3, 1.5), d('Labetalol', 'mg/kg', 0.05, 0.3), d('Nitrogliserin', 'mcg/kg', 0.5, 2), d('Deksmedetomidin', 'mcg/kg', 0.2, 0.7)], hint: 'Opioid ya da esmolol tansiyonu ve nabzı birlikte kontrol eder.', ok: 'Tansiyon iniyor.' }],
    bad: ['Efedrin', 'Fenilefrin', 'Adrenalin'] },
  { id: 'desaturation', phase: 'maintenance', title: 'Desatürasyon', needsAirway: true,
    story: 'Cerrahi pozisyon değişti, SpO₂ düşmeye başladı. Havayolu basıncı artmış olabilir.',
    cues: ['SpO₂ düşüyor', 'Nabız arttı', 'Tüp kaymış olabilir'], dev: { hr: 0.2, sys: 0.05, spo2: -11 },
    steps: [
      { vague: 'Oksijenlen', actions: ['o2_100'], hint: 'Hipoksemide ilk adım %100 oksijen.', ok: 'FiO₂ artırıldı.' },
      { vague: 'Nedeni bul', actions: ['tup_pozisyon', 'oskultasyon', 'aspirasyon'], hint: 'Tüp pozisyonu, iki akciğer sesi ve sekresyon kontrolü: DOPE mantığı.', ok: 'Neden bulundu ve düzeltildi.' }],
    bad: ['Rokuronyum (Esmeron)', 'Fentanil', 'Midazolam'] },
  { id: 'bleeding', phase: 'maintenance', title: 'Kanama / hipovolemi', needsAirway: false,
    story: 'Aspiratör hızla doluyor. Tansiyon düşüyor, nabız artıyor.',
    cues: ['Tansiyon düşük', 'Nabız yüksek', 'Aspiratörde belirgin kan'], dev: { hr: 0.35, sys: -0.3, dia: -0.25 },
    steps: [
      { vague: 'Hacmi yerine koy', drugs: [d('Ringer Laktat', 'mL/kg', 8, 25), d('Fenilefrin', 'mcg/kg', 0.5, 2.5), d('Efedrin', 'mg/kg', 0.05, 0.2)], hint: 'Hızlı sıvı yükü; geçici destek için vazopressör kullanılabilir.', ok: 'Dolaşım hacmi destekleniyor.' },
      { vague: 'Kaynağı ve kanı yönet', actions: ['cerraha_haber', 'kan_hazir'], hint: 'Cerraha haber ver, kan ürünü hazırlat.', ok: 'Ekip bilgilendirildi, kan hazır.' }],
    bad: ['Propofol', 'Fentanil', 'Esmolol'] },
  { id: 'bronchospasm', phase: 'maintenance', title: 'Bronkospazm', needsAirway: true,
    story: 'Havayolu basıncı yükseldi, ventilasyon zorlaştı, SpO₂ düşüyor. Wheezing duyuluyor.',
    cues: ['SpO₂ düşüyor', 'Tepe basınç yüksek', 'Wheezing / kapnografi eğimli'], dev: { hr: 0.25, sys: 0.1, spo2: -10 },
    steps: [
      { vague: 'Oksijenlen', actions: ['o2_100'], hint: '%100 O₂ ile başla.', ok: 'FiO₂ %100.' },
      { vague: 'Derinleştir', actions: ['derinlik_artir'], drugs: [d('Propofol', 'mg/kg', 0.3, 1)], hint: 'Yüzeyel anestezi refleksi tetikler; derinliği artır.', ok: 'Anestezi derinleşti.' },
      { vague: 'Bronkodilatör ver', drugs: [d('Salbutamol', 'mg', 1, 5.5), d('Adrenalin', 'mcg/kg', 0.05, 1)], hint: 'Salbutamol (inhaler/nebül) birinci seçenek.', ok: 'Bronkodilatasyon başladı.' }],
    bad: ['Neostigmin', 'Esmolol', 'Morfin'] },
  { id: 'hypercapnia', phase: 'maintenance', title: 'EtCO₂ yükselmesi', needsAirway: true,
    story: 'EtCO₂ yavaş yavaş yükseliyor. Hasta hipoventile ediliyor olabilir.',
    cues: ['EtCO₂ yüksek', 'Nabız ve tansiyon hafif arttı'], dev: { hr: 0.18, sys: 0.12, etco2: 20 },
    steps: [
      { vague: 'Ventilasyonu düzelt', actions: ['ventilasyon_artir'], hint: 'Dakika ventilasyonunu artır (solunum hızı veya tidal hacim).', ok: 'Ventilasyon artırıldı.' },
      { vague: 'Cihazı kontrol et', actions: ['devre_kontrol', 'tup_pozisyon'], hint: 'Devre, soda lime ve tüp pozisyonunu kontrol et.', ok: 'Cihaz kontrol edildi.' }],
    bad: ['Fentanil', 'Morfin', 'Midazolam'] },
  { id: 'laryngospasm', phase: 'emergence', title: 'Laringospazm', needsAirway: true,
    story: 'Uyanma sırasında inspiratuvar stridor, SpO₂ hızla düşüyor. Göğüs hareket ediyor ama hava girmiyor.',
    cues: ['SpO₂ hızla düşüyor', 'Nabız arttı', 'Stridor / hava akımı yok'], dev: { hr: 0.35, sys: 0.1, spo2: -15, etco2: -20 },
    steps: [
      { vague: 'Oksijen ve havayolu', actions: ['o2_100', 'cpap'], hint: '%100 O₂, çene itme ve pozitif basınç (CPAP) ilk adım.', ok: 'Pozitif basınç uygulanıyor.' },
      { vague: 'Spazmı çöz', drugs: [d('Propofol', 'mg/kg', 0.3, 1), d('Süksinilkolin', 'mg/kg', 0.1, 0.6)], hint: 'Geçmezse küçük doz propofol ya da düşük doz süksinilkolin.', ok: 'Spazm çözüldü.' }],
    bad: ['Neostigmin', 'Fentanil', 'Midazolam'] },
  { id: 'residual', phase: 'emergence', title: 'Rezidüel nöromüsküler blok', needsAirway: true,
    story: 'Hasta uyandı ama solunumu yüzeyel ve zayıf, başını kaldıramıyor.',
    cues: ['Zayıf solunum', 'SpO₂ hafif düşük', 'Baş kaldırma yok'], dev: { hr: 0.25, sys: 0.08, spo2: -6 },
    steps: [
      { vague: 'Bloğu değerlendir', actions: ['tof_kontrol'], hint: 'TOF izlemi ile blok derinliğini göster.', ok: 'TOF düşük, blok devam ediyor.' },
      { vague: 'Bloğu geri çevir', drugs: [d('Sugammadeks', 'mg/kg', 2, 4.5), d('Neostigmin', 'mg/kg', 0.03, 0.07)], hint: 'Sugammadeks (rokuronyuma özgü) ya da neostigmin + atropin.', ok: 'Blok geri dönüyor.' }],
    bad: ['Rokuronyum (Esmeron)', 'Fentanil', 'Midazolam'] },
  { id: 'emergence_htn', phase: 'emergence', title: 'Uyanmada hipertansiyon / taşikardi', needsAirway: false,
    story: 'Uyanma sırasında öksürük, ajitasyon ve ağrı. Tansiyon ve nabız hızla yükseliyor.',
    cues: ['Tansiyon yüksek', 'Nabız yüksek', 'Öksürük / huzursuzluk'], dev: { hr: 0.4, sys: 0.3, dia: 0.25 },
    steps: [
      { vague: 'Nedeni değerlendir', actions: ['agri_kontrol', 'hasta_sakinlestir'], hint: 'Ağrı, tüp rahatsızlığı ve ajitasyonu değerlendir; hastayı sakinleştir.', ok: 'Neden değerlendirildi.' },
      { vague: 'Hemodinamiyi kontrol et', drugs: [d('Esmolol', 'mg/kg', 0.3, 1.5), d('Fentanil', 'mcg/kg', 0.3, 1.5), d('Lidokain', 'mg/kg', 0.5, 1.5), d('Deksmedetomidin', 'mcg/kg', 0.2, 0.7)], hint: 'Esmolol, düşük doz fentanil, lidokain ya da deksmedetomidin.', ok: 'Hemodinami toparlanıyor.' }],
    bad: ['Efedrin', 'Fenilefrin', 'Adrenalin'] },
  { id: 'shivering', phase: 'emergence', title: 'Titreme ve hipotermi', needsAirway: false,
    story: 'Uyanma sırasında hastada şiddetli titreme var, vücut ısısı düşük. Oksijen tüketimi artıyor.',
    cues: ['Vücut ısısı düşük', 'Nabız arttı', 'SpO₂ hafif düşük'], dev: { hr: 0.2, sys: 0.1, spo2: -3, temp: -1.4 },
    steps: [
      { vague: 'Isıt', actions: ['isitma'], hint: 'Üfleme battaniyesi ve ısıtılmış sıvı başla.', ok: 'Isıtma başladı.' },
      { vague: 'Titremeyi kes', drugs: [d('Petidin', 'mg/kg', 0.15, 0.5), d('Deksmedetomidin', 'mcg/kg', 0.2, 0.7)], hint: 'Petidin (12,5–25 mg) ya da deksmedetomidin titremeyi azaltır.', ok: 'Titreme azalıyor.' }],
    bad: ['Rokuronyum (Esmeron)', 'Atropin', 'Propofol'] }
];

const HIGH = ['bradycardia', 'desaturation', 'bleeding', 'bronchospasm', 'laryngospasm'];
EVENTS.forEach((x) => { x.priority = HIGH.includes(x.id) ? 'high' : 'medium'; });

/* ---------- Seçim ve tekrar önleme ---------- */
const KEY = 'anestezi-idame-olaylar';
const recent = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
export const rememberEvent = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...recent().filter((x) => x !== id), id].slice(-6))); } catch { /* yoksay */ } };

/** Vaka başına olay sayısı: %25 olaysız, %45 tek, %30 iki (en fazla 2). */
export function planEvents() {
  const r = Math.random();
  if (r < 0.25) return { maint: false, emerg: false };
  if (r < 0.7) return Math.random() < 0.6 ? { maint: true, emerg: false } : { maint: false, emerg: true };
  return { maint: true, emerg: true };
}
export function pickEvent(phase, { hasAirway, used = [] }) {
  const pool = EVENTS.filter((e) => e.phase === phase && (!e.needsAirway || hasAirway) && !used.includes(e.id));
  if (!pool.length) return null;
  const rec = recent();
  const fresh = pool.filter((e) => !rec.includes(e.id));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)];
}

/* ---------- Olay penceresi ---------- */
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
const TIMEOUT = 150;

export function EventModal({ event, patient, baseVitals, limits, rr, etco2Active, drugOptions, soundEnabled, analgesia = 0, onApplyDrug, onOpenVentilatorSettings, onFinish }) {
  const w = patient.weight;
  const [done, setDone] = useState([]);
  const [penalty, setPenalty] = useState(0);
  const [bumps, setBumps] = useState(0);
  const [log, setLog] = useState([{ t: 'info', x: 'Monitörde değişiklik fark ettin. Müdahale et.' }]);
  const [seconds, setSeconds] = useState(0);
  const [expert, setExpert] = useState(0);
  const [hint, setHint] = useState('');
  const [state, setState] = useState('running');
  const [form, setForm] = useState({ drug: '', dose: '', unit: 'mg' });
  const [filter, setFilter] = useState('');
  const finishedRef = useRef(false);
  const finishTimerRef = useRef(null);
  useEffect(() => { if (soundEnabled) sting(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (finishTimerRef.current) clearTimeout(finishTimerRef.current); }, []);

  const actionIds = useMemo(() => {
    const correct = event.steps.flatMap((s) => s.actions || []);
    const extra = ['volatil_azalt', 'derinlik_artir', 'sivi_hizli', 'o2_100', 'cerraha_haber', 'agri_kontrol', 'aspirasyon'].filter((a) => !correct.includes(a));
    return shuffle([...new Set([...correct, ...shuffle(extra).slice(0, 3), ...shuffle(WRONG).slice(0, 3)])]);
  }, [event]);

  const finish = (success, extraSeconds) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setState(success ? 'ok' : 'timeout');
    if (soundEnabled) (success ? chime : buzz)();
    finishTimerRef.current = setTimeout(() => onFinish({ id: event.id, title: event.title, phase: event.phase, success, penalty, expert: expert > 0, seconds: extraSeconds ?? seconds }), success ? 2200 : 2600);
  };

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (seconds >= TIMEOUT && state === 'running') finish(false, TIMEOUT); }, [seconds]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state === 'running' && done.length === event.steps.length) finish(true); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (t, x) => setLog((p) => [{ t, x }, ...p].slice(0, 7));
  const bad = (cost, msg) => { setPenalty((p) => Math.min(0.7, p + cost)); setBumps((b) => b + 1); say('bad', msg); };

  const doAction = (id) => {
    if (state !== 'running') return;
    if (soundEnabled) tickClick();
    const idx = event.steps.findIndex((s) => (s.actions || []).includes(id));
    if (idx >= 0) {
      if (done.includes(idx)) { say('info', `“${ACTIONS[id]}” zaten yapıldı.`); return; }
      setDone((p) => [...p, idx]); say('ok', `✓ ${ACTIONS[id]} — ${event.steps[idx].ok}`);
    } else {
      setPenalty((p) => Math.min(0.7, p + 0.05)); say('bad', `“${ACTIONS[id]}” bu olayda yardımcı olmaz (hafif puan kaybı).`);
    }
  };

  const applyDrug = () => {
    if (state !== 'running') return;
    if (soundEnabled) applyClick();
    const dose = parseLocalizedNumber(form.dose);
    if (!form.drug || !Number.isFinite(dose) || dose <= 0) { say('info', 'İlaç ve pozitif sayısal doz girmelisin.'); return; }
    const idx = event.steps.findIndex((s, i) => !done.includes(i) && (s.drugs || []).some((x) => x.n === form.drug));
    if (idx < 0) {
      if (event.steps.some((s, i) => done.includes(i) && (s.drugs || []).some((x) => x.n === form.drug))) { say('info', `${form.drug} için etki zaten sağlandı.`); return; }
      onApplyDrug?.(form.drug, dose, form.unit);
      if (event.bad.includes(form.drug)) bad(0.15, `${form.drug} bu olayda durumu kötüleştirir! Monitör geriledi.`);
      else { setPenalty((p) => Math.min(0.7, p + 0.05)); say('bad', `${form.drug} bu olayın tedavisinde yer almaz (hafif puan kaybı).`); }
      return;
    }
    const win = event.steps[idx].drugs.find((x) => x.n === form.drug);
    const v = convert(dose, form.unit, win.unit, w);
    if (v === null) { say('info', `Birim uygun değil. Bu ilaç için ${win.unit} cinsinden hesapla (kilo: ${w} kg).`); return; }
    onApplyDrug?.(form.drug, dose, form.unit);
    if (v < win.lo) { say('info', `${form.drug} dozu düşük kaldı (${v.toFixed(2)} ${win.unit}), etki yetersiz. Hedef ≈ ${win.lo}–${win.hi} ${win.unit}.`); return; }
    if (v > win.hi * 4) { setBumps((b) => b + 5); bad(0.4, `${form.drug} KRİTİK aşırı doz (${v.toFixed(1)} ${win.unit})! Hasta kötüleşti, hemodinami çöküyor.`); return; }
    if (v > win.hi * 2) { bad(0.25, `${form.drug} dozu tehlikeli derecede yüksek (${v.toFixed(2)} ${win.unit})! Hemodinami kötüleşti.`); return; }
    if (v > win.hi) setPenalty((p) => Math.min(0.7, p + 0.1));
    setDone((p) => [...p, idx]);
    say('ok', `✓ ${form.drug} ${v > win.hi ? '(doz yüksek, puan kırıldı) ' : ''}— ${event.steps[idx].ok}`);
    setForm({ drug: '', dose: '', unit: form.unit });
  };

  const askExpert = () => {
    if (state !== 'running') return;
    const next = event.steps.findIndex((_, i) => !done.includes(i));
    if (next < 0) return;
    setExpert((e) => e + 1);
    setHint(`Uzman: ${event.steps[next].hint}`);
  };

  const progress = done.length / event.steps.length;
  const resid = state === 'ok' ? 0 : (1 - progress) * (1 + 0.15 * bumps);
  const dv = event.dev;
  const stimulusResponse = ['tachycardia', 'hypertension', 'emergence_htn'].includes(event.id) ? Math.max(0.35, 1 - analgesia * 0.55) : 1;
  const shown = {
    hr: Math.max(25, baseVitals.hr * (1 + (dv.hr || 0) * resid * stimulusResponse)),
    systolic: Math.max(40, baseVitals.systolic * (1 + (dv.sys || 0) * resid * stimulusResponse)),
    diastolic: Math.max(20, baseVitals.diastolic * (1 + (dv.dia ?? dv.sys ?? 0) * resid * stimulusResponse)),
    spo2: Math.min(100, Math.max(50, baseVitals.spo2 + (dv.spo2 || 0) * resid)),
    etco2: Math.max(8, baseVitals.etco2 + (dv.etco2 || 0) * resid),
    temp: baseVitals.temp + (dv.temp || 0) * resid
  };

  const q = filter.trim().toLocaleLowerCase('tr-TR');
  const shownActions = actionIds.filter((a) => !q || ACTIONS[a].toLocaleLowerCase('tr-TR').includes(q));
  const drugList = drugOptions.filter((x) => x !== 'Diğer' && (!q || x.toLocaleLowerCase('tr-TR').includes(q) || x === form.drug));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0'), ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="ev-overlay" role="dialog" aria-modal="true">
      <div className={`ev-panel ${state}`}>
        <header className="ev-head">
          <div className="ev-title"><AlertTriangle size={20} className="ev-siren" /><div><small>VAKA SIRASINDA OLAY</small><h3>{event.title}</h3></div></div>
          <div className="ev-head-right">
            <span className="ev-timer"><Clock size={14} />{mm}:{ss}<i style={{ width: `${Math.min(100, (seconds / TIMEOUT) * 100)}%` }} /></span>
            <button type="button" className="ev-expert" onClick={askExpert} disabled={state !== 'running'}><Lightbulb size={14} />Uzman görüşü <b>−15%</b></button>
          </div>
        </header>

        <IdameMonitor vitals={shown} rr={rr} limits={limits} sensors={{ ecg: true, spo2: true, nibp: true }} lockSensors onOpenVentilatorSettings={onOpenVentilatorSettings} soundEnabled={soundEnabled} setSoundEnabled={() => {}} etco2Active={etco2Active} stepLabel="Olay" title={patient.title} forceAlarm={state === 'running' ? { label: event.title, priority: event.priority } : null} />

        <div className="ev-body">
          <section className="ev-card ev-story"><h4><Stethoscope size={15} />Ne oluyor?</h4><p>{event.story}</p><div className="ev-cues">{event.cues.map((c) => <span key={c}>{c}</span>)}</div>
            {hint && <p className="ev-hint"><Lightbulb size={14} />{hint}</p>}
            <ol className="ev-steps">{event.steps.map((s, i) => <li key={i} className={done.includes(i) ? 'is-done' : ''}>{done.includes(i) ? <CheckCircle2 size={15} /> : <span>{i + 1}</span>}{s.vague}</li>)}</ol>
          </section>

          <section className="ev-card">
            <h4><Search size={15} />Hızlı ara</h4>
            <input className="ev-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="İlaç veya işlem ara… (örn. efedrin, oksijen, TOF)" />
            <h4 style={{ marginTop: 10 }}><Syringe size={15} />İlaç uygula <small>({w} kg)</small></h4>
            <div className="ev-drug">
              <select className="ev-input" value={form.drug} onChange={(e) => setForm({ ...form, drug: e.target.value })}><option value="">İlaç seç…</option>{drugList.map((x) => <option key={x}>{x}</option>)}</select>
              <input className="ev-input" type="text" inputMode="decimal" value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} placeholder="Doz" />
              <select className="ev-input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>{['mg', 'mcg', 'mg/kg', 'mcg/kg', 'mL', 'mL/kg'].map((u) => <option key={u}>{u}</option>)}</select>
              <button type="button" className="ev-apply" onClick={applyDrug} disabled={state !== 'running'}>Uygula</button>
            </div>
            <h4 style={{ marginTop: 10 }}><Zap size={15} />Hızlı komutlar</h4>
            <div className="ev-actions">{shownActions.map((a) => <button type="button" key={a} onClick={() => doAction(a)} disabled={state !== 'running'}>{ACTIONS[a]}</button>)}{!shownActions.length && <em>Eşleşen komut yok.</em>}</div>
          </section>
        </div>

        <ul className="ev-log">{log.map((l, i) => <li key={i} className={l.t}>{l.x}</li>)}</ul>

        {state !== 'running' && (
          <div className={`ev-result ${state}`}>
            <div className="ev-result-box">
              {state === 'ok' ? <><CheckCircle2 size={44} /><h3>Başarılı!</h3><p>{event.title} yönetildi. Hasta stabil, vakaya devam.</p></> : <><AlertTriangle size={44} /><h3>Süre doldu</h3><p>Olay yeterince yönetilemedi; ekibin yardımıyla stabilize edildi.</p></>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
