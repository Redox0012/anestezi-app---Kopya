import { EXTRA_DRUGS } from '../ExtraDrugs.js';

export const ANESTHESIA_DRUG_CABINET = [
  // INDUCTION AGENTS
  { id: 'propofol', name: 'Propofol (%1)', category: 'İndüksiyon Ajanı', categoryColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', defaultUnit: 'mg', concentrationMgMl: 10, recPerKg: 2.0, indications: 'Anestezi indüksiyonu, TIVA, sedasyon', notes: 'Hipotansiyon ve apne yapabilir.' },
  { id: 'etomidate', name: 'Etomidat (2 mg/mL)', category: 'İndüksiyon Ajanı', categoryColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', defaultUnit: 'mg', concentrationMgMl: 2, recPerKg: 0.3, indications: 'Kardiyak açıdan instabil hastada indüksiyon', notes: 'Hemodinamik stabilite sağlar, myoklonus yapabilir.' },
  { id: 'ketamine', name: 'Ketamin (50 mg/mL)', category: 'İndüksiyon Ajanı', categoryColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', defaultUnit: 'mg', concentrationMgMl: 50, recPerKg: 1.5, indications: 'Dissosiyatif anestezi, bronkospazm, şok vaka', notes: 'Bronkodilatör etkilidir, KB ve HR artırır.' },
  { id: 'thiopental', name: 'Tiyopental (Pentothal)', category: 'İndüksiyon Ajanı', categoryColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', defaultUnit: 'mg', concentrationMgMl: 25, recPerKg: 4.0, indications: 'KİBA artışı, nöroanestezi, status epileptikus', notes: 'Ağır hipovolemide kontrendikedir.' },

  // NEUROMUSCULAR BLOCKERS
  { id: 'rocuronium', name: 'Rokuronyum (Esmeron)', category: 'Kas Gevşetici', categoryColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40', defaultUnit: 'mg', concentrationMgMl: 10, recPerKg: 0.6, indications: 'Rutin ve hızlı seri entübasyon (RSI)', notes: 'Etki süresi ~30-40 dk. Antidotu Sugammadeks.' },
  { id: 'succinylcholine', name: 'Süksinilkolin (Lysthenon)', category: 'Kas Gevşetici', categoryColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40', defaultUnit: 'mg', concentrationMgMl: 20, recPerKg: 1.0, indications: 'Acil laringospazm, zor havayolu, hızlı entübasyon', notes: 'Depolarizan kas gevşetici. MH tetikleyicisidir!' },
  { id: 'vecuronium', name: 'Vekuronyum (Norcuron)', category: 'Kas Gevşetici', categoryColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40', defaultUnit: 'mg', concentrationMgMl: 1, recPerKg: 0.1, indications: 'Cerrahi kas gevşemesi', notes: 'Kardiyovasküler açıdan çok stabildir.' },
  { id: 'atracurium', name: 'Atrakuryum (Tracrium)', category: 'Kas Gevşetici', categoryColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40', defaultUnit: 'mg', concentrationMgMl: 10, recPerKg: 0.5, indications: 'Böbrek/Karaciğer yetmezlikli hastalar', notes: 'Hofmann eliminasyonu ile vücuttan atılır.' },

  // ANTAGONISTS & REVERSALS
  { id: 'sugammadex', name: 'Sugammadeks (Bridion)', category: 'Antagonist / Reversal', categoryColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', defaultUnit: 'mg', concentrationMgMl: 100, recPerKg: 2.0, indications: 'Rokuronyum ve Vekuronyum bloğunu geri çevirme', notes: 'Selektif gevşetici bağlayıcı ajandır.' },
  { id: 'neostigmine', name: 'Neostigmin', category: 'Antagonist / Reversal', categoryColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', defaultUnit: 'mg', concentrationMgMl: 0.5, recPerKg: 0.04, indications: 'Nöromüsküler blok geri çevirme', notes: 'Bradikardi yapabileceğinden mutlaka Atropin ile kombine edilir.' },
  { id: 'atropine', name: 'Atropin Sülfat', category: 'Antikolinerjik / Antagonist', categoryColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', defaultUnit: 'mg', concentrationMgMl: 0.5, recPerKg: 0.01, indications: 'Semptomatik bradikardi, vagal refleks, muskarinik etki önleme', notes: 'Kalp hızını hızla yükseltir.' },

  // VASOACTIVE & EMERGENCY
  { id: 'adrenaline', name: 'Adrenalin (Epinefrin)', category: 'Vazoaktif / Acil', categoryColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40', defaultUnit: 'mg', concentrationMgMl: 0.1, recPerKg: 0.001, indications: 'Anafilaksi, KPR, ağır şok, şiddetli bronkospazm', notes: 'Alfa ve Beta adrenerjik reseptör stimülanı.' },
  { id: 'noradrenaline', name: 'Noradrenalin (Nörepinefrin)', category: 'Vazoaktif / Acil', categoryColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40', defaultUnit: 'mcg', concentrationMgMl: 0.01, recPerKg: 0.1, indications: 'Septik/vazoplejik şok, derin hipotansiyon', notes: 'Güçlü alfa-1 vazokonstrüktör.' },
  { id: 'ephedrine', name: 'Efedrin (50 mg amp)', category: 'Vazoaktif / Acil', categoryColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40', defaultUnit: 'mg', concentrationMgMl: 5, recPerKg: 0.1, indications: 'Anesteziye bağlı hipotansiyon + bradikardi', notes: 'Dolaylı sempatomimetik, kalbi ve tansiyonu destekler.' },
  { id: 'phenylephrine', name: 'Fenilefrin', category: 'Vazoaktif / Acil', categoryColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40', defaultUnit: 'mcg', concentrationMgMl: 0.1, recPerKg: 1.0, indications: 'Saf vazokonstriksiyon (SVR artırma)', notes: 'Refleks bradikardi yapabilir.' },
  { id: 'esmolol', name: 'Esmolol (Brevibloc)', category: 'Kardiyovasküler', categoryColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40', defaultUnit: 'mg', concentrationMgMl: 10, recPerKg: 0.5, indications: 'İntraoperatif taşikardi ve hipertansiyon', notes: 'Ultra kısa etkili beta-1 blokör.' },
  { id: 'nitroglycerin', name: 'Nitrogliserin (Perlinganit)', category: 'Kardiyovasküler', categoryColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40', defaultUnit: 'mcg', concentrationMgMl: 1, recPerKg: 1.0, indications: 'Hipertansif kriz, miyokard iskemisi', notes: 'Venöz vazodilatasyon ve ön yük azaltma.' },

  // OPIOIDS & ANALGESICS
  { id: 'fentanyl', name: 'Fentanil (50 mcg/mL)', category: 'Opioid / Analjezik', categoryColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40', defaultUnit: 'mcg', concentrationMgMl: 0.05, recPerKg: 2.0, indications: 'İntraoperatif ağrı ve sempatik yanıt baskılama', notes: 'Solunum depresyonu ve rijidite yapabilir.' },
  { id: 'remifentanil', name: 'Remifentanil (Ultiva)', category: 'Opioid / Analjezik', categoryColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40', defaultUnit: 'mcg/kg/dk', concentrationMgMl: 0.05, recPerKg: 0.25, indications: 'TIVA, sürekli analjezi infüzyonu', notes: 'Esterazlarla çok hızlı yıkılır.' },
  { id: 'morphine', name: 'Morfin Sülfat', category: 'Opioid / Analjezik', categoryColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40', defaultUnit: 'mg', concentrationMgMl: 10, recPerKg: 0.1, indications: 'Postoperatif şiddetli ağrı kontrolü', notes: 'Histamin salınımına yol açabilir.' },

  // SPECIFIC EMERGENCY ANTIDOTES & FLUIDS
  { id: 'dantrolene', name: 'Dantrolen (Dantrium)', category: 'Malign Hipertermi Antidotu', categoryColor: 'bg-red-500/20 text-red-300 border-red-500/40', defaultUnit: 'mg', concentrationMgMl: 0.33, recPerKg: 2.5, indications: 'Malign Hipertermi krizinin spesifik antidotu', notes: 'Çok hızlı şekilde ılık enjektabl su ile sulandırılmalıdır.' },
  { id: 'lipid_emulsion', name: 'Intralipid %20', category: 'LAST Antidotu', categoryColor: 'bg-red-500/20 text-red-300 border-red-500/40', defaultUnit: 'mL', concentrationMgMl: 200, recPerKg: 1.5, indications: 'Lokal Anestezi Sistemik Toksisitesi (LAST)', notes: 'Lokal anesteziği dokulardan süpürür.' },
  { id: 'calcium_chloride', name: 'Kalsiyum Klorür %10', category: 'Elektrolit / Acil', categoryColor: 'bg-red-500/20 text-red-300 border-red-500/40', defaultUnit: 'mg', concentrationMgMl: 100, recPerKg: 10, indications: 'Hiperkalemi, kalsiyum blokör toksisitesi, masif kanama', notes: 'Miyokard kasılabilirliğini artırır.' },
  { id: 'sodium_bicarbonate', name: 'Sodyum Bikarbonat %8.4', category: 'Acil Metabolik', categoryColor: 'bg-red-500/20 text-red-300 border-red-500/40', defaultUnit: 'mEq', concentrationMgMl: 1, recPerKg: 1.0, indications: 'Ağır metabolik asidoz, hiperkalemi', notes: 'Tamponlayıcı ajandır.' },
  { id: 'dexamethasone', name: 'Deksametazon (Dekort)', category: 'Kortikosteroid', categoryColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40', defaultUnit: 'mg', concentrationMgMl: 4, recPerKg: 0.15, indications: 'PONV profilaksisi, havayolu ödemi, anafilaksi', notes: 'Antiinflamatuar etki.' },
  { id: 'pheniramine', name: 'Feniramin (Avil)', category: 'Antihistaminik', categoryColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40', defaultUnit: 'mg', concentrationMgMl: 22.5, recPerKg: 0.5, indications: 'Alerjik reaksiyonlar', notes: 'Sedasyon yapabilir.' },
  { id: 'fluid_ringer', name: 'Ringer Laktat', category: 'Sıvı & Kristalloid', categoryColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40', defaultUnit: 'mL', concentrationMgMl: 1, recPerKg: 10, indications: 'Peroperatif idame ve resüsitasyon', notes: 'Dengeli kristalloid sıvı.' },
  { id: 'fluid_sf', name: '%0.9 NaCl (İzotonik SF)', category: 'Sıvı & Kristalloid', categoryColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40', defaultUnit: 'mL', concentrationMgMl: 1, recPerKg: 10, indications: 'Volüm yüklemesi, ilaç sulandırma', notes: 'Aşırı miktarda hiperkloremik asidoz yapabilir.' },

  // ADDITIONAL EDUCATIONAL CATALOGUE ITEMS; dose references depend on local protocols.
  { id: 'midazolam', name: 'Midazolam', category: 'Sedatif / Anksiyolitik', defaultUnit: 'mg', concentrationMgMl: 1, recPerKg: null, indications: 'Premedikasyon ve sedasyon', notes: 'Sedasyon ve solunum baskılanması riski nedeniyle doz, uygulama ve izlem kurum protokolüne göre belirlenir.' },
  { id: 'ondansetron', name: 'Ondansetron', category: 'Antiemetik', defaultUnit: 'mg', concentrationMgMl: 2, recPerKg: null, indications: 'Bulantı-kusma profilaksisi veya tedavisi', notes: 'Endikasyon, doz ve uygulama yerel protokole ve ürün bilgisine göre doğrulanmalıdır.' },
  { id: 'glycopyrrolate', name: 'Glikopirolat', category: 'Antikolinerjik / Antagonist', defaultUnit: 'mg', concentrationMgMl: 0.2, recPerKg: null, indications: 'Antikolinerjik kullanım; neostigmin eşliğinde değerlendirilir', notes: 'Kullanım ve eşleştirme kararı uzman istemi ve kurum protokolüne bağlıdır.' },
  { id: 'acetaminophen', name: 'Parasetamol (Asetaminofen)', category: 'Non-opioid Analjezik', defaultUnit: 'mg', concentrationMgMl: 10, recPerKg: null, indications: 'Multimodal perioperatif analjezi', notes: 'Toplam günlük doz ve karaciğer riskleri ürün bilgisiyle kontrol edilmelidir.' },
  { id: 'lidocaine', name: 'Lidokain', category: 'Lokal Anestezik', defaultUnit: 'mg', concentrationMgMl: 20, recPerKg: null, indications: 'Lokal anestezi ve seçilmiş perioperatif kullanımlar', notes: 'Uygulama yolu ve toplam doz önemlidir; sistemik toksisite riski için kurum protokolünü izleyin.' },
  { id: 'bupivacaine', name: 'Bupivakain', category: 'Lokal Anestezik', defaultUnit: 'mg', concentrationMgMl: 5, recPerKg: null, indications: 'Rejyonal ve lokal anestezi', notes: 'Sistemik toksisite ve kardiyotoksisite riski nedeniyle doz önerisi burada verilmez.' },
  { id: 'dexmedetomidine', name: 'Deksmedetomidin', category: 'Sedatif / Anksiyolitik', defaultUnit: 'mcg', concentrationMgMl: 0.1, recPerKg: null, indications: 'Seçilmiş olgularda sedasyon ve anestezi adjuvanı', notes: 'Bradikardi ve hipotansiyon yapabilir; infüzyon hazırlığı ve izlem kurum protokolüne bağlıdır.' },
  { id: 'naloxone', name: 'Nalokson', category: 'Antidot / Reversal', defaultUnit: 'mg', concentrationMgMl: 0.4, recPerKg: null, indications: 'Opioid etkilerinin geri çevrilmesi', notes: 'Yeniden sedasyon ve yoksunluk riski açısından uzman değerlendirmesi ve yakın izlem gerekir.' },
  { id: 'flumazenil', name: 'Flumazenil', category: 'Antidot / Reversal', defaultUnit: 'mg', concentrationMgMl: 0.1, recPerKg: null, indications: 'Seçilmiş olgularda benzodiazepin etkisinin geri çevrilmesi', notes: 'Nöbet ve yeniden sedasyon riski vardır; endikasyon uzman tarafından değerlendirilmelidir.' },
  { id: 'tranexamic_acid', name: 'Traneksamik Asit', category: 'Antifibrinolitik / Kanama', defaultUnit: 'mg', concentrationMgMl: 100, recPerKg: null, indications: 'Kanama yönetiminde antifibrinolitik seçenek', notes: 'Endikasyon ve uygulama zamanı klinik ekipçe, kurum protokolüne göre belirlenir.' },
  { id: 'dextrose', name: 'Dekstroz %50', category: 'Glisemik Acil', defaultUnit: 'g', concentrationMgMl: 500, recPerKg: null, indications: 'Seçilmiş hipoglisemi/acil durum yönetimi', notes: 'Kan şekeri izlemi, konsantrasyon ve uygulama yolu kurum protokolüne göre doğrulanmalıdır.' },
  { id: 'regular_insulin', name: 'Regüler İnsülin', category: 'Glisemik Acil', defaultUnit: 'IU', concentrationMgMl: null, recPerKg: null, indications: 'Seçilmiş hiperkalemi/acil durum protokollerinde', notes: 'Yüksek riskli ilaçtır; doz, eşlik eden tedavi ve glukoz izlemi yalnızca kurum protokolüyle belirlenir.' },
  ...EXTRA_DRUGS
];

export const DRUG_CATEGORY_COLORS = {
  'İndüksiyon Ajanı': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  'Lokal Anestezik': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  'Kas Gevşetici': 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  'Sedatif / Anksiyolitik': 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  'Antagonist / Reversal': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'Antikolinerjik / Antagonist': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'Antidot / Reversal': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'Vazoaktif / Acil': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'Kardiyovasküler': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'Opioid / Analjezik': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  'Non-opioid Analjezik': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  'Malign Hipertermi Antidotu': 'bg-red-500/20 text-red-300 border-red-500/40',
  'LAST Antidotu': 'bg-red-500/20 text-red-300 border-red-500/40',
  'Elektrolit / Acil': 'bg-red-500/20 text-red-300 border-red-500/40',
  'Acil Metabolik': 'bg-red-500/20 text-red-300 border-red-500/40',
  'Glisemik Acil': 'bg-red-500/20 text-red-300 border-red-500/40',
  'Antifibrinolitik / Kanama': 'bg-red-500/20 text-red-300 border-red-500/40',
  'Kortikosteroid': 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  'Antihistaminik': 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  'Antiemetik': 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  'Sıvı & Kristalloid': 'bg-sky-500/20 text-sky-300 border-sky-500/40'
};
