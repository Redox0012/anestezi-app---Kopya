const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const PATIENT_INTERVIEWS = {
  'infant-hernia': {
    speaker: 'Annesi',
    solid: 'Katı gıdaya başlamadı; son süt beslenmesi yaklaşık 3 saat önceydi.',
    clear: 'Ayrıca su verilmedi.',
    smoking: 'Bebek nikotin kullanmıyor; evde sigara içen olup olmadığını ayrıca sorabilirsiniz.',
    medications: 'Düzenli ilacı yok; yalnızca D vitamini damlası kullanıyor.',
    anesthesia: 'Daha önce anestezi almadı.'
  },
  'child-circumcision': {
    speaker: 'Babası',
    solid: 'En son hafif bir şeyleri yaklaşık 7 saat önce yedi.',
    clear: 'Su içtiğini hatırlıyorum; yaklaşık 2 saat önceydi.',
    smoking: 'Hayır, çocuk sigara veya nikotin kullanmıyor.',
    medications: 'Düzenli ilaç kullanmıyor.',
    anesthesia: 'Daha önce ameliyat veya anestezi geçirmedi. Ama babası, kendi erkek kardeşinin (çocuğun amcasının) ameliyat sırasında yüksek ateş ve kas sertliğiyle yoğun bakıma alındığını anlatıyor.'
  },
  'child-tonsil': {
    speaker: 'Annesi',
    solid: 'Akşam yemeğini yaklaşık 9 saat önce yedi.',
    clear: 'Sabah biraz su içti, yaklaşık 3 saat önce.',
    smoking: 'Kendisi kullanmıyor; evde pasif dumana maruziyeti sorulabilir.',
    medications: 'Düzenli ilacı yok; ara sıra ağrı kesici verildi.',
    anesthesia: 'Daha önce anestezi almadı.'
  },
  'teen-scoliosis': {
    speaker: 'Hasta',
    solid: 'Yaklaşık 10 saat önce yemek yedim.',
    clear: 'Su içeli yaklaşık 4 saat oldu.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Düzenli ilaç kullanmıyorum.',
    anesthesia: 'Daha önce küçük bir işlem için anestezi aldım; sorun hatırlamıyorum.'
  },
  'young-ankle': {
    speaker: 'Hasta',
    solid: 'En son yaklaşık 8 saat önce yemek yedim.',
    clear: 'Yaklaşık 3 saat önce su içtim.',
    smoking: 'Sigara veya nikotin kullanmıyorum.',
    medications: 'Düzenli ilaç kullanmıyorum.',
    anesthesia: 'Daha önce anestezi almadım.'
  },
  cholecystectomy: {
    speaker: 'Hasta',
    solid: 'Akşam yemeğini yaklaşık 9 saat önce yedim.',
    clear: 'Sabah su içtim; saatini tam hatırlamıyorum.',
    smoking: 'Ara sıra sigara içiyorum; miktarını ayrıca sorabilirsiniz.',
    medications: 'Düzenli ilacım yok.',
    anesthesia: 'Daha önce anestezi aldım; belirgin bir sorun hatırlamıyorum.'
  },
  cesarean: {
    speaker: 'Hasta',
    solid: 'Yaklaşık 8 saat önce hafif bir şeyler yedim.',
    clear: 'Su içeli yaklaşık 2 saat oldu.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Gebelik takibimde verilen demir ve vitamin desteğini kullanıyorum.',
    anesthesia: 'Daha önce anestezi almadım.'
  },
  thyroidectomy: {
    speaker: 'Hasta',
    solid: 'Yaklaşık 9 saat önce yemek yedim.',
    clear: 'Sabah su içtim, yaklaşık 3 saat önce.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Tiroid ilacımı düzenli kullanıyorum; son doz zamanını dosyamdan kontrol edebiliriz.',
    anesthesia: 'Daha önce anestezi aldım; sorun yaşadığımı hatırlamıyorum.'
  },
  bariatric: {
    speaker: 'Hasta',
    solid: 'En son yaklaşık 10 saat önce yemek yedim.',
    clear: 'Su içeli yaklaşık 2 saat oldu.',
    smoking: 'Geçmişte sigara içiyordum; ne zaman bıraktığımı netleştirebilirim.',
    medications: 'Tansiyon için düzenli ilaç kullanıyorum; adını ve son dozunu teyit edebilirim.',
    anesthesia: 'Daha önce anestezi almadım.'
  },
  cabg: {
    speaker: 'Hasta',
    solid: 'Yaklaşık 8 saat önce hafif bir öğün yedim.',
    clear: 'Sabah su içtim; tam saatini hatırlamıyorum.',
    smoking: 'Geçmişte sigara içtim; bırakma zamanımı ve toplam kullanımımı sorabilirsiniz.',
    medications: 'Kalp ve tansiyon ilaçlarım var; ilaç listesini ve son dozları birlikte kontrol edelim.',
    anesthesia: 'Daha önce anestezi aldım; ayrıntıları dosyamda olabilir.'
  },
  nephrectomy: {
    speaker: 'Hasta',
    solid: 'Akşam yemeğini yaklaşık 9 saat önce yedim.',
    clear: 'Yaklaşık 3 saat önce su içtim.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Düzenli ilaçlarımın listesini yanımda getirdim; böbrek takibimde kullanılan ilaçları da kontrol edelim.',
    anesthesia: 'Daha önce anestezi aldım; annemin bir ameliyattan sonra saatlerce uyanamadığını, kolinesteraz eksikliği dendiğini hatırlıyorum.'
  },
  hysterectomy: {
    speaker: 'Hasta',
    solid: 'Yaklaşık 9 saat önce yemek yedim.',
    clear: 'Su içeli yaklaşık 3 saat oldu.',
    smoking: 'Ara sıra sigara içiyorum.',
    medications: 'Düzenli ilacım yok; kullandığım takviyeleri de listeye ekleyebilirim.',
    anesthesia: 'Daha önce anestezi aldım; belirgin bir sorun hatırlamıyorum.'
  },
  'knee-replacement': {
    speaker: 'Hasta',
    solid: 'En son yaklaşık 9 saat önce yemek yedim.',
    clear: 'Yaklaşık 2 saat önce su içtim.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Tansiyon için metoprolol alıyorum, astım için ihtiyaç halinde inhaler kullanıyorum.',
    anesthesia: 'Daha önce anestezi aldım; sorun yaşamadım diye hatırlıyorum.'
  },
  'spine-prone': {
    speaker: 'Hasta',
    solid: 'Akşam yemeğini yaklaşık 8 saat önce yedim.',
    clear: 'Sabah su içtim; saati tam emin değilim.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Ağrım için ara sıra ilaç kullanıyorum; adını ve en son ne zaman aldığımı kontrol edebilirim.',
    anesthesia: 'Daha önce anestezi aldım; ayrıntısı dosyamda olabilir.'
  },
  'colon-resection': {
    speaker: 'Hasta',
    solid: 'Yaklaşık 10 saat önce yemek yedim.',
    clear: 'Hazırlık sürecinde sıvı aldım; en son saatini dosyadan teyit edelim.',
    smoking: 'Geçmişte sigara içiyordum; güncel kullanımımı ayrıca konuşabiliriz.',
    medications: 'Düzenli ilaçlarım var; kan sulandırıcı kullanıp kullanmadığımı ilaç listemden doğrulayalım.',
    anesthesia: 'Daha önce anestezi aldım; ayrıntıları hatırlamıyorum.'
  },
  'hip-spinal': {
    speaker: 'Hasta',
    solid: 'Yaklaşık 9 saat önce hafif bir öğün yedim.',
    clear: 'Yaklaşık 3 saat önce su içtim.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Tansiyon ilacım var; kan sulandırıcı kullanıp kullanmadığımı ve son dozunu kontrol edelim.',
    anesthesia: 'Daha önce anestezi aldım; sorun yaşadığımı hatırlamıyorum.'
  },
  'elderly-hip-fracture': {
    speaker: 'Hasta',
    solid: 'En son yaklaşık 7 saat önce bir şeyler yedim; saat konusunda emin değilim.',
    clear: 'Su içtim ama ne zaman olduğunu tam hatırlamıyorum.',
    smoking: 'Uzun zamandır sigara kullanmıyorum.',
    medications: 'Kalp ve kan sulandırıcı ilaçlarım olabilir; yakınım ilaç listesini getirecek.',
    anesthesia: 'Daha önce anestezi almış olabilirim; ayrıntıları yakınım daha iyi biliyor.'
  },
  cataract: {
    speaker: 'Hasta',
    solid: 'Yaklaşık 8 saat önce kahvaltı yaptım.',
    clear: 'Sabah su içtim; saatini net hatırlamıyorum.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Tansiyon ilacımı düzenli alıyorum; diğer ilaçlarımı listeden kontrol edelim.',
    anesthesia: 'Daha önce anestezi aldım; belirgin bir sorun hatırlamıyorum.'
  },
  'elderly-fracture': {
    speaker: 'Hasta',
    solid: 'En son yaklaşık 8 saat önce yemek yedim.',
    clear: 'Yaklaşık 3 saat önce su içtim.',
    smoking: 'Sigara kullanmıyorum.',
    medications: 'Kalp ilaçlarım var: aspirin ve kan sulandırıcı klopidogrel; dün sabah da aldım. Yakınım ilaç kutularını getirdi.',
    anesthesia: 'Daha önce ameliyat oldum; anesteziyle ilgili ayrıntıları hatırlamıyorum.'
  },
  ercp: {
    speaker: 'Hasta',
    solid: 'Yaklaşık 9 saat önce yemek yedim.',
    clear: 'Su içeli yaklaşık 2 saat oldu.',
    smoking: 'Geçmişte sigara içtim; güncel durumumu ve miktarı ayrıca konuşabiliriz.',
    medications: 'Reflü için zaman zaman ilaç kullanıyorum; son dozumu kontrol edebilirim.',
    anesthesia: 'Daha önce anestezi aldım; sorun olup olmadığını dosyamdan teyit edebiliriz.'
  }
};

export const CASE_ABGS = {
  'infant-hernia': { pH: 7.39, paCO2: 39, paO2: 92, hco3: 23, lactate: 1.0 },
  'child-circumcision': { pH: 7.40, paCO2: 38, paO2: 96, hco3: 24, lactate: 0.8 },
  'child-tonsil': { pH: 7.38, paCO2: 42, paO2: 90, hco3: 24, lactate: 1.1 },
  'teen-scoliosis': { pH: 7.40, paCO2: 39, paO2: 96, hco3: 24, lactate: 0.9 },
  'young-ankle': { pH: 7.41, paCO2: 37, paO2: 99, hco3: 24, lactate: 0.8 },
  cholecystectomy: { pH: 7.39, paCO2: 40, paO2: 94, hco3: 24, lactate: 1.0 },
  cesarean: { pH: 7.40, paCO2: 38, paO2: 98, hco3: 23, lactate: 1.0 },
  thyroidectomy: { pH: 7.41, paCO2: 37, paO2: 96, hco3: 23, lactate: 0.8 },
  bariatric: { pH: 7.39, paCO2: 40, paO2: 92, hco3: 24, lactate: 1.1 },
  cabg: { pH: 7.38, paCO2: 42, paO2: 89, hco3: 25, lactate: 1.3 },
  nephrectomy: { pH: 7.40, paCO2: 39, paO2: 93, hco3: 24, lactate: 1.0 },
  hysterectomy: { pH: 7.39, paCO2: 40, paO2: 94, hco3: 24, lactate: 0.9 },
  'knee-replacement': { pH: 7.40, paCO2: 38, paO2: 95, hco3: 23, lactate: 1.0 },
  'spine-prone': { pH: 7.39, paCO2: 41, paO2: 91, hco3: 24, lactate: 1.2 },
  'colon-resection': { pH: 7.38, paCO2: 42, paO2: 88, hco3: 25, lactate: 1.4 },
  'hip-spinal': { pH: 7.39, paCO2: 40, paO2: 91, hco3: 24, lactate: 1.1 },
  'elderly-hip-fracture': { pH: 7.37, paCO2: 43, paO2: 87, hco3: 25, lactate: 1.5 },
  cataract: { pH: 7.40, paCO2: 39, paO2: 94, hco3: 24, lactate: 0.9 },
  'elderly-fracture': { pH: 7.38, paCO2: 41, paO2: 90, hco3: 24, lactate: 1.2 },
  ercp: { pH: 7.39, paCO2: 40, paO2: 90, hco3: 24, lactate: 1.1 }
};

export const CASE_HEMOGLOBINS = {
  'infant-hernia': 11.4,
  'child-circumcision': 12.6,
  'child-tonsil': 12.3,
  'teen-scoliosis': 13.8,
  'young-ankle': 12.7,
  cholecystectomy: 14.1,
  cesarean: 11.6,
  thyroidectomy: 13.0,
  bariatric: 14.0,
  cabg: 12.7,
  nephrectomy: 12.2,
  hysterectomy: 11.5,
  'knee-replacement': 13.5,
  'spine-prone': 12.4,
  'colon-resection': 10.4,
  'hip-spinal': 12.0,
  'elderly-hip-fracture': 11.2,
  cataract: 12.3,
  'elderly-fracture': 11.0,
  ercp: 12.8
};

const ALLERGY_SPEECH = (text) => (/yok/i.test(text) && !/şüphe/i.test(text) ? 'Bildiğim bir alerjim yok, ne ilaçlara ne de lateksine tepki vermiştim.'
  : /lateks/i.test(text) ? 'Lateks eldivenle temas edince kaşıntı ve kızarıklık olmuştu, tam emin değilim ama olabilir.'
    : /penisilin/i.test(text) ? 'Penisilin kullandığımda vücudumda kızarıklık ve yüzümde şişlik olmuştu, bir daha kullanmadım.'
      : text);
const OPENERS = ['Hmm, ', 'Şey, ', 'Evet, ', 'Tabii, ', '', ''];
const lowerFirst = (t) => (/^[A-ZÇĞİÖŞÜ][a-zçğıöşü]/.test(t) ? t[0].toLocaleLowerCase('tr-TR') + t.slice(1) : t);

const nameStyle = (text, name) => {
  if (!name || Math.random() > 0.3) return text;
  const variants = [
    (t) => `${name} hocam, ${t.charAt(0).toLocaleLowerCase('tr-TR') + t.slice(1)}`,
    (t) => `${t.replace(/[.!]$/, '')}, ${name} hocam.`,
    (t) => `Sağ olun ${name} hocam, ${t.charAt(0).toLocaleLowerCase('tr-TR') + t.slice(1)}`
  ];
  return pick(variants)(text);
};

export function getPatientAnswer(patient, field, name = '') {
  const interview = PATIENT_INTERVIEWS[patient.id] || {};
  if (field === 'history') {
    const plain = `Dosyada şu notlar var: ${patient.history || 'Ek öykü kaydı bulunmuyor.'}`;
    return { speaker: 'Hasta dosyası', fact: patient.history || '', plain, text: plain };
  }
  const missing = 'Bu bilgi dosyada kayıtlı değil; hasta veya yakınıyla ayrıca doğrulanmalı.';
  const fact = field === 'allergies'
    ? ALLERGY_SPEECH(patient.allergy || missing)
    : (interview[field] || missing);
  const opener = OPENERS[Math.floor(Math.random() * OPENERS.length)];
  return {
    speaker: interview.speaker || 'Hasta / yakını',
    fact: field === 'allergies' ? (patient.allergy || missing) : fact,
    plain: fact,
    text: nameStyle(opener + (opener ? lowerFirst(fact) : fact), name)
  };
}

/* ---- Günlük sohbet: hastaya serbest yazılan sosyal/duygusal sorulara doğal cevaplar ---- */
const ageNum = (t = '') => (/ay|hafta/i.test(t) ? 0.5 : parseFloat(t) || 30);

const TALK = [
  { re: /geçmiş olsun|iyi şanslar|kolay gelsin|görüşürüz/i,
    a: () => ['Sağ olun doktor, size de kolay gelsin.', 'Teşekkür ederim, inşallah her şey yolunda gider.'],
    p: () => ['Sağ olun doktor, çocuğumuz için emeğiniz çok değerli.'] },
  { re: /teşekkür|sağ olun|eyvallah/i,
    a: () => ['Ben teşekkür ederim doktor, hepinizin emeği için.', 'Rica ederim, siz olmasanız ne yapardık.'],
    p: () => ['Biz teşekkür ederiz doktor, içimiz biraz rahatladı.'] },
  { re: /merhaba|selam|günaydın|iyi günler|iyi akşamlar|hoş\s?geldiniz/i,
    a: () => ['Merhaba doktor, günaydın.', 'Merhaba, buyurun, sizi dinliyorum.'],
    p: () => ['Merhaba doktor, buyurun. Ben çocuğun yanındayım.'] },
  { re: /nasılsınız|nasılsın|keyfiniz|iyi misiniz|kendinizi nasıl|nasıl hissediyor/i,
    a: () => ['İyiyim, teşekkür ederim. Biraz gergin ama iyiyim.', 'İdare ediyorum doktor; sabahtan beri bir şey yemediğim için biraz halsizim.', 'Fena değilim, sadece sabırsızlanıyorum, bir an önce bitsin istiyorum.'],
    p: () => ['Ben iyiyim ama biraz endişeliyim; o da sabahtan beri biraz huzursuz.', 'İdare ediyoruz doktor, bebeğin aç kalması bizi de yordu.'] },
  { re: /heyecan|korku|endişe|gergin|tedirgin|panik|kaygı|korkuyor/i,
    a: (p) => [`Açıkçası biraz heyecanlıyım. ${p.operation} için geldim ama anesteziden uyanamam diye düşünmeden edemiyorum.`, 'Biraz korkuyorum doktor, ama size güveniyorum.', 'Elim ayağım soğudu desem yeridir, ilk kez bu kadar tedirgin oluyorum.'],
    p: () => ['Çok heyecanlıyız doktor. Evladımı uyutacaksınız diye içim içimi yiyor.', 'Biraz korkuyoruz, acı çekmesin yeter ki.'] },
  { re: /merak etmeyin|korkmayın|endişelenmeyin|sakin ol|her şey yolunda|iyi olacak|güvendesiniz/i,
    a: () => ['Teşekkür ederim doktor, söylemeniz iyi geldi, biraz rahatladım.', 'İnşallah öyle olur, sizin sakin olmanız bana da güven veriyor.'],
    p: () => ['Allah razı olsun doktor, biraz rahatladık.'] },
  { re: /ağrı|acı|sızı|canınız yan|rahatsız mı/i,
    a: () => ['Şu an dayanılmaz bir ağrım yok ama ameliyat olacağım bölgede hafif bir rahatsızlık var.', 'Hafif bir sızı var, katlanılır düzeyde.'],
    p: () => ['Çok şikayet etmiyor ama arada huzursuzlanıyor.'] },
  { re: /uyku|uyudunuz|uyuyabildiniz|dinlen/i,
    a: () => ['Dün gece pek uyuyamadım, ameliyatı düşündükçe kafamda dönüp durdu.', 'Biraz uyudum ama sık sık uyandım.'],
    p: () => ['Gece pek uyuyamadık, sürekli ağlayıp uyandı.'] },
  { re: /bulantı|mide bulan|kus/i,
    a: () => ['Şu an midem bulanmıyor, sabahtan beri zaten bir şey yemedim.'],
    p: () => ['Şu an kusması yok, sabahtan beri bir şey vermedik.'] },
  { re: /üşü|soğuk|battaniye|ısıt|titre/i,
    a: () => ['Burası biraz soğuk doktor, üşüyorum. Bir battaniye alabilir miyim?', 'Evet, ellerim buz gibi, ameliyathane soğuk geldi.'],
    p: () => ['Biraz üşüyor gibi, üstünü örtebilir miyiz?'] },
  { re: /susa|aç mısınız|acıkt|susuz/i,
    a: () => ['Biraz ağzım kurudu, acıktım da ama yememem gerektiğini biliyorum.'],
    p: () => ['Acıkmış, ağlıyor ama yedirmedik, siz söylemiştiniz.'] },
  { re: /yaş|kaç yaşında/i,
    a: (p) => [`${String(p.age).replace(' yaş', ' yaşındayım')}.`],
    p: (p) => [`Çocuğum ${String(p.age).replace(' yaş', ' yaşında').replace(' ay', ' aylık')}.`] },
  { re: /adınız|isminiz|kimsiniz/i,
    a: (p) => [`Kaydıma bakabilirsiniz doktor; ben ${p.operation.toLowerCase()} için geldim.`, 'Bana hanım/bey diyebilirsiniz, kayıttaki isimle devam edelim.'],
    p: () => ['Çocuğun adı kayıtta var doktor, ben velisiyim.'] },
  { re: /neden.*(geldiniz|buradasınız)|ne için|hangi ameliyat|şikayetiniz neydi/i,
    a: (p) => [`${p.operation} için geldim, doktorum gerekli olduğunu söyledi.`],
    p: (p) => [`${p.operation} için geldik, doktorumuz gerekli görmüştü.`] },
  { re: /yakın|refakat|eşiniz|ailenizde|yalnız mı|yanınızda|kim var/i,
    a: () => ['Yakınım dışarıda bekliyor, ameliyattan sonra yanımda olacak.', 'Eşim kapıda bekliyor, çıkınca ilk onu görmek istiyorum.'],
    p: () => ['Ben yanındayım, eşim de dışarıda bekliyor.'] },
  { re: /sorunuz var mı|merak ettiğiniz|bir şey sormak|aklınıza takılan/i,
    a: () => ['Evet doktor, uyandığımda ağrım olacak mı ve ne kadar sürede kendime gelirim?', 'Uyanırken bir şey hatırlayacak mıyım, orayı merak ediyorum.'],
    p: () => ['Evet doktor, uyandığında ağlar mı, ne zaman yanına girebiliriz?'] },
  { re: /uyanırken|uyanma|uyanmak|anestezi.*korku/i,
    a: () => ['Uyanırken boğazımın ağrıyacağını duymuştum, doğru mu?'],
    p: () => ['Uyandığında bizi görebilecek mi?'] }
];

export function getSmallTalk(patient, text, name = '') {
  const child = ageNum(patient.age) < 12;
  const speaker = PATIENT_INTERVIEWS[patient.id]?.speaker || 'Hasta';
  const hit = TALK.find((t) => t.re.test(text));
  if (!hit) return null;
  const lines = child ? hit.p(patient) : hit.a(patient);
  let line = pick(lines);
  if (name && Math.random() < 0.4) line = /doktor/i.test(line) ? line.replace(/doktor bey\/hanım|doktor/i, `${name} hocam`) : nameStyle(line, name);
  return { speaker, text: line };
}
