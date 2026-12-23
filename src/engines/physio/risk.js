// Hasta-ilaç uygunluğu: alerjiler, kontrendikasyonlar ve bunların tetikleyeceği reaksiyonlar.
// Her kural "eğitimsel gerekçe" (teach) taşır; yumurta-propofol gibi tartışmalı konularda kanıt düzeyi açıkça belirtilir.
import { resolveDrug } from './drugs.js';

const T = (re, text) => re.test(text || '');

export function parseTags(raw = {}) {
  const text = `${raw.allergy || ''} ${raw.history || ''} ${raw.medications || ''} ${raw.comorbidities || ''} ${raw.family || ''}`;
  const allergyOnly = `${raw.allergy || ''} ${raw.allergies || ''}`;
  const noAllergy = /bilinen (ilaç )?alerji(si)? yok/i.test(allergyOnly) && !/(şüphe|öykü|reaksiyon|yumurta|soya|fıstık|penisilin|lateks)/i.test(allergyOnly.replace(/bilinen (ilaç )?alerji(si)? yok/i, ''));
  const A = noAllergy ? '' : allergyOnly;
  const nmbAgent = (A.match(/(rokuronyum|rocuronium|vekuronyum|vecuronium|atrakuryum|atracurium|sisatrakuryum|cisatracurium|s[üu]ksinilkolin|succinylcholine)/i) || [])[1];
  return {
    egg: T(/yumurta/i, A), soy: T(/soya/i, A), peanut: T(/fıstık|fistik/i, A),
    nmbAllergy: nmbAgent ? nmbAgent.toLowerCase() : (T(/kas gevşetici.{0,30}(alerji|anafilaksi|reaksiyon)/i, A) ? 'any' : null),
    nsaid: T(/nsaii|aspirin|ibuprofen|diklofenak|ketorolak|deksketoprofen/i, text) && T(/astım|alerji|reaksiyon|bronkospazm/i, text),
    latex: T(/lateks/i, A), penicillin: T(/penisilin|sefalosporin/i, A), opioid: T(/(morfin|opioid|kodein).{0,30}(alerji|döküntü|reaksiyon)/i, A),
    fish: T(/balık/i, A), chlorhexidine: T(/klorheksidin/i, A), porphyria: T(/porfiri/i, text),
    mhFamily: T(/malign hipertermi|malin hipertermi|(aile|amca|kardeş|baba|dayı|teyze).{0,60}(hipertermi|yüksek ateş)/i, text),
    pseudoChE: T(/kolinesteraz eksikliği|psödokolinesteraz|pseudokolinesteraz|bütirilkolinesteraz|(uzamış|uzun süre|saatlerce).{0,25}(apne|uyanamama)/i, text),
    hyperKRisk: T(/hiperkalem|yanık|nöromüsküler hastalık|miyopati|distrofi|spinal kord|yatalak|immobil/i, text),
    anticoag: T(/antikoagülan|varfarin|warfarin|rivaroksaban|apiksaban|dabigatran|klopidogrel|enoksaparin/i, text) && !T(/kesil(di|miş)|hold|bırak/i, text),
    asthma: T(/astım/i, text), copd: T(/koah|copd/i, text), cad: T(/koroner|kah\b|miyokard|anjina/i, text),
    pheo: T(/feokromositoma/i, text), maoi: T(/mao[iı]|moklobemid|selejilin/i, text), ckd: T(/böbrek (hastalığı|yetmezliği|yetersizliği)|kronik böbrek|diyaliz/i, text),
    sepsis: T(/sepsis|septik/i, text), aorticStenosis: T(/aort stenozu/i, text), glaucoma: T(/glokom/i, text),
  };
}

const rx = (level, code, text, extra = {}) => ({ level, code, text, ...extra });

/** @returns Array<{level:'contra'|'caution', code, text, reaction?: {kind, severity, delaySec}, teach?}> */
export function assessDrug(tags = {}, drugName = '', ctx = {}) {
  const key = resolveDrug(drugName);
  if (!key) return [];
  const out = [];
  const age = ctx.age ?? 35;
  if (key === 'propofol' && (tags.egg || tags.soy || tags.peanut)) {
    const which = tags.peanut || tags.soy ? 'soya/yer fıstığı' : 'yumurta';
    out.push(rx('contra', 'propofol-allergy', `Propofol emülsiyonu yumurta lesitini ve soya yağı içerir; hastada ${which} alerjisi öyküsü var.`, {
      reaction: { kind: 'anaphylaxis', severity: tags.peanut || tags.soy ? 0.92 : 0.8, delaySec: 25 },
      teach: tags.egg && !tags.soy && !tags.peanut
        ? 'Ürün prospektüsü yumurta/soya/yer fıstığı aşırı duyarlılığında propofolü kontrendike sayar; bu simülasyon etiketi esas alır. Güncel kılavuzlar ise yumurta akı alerjisini (alerjen yumurta akı proteinleridir; propofolde sarı lesitini vardır) tek başına mutlak kontrendikasyon saymaz. Gerçek hayatta risk-yarar değerlendirmesi yapılır; emin değilsen etomidat, ketamin veya tiyopental gibi alternatifler tercih edilir.'
        : 'Soya ve yer fıstığı alerjisinde propofol kullanımı ürün bilgisinde kontrendikedir. Etomidat veya ketamin gibi alternatifleri düşün.',
    }));
  }
  if (['rocuronium', 'vecuronium', 'atracurium', 'cisatracurium', 'succinylcholine'].includes(key) && tags.nmbAllergy) {
    const same = tags.nmbAllergy === 'any' || tags.nmbAllergy.startsWith(drugName.toLowerCase().slice(0, 5)) || (key === 'rocuronium' && /rokuron/.test(tags.nmbAllergy)) || (key === 'succinylcholine' && /süksin/.test(tags.nmbAllergy)) || (key === 'vecuronium' && /vekuron/.test(tags.nmbAllergy)) || (key === 'atracurium' && /atrak/.test(tags.nmbAllergy)) || (key === 'cisatracurium' && /sisatrak/.test(tags.nmbAllergy));
    out.push(rx('contra', 'nmb-allergy', same ? 'Hastada bu kas gevşetici ile belgelenmiş alerji/anafilaksi öyküsü var.' : 'Hastada başka bir kas gevşetici için anafilaksi öyküsü var; çapraz reaksiyon riski yüksek.', {
      reaction: { kind: 'anaphylaxis', severity: same ? 0.95 : 0.6, delaySec: 20 },
      teach: 'Perioperatif anafilaksinin en sık nedenleri kas gevşeticilerdir. Önceki reaksiyonda sorumlu ajan belli değilse aminosteroidler (rokuronyum, vekuronyum) arasında çapraz reaksiyon olabilir.',
    }));
  }
  if (key === 'succinylcholine') {
    if (tags.mhFamily) out.push(rx('contra', 'sux-mh', 'Ailede malign hipertermi öyküsü: süksinilkolin tetikleyicidir.', { reaction: { kind: 'mh', severity: 0.95, delaySec: 90 }, teach: 'MH süsceptibilitesinde süksinilkolin ve tüm uçucu ajanlardan kaçınılır; TIVA ve MH’ye hazır istasyon kullanılır.' }));
    if (tags.hyperKRisk) out.push(rx('contra', 'sux-hyperk', 'Yanık, immobilizasyon, nöromüsküler hastalık veya hiperkalemi riski: süksinilkolin potasyumu tehlikeli biçimde yükseltebilir.', { reaction: { kind: 'hyperK', severity: 0.85, delaySec: 45 }, teach: 'Denervasyon/yanık/immobilizasyonda ekstrajunksiyonel asetilkolin reseptörleri artar; süksinilkolin ani hiperkalemi ve ritim bozukluğu yapabilir. Rokuronyum + sugammadeks tercih edilir.' }));
    if (tags.pseudoChE) out.push(rx('caution', 'sux-pchE', 'Psödokolinesteraz eksikliği öyküsü: blok saatlerce sürebilir.', { teach: 'Plazma kolinesterazı eksik hastada süksinilkolin metabolize edilemez; hasta sedasyonda ve ventile tutulmalı, kolinesteraz aktivitesi tamamlanana kadar beklenir.' }));
    if (age < 8) out.push(rx('caution', 'sux-child', 'Çocuklarda tanı konmamış miyopati riski nedeniyle rutin süksinilkolin önerilmez (acil laringospazm/aspirasyon hariç).'));
  }
  if (['sevoflurane', 'desflurane', 'isoflurane'].includes(key) && tags.mhFamily) {
    out.push(rx('contra', 'vol-mh', 'Ailede malign hipertermi öyküsü: uçucu ajanlar tetikleyicidir.', { reaction: { kind: 'mh', severity: 0.9, delaySec: 240 }, teach: 'MH şüphesinde propofol/remifentanil ile TIVA planlanır; makine uçucu-ajan temizliği yapılır. Belirti: açıklanamayan EtCO₂ artışı, taşikardi, kas sertliği, ateş.' }));
  }
  if (key === 'desflurane' && (tags.asthma || tags.copd)) out.push(rx('caution', 'des-airway', 'Desfluran havayolunu irrite eder; astım/KOAH’ta öksürük ve bronkospazm riski.'));
  if (['morphine', 'pethidine'].includes(key)) {
    if (tags.opioid) out.push(rx('caution', 'opioid-allergy', 'Opioid reaksiyon öyküsü: çoğu zaman histamin salınımı (pseudoalerji) olsa da dikkat gerekir.', { reaction: { kind: 'histamine', severity: 0.45, delaySec: 40 } }));
    if (tags.asthma) out.push(rx('caution', 'opioid-asthma', 'Astımda morfin/petidin histamin salınımıyla bronkospazm tetikleyebilir.', { reaction: { kind: 'bronchospasm', severity: 0.35, delaySec: 60 } }));
    if (tags.ckd) out.push(rx('caution', 'opioid-ckd', 'Böbrek yetmezliğinde aktif metabolitler birikir (morfin-6-glukuronid, norpetidin); etki uzar.'));
    if (key === 'pethidine' && tags.maoi) out.push(rx('contra', 'pethidine-maoi', 'MAO inhibitörü ile petidin serotonin sendromuna yol açabilir.'));
  }
  if (key === 'neostigmine' && (tags.asthma || tags.copd)) out.push(rx('caution', 'neo-asthma', 'Neostigmin muskarinik etkiyle bronkospazm ve sekresyon artırır; antikolinerjikle birlikte ver, sugammadeks düşün.'));
  if (['esmolol', 'labetalol', 'metoprolol'].includes(key) && (tags.asthma || tags.copd)) out.push(rx('caution', 'bb-asthma', 'Beta bloker astım/KOAH’ta bronkospazm riski taşır (esmolol göreceli güvenli, labetalol/metoprolol daha riskli).', { reaction: { kind: 'bronchospasm', severity: key === 'esmolol' ? 0.25 : 0.55, delaySec: 90 } }));
  if (key === 'ketamine' && (tags.cad || tags.pheo || tags.glaucoma)) out.push(rx('caution', 'ketamine-cv', 'Ketamin taşikardi/hipertansiyon yapar: koroner hastalık, feokromositoma ve glokomda dikkat.'));
  if (key === 'thiopental') {
    if (tags.porphyria) out.push(rx('contra', 'thio-porphyria', 'Porfiri öyküsü: barbitüratlar akut porfiri atağını tetikler.', { teach: 'Akut intermittan porfiride propofol ve etomidat tercih edilir; tiyopental kontrendikedir.' }));
    if (tags.asthma) out.push(rx('caution', 'thio-asthma', 'Tiyopental histamin salınımı ve havayolu duyarlılığı artışıyla astımda bronkospazm riskini artırır.', { reaction: { kind: 'bronchospasm', severity: 0.3, delaySec: 60 } }));
  }
  if (key === 'etomidate' && tags.sepsis) out.push(rx('caution', 'etomidate-sepsis', 'Etomidat adrenal baskılaması yapar; sepsiste tartışmalıdır.'));
  if (key === 'ephedrine' && (tags.pheo || tags.maoi)) out.push(rx('caution', 'ephedrine-pheo', 'Feokromositoma/MAOİ: dolaylı sempatomimetikler kontrollüsüz hipertansiyon yapabilir.'));
  if (['propofol', 'midazolam', 'fentanyl', 'remifentanil'].includes(key) && age >= 75) out.push(rx('caution', 'elderly', 'İleri yaşta doz azaltılır, yavaş titre edilir: duyarlılık artmıştır ve hipotansiyon sık görülür.'));
  if (key === 'bupivacaine_sys' && ctx.technique === 'spinal' && tags.anticoag) out.push(rx('contra', 'spinal-anticoag', 'Antikoagülan/antiagregan kullanımı: nöroaksiyel blokta spinal hematom riski.', { teach: 'Antikoagülan türüne göre kılavuzlardaki bekleme süreleri uygulanmadan spinal/epidural yapılmaz.' }));
  if (key === 'sugammadex' && tags.nmbAllergy) out.push(rx('caution', 'sug-allergy', 'Anafilaksi öyküsü olan hastada sugammadeks nadiren alerjik reaksiyon yapabilir.'));
  return out;
}
