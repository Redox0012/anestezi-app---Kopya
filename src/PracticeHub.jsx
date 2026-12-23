import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Brain, Calculator, Flame, Timer, Trophy, RotateCcw, CheckCircle2, XCircle, Sparkles, ArrowRight } from 'lucide-react';
import { recordResult } from './progress.js';
import { parseLocalizedNumber } from './utils/numberInput.js';

const short = (n) => n.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+%\d.*$/, '').trim();
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
const WEAK_KEY = 'anestezi-sinav-zayif';
const loadWeak = () => { try { return JSON.parse(localStorage.getItem(WEAK_KEY) || '{}'); } catch { return {}; } };
const saveWeak = (m) => { try { localStorage.setItem(WEAK_KEY, JSON.stringify(m)); } catch { /* yoksay */ } };

const BANK = [
  ['Malign hipertermi şüphesinde (EtCO₂ ve ısı hızla artıyor, kas rijiditesi) antidot hangisi?', ['Dantrolen', 'Sugammadeks', 'Nalokson', 'Flumazenil'], 0, 'Dantrolen sarkoplazmik retikulumdan kalsiyum salınımını baskılar: 2,5 mg/kg IV, tetikleyici ajanlar kesilir, %100 O₂.'],
  ['Opioide bağlı solunum depresyonunu geri çevirmek için hangisi kullanılır?', ['Nalokson', 'Flumazenil', 'Neostigmin', 'Atropin'], 0, 'Nalokson saf opioid antagonistidir; etkisi kısa sürelidir, tekrar doz gerekebilir.'],
  ['Midazolama bağlı derin sedasyonu geri çevirmek için hangisi?', ['Flumazenil', 'Nalokson', 'Sugammadeks', 'Dantrolen'], 0, 'Flumazenil benzodiyazepin antagonistidir; nöbet eşiğini düşürebilir.'],
  ['Rokuronyum bloğunu derin blokta hızlı geri çevirmek için en uygun ilaç?', ['Sugammadeks', 'Neostigmin', 'Atropin', 'Edrofonyum'], 0, 'Sugammadeks rokuronyumu enkapsüle eder; derin blokta bile etkilidir.'],
  ['Lokal anestezik sistemik toksisitesi (LAST) ve dolaşım çöküşünde özel tedavi?', ['%20 lipid emülsiyonu', 'Kalsiyum glukonat', 'Sodyum bikarbonat tek başına', 'Esmolol'], 0, 'LAST’ta %20 lipid: 1,5 mL/kg bolus, ardından infüzyon; adrenalin dozları azaltılır.'],
  ['Heparinin antagonizması için hangisi kullanılır?', ['Protamin', 'K vitamini', 'Traneksamik asit', 'Deksametazon'], 0, 'Protamin heparini nötralize eder; yavaş verilir, anafilaksi ve hipotansiyon riski vardır.'],
  ['Neostigmin neden atropin veya glikopirolatla birlikte verilir?', ['Bradikardi ve salgı artışını önlemek için', 'Etkisini uzatmak için', 'Bulantıyı azaltmak için', 'Bloğu derinleştirmek için'], 0, 'Neostigmin muskarinik etki yapar: bradikardi, salivasyon, bronkospazm.'],
  ['Anafilakside ilk ve en önemli ilaç hangisidir?', ['Adrenalin', 'Hidrokortizon', 'Feniramin', 'Salbutamol'], 0, 'Adrenalin hayat kurtarıcıdır; steroid ve antihistaminikler ikincil, geç etkilidir.'],
  ['Hangi durum süksinilkolin için kontrendikasyondur?', ['Yanık, kas distrofisi gibi hiperkalemi riski', 'Kısa süren ameliyat', 'Hızlı seri indüksiyon', 'Çocuk hasta'], 0, 'Reseptör upregülasyonu olan hastalarda süksinilkolin ciddi hiperkalemiye yol açabilir.'],
  ['Hemodinamik olarak kırılgan (kalp yetmezliği, hipovolemi) hastada indüksiyon için en uygun seçenek?', ['Etomidat', 'Yüksek doz propofol', 'Yüksek doz tiyopental', 'Yüksek doz midazolam'], 0, 'Etomidat hemodinamik olarak en sakin indüksiyon ajanlarından biridir.'],
  ['Vagal refleks nedenli bradikardi ve hipotansiyonda ilk adım?', ['Uyaranı kes + atropin', 'Esmolol', 'Nitrogliserin', 'Magnezyum'], 0, 'Önce tetikleyiciyi kes (traksiyon/insüflasyon), sonra atropin veya glikopirolat.'],
  ['Laringospazmda ilk adım nedir?', ['%100 O₂, çene itme ve CPAP', 'Hemen ekstübasyon', 'Hızla opioid vermek', 'Sıvı yükü'], 0, 'Önce oksijen ve pozitif basınç; geçmezse küçük doz propofol veya süksinilkolin.'],
  ['PONV profilaksisinde sık kullanılan ikili hangisidir?', ['Ondansetron + deksametazon', 'Neostigmin + atropin', 'Fentanil + midazolam', 'Heparin + protamin'], 0, 'Farklı reseptörlere etki eden ajanların kombinasyonu daha etkilidir.'],
  ['Hiperkalemide EKG değişikliği varsa ilk yapılacak?', ['Kalsiyum (membran stabilizasyonu)', 'Furosemid', 'Heparin', 'Esmolol'], 0, 'Kalsiyum potasyumu düşürmez ama kalp zarını korur; ardından insülin+dekstroz, salbutamol.'],
  ['Torsades de pointes tedavisinde hangisi kullanılır?', ['Magnezyum sülfat', 'Amiodaron', 'Adenozin', 'Esmolol'], 0, 'Magnezyum 2 g IV; QT uzatan ilaçlar kesilir.'],
  ['Bupivakainin en korkulan sistemik toksik etkisi?', ['Kardiyotoksisite (aritmi, kolaps)', 'Hipoglisemi', 'Hiperkalemi', 'Böbrek yetmezliği'], 0, 'Bupivakain sodyum kanallarına sıkı bağlanır; kardiyak toksisite direnç gösterebilir.'],
  ['Sugammadeks hangi bloğu geri çevirir?', ['Rokuronyum ve vekuronyum', 'Süksinilkolin', 'Sisatrakuryum', 'Atrakuryum'], 0, 'Sugammadeks aminosteroid kas gevşeticilere etkilidir; benzilizokinolinlere ve süksinilkoline etkisizdir.'],
  ['Ketorolak hangi durumda kaçınılmalıdır?', ['Böbrek yetmezliği ve kanama riski', 'Hafif ağrı', 'Postop dönem', 'Genç hasta'], 0, 'NSAİİ’ler renal perfüzyonu azaltır, trombosit fonksiyonunu bozar.'],
  ['Nitröz oksit hangi durumda kullanılmamalıdır?', ['Pnömotoraks ve ileus gibi kapalı gaz boşlukları', 'Kısa vakalar', 'Hafif analjezi gerekirse', 'Genç hasta'], 0, 'N₂O kapalı gaz boşluklarına difüzyonla hacmi artırır.'],
  ['VF/nbVT’de dirençli arrest için amiodaron başlangıç dozu?', ['300 mg IV bolus', '50 mg IV', '1 mg IV', '10 mg IV'], 0, 'İlk doz 300 mg, ardından 150 mg.'],
  ['Stabil dar kompleksli düzenli SVT’de ilk ilaç?', ['Adenozin 6 mg hızlı bolus', 'Amiodaron 300 mg', 'Atropin', 'Furosemid'], 0, 'Adenozinin yarı ömrü saniyelerdir; hızlı bolus ve SF yıkama gerekir.'],
  ['Uyanma sırasında zayıf solunum, baş kaldıramama ve TOF oranı <0,9. En olası neden?', ['Rezidüel nöromüsküler blok', 'Hipertermi', 'Alerji', 'Hipoglisemi'], 0, 'TOF izlemi ile doğrulanır; sugammadeks veya neostigmin+atropin ile geri çevrilir.'],
  ['Hipoglisemide erişkinde acil tedavi?', ['%50 dekstroz 25 g IV', 'İnsülin', 'Furosemid', 'Magnezyum'], 0, 'Bilinç değişikliği ve ter, taşikardi gibi bulgularla birlikte hızlı glikoz verilir.'],
  ['Propofol enjeksiyon ağrısını azaltmak için hangisi sık kullanılır?', ['Lidokain', 'Atropin', 'Esmolol', 'Heparin'], 0, 'Lidokain propofolle karıştırılır ya da hemen önce verilir.'],
  ['Ketamin için doğru olan hangisidir?', ['Taşikardi ve hipertansiyon yapabilir, bronkodilatördür', 'Kesin hipotansiyon yapar', 'Solunumu tamamen durdurur', 'Analjezik etkisi yoktur'], 0, 'Sempatik uyarı yapar; salgıyı artırır, düşük dozda analjeziktir.'],
  ['Preeklampsi nöbeti (eklampsi) profilaksisi ve tedavisinde hangisi?', ['Magnezyum sülfat', 'Diazepam tek başına', 'Esmolol', 'Furosemid'], 0, 'MgSO₄ yükleme 4–6 g; toksisitede refleks kaybı, kalsiyum antidotur.'],
  ['Metilergonovin (Methergin) hangi durumda kontrendikedir?', ['Hipertansiyon / preeklampsi', 'Kanama', 'Sezaryen', 'Anemi'], 0, 'Metilergonovin vazokonstriksiyon yaparak hipertansiyonu artırır.'],
  ['Bebeklerde atropinin minimum önerilen dozu (bradikardi, paradoksal yanıtı önlemek için)?', ['0,1 mg', '0,01 mg', '1 mg', '2 mg'], 0, 'Çok düşük dozlarda paradoksal bradikardi görülebilir.']
];
const BANK_KEY = 'anestezi-sinav-banka';
const bankSeen = () => { try { return JSON.parse(localStorage.getItem(BANK_KEY) || '[]'); } catch { return []; } };
const bankRemember = (i) => { try { localStorage.setItem(BANK_KEY, JSON.stringify([...bankSeen().filter((x) => x !== i), i].slice(-18))); } catch { /* yoksay */ } };

/* ---------------- İlaç sınavı ---------------- */
function buildQuiz(drugs, doseInfo, count = 10) {
  const weak = loadWeak();
  const pool = drugs.filter((d) => d.indications && d.id);
  const pickDrug = () => {
    const weights = pool.map((d) => 1 + 3 * (weak[d.id] || 0));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i += 1) { r -= weights[i]; if (r <= 0) return pool[i]; }
    return pool[0];
  };
  const out = []; const used = new Set(); const bankUsed = new Set(); let guard = 0;
  while (out.length < count && guard < 300) {
    guard += 1;
    if (Math.random() < 0.34) {
      const seen = bankSeen();
      const cand = BANK.map((_, i) => i).filter((i) => !bankUsed.has(i) && !seen.includes(i));
      const pickI = cand.length ? rnd(cand) : rnd(BANK.map((_, i) => i).filter((i) => !bankUsed.has(i)));
      if (pickI !== undefined) {
        const [prompt, opts, ai, explain] = BANK[pickI]; bankUsed.add(pickI); bankRemember(pickI);
        out.push({ drug: null, prompt, options: shuffle(opts), answer: opts[ai], kind: 'Vaka / Bilgi', explain });
        continue;
      }
    }
    const d = pickDrug(); if (used.has(d.id)) continue;
    const nm = short(d.name); const low = nm.toLocaleLowerCase('tr-TR').split(' ')[0];
    const types = ['indication', 'category', 'reverse', 'tf', 'tf'];
    if (d.notes && !d.notes.toLocaleLowerCase('tr-TR').includes(low)) types.push('note');
    if (doseInfo[d.id] && !doseInfo[d.id].toLocaleLowerCase('tr-TR').includes(low)) types.push('dose', 'dose');
    const type = rnd(types);
    const sameCat = shuffle(pool.filter((x) => x.id !== d.id && x.category === d.category));
    const others = shuffle(pool.filter((x) => x.id !== d.id && x.category !== d.category));
    let q;
    if (type === 'reverse') {
      const wrongInd = [...sameCat, ...others].slice(0, 6).map((x) => x.indications).filter((x) => x !== d.indications).slice(0, 3);
      q = { drug: d, prompt: `${nm} esas olarak hangi amaçla kullanılır?`, options: shuffle([d.indications, ...wrongInd]), answer: d.indications, kind: 'Kullanım amacı' };
    } else if (type === 'tf') {
      const truth = Math.random() < 0.5; const other = rnd(others.length ? others : sameCat);
      q = { drug: d, prompt: `Doğru mu yanlış mı?\n“${nm}: ${truth ? d.indications : other.indications}”`, options: ['Doğru', 'Yanlış'], answer: truth ? 'Doğru' : 'Yanlış', kind: 'Doğru / Yanlış', explain: `${nm} için gerçek kullanım: ${d.indications}` };
    } else if (type === 'category') {
      const cats = shuffle([...new Set(pool.map((x) => x.category))].filter((c) => c !== d.category)).slice(0, 3);
      q = { drug: d, prompt: `${nm} hangi gruba girer?`, options: shuffle([d.category, ...cats]), answer: d.category, kind: 'Grup' };
    } else {
      const wrong = [...sameCat, ...others].slice(0, 3).map((x) => short(x.name));
      const text = type === 'indication' ? `Şu durum için hangi ilaç kullanılır?\n“${d.indications}”` : type === 'note' ? `Bu özellik hangi ilacı tarif ediyor?\n“${d.notes}”` : `Bu doz bilgisi hangi ilaca ait?\n“${doseInfo[d.id]}”`;
      q = { drug: d, prompt: text, options: shuffle([nm, ...wrong]), answer: nm, kind: type === 'indication' ? 'Endikasyon' : type === 'note' ? 'Uyarı' : 'Doz' };
    }
    used.add(d.id); out.push(q);
  }
  return out;
}

function Quiz({ drugs, doseInfo }) {
  const [reflex, setReflex] = useState(true);
  const [qs, setQs] = useState(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [wrong, setWrong] = useState([]);
  const [left, setLeft] = useState(20);
  const startRef = useRef(0);
  const TIME = 20;

  const start = (list) => { setQs(list || buildQuiz(drugs, doseInfo)); setI(0); setPicked(null); setScore(0); setStreak(0); setBest(0); setWrong([]); setLeft(TIME); startRef.current = Date.now(); };
  const q = qs?.[i];
  const finished = qs && i >= qs.length;

  useEffect(() => {
    if (!q || picked !== null || !reflex) return undefined;
    setLeft(TIME); // eslint-disable-line react-hooks/set-state-in-effect
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [i, qs, picked, reflex]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (opt) => {
    if (picked !== null) return;
    setPicked(opt);
    const ok = opt === q.answer;
    const weak = loadWeak();
    if (ok) { setScore((s) => s + 1); setStreak((s) => { const n = s + 1; setBest((b) => Math.max(b, n)); return n; }); if (q.drug && weak[q.drug.id]) weak[q.drug.id] = Math.max(0, weak[q.drug.id] - 1); }
    else { setStreak(0); setWrong((w) => [...w, q]); if (q.drug) weak[q.drug.id] = (weak[q.drug.id] || 0) + 1; }
    saveWeak(weak);
  };

  useEffect(() => { if (reflex && q && picked === null && left <= 0) answer('__timeout__'); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const next = () => { setPicked(null); setI((x) => x + 1); };

  useEffect(() => {
    if (finished) recordResult({ mode: 'sinav', caseId: 'quiz', title: 'İlaç sınavı', score: (score / qs.length) * 100, seconds: Math.round((Date.now() - startRef.current) / 1000), missed: wrong.map((w) => (w.drug ? short(w.drug.name) : w.prompt.slice(0, 40))).slice(0, 5) });
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!qs) {
    const weakN = Object.values(loadWeak()).filter((v) => v > 0).length;
    return (
      <div className="pr-start pr-fade">
        <div className="pr-hero-ic"><Brain size={34} /></div>
        <h3>İlaç sınavı</h3>
        <p>10 soru: endikasyon, kullanım amacı, doğru/yanlış, uyarı, doz, ilaç grubu ve antidot/vaka soruları karışık gelir. Yanlış yaptığın ilaçlar bir sonraki turda daha sık gelir (aralıklı tekrar).</p>
        <label className="pr-toggle"><input type="checkbox" checked={reflex} onChange={(e) => setReflex(e.target.checked)} /><span><Timer size={14} /> Refleks modu: soru başına {TIME} sn</span></label>
        {weakN > 0 && <div className="pr-chip"><Sparkles size={13} /> {weakN} ilaç zayıf listende, öncelikli gelecek</div>}
        <button type="button" className="pr-primary" onClick={() => start()}>Sınavı başlat <ArrowRight size={16} /></button>
      </div>
    );
  }
  if (finished) {
    const pct = Math.round((score / qs.length) * 100);
    return (
      <div className="pr-start pr-fade">
        <div className="pr-hero-ic gold"><Trophy size={34} /></div>
        <h3>%{pct} · {score}/{qs.length} doğru</h3>
        <p>{pct >= 80 ? 'Refleksler yerinde, harika!' : pct >= 50 ? 'İyi gidiyorsun, yanlışları tekrar edelim.' : 'Sorun değil, tekrar ettikçe oturur.'} En uzun doğru serin: {best}</p>
        {wrong.length > 0 && <ul className="pr-wrong">{wrong.map((w, k) => <li key={k}><XCircle size={14} /><div><b>{w.drug ? short(w.drug.name) : w.prompt.split('\n')[0]}</b><span>{w.explain || w.drug.indications}</span>{w.drug && doseInfo[w.drug.id] && <em>{doseInfo[w.drug.id]}</em>}</div></li>)}</ul>}
        <div className="pr-row">
          <button type="button" className="pr-primary" onClick={() => start()}><RotateCcw size={15} /> Yeni tur</button>
          {wrong.length > 0 && <button type="button" className="pr-ghost" onClick={() => start(shuffle(wrong).map((w) => ({ ...w, options: shuffle(w.options) })))}>Yanlışları tekrar çöz</button>}
        </div>
      </div>
    );
  }
  return (
    <div className="pr-q pr-fade" key={i}>
      <div className="pr-qhead">
        <span className="pr-tag">{q.kind}</span><span className="pr-count">{i + 1}/{qs.length}</span>
        <span className="pr-streak"><Flame size={14} /> {streak}</span>
        {reflex && <span className={`pr-time ${left <= 5 ? 'low' : ''}`}><Timer size={13} />{Math.max(0, left)}</span>}
      </div>
      {reflex && <div className="pr-bar"><i style={{ width: `${(Math.max(0, left) / TIME) * 100}%` }} /></div>}
      <p className="pr-prompt">{q.prompt}</p>
      <div className="pr-opts">
        {q.options.map((o) => {
          const cls = picked === null ? '' : o === q.answer ? 'right' : o === picked ? 'wrong' : 'dim';
          return <button type="button" key={o} className={`pr-opt ${cls}`} onClick={() => answer(o)} disabled={picked !== null}>{o}{cls === 'right' && <CheckCircle2 size={16} />}{cls === 'wrong' && <XCircle size={16} />}</button>;
        })}
      </div>
      {picked !== null && (
        <div className={`pr-explain ${picked === q.answer ? 'ok' : 'bad'}`}>
          <b>{picked === q.answer ? 'Doğru!' : picked === '__timeout__' ? 'Süre doldu.' : 'Yanlış.'}</b> {q.drug ? `${short(q.drug.name)} · ${q.drug.category}` : `Doğru cevap: ${q.answer}`}
          {q.explain && <span>{q.explain}</span>}{q.drug && !q.explain && <span>{q.drug.indications}</span>}{q.drug && doseInfo[q.drug.id] && <em>{doseInfo[q.drug.id]}</em>}
          <button type="button" className="pr-primary sm" onClick={next}>{i + 1 === qs.length ? 'Sonucu gör' : 'Sonraki'} <ArrowRight size={14} /></button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Hesap pratiği ---------------- */
const KG = [6.8, 12, 18, 27, 45, 54, 62, 70, 76, 82, 95];
const DOSE_DRUGS = [
  ['Propofol %1', 2, 10, 'mg'], ['Etomidat', 0.3, 2, 'mg'], ['Ketamin', 1.5, 50, 'mg'], ['Rokuronyum', 0.6, 10, 'mg'], ['Süksinilkolin', 1, 20, 'mg'],
  ['Sugammadeks', 2, 100, 'mg'], ['Midazolam', 0.05, 5, 'mg'], ['Neostigmin', 0.04, 0.5, 'mg'], ['Ondansetron', 0.1, 2, 'mg'], ['Efedrin (seyreltilmiş)', 0.1, 5, 'mg']
];
const INFUSIONS = [
  ['Noradrenalin (4 mg / 50 mL = 80 mcg/mL)', 'mcg/kg/dk', [0.05, 0.1, 0.2, 0.3], 80], ['Propofol TIVA (10 mg/mL)', 'mcg/kg/dk', [75, 100, 150, 200], 10000],
  ['Remifentanil (2 mg / 40 mL = 50 mcg/mL)', 'mcg/kg/dk', [0.05, 0.1, 0.15, 0.25], 50], ['Deksmedetomidin (200 mcg / 50 mL = 4 mcg/mL)', 'mcg/kg/sa', [0.3, 0.5, 0.7], 4]
];
const LAS = [['Bupivakain %0,25 (2,5 mg/mL)', 2, 2.5], ['Lidokain %1 (10 mg/mL)', 4.5, 10], ['Ropivakain %0,2 (2 mg/mL)', 3, 2]];
const r2 = (n) => Math.round(n * 100) / 100;

function genProblem(level) {
  const kg = rnd(KG);
  if (level === 'kolay') {
    const t = rnd(['mg', 'conv']);
    if (t === 'conv') { const p = rnd([0.25, 0.5, 1, 2]); return { text: `%${String(p).replace('.', ',')} lokal anestezik çözeltisi kaç mg/mL’dir?`, unit: 'mg/mL', ans: p * 10, sol: `%1 = 10 mg/mL → ${p} × 10 = ${p * 10} mg/mL` }; }
    const [n, mk, , u] = rnd(DOSE_DRUGS);
    return { text: `${kg} kg hastaya ${n} ${mk} mg/kg uygulanacak. Kaç ${u}?`, unit: u, ans: r2(kg * mk), sol: `${kg} kg × ${mk} mg/kg = ${r2(kg * mk)} mg` };
  }
  if (level === 'orta') {
    const t = rnd(['ml', 'ml', 'fent', 'fluid', 'dil']);
    if (t === 'fent') { const mcg = rnd([1, 2, 3]); return { text: `${kg} kg hastaya fentanil ${mcg} mcg/kg (ampul 50 mcg/mL). Kaç mL çekersin?`, unit: 'mL', ans: r2((kg * mcg) / 50), sol: `${kg} × ${mcg} = ${kg * mcg} mcg → ÷ 50 mcg/mL = ${r2((kg * mcg) / 50)} mL` }; }
    if (t === 'fluid') { const m = kg <= 10 ? 4 * kg : kg <= 20 ? 40 + 2 * (kg - 10) : 60 + (kg - 20); return { text: `${kg} kg hastanın 4-2-1 kuralına göre saatlik bakım sıvısı kaç mL/sa?`, unit: 'mL/sa', ans: r2(m), sol: kg <= 10 ? `${kg} × 4 = ${r2(m)}` : kg <= 20 ? `10×4 + ${r2(kg - 10)}×2 = ${r2(m)}` : `10×4 + 10×2 + ${r2(kg - 20)}×1 = ${r2(m)}` }; }
    if (t === 'dil') return { text: 'Efedrin 50 mg/1 mL ampulden 1 mL çekip toplam 10 mL’ye SF ile tamamlıyorsun. Çözelti kaç mg/mL olur?', unit: 'mg/mL', ans: 5, sol: '50 mg / 10 mL = 5 mg/mL' };
    const [n, mk, c, u] = rnd(DOSE_DRUGS);
    return { text: `${kg} kg hastaya ${n} ${mk} mg/kg uygulanacak (${c} mg/mL). Kaç mL çekersin?`, unit: 'mL', ans: r2((kg * mk) / c), sol: `${kg} × ${mk} = ${r2(kg * mk)} ${u} → ÷ ${c} mg/mL = ${r2((kg * mk) / c)} mL` };
  }
  const t = rnd(['inf', 'inf', 'la']);
  if (t === 'la') { const [n, mk, c] = rnd(LAS); return { text: `${kg} kg hastada ${n}. Maksimum doz ${mk} mg/kg ise en fazla kaç mL kullanabilirsin?`, unit: 'mL', ans: r2((kg * mk) / c), sol: `${kg} × ${mk} = ${r2(kg * mk)} mg → ÷ ${c} mg/mL = ${r2((kg * mk) / c)} mL` }; }
  const [n, u, doses, conc] = rnd(INFUSIONS); const dose = rnd(doses);
  const perMin = u.endsWith('dk');
  const rate = perMin ? (dose * kg * 60) / conc : (dose * kg) / conc;
  return { text: `${kg} kg hasta için ${n} ${dose} ${u} hızında. Pompa hızı kaç mL/sa olmalı?`, unit: 'mL/sa', ans: r2(rate), sol: perMin ? `${dose} × ${kg} kg × 60 dk = ${r2(dose * kg * 60)} mcg/sa → ÷ ${conc} mcg/mL = ${r2(rate)} mL/sa` : `${dose} × ${kg} kg = ${r2(dose * kg)} mcg/sa → ÷ ${conc} mcg/mL = ${r2(rate)} mL/sa` };
}

function Calc() {
  const [level, setLevel] = useState('kolay');
  const [p, setP] = useState(null);
  const [val, setVal] = useState('');
  const [res, setRes] = useState(null);
  const [n, setN] = useState(0);
  const [ok, setOk] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const inputRef = useRef(null);
  const startRef = useRef(0);
  const SET = 10;
  const [done, setDone] = useState(false);
  const recorded = useRef(false);

  const fresh = (lv = level) => { setP(genProblem(lv)); setVal(''); setRes(null); setTimeout(() => inputRef.current?.focus(), 50); };
  /* eslint-disable react-hooks/set-state-in-effect -- seviye değişince oturum sıfırlanır */
  useEffect(() => { fresh(level); setN(0); setOk(0); setStreak(0); setDone(false); recorded.current = false; startRef.current = Date.now(); }, [level]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  const check = () => {
    if (!p || res || val === '') return;
    const v = parseLocalizedNumber(val);
    if (!Number.isFinite(v)) return;
    const good = Math.abs(v - p.ans) <= Math.max(Math.abs(p.ans) * 0.03, 0.05);
    setRes(good ? 'ok' : 'bad'); setN((x) => x + 1);
    if (good) { setOk((x) => x + 1); setStreak((s) => { const m = s + 1; setBest((b) => Math.max(b, m)); return m; }); } else setStreak(0);
  };
  const nextQ = () => { if (n >= SET) { setDone(true); return; } fresh(); };
  useEffect(() => {
    if (done && !recorded.current) { recorded.current = true; recordResult({ mode: 'hesap', caseId: `calc-${level}`, title: `Hesap pratiği (${level})`, score: (ok / SET) * 100, seconds: Math.round((Date.now() - startRef.current) / 1000), missed: [] }); }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pr-calc pr-fade">
      <div className="pr-levels">{['kolay', 'orta', 'zor'].map((l) => <button type="button" key={l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>{l === 'kolay' ? '1 · Doz (mg)' : l === 'orta' ? '2 · mL ve sıvı' : '3 · İnfüzyon ve LA'}</button>)}</div>
      {done ? (
        <div className="pr-start"><div className="pr-hero-ic gold"><Trophy size={30} /></div><h3>{ok}/{SET} doğru</h3><p>En uzun serin: {best}. {ok >= 8 ? 'Hesaplarda çok iyisin!' : 'Seviyeyi tekrar çözmek hesap refleksini güçlendirir.'}</p><button type="button" className="pr-primary" onClick={() => { setLevel(level); setN(0); setOk(0); setStreak(0); setDone(false); recorded.current = false; startRef.current = Date.now(); fresh(); }}><RotateCcw size={15} /> Yeni set</button></div>
      ) : p && (
        <>
          <div className="pr-qhead"><span className="pr-tag">Hesap</span><span className="pr-count">{Math.min(n + (res ? 0 : 1), SET)}/{SET}</span><span className="pr-streak"><Flame size={14} /> {streak}</span></div>
          <p className="pr-prompt big" key={p.text}>{p.text}</p>
          <div className="pr-answer">
            <input ref={inputRef} type="text" inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') (res ? nextQ() : check()); }} disabled={!!res} placeholder="Cevabın" />
            <span className="pr-unit">{p.unit}</span>
            {!res ? <button type="button" className="pr-primary" onClick={check} disabled={val === ''}>Kontrol et</button> : <button type="button" className="pr-primary" onClick={nextQ}>{n >= SET ? 'Bitir' : 'Sonraki'} <ArrowRight size={14} /></button>}
          </div>
          {res && <div className={`pr-explain ${res}`}><b>{res === 'ok' ? 'Doğru!' : `Doğru cevap: ${p.ans} ${p.unit}`}</b><span>{p.sol}</span></div>}
        </>
      )}
      <details className="pr-formulas"><summary><Calculator size={14} /> Formül kartı</summary>
        <ul><li><b>mg:</b> kilo × mg/kg</li><li><b>mL:</b> doz (mg) ÷ konsantrasyon (mg/mL)</li><li><b>%1</b> = 10 mg/mL</li><li><b>İnfüzyon (mL/sa):</b> doz (mcg/kg/dk) × kg × 60 ÷ konsantrasyon (mcg/mL)</li><li><b>Bakım sıvısı (4-2-1):</b> ilk 10 kg ×4, sonraki 10 kg ×2, kalan ×1 (mL/sa)</li><li><b>LA maksimum:</b> kilo × mg/kg ÷ mg/mL</li></ul></details>
    </div>
  );
}

export default function PracticeHub({ drugs, doseInfo, onClose }) {
  const [tab, setTab] = useState('quiz');
  const items = useMemo(() => drugs, [drugs]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return createPortal(
    <div className="pr-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pr-panel">
        <header className="pr-header">
          <div><small>REFLEKS ANTRENMANI</small><h2>İlaç Sınavı &amp; Hesap Pratiği</h2></div>
          <button type="button" className="pr-x" onClick={onClose} aria-label="Kapat"><X size={18} /></button>
        </header>
        <nav className="pr-tabs">
          <button type="button" className={tab === 'quiz' ? 'on' : ''} onClick={() => setTab('quiz')}><Brain size={15} /> İlaç sınavı</button>
          <button type="button" className={tab === 'calc' ? 'on' : ''} onClick={() => setTab('calc')}><Calculator size={15} /> Hesap pratiği</button>
        </nav>
        <div className="pr-content">{tab === 'quiz' ? <Quiz drugs={items} doseInfo={doseInfo} /> : <Calc />}</div>
      </div>
    </div>,
    document.body
  );
}
