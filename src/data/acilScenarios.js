export const QUICK_ACTION_GROUPS = {
  airway: [
    { label: '%100 O2 Yüksek Akış', keywords: ['100', 'o2'], searchTerms: ['oksijen', 'hipoksi', 'desaturasyon'] },
    { label: 'Sıkı Maske + CPAP', keywords: ['cpap', 'maske'], searchTerms: ['maske ventilasyonu', 'pozitif basınç'] },
    { label: 'Larson Çentiği Basısı', keywords: ['larson', 'çentik'] },
    { label: 'Jaw-Thrust Manevrası', keywords: ['jaw', 'çene'] },
    { label: 'Aspirasyon / Suction', keywords: ['aspirasyon', 'suction'], searchTerms: ['sekresyon', 'kusmuk'] },
    { label: 'Tüp Konumu Kontrol Et', keywords: ['tüp konumu', 'tüp', 'kontrol'], searchTerms: ['entübasyon tüpü', 'tüp kontrolü'] },
    { label: 'Oksijenizasyon ve Ventilasyonu Değerlendir', keywords: ['oksijenizasyon'], searchTerms: ['solunum değerlendirme', 'ventilasyon'] },
    { label: 'Kapnografi Dalgasını Kontrol Et', keywords: ['kapnografi dalgası'], searchTerms: ['etco2', 'kapnografi', 'karbondioksit'] },
    { label: 'Oksijenizasyon Yanıtını Yeniden Değerlendir', keywords: ['yanıtı yeniden değerlendir'], searchTerms: ['yeniden değerlendir'] },
    { label: 'Zor Havayolu Ekibini Çağır', keywords: ['zor havayolu', 'yardım çağır'], searchTerms: ['entübasyon güçlüğü'] },
    { label: 'Kurtarma Havayolu Planını Doğrula', keywords: ['kurtarma havayolu'], searchTerms: ['supraglottik', 'alternatif havayolu'] },
    { label: 'Uzman İstemiyle Bronkospazm Tedavisi', keywords: ['bronkospazm tedavisi', 'uzman istemi'], searchTerms: ['wheezing', 'hışıltı'] },
    { label: 'Ventilasyon Yanıtını Yeniden Değerlendir', keywords: ['ventilasyon yanıtını değerlendir'] },
    { label: 'Yanıt Yoksa Alternatifleri ve İleri Desteği Değerlendir', keywords: ['alternatif nedenleri değerlendir', 'daha ileri destek'] },
    { label: 'Lateks Alerjisini Bildir ve Ekipmanı Doğrula', keywords: ['lateks alerjisi'] },
    { label: 'Astım Öyküsü ve Kurtarıcı İnhaler Kullanımını Doğrula', keywords: ['astım öyküsü', 'kurtarıcı inhaler'] }
  ],
  gasAndReassessment: [
    { label: 'Sevofluran Gazını Kapat', keywords: ['sevo', 'gaz', 'kapat'], searchTerms: ['volatil ajan', 'anestezik gaz'] },
    { label: 'Aktif Soğutma Başlat', keywords: ['soğut', 'buz'], searchTerms: ['hipertermi', 'yüksek ateş'] },
    { label: 'İğne Dekompresyonu', keywords: ['iğne', 'dekompresyon'], searchTerms: ['pnömotoraks'] },
    { label: 'Kan Gazı ve Laboratuvar Eğilimini Yeniden Değerlendir', keywords: ['kan gazı ve laboratuvarı klinik bulgularla birlikte değerlendir'], searchTerms: ['kan gazı', 'laboratuvar', 'laktat', 'hemoglobin'] },
    { label: 'Trendelenburg Pozisyonu', keywords: ['trendelenburg'], searchTerms: ['pozisyon'] },
    { label: 'Alerjen İlancı Derhal Kes', keywords: ['alerjen', 'kes'], searchTerms: ['anafilaksi', 'alerjik reaksiyon'] },
    { label: 'Kıdemli / Yardım Ekip Çağır', keywords: ['yardım', 'uzman', 'ekip'], searchTerms: ['kıdemli', 'destek çağır'] },
    { label: 'Anestezi Ekibini Bilgilendir', keywords: ['anestezi ekibi'] },
    { label: 'Obstetrik Ekibi Bilgilendir', keywords: ['obstetrik ekip'], searchTerms: ['sezaryen', 'gebelik'] },
    { label: 'Gebeliğe Uygun Pozisyonu Ekip Talimatıyla Ver', keywords: ['pozisyon', 'sol yan'] },
    { label: 'Dolaşım Desteğini Uzmanla Koordine Et', keywords: ['dolaşım desteği'], searchTerms: ['hipotansiyon', 'şok'] },
    { label: 'Havayolu ve Solunumu Değerlendir', keywords: ['havayolu', 'solunum desteği'], searchTerms: ['solunum'] },
    { label: 'Vazopressör Hazırlığını Uzman İstemiyle Yap', keywords: ['uzman istemiyle vazopressör'], searchTerms: ['vazopressör', 'tansiyon'] },
    { label: 'Anne ve Fetüs Yanıtını İzle; Bakım Devrini Planla', keywords: ['anne ve fetüs yanıtını izle'] },
    { label: 'Gebelik Hastalığı, İlaç ve Alerjileri Doğrula', keywords: ['gebelik hipertansiyonu', 'ilaç ve alerji kaydı'] }
  ],
  hemorrhage: [
    { label: 'Kanamayı Bildir ve Yardım Çağır', keywords: ['kanama', 'yardım'], searchTerms: ['hemoraji', 'kan kaybı'] },
    { label: 'Masif Kanama Protokolünü Başlat', keywords: ['masif kanama protokolü', 'kan bankası'], searchTerms: ['masif transfüzyon'] },
    { label: 'Kan Bankasıyla İletişim Kur', keywords: ['kan bankası'] },
    { label: 'Kanama Odağını Cerrahi Ekiple Değerlendir', keywords: ['kanama odağı', 'cerrahi ekip'] },
    { label: 'Isıtma ve Kan Gazı / Koagülasyon İzlemini Koordine Et', keywords: ['ısıtma', 'kan gazı', 'koagülasyon'] },
    { label: 'Hasta ve Kan Ürünü Kimliğini Çift Kontrol Et', keywords: ['ürün kontrol', 'kimlik doğrula'] },
    { label: 'Hemodinami ve Müdahale Yanıtını Yeniden Değerlendir', keywords: ['hemodinami yeniden değerlendir'] },
    { label: 'Antikoagülan ve Son Doz Bilgisini Doğrula', keywords: ['antikoagülan öyküsü', 'son doz zamanını'] }
  ],
  transfusion: [
    { label: 'Şüpheli Reaksiyonda Transfüzyonu Durdur', keywords: ['transfüzyonu durdur'], searchTerms: ['transfüzyon reaksiyonu', 'kan reaksiyonu'] },
    { label: 'Damar Yolunu Kurum Protokolüne Göre Yönet', keywords: ['damar yolunu protokole göre açık tut'] },
    { label: 'Kan Bankası ve Anestezi Ekibine Haber Ver', keywords: ['kan bankası', 'anestezi ekibi'] },
    { label: 'Hasta / Ürün Kimlik Eşleşmesini Doğrula', keywords: ['kimlik doğrula', 'ürün kontrol'] },
    { label: 'Örnek ve Ürün Torbasını Protokole Göre Koru', keywords: ['örnekleri gönder', 'ürün torbası'] },
    { label: 'ABC ve Vital Bulguları Yeniden Değerlendir', keywords: ['ABC değerlendir', 'vital bulguları izle'] },
    { label: 'Reaksiyon Boyunca İzle; Şüpheli Ürünü Yeniden Başlatma', keywords: ['reaksiyon boyunca izle', 'ürünü yeniden başlatma'] },
    { label: 'Kalp Hastalığı ve Önceki Reaksiyonu Bildir', keywords: ['kalp yetersizliği', 'önceki transfüzyon reaksiyonu'] }
  ],
  emergencyEquipment: [
    { label: 'Defibrilatörü Hazırla', keywords: ['defibrilatörü hazırla'], searchTerms: ['defibrilatör', 'defibrilasyon', 'şok cihazı', 'aed', 'ritim analiz'] },
    { label: 'Acil Yanıt / Resüsitasyon Ekibini Çağır', keywords: ['resüsitasyon ekibini çağır'], searchTerms: ['kardiyak arrest', 'kpr', 'kod çağrısı', 'arrest'] }
  ]
};

// --- CLINICAL DEEP SCENARIOS ---
export const CLINICAL_SCENARIOS = [
  {
    id: 'mh_crisis',
    title: 'Malign Hipertermi (MH) Krizi',
    badge: 'Hayati Acil',
    patient: { age: 28, sex: 'Erkek', weight: 80, height: 182, asa: 'ASA 1', operation: 'Açık Apandektomi (Sevofluran + Süksinilkolin)', history: 'Bilinmeyen genetik kas yatkınlığı' },
    symptoms: 'Aniden EtCO2 78 mmHg üzerine fırladı. Taşipne, aşırı taşikardi (148 bpm), jeneralize kas sertliği (masseter rijiditesi) ve vücut sıcaklığı 39.8°C\'ye tırmanıyor!',
    initialVitals: { hr: 148, bpSys: 160, bpDia: 98, spo2: 93, etco2: 78, ppeak: 29, temp: 39.8, bis: 42 },
    recoveryTargets: { hr: 96, bpSys: 124, bpDia: 76, spo2: 98, etco2: 37, ppeak: 20, temp: 37.0 },
    decayRates: { hr: 2.0, etco2: 1.8, temp: 0.2, spo2: -0.5 },
    seniorTip: 'MH PROTOKOLÜ: 1) Sevofluranı DERHAL kapat. 2) %100 O2 yüksek akış ver. 3) DANTROLEN (2.5 mg/kg = ~200 mg) yap. 4) Soğuk SF ile aktif soğut. 5) Yardım çağır.',
    idealSteps: [
      { step: 1, action: 'İnhalasyon Ajanını (Sevofluran) Derhal Kapat', rationale: 'Tetikleyici volatil gaz kesilmelidir.' },
      { step: 2, action: '%100 O2 Yüksek Akış ile Hiperventilasyon', rationale: 'Hiperkapni ve hipoksiyi düzeltmek için hiperventile edilir.' },
      { step: 3, action: 'Dantrolen IV Bolus (2.5 mg/kg)', rationale: 'Ryanodin reseptör kalsiyum salınımını durduran tek spesifik antidottur.' },
      { step: 4, action: 'Aktif Soğutma Protokolü', rationale: 'Hipertermiye bağlı hücresel hasarı engellemek için soğuk SF ve buz uygulanır.' },
      { step: 5, action: 'Kıdemli Uzman & Yardım Ekibi Çağır', rationale: 'Malign Hipertermi çok personelli resüsitasyon gerektirir.' }
    ],
    requiredActions: [
      { id: 'stop_gas', type: 'keyword', keywords: ['sevo', 'gaz', 'kapat', 'kes'], label: 'Sevofluran Kapat', impact: { etco2: -12, hr: -12, bpSys: -10, bpDia: -6 } },
      { id: 'o2_100', type: 'keyword', keywords: ['100', 'o2', 'hiperventile', 'oksijen'], label: '%100 O2 Ver', impact: { etco2: -12, spo2: +5, hr: -8 } },
      { id: 'dantrolene', type: 'drug', drugId: 'dantrolene', minDose: 150, label: 'Dantrolen (200 mg)', impact: { temp: -1.8, etco2: -16, hr: -24, bpSys: -20, bpDia: -12, ppeak: -7 } },
      { id: 'cooling', type: 'keyword', keywords: ['soğut', 'buz', 'soğuk sf'], label: 'Aktif Soğutma', impact: { temp: -1.0, hr: -8 } },
      { id: 'call_senior', type: 'keyword', keywords: ['yardım', 'uzman', 'çağır', 'ekip'], label: 'Yardım Çağır', impact: {}, optional: true }
    ],
    explanation: 'Malign Hipertermi (MH), tetikleyici gazlar (Sevofluran/İsofluran) veya Süksinilkolin ile tetiklenen genetik myopatik krizdir.'
  },
  {
    id: 'laryngospasm',
    title: 'Ağır Akut Laringospazm',
    badge: 'Havayolu Kriz',
    patient: { age: 7, sex: 'Kız', weight: 22, height: 118, asa: 'ASA 1', operation: 'Tonsillektomi & Adenoidektomi', history: 'Üst solunum yolu enfeksiyonu öyküsü' },
    symptoms: 'Ekstübasyon sonrası hastada aniden stridor, trakeal çekilmeler, sessiz göğüs ve SpO2 hızla %62 seviyesine çöküyor!',
    initialVitals: { hr: 165, bpSys: 138, bpDia: 88, spo2: 62, etco2: 12, ppeak: 46, temp: 36.7, bis: 85 },
    recoveryTargets: { hr: 108, bpSys: 108, bpDia: 68, spo2: 98, etco2: 36, ppeak: 18, temp: 36.7 },
    decayRates: { hr: 2.8, spo2: -2.5, bpSys: 1.5 },
    seniorTip: 'LARİNGOSPAZM PROTOKOLÜ: 1) Sıkı maske ile CPAP (%100 O2) uygula. 2) Larson çentiğine bastır. 3) Derinleştirmek için Propofol (15-20 mg) veya acil Süksinilkolin (10-20 mg) yap.',
    idealSteps: [
      { step: 1, action: 'Sıkı Maske + %100 O2 Pozitif Basınç (CPAP)', rationale: 'Vokal kordları pozitif basınçla açmaya çalışmak ilk adımdır.' },
      { step: 2, action: 'Larson Çentiği Basısı & Jaw-Thrust', rationale: 'Manidubula arkasından ağrılı uyaran reflex spazmı kırabilir.' },
      { step: 3, action: 'Propofol veya Süksinilkolin Bolus', rationale: 'Açılmayan spazmlarda larenks kaslarını gevşetmek için şarttır.' }
    ],
    requiredActions: [
      { id: 'cpap_o2', type: 'keyword', keywords: ['cpap', 'maske', '100', 'pozitif'], label: 'Sıkı Maske / %100 O2 CPAP', impact: { spo2: +16, etco2: +8, hr: -14, ppeak: -6 } },
      { id: 'larson', type: 'keyword', keywords: ['larson', 'çene', 'jaw'], label: 'Larson Çentiği Basısı', impact: { ppeak: -10, spo2: +10, etco2: +6, hr: -10 } },
      { id: 'propofol_deepen', type: 'drug', drugId: 'propofol', minDose: 15, label: 'Propofol (15-20 mg)', impact: { ppeak: -10, spo2: +8, etco2: +6, hr: -16, bpSys: -12, bpDia: -8 } },
      { id: 'succinylcholine_break', type: 'drug', drugId: 'succinylcholine', minDose: 10, label: 'Süksinilkolin (10-20 mg)', impact: { ppeak: -14, spo2: +14, etco2: +10, hr: -18, bpSys: -14, bpDia: -10 } }
    ],
    explanation: 'Pediatrik vakalarda laringospazm, vokal kortların koruyucu kapama refleksidir. Hipoksi hızla gelişir.'
  },
  {
    id: 'anaphylaxis',
    title: 'Anestezi İndüksiyon Anafilaksisi',
    badge: 'Şok & Kollaps',
    patient: { age: 45, sex: 'Kadın', weight: 70, height: 165, asa: 'ASA 2', operation: 'Kolesistektomi', history: 'Penisilin ve gıda alerjisi' },
    symptoms: 'Antibiyotik verildikten 2 dakika sonra: Ciddi hipotansiyon (42/22 mmHg), eritrodermi, bronkospazm (Ppeak 45 cmH2O)!',
    initialVitals: { hr: 152, bpSys: 42, bpDia: 22, spo2: 80, etco2: 18, ppeak: 45, temp: 36.5, bis: 38 },
    recoveryTargets: { hr: 98, bpSys: 116, bpDia: 70, spo2: 98, etco2: 35, ppeak: 20, temp: 36.5 },
    decayRates: { hr: 1.5, bpSys: -1.8, spo2: -1.2 },
    seniorTip: 'ANAFİLAKSİ TEK HAYAT KURTARICI İLACI ADRENALİNDİR! 0.05-0.1 mg IV titrasyonla yapın ve 1000 mL SF yükleyin.',
    idealSteps: [
      { step: 1, action: 'Alerjen İlancı/Antibiyotiği Kapat', rationale: 'Maruziyet durdurulmalıdır.' },
      { step: 2, action: 'Adrenalin IV Titrasyon (0.05 - 0.1 mg)', rationale: 'Vazokonstrüksiyon sağlar ve mast hücre degranülasyonunu durdurur.' },
      { step: 3, action: 'Hızlı SF Sıvı Yüklemesi (1000 mL)', rationale: 'Vasküler genişleme ve sıvı kaçışını kompanse eder.' },
      { step: 4, action: 'Kortikosteroid (Prednol/Deksametazon)', rationale: 'Geç faz reaksiyonları engeller.' }
    ],
    requiredActions: [
      { id: 'stop_allergen', type: 'keyword', keywords: ['alerjen', 'kes', 'antibiyotik', 'dur'], label: 'Alerjen İlancı Kes', impact: { hr: -8 } },
      { id: 'adrenaline', type: 'drug', drugId: 'adrenaline', minDose: 0.05, label: 'Adrenalin IV (0.05-0.1 mg)', impact: { bpSys: +48, bpDia: +30, hr: -24, ppeak: -18, spo2: +12, etco2: +11 } },
      { id: 'fluid_load', type: 'drug', drugId: 'fluid_sf', minDose: 500, label: '1000 mL SF Yükle', impact: { bpSys: +26, bpDia: +16, hr: -14, spo2: +4, etco2: +5 } },
      { id: 'dexamethasone', type: 'drug', drugId: 'dexamethasone', minDose: 4, label: 'Deksametazon', impact: { ppeak: -4, spo2: +2 } }
    ],
    explanation: 'Perioperatif anafilaksi masif histamin deşarjıdır. Birincil tedavi ADRENALİN + Sıvı yüklemesidir.'
  },
  {
    id: 'tension_pneumo',
    title: 'Tansiyon Pnömotoraks',
    badge: 'Mekanik Basınç Acili',
    patient: { age: 60, sex: 'Erkek', weight: 82, height: 178, asa: 'ASA 3', operation: 'Santral Kateter & Laparoskopi', history: 'KOAH ve amfizem' },
    symptoms: 'Ventilatörde aniden yüksek basınç alarmı (Ppeak >48 cmH2O), sağ akciğer solunum sesi yok, hipotansiyon (55/30 mmHg) ve trakea sola kaymış!',
    initialVitals: { hr: 142, bpSys: 55, bpDia: 30, spo2: 74, etco2: 21, ppeak: 48, temp: 36.6, bis: 45 },
    recoveryTargets: { hr: 94, bpSys: 116, bpDia: 72, spo2: 97, etco2: 35, ppeak: 20, temp: 36.6 },
    decayRates: { bpSys: -2.0, spo2: -1.5, ppeak: 1.2 },
    seniorTip: 'TANSİYON PNÖMOTORAKS TANI İLE MÜDAHALE GEREKTİRİR. 2. İnterkostal Aralık Midklaviküler hattan iğne dekompresyonu yapın!',
    idealSteps: [
      { step: 1, action: 'İğne Dekompresyonu (2. İKS Midklaviküler Hat)', rationale: 'Göğüs içi pozitif havayı derhal boşaltarak kalbe dönen kan akımını düzeltir.' },
      { step: 2, action: '%100 O2 Başlat', rationale: 'Doku hipoksisini önlemek için şarttır.' }
    ],
    requiredActions: [
      { id: 'needle_decomp', type: 'keyword', keywords: ['iğne', 'dekompresyon', '2. interkostal', 'torakostomi'], label: 'İğne Dekompresyonu', impact: { bpSys: +55, bpDia: +35, hr: -36, ppeak: -26, spo2: +16, etco2: +12 } },
      { id: 'o2_100', type: 'keyword', keywords: ['100', 'o2', 'oksijen'], label: '%100 O2 Başlat', impact: { spo2: +8, hr: -8 } }
    ],
    explanation: 'Tansiyon pnömotoraksta biriken hava kalbe venöz dönüşü engeller.'
  },
  {
    id: 'last_toxicity',
    title: 'Lokal Anestezi Toksisitesi (LAST)',
    badge: 'Kardiyo-Nöro Toksisite',
    patient: { age: 50, sex: 'Kadın', weight: 65, height: 160, asa: 'ASA 2', operation: 'Infraclavicular Blok', history: '20 mL %0.5 Bupivakain bloğu' },
    symptoms: 'Blok sonrası 3. dakikada: Dilde uyuşma, metalik tat, ardından nöbet, ventriküler aritmi ve ciddi hipotansiyon!',
    initialVitals: { hr: 155, bpSys: 58, bpDia: 32, spo2: 84, etco2: 22, ppeak: 24, temp: 36.6, bis: 30 },
    recoveryTargets: { hr: 96, bpSys: 112, bpDia: 68, spo2: 98, etco2: 35, ppeak: 19, temp: 36.6 },
    decayRates: { hr: 1.8, bpSys: -1.5, spo2: -1.0 },
    seniorTip: 'LAST SPESİFİK ANTİDOTU %20 INTRALIPID EMÜLSİYONDUR! (1.5 mL/kg bolus = ~100 mL).',
    idealSteps: [
      { step: 1, action: 'Intralipid %20 Emülsiyon Bolus (1.5 mL/kg)', rationale: 'Lokal anesteziği dokulardan süpürür (Lipid Sink teorisi).' },
      { step: 2, action: '%100 O2 & Havayolu Güvenliği', rationale: 'Hipoksi ve asidoz toksisiteyi ağırlaştırır.' }
    ],
    requiredActions: [
      { id: 'intralipid', type: 'drug', drugId: 'lipid_emulsion', minDose: 80, label: 'Intralipid %20 (100 mL)', impact: { bpSys: +50, bpDia: +32, hr: -45, etco2: +10, ppeak: -4 } },
      { id: 'airway_sec', type: 'keyword', keywords: ['entübe', '100', 'o2', 'havayolu'], label: '%100 O2 Güvenliği', impact: { spo2: +13, etco2: +3, hr: -10 } }
    ],
    explanation: 'Bupivakain miyokard ve beyin sodyum kanallarını bloke eder. %20 Intralipid ilacı hapsederek temizler.'
  },
  {
    id: 'massive_hemorrhage',
    title: 'Masif İntraoperatif Kanama',
    badge: 'Kanama & Dolaşım',
    completionThreshold: 7,
    patient: { age: 68, sex: 'Erkek', weight: 78, height: 172, asa: 'ASA 3', operation: 'Revizyon kalça artroplastisi', history: 'Antikoagülan kullanımı; ameliyat öncesi ekip tarafından değerlendirilmiş' },
    symptoms: 'Cerrahi alanda hızla artan kanama ve aspiratör haznesinde biriken kanla birlikte nabız yükseliyor, tansiyon düşüyor. Periferik perfüzyon zayıf; sıcaklık ve EtCO2 düşme eğiliminde. Ekipten kanama kaynağını doğrulaması ve kan kaybını tahmin etmesi isteniyor.',
    initialVitals: { hr: 138, bpSys: 68, bpDia: 38, spo2: 96, etco2: 24, ppeak: 18, temp: 35.2, bis: 48 },
    recoveryTargets: { hr: 94, bpSys: 110, bpDia: 66, spo2: 98, etco2: 34, ppeak: 18, temp: 36.4 },
    decayRates: { hr: 1.2, bpSys: -1.4, bpDia: -0.8, etco2: -0.5, temp: -0.1 },
    seniorTip: 'EĞİTİM SENARYOSU: Cerrahi ekibe kanamayı hemen bildirin ve yardım çağırın; kurumun masif kanama protokolü ile kan bankası sürecini başlatın. Damar yolu, ısı kaybı, kan gazı/hemogram/koagülasyon ve kalsiyum izlemini ekip talimatıyla koordine edin. Kan ürünü seçimi ve transfüzyon kararı uzman ekip ve yerel protokole aittir.',
    idealSteps: [
      { step: 1, action: 'Kanama ve dolaşım bozulmasını ekibe hemen bildir; yardım çağır', rationale: 'Erken ekip iletişimi, cerrahi kanama kontrolü ve resüsitasyonun eşgüdümünü sağlar.' },
      { step: 2, action: 'Kan bankasıyla iletişim kur ve yerel masif kanama protokolünü etkinleştir', rationale: 'Kan ürünleri ve laboratuvar desteği kurum protokolüne göre koordine edilmelidir.' },
      { step: 3, action: 'Kanama kontrolü, ısıtma ve seri laboratuvar izlemini koordine et', rationale: 'Hipotermi ve gelişen koagülopati kanamayı ağırlaştırabilir; takip ekip kararıyla sürdürülür.' },
      { step: 4, action: 'Hasta kimliği ve kan ürünü kontrolünü çift kişiyle doğrula', rationale: 'Transfüzyon güvenliği için hasta-ürün eşleşmesi kritik önemdedir.' },
      { step: 5, action: 'Girişim sonrası hemodinami ve yanıtı yeniden değerlendir', rationale: 'Müdahalelerin etkisi ve devam eden kan kaybı düzenli yeniden değerlendirilmelidir.' },
      { step: 6, action: 'Antikoagülan öyküsünü, son doz zamanını ve böbrek fonksiyonunu ekiple doğrula', rationale: 'İlaç öyküsü ve örnek/laboratuvar sonuçları kanama değerlendirmesine bağlam sağlar; geri çevirme kararı uzman ekibe aittir.' },
      { step: 7, action: 'Kan gazı ve seri laboratuvar eğilimini klinik bulgularla yeniden değerlendir', rationale: 'Tek bir örnek, örnekleme zamanı ve hasta yanıtından ayrı yorumlanmamalıdır.' }
    ],
    requiredActions: [
      { id: 'hemorrhage_team', type: 'keyword', keywords: ['kanama', 'yardım', 'cerrahi ekip'], label: 'Kanamayı bildir ve yardım çağır', impact: { bpSys: 4 }, optional: true },
      { id: 'massive_transfusion_protocol', type: 'keyword', keywords: ['masif kanama', 'kan bankası', 'transfüzyon protokolü'], label: 'Kan bankası / masif kanama protokolü', impact: { bpSys: 22, bpDia: 12, hr: -20, etco2: 5 } },
      { id: 'hemorrhage_monitoring', type: 'keyword', keywords: ['ısıtma', 'kan gazı', 'koagülasyon', 'kanama odağı'], label: 'Kanama kontrolü ve izlem koordinasyonu', impact: { temp: 1.0, etco2: 4, bpSys: 6, bpDia: 4 } },
      { id: 'hemorrhage_identity', type: 'keyword', keywords: ['ürün kontrol', 'kimlik doğrula'], label: 'Hasta ve kan ürünü kimliğini doğrula', impact: {} },
      { id: 'hemorrhage_reassess', type: 'keyword', keywords: ['hemodinami yeniden değerlendir', 'yanıtı tekrar değerlendir'], label: 'Hemodinami ve yanıtı yeniden değerlendir', impact: { bpSys: 10, bpDia: 6, hr: -12 } },
      { id: 'hemorrhage_medication_review', type: 'keyword', keywords: ['antikoagülan öyküsü', 'son doz zamanını', 'böbrek fonksiyonunu'], label: 'Antikoagülan ve son doz öyküsünü doğrula', impact: {} },
      { id: 'hemorrhage_lab_review', type: 'keyword', keywords: ['kan gazı ve laboratuvarı klinik bulgularla birlikte değerlendir'], label: 'Kan gazı ve laboratuvar eğilimini yeniden değerlendir', impact: {} }
    ],
    explanation: 'Bu vaka ekip iletişimi, kan bankası koordinasyonu ve fizyolojik izlemi çalıştıran bir eğitim simülasyonudur; gerçek transfüzyon kararları yerel protokol ve yetkili klinik ekip tarafından verilir.'
  },
  {
    id: 'difficult_airway',
    title: 'Zor Havayolu ve Oksijenizasyon Güçlüğü',
    badge: 'Havayolu Acili',
    completionThreshold: 7,
    patient: { age: 54, sex: 'Kadın', weight: 92, height: 158, asa: 'ASA 3', operation: 'Elektif tiroid cerrahisi', history: 'Önceki anestezi kaydında zor maske ventilasyonu notu; boyun hareketi kısıtlı' },
    symptoms: 'İndüksiyon sonrası ilk entübasyon girişimi başarısız. Maske ventilasyonunda göğüs hareketi yetersiz, SpO2 düşüyor ve kapnografi dalgası zayıflıyor. Tekrarlayan girişimler yerine ekip planı ve oksijenizasyonun önceliklendirilmesi gerekiyor.',
    initialVitals: { hr: 128, bpSys: 104, bpDia: 62, spo2: 76, etco2: 18, ppeak: 38, temp: 36.5, bis: 55 },
    recoveryTargets: { hr: 86, bpSys: 118, bpDia: 72, spo2: 98, etco2: 36, ppeak: 20, temp: 36.5 },
    decayRates: { hr: 1, bpSys: -0.6, spo2: -1.1, etco2: -0.4, ppeak: 0.5 },
    seniorTip: 'EĞİTİM SENARYOSU: Yardım çağırın, oksijenizasyonu sürdürün ve deneyimli anestezi ekibinin zor havayolu algoritmasına geçmesini sağlayın. Tekrarlayan girişimlerin riskini değerlendirin; uygun kurtarma havayolu ve sonraki adımlar yerel zor havayolu protokolüne göre belirlenmelidir.',
    idealSteps: [
      { step: 1, action: 'Zor havayolunu ilan et ve deneyimli yardım çağır', rationale: 'Ekip üyelerinin erken haberdar edilmesi seçeneklerin ve görev paylaşımının netleşmesini sağlar.' },
      { step: 2, action: 'Oksijenizasyonu sürdür; maske, devre ve kapnografi bulgularını kontrol et', rationale: 'Öncelik havayolu girişiminden bağımsız olarak oksijen sunumunu korumaktır.' },
      { step: 3, action: 'Tekrarlayan girişimleri sınırla; kurtarma havayolu planını ekiple doğrula', rationale: 'Girişim sayısı ve sonraki adım güncel zor havayolu algoritmasıyla belirlenmelidir.' },
      { step: 4, action: 'Oksijenizasyon sağlanamıyorsa kurumun acil havayolu planına geçişi bildir', rationale: 'Bu karar uzman ekip ve yerel acil havayolu protokolüyle yönetilir.' },
      { step: 5, action: 'Olayı ve kullanılan havayolu araçlarını kayıt altına al', rationale: 'Devir, takip ve gelecekteki anestezi planı için kayıt önemlidir.' },
      { step: 6, action: 'Lateks alerjisini ekibe bildir; ekipman hazırlığını doğrula', rationale: 'Alerji ve malzeme seçimi zor havayolu planıyla birlikte ele alınmalıdır.' },
      { step: 7, action: 'Kan gazı ve oksijenasyon eğilimini klinik bulgularla yeniden değerlendir', rationale: 'Örnekleme zamanı ve hastanın oksijenizasyon/ventilasyon yanıtı birlikte yorumlanmalıdır.' }
    ],
    requiredActions: [
      { id: 'airway_help', type: 'keyword', keywords: ['zor havayolu', 'yardım çağır', 'anestezi ekibi'], label: 'Zor havayolu ekibini çağır', impact: { hr: -8 }, optional: true },
      { id: 'airway_oxygenation', type: 'keyword', keywords: ['oksijenizasyon', 'maske ventilasyon', 'maske'], label: 'Oksijenizasyon ve ventilasyonu değerlendir', impact: { spo2: 12, etco2: 6, hr: -10 } },
      { id: 'airway_equipment_check', type: 'keyword', keywords: ['tüp konumu', 'devre kontrol'], label: 'Tüp ve devreyi kontrol et', impact: { ppeak: -8 } },
      { id: 'airway_rescue_plan', type: 'keyword', keywords: ['kurtarma havayolu', 'supraglottik', 'acil havayolu planı'], label: 'Kurtarma havayolu planını doğrula', impact: { spo2: 8, ppeak: -8, etco2: 8, hr: -14 } },
      { id: 'airway_reassess', type: 'keyword', keywords: ['yanıtı yeniden değerlendir', 'kapnografi dalgası'], label: 'Oksijenizasyon yanıtını yeniden değerlendir', impact: { spo2: 3, etco2: 4, hr: -8 } },
      { id: 'airway_allergy_check', type: 'keyword', keywords: ['lateks alerjisini', 'lateks alerjisi', 'alerji ve malzeme'], label: 'Lateks alerjisini ve ekipman hazırlığını doğrula', impact: {} },
      { id: 'airway_lab_review', type: 'keyword', keywords: ['kan gazı ve laboratuvarı klinik bulgularla birlikte değerlendir'], label: 'Kan gazı ve oksijenasyon eğilimini yeniden değerlendir', impact: {} }
    ],
    explanation: 'Bu eğitim vakası ekip koordinasyonu ve zor havayolu algoritmasını tanımaya yöneliktir. Havayolu girişimleri yalnızca yetkin klinik ekip ve kurum protokolleriyle yürütülmelidir.'
  },
  {
    id: 'severe_bronchospasm',
    title: 'İntraoperatif Ağır Bronkospazm',
    badge: 'Ventilasyon Krizi',
    completionThreshold: 7,
    patient: { age: 41, sex: 'Erkek', weight: 84, height: 176, asa: 'ASA 2', operation: 'Laparoskopik apendektomi', history: 'Astım öyküsü; indüksiyondan sonra havayolu basınçları yükseliyor' },
    symptoms: 'Ventilatörde ekspiratuvar akım uzuyor, hışıltı ve yüksek basınç alarmı var. EtCO2 yükselirken SpO2 düşmeye başlıyor. Tüp kıvrılması, sekresyon, devre sorunu ve bronkospazm ekip tarafından sistematik biçimde değerlendirilmeli.',
    initialVitals: { hr: 132, bpSys: 112, bpDia: 68, spo2: 86, etco2: 58, ppeak: 42, temp: 36.4, bis: 46 },
    recoveryTargets: { hr: 90, bpSys: 118, bpDia: 72, spo2: 97, etco2: 38, ppeak: 21, temp: 36.4 },
    decayRates: { hr: 1, bpSys: -0.4, spo2: -0.8, etco2: 1.1, ppeak: 1 },
    seniorTip: 'EĞİTİM SENARYOSU: Anestezi uzmanına haber verin; oksijenasyonu desteklerken devre, tüp konumu ve açıklığını kontrol edin. Bronkospazm tedavisi ile ilaç seçimi/dozu uzman tarafından, hastanın klinik durumu ve yerel protokole göre belirlenmelidir.',
    idealSteps: [
      { step: 1, action: 'Anestezi ekibine haber ver ve oksijenizasyonu destekle', rationale: 'Hızlı ekip değerlendirmesi ve oksijen desteği önceliklidir.' },
      { step: 2, action: 'Devre, tüp konumu/açıklığı ve ventilatör dalga biçimlerini kontrol et', rationale: 'Mekanik nedenler bronkospazmı taklit edebilir veya eşlik edebilir.' },
      { step: 3, action: 'Bronkospazm tedavisini uzman istemiyle hazırla/uygula', rationale: 'İlaç ve uygulama kararı klinik ekipçe verilmeli, yanıt izlenmelidir.' },
      { step: 4, action: 'EtCO2, havayolu basıncı, SpO2 ve hemodinamiyi yeniden değerlendir', rationale: 'Ventilasyon ve dolaşım değişiklikleri tedavi yanıtını gösterir.' },
      { step: 5, action: 'Düzelme yoksa alternatif nedenleri ve daha ileri desteği ekiple değerlendir', rationale: 'Süregelen obstrüksiyonda ayırıcı tanı ve üst düzey yardım gerekir.' },
      { step: 6, action: 'Astım kontrolünü ve son kurtarıcı inhaler kullanımını ekiple doğrula', rationale: 'Öykü ve yakın dönem semptomlar olayın bağlamını ve ekip değerlendirmesini destekler.' },
      { step: 7, action: 'Kan gazı ve ventilasyon eğilimini havayolu basınçlarıyla birlikte değerlendir', rationale: 'Örnekleme zamanı, EtCO₂ ve ventilatör ölçümleri klinik ekiple birlikte yorumlanmalıdır.' }
    ],
    requiredActions: [
      { id: 'bronchospasm_support', type: 'keyword', keywords: ['oksijen', 'o2'], label: 'Oksijen desteğini başlat', impact: { spo2: 6, hr: -6 } },
      { id: 'bronchospasm_check', type: 'keyword', keywords: ['devre kontrol', 'tüp konumu', 'tüp açıklığı'], label: 'Tüp ve devreyi kontrol et', impact: { ppeak: -8, etco2: -5 } },
      { id: 'bronchodilator_plan', type: 'keyword', keywords: ['bronkodilatör', 'bronkospazm tedavisi', 'uzman istemi'], label: 'Uzman istemiyle bronkospazm tedavisi', impact: { ppeak: -11, spo2: 6, etco2: -10, hr: -20 } },
      { id: 'bronchospasm_reassess', type: 'keyword', keywords: ['etco2 ve basınçları izle', 'ventilasyon yanıtını değerlendir'], label: 'EtCO2 ve havayolu basınçlarını yeniden değerlendir', impact: { ppeak: -3, etco2: -4, hr: -10 } },
      { id: 'bronchospasm_escalate', type: 'keyword', keywords: ['alternatif nedenleri değerlendir', 'daha ileri destek'], label: 'Yanıt yoksa alternatifleri ve ileri desteği değerlendir', impact: {} },
      { id: 'bronchospasm_history', type: 'keyword', keywords: ['astım öyküsü', 'kurtarıcı inhaler'], label: 'Astım öyküsünü ve son ilaç kullanımını doğrula', impact: {} },
      { id: 'bronchospasm_lab_review', type: 'keyword', keywords: ['kan gazı ve laboratuvarı klinik bulgularla birlikte değerlendir'], label: 'Kan gazı ve ventilasyon eğilimini yeniden değerlendir', impact: {} }
    ],
    explanation: 'Bu senaryo hava yolu ekipmanı kontrolü, bronkospazmın tanınması ve uzmanla iletişimi çalıştırır; ilaç ve doz seçimi vaka bazında klinisyen tarafından yapılmalıdır.'
  },
  {
    id: 'high_neuraxial_block',
    title: 'Yüksek Nöraksiyel Blokta Dolaşım ve Solunum Desteği',
    badge: 'Obstetrik Acil',
    completionThreshold: 7,
    patient: { age: 29, sex: 'Kadın', weight: 74, height: 164, asa: 'ASA 2', operation: 'Sezaryen; spinal anestezi sonrası', history: 'Gebeliğin 38. haftası; blok sonrası hızla yükselen uyuşma ve nefes darlığı' },
    symptoms: 'Hasta ellerinde uyuşma ve nefes alamama hissi bildiriyor; konuşması zayıflıyor, bradikardi ve ciddi hipotansiyon gelişiyor. Oksijenlenme başlangıçta korunmuş olsa da ventilasyon ve bilinç yakından izlenmeli.',
    initialVitals: { hr: 48, bpSys: 62, bpDia: 34, spo2: 92, etco2: 27, ppeak: 20, temp: 36.3, bis: 58 },
    recoveryTargets: { hr: 82, bpSys: 112, bpDia: 68, spo2: 98, etco2: 34, ppeak: 18, temp: 36.4 },
    decayRates: { hr: -1, bpSys: -1.2, bpDia: -0.8, spo2: -0.4, etco2: -0.3 },
    seniorTip: 'EĞİTİM SENARYOSU: Anestezi uzmanı ve obstetrik ekibi hemen çağırın; anne hava yolu, solunum ve dolaşımını destekleyin. Gebelikte pozisyon ve hemodinamik müdahaleler uzman ekipçe, obstetrik ve kurum protokolüne uygun yönetilmelidir.',
    idealSteps: [
      { step: 1, action: 'Yüksek blok şüphesini anestezi ve obstetrik ekibe bildir; yardım çağır', rationale: 'Solunum kaslarını ve dolaşımı etkileyebilen blok hızla kötüleşebilir.' },
      { step: 2, action: 'Havayolu, solunum, bilinç ve oksijenlenmeyi sürekli değerlendir', rationale: 'Solunum yetersizliği gelişirse erken tanı ve ekip desteği gerekir.' },
      { step: 3, action: 'Gebeliğe uygun pozisyon ve dolaşım desteğini ekip talimatıyla koordine et', rationale: 'Anne ve fetüsün güvenliği için pozisyon ve hemodinamik plan uzman ekipçe belirlenmelidir.' },
      { step: 4, action: 'Vazopressör/diğer ilaçları yalnızca uzman istemiyle hazırla', rationale: 'İlaç seçimi ve titrasyonu hasta yanıtı ile yerel protokole göre klinisyen tarafından yapılır.' },
      { step: 5, action: 'Anne ve fetüs yanıtını izleyip üst düzey bakım devrini planla', rationale: 'Stabilizasyon sonrası izlem ve devir koordinasyonu gerekir.' },
      { step: 6, action: 'Gebelik hipertansiyonu, kullanılan ilaçlar ve alerji kaydını ekipçe doğrula', rationale: 'Eşlik eden hastalık, ilaç ve alerji bilgisi klinik ekibin değerlendirmesine bağlam sağlar.' },
      { step: 7, action: 'Kan gazı ve anne/fetüs izlem eğilimini birlikte yeniden değerlendir', rationale: 'Örnekleme zamanı ve gebeliğe özgü fizyoloji uzman ekipçe dikkate alınmalıdır.' }
    ],
    requiredActions: [
      { id: 'high_block_help', type: 'keyword', keywords: ['anestezi ekibi', 'obstetrik ekip', 'yardım çağır'], label: 'Anestezi/obstetrik ekibi çağır', impact: { hr: 5, bpSys: 4 }, optional: true },
      { id: 'high_block_airway', type: 'keyword', keywords: ['havayolu', 'solunum desteği', 'oksijen', 'o2'], label: 'Havayolu ve solunumu değerlendir', impact: { spo2: 5, etco2: 6 } },
      { id: 'high_block_circulation', type: 'keyword', keywords: ['sol yan', 'pozisyon', 'dolaşım desteği'], label: 'Pozisyon ve dolaşım desteğini koordine et', impact: { bpSys: 28, bpDia: 18, hr: 18 } },
      { id: 'high_block_medication', type: 'keyword', keywords: ['uzman istemiyle vazopressör', 'ilaç istemi'], label: 'İlaç hazırlığını uzman istemiyle koordine et', impact: { bpSys: 18, bpDia: 12, hr: 12 } },
      { id: 'high_block_reassess', type: 'keyword', keywords: ['anne ve fetüs yanıtını izle', 'üst düzey bakım devri'], label: 'Anne/fetüs yanıtını izle ve devri planla', impact: { spo2: 1, hr: 4 } },
      { id: 'high_block_history', type: 'keyword', keywords: ['gebelik hipertansiyonu', 'ilaç ve alerji kaydı'], label: 'Gebelik hastalıklarını, ilaç ve alerjileri doğrula', impact: {} },
      { id: 'high_block_lab_review', type: 'keyword', keywords: ['kan gazı ve laboratuvarı klinik bulgularla birlikte değerlendir'], label: 'Kan gazı ve klinik eğilimi birlikte değerlendir', impact: {} }
    ],
    explanation: 'Bu eğitim vakası, gebelikte yüksek nöraksiyel blok şüphesinde hızlı ekip çağrısı ve ABC değerlendirmesine odaklanır. İlaç ve pozisyon kararları uzman ekibe aittir.'
  },
  {
    id: 'transfusion_reaction',
    title: 'Ameliyat Sırasında Akut Transfüzyon Reaksiyonu',
    badge: 'Transfüzyon Güvenliği',
    completionThreshold: 7,
    patient: { age: 57, sex: 'Erkek', weight: 81, height: 174, asa: 'ASA 3', operation: 'Kolorektal cerrahi; kan ürünü infüzyonu sırasında', history: 'Kanama nedeniyle transfüzyon başlatılmış; ürün ve hasta kimliği doğrulanmalı' },
    symptoms: 'Kan ürünü infüzyonu sürerken ani ateş, titreme, dispne, oksijen satürasyonunda düşme ve hipotansiyon gelişiyor. Transfüzyon reaksiyonu olasılığında ürün güvenliği, hasta değerlendirmesi ve hızlı bildirim birlikte yürütülmeli.',
    initialVitals: { hr: 132, bpSys: 78, bpDia: 46, spo2: 86, etco2: 27, ppeak: 26, temp: 39.1, bis: 48 },
    recoveryTargets: { hr: 92, bpSys: 114, bpDia: 68, spo2: 97, etco2: 35, ppeak: 20, temp: 37.3 },
    decayRates: { hr: 1, bpSys: -1, bpDia: -0.6, spo2: -0.7, temp: 0.1 },
    seniorTip: 'EĞİTİM SENARYOSU: Transfüzyonu hemen durdurup anestezi/cerrahi ekibine ve kan bankasına haber verin. Hastayı ve ürünü tanımlama bilgileriyle kontrol edin; damar yolu ve örnek/ürün işlemlerini kurum transfüzyon reaksiyonu protokolüne göre sürdürün. Ürün yeniden başlatılmaz; tedavi ve incelemeler uzman ekipçe yönetilir.',
    idealSteps: [
      { step: 1, action: 'Transfüzyonu durdur ve hastanın ABC bulgularını değerlendir', rationale: 'Şüpheli reaksiyonda ilk adım maruziyeti durdurmak ve hastayı değerlendirmektir.' },
      { step: 2, action: 'Anestezi ekibini ve kan bankasını derhal bilgilendir', rationale: 'Hızlı bildirim reaksiyon değerlendirmesi ve ürün izlenebilirliğini başlatır.' },
      { step: 3, action: 'Hasta-ürün kimlik ve etiket eşleşmesini ekip prosedürüyle doğrula', rationale: 'Kimlik/ürün uyumsuzluğu acil olarak dışlanmalıdır.' },
      { step: 4, action: 'Damar yolu, örnekler ve ürün torbasını yerel reaksiyon protokolüne göre yönet', rationale: 'Örnek ve ürünlerin korunması inceleme ve hemovijilans için gereklidir.' },
      { step: 5, action: 'Solunum, dolaşım, sıcaklık ve idrar çıkışını izle; yeniden başlatma', rationale: 'Reaksiyonun tipi ve şiddeti klinik ekipçe değerlendirilir; şüpheli ürün tekrar kullanılmaz.' },
      { step: 6, action: 'Kalp yetersizliği ve önceki reaksiyon öyküsünü ekibe bildir', rationale: 'Eşlik eden hastalık ve önceki reaksiyonlar inceleme ve izlem planına bağlam sağlar.' },
      { step: 7, action: 'Kan gazı ve seri laboratuvarı klinik gidişle birlikte gözden geçir', rationale: 'Sonuçlar örnekleme zamanı, bazal değerler ve klinik bulgularla birlikte değerlendirilmelidir.' }
    ],
    requiredActions: [
      { id: 'reaction_stop', type: 'keyword', keywords: ['transfüzyonu durdur', 'kan ürününü kes', 'infüzyonu durdur'], label: 'Transfüzyonu durdur', impact: { temp: -0.6, hr: -12, ppeak: -3 } },
      { id: 'reaction_access', type: 'keyword', keywords: ['damar yolunu protokole göre açık tut', 'yeni set'], label: 'Damar yolunu kurum protokolüne göre yönet', impact: { bpSys: 8, bpDia: 4 } },
      { id: 'reaction_notify', type: 'keyword', keywords: ['kan bankası', 'transfüzyon reaksiyonu', 'anestezi ekibi'], label: 'Kan bankası ve ekibe haber ver', impact: { bpSys: 14, bpDia: 8, spo2: 6, etco2: 4 } },
      { id: 'reaction_verify', type: 'keyword', keywords: ['kimlik doğrula', 'ürün kontrol', 'örnekleri gönder', 'ürün torbası'], label: 'Hasta/ürün doğrulama ve protokol işlemleri', impact: { hr: -10 } },
      { id: 'reaction_monitor', type: 'keyword', keywords: ['reaksiyon boyunca izle', 'ürünü yeniden başlatma', 'vital bulguları izle'], label: 'Hastayı izle ve ürünü yeniden başlatma', impact: { temp: -0.9, bpSys: 12, bpDia: 8, spo2: 5, hr: -14, ppeak: -3, etco2: 4 } },
      { id: 'reaction_history', type: 'keyword', keywords: ['kalp yetersizliği', 'önceki transfüzyon reaksiyonu'], label: 'Kalp hastalığı ve önceki reaksiyon öyküsünü bildir', impact: {} },
      { id: 'reaction_lab_review', type: 'keyword', keywords: ['kan gazı ve laboratuvarı klinik bulgularla birlikte değerlendir'], label: 'Kan gazı ve laboratuvarı klinik gidişle birlikte değerlendir', impact: {} }
    ],
    explanation: 'Bu eğitim senaryosu şüpheli akut reaksiyonun tanınması ve hemovijilans adımlarına yöneliktir. Kan ürünüyle ilgili tüm işlemler kurum protokolü ve yetkili ekip gözetiminde yapılmalıdır.'
  },
  {
    id: 'perioperative_aspiration',
    title: 'Perioperatif Aspirasyon Şüphesi',
    badge: 'Havayolu Acili',
    completionThreshold: 5,
    patient: { age: 46, sex: 'Kadın', weight: 72, height: 166, asa: 'ASA 2', operation: 'Acil laparoskopik cerrahi; indüksiyon dönemi', history: 'Acil açlık süresi kısıtlı; reflü öyküsü' },
    symptoms: 'İndüksiyon sırasında ağız içinde mide içeriği fark ediliyor; öksürük, oksijen satürasyonunda düşme ve havayolu basıncında artış gelişiyor.',
    initialVitals: { hr: 122, bpSys: 108, bpDia: 66, spo2: 84, etco2: 30, ppeak: 36, temp: 36.5, bis: 52 },
    recoveryTargets: { hr: 88, bpSys: 118, bpDia: 72, spo2: 97, etco2: 36, ppeak: 21, temp: 36.5 },
    decayRates: { hr: 0.6, bpSys: -0.5, spo2: -1, etco2: -0.3, ppeak: 0.4 },
    seniorTip: 'EĞİTİM SENARYOSU: Olayı yüksek sesle bildirin, anestezi ekibini çağırın; aspirasyon ve havayolu/oksijenasyon desteğini ekip ve kurum protokolüne göre koordine edin.',
    idealSteps: [
      { step: 1, action: 'Aspirasyon şüphesini duyur ve anestezi ekibini çağır', rationale: 'Erken bildirim, havayolu ve aspirasyon yönetiminin ekipçe başlamasını sağlar.' },
      { step: 2, action: 'Aspirasyon ve havayolu desteğini ekip talimatıyla koordine et', rationale: 'Aspirasyon materyali ve havayolu müdahaleleri yetkili klinik ekibin planına göre yürütülmelidir.' },
      { step: 3, action: 'Oksijenasyon ve ventilasyon desteğine yardım et', rationale: 'Hipoksemi ve ventilasyon güçlüğü sürekli değerlendirme gerektirir.' },
      { step: 4, action: 'Kapnografi, oksijen satürasyonu ve havayolu basıncını izle', rationale: 'Birden fazla izlem bulgusu klinik gidişi ve ekip kararını destekler.' },
      { step: 5, action: 'Girişim sonrası solunum yanıtını yeniden değerlendir ve kaydet', rationale: 'Yanıtın ve olay zaman çizgisinin kaydı bakım devri için önemlidir.' }
    ],
    requiredActions: [
      { id: 'aspiration_call', type: 'keyword', keywords: ['aspirasyon ekibini çağır'], label: 'Aspirasyon şüphesini bildir ve ekibi çağır', impact: { hr: -3 }, optional: true },
      { id: 'aspiration_support', type: 'keyword', keywords: ['aspirasyon ve havayolu desteğini koordine et'], label: 'Aspirasyon/havayolu desteğini koordine et', impact: { ppeak: -10, spo2: 4, hr: -8 } },
      { id: 'aspiration_oxygen', type: 'keyword', keywords: ['oksijenasyon desteğine yardım et'], label: 'Oksijenasyon desteğine yardım et', impact: { spo2: 7, hr: -12 } },
      { id: 'aspiration_monitor', type: 'keyword', keywords: ['kapnografi ve basınçları izle'], label: 'Kapnografi ve havayolu basıncını izle', impact: { etco2: 4 } },
      { id: 'aspiration_reassess', type: 'keyword', keywords: ['solunum yanıtını yeniden değerlendir'], label: 'Solunum yanıtını yeniden değerlendir', impact: { spo2: 2, ppeak: -5, hr: -10, etco2: 2 } }
    ],
    quickActions: [
      { label: 'Aspirasyon Ekibini Çağır', keywords: ['aspirasyon ekibini çağır'] },
      { label: 'Havayolu Desteğini Koordine Et', keywords: ['aspirasyon ve havayolu desteğini koordine et'] },
      { label: 'Oksijenasyon Desteğine Yardım Et', keywords: ['oksijenasyon desteğine yardım et'] },
      { label: 'Kapnografi ve Basınçları İzle', keywords: ['kapnografi ve basınçları izle'] },
      { label: 'Solunum Yanıtını Yeniden Değerlendir', keywords: ['solunum yanıtını yeniden değerlendir'] }
    ],
    explanation: 'Aspirasyon şüphesi tanı ve yönetim için anestezi ekibi ile kurumun havayolu/aspirasyon protokolünü gerektirir.'
  },
  {
    id: 'pacu_opioid_ventilatory_impairment',
    title: 'Derlenmede Opioide Bağlı Solunum Baskılanması',
    badge: 'Postop Solunum',
    completionThreshold: 5,
    patient: { age: 67, sex: 'Erkek', weight: 80, height: 174, asa: 'ASA 3', operation: 'Abdominal cerrahi sonrası derlenme ünitesi', history: 'Obstrüktif uyku apnesi; opioid analjezi uygulanmış' },
    symptoms: 'Derlenmede hasta giderek uyukluyor; solunumu yüzeyselleşiyor, apne araları ve oksijen satürasyonunda düşme gözleniyor.',
    initialVitals: { hr: 58, bpSys: 102, bpDia: 64, spo2: 86, etco2: 58, ppeak: 15, temp: 36.2, bis: 74 },
    recoveryTargets: { hr: 76, bpSys: 116, bpDia: 70, spo2: 97, etco2: 39, ppeak: 15, temp: 36.4 },
    decayRates: { hr: -0.4, bpSys: -0.5, spo2: -1.3, etco2: 1.2 },
    seniorTip: 'EĞİTİM SENARYOSU: Derhal anestezi ekibini haberdar edin, havayolu/ventilasyon desteğine yardım edin ve hastayı yakın izleyin. İlaç ve ileri tedavi kararları yetkili ekip tarafından verilir.',
    idealSteps: [
      { step: 1, action: 'Solunum baskılanmasını fark et ve anestezi ekibini çağır', rationale: 'Sedasyon ve ventilasyon kötüleşmesi hızlı ekip değerlendirmesi gerektirir.' },
      { step: 2, action: 'Havayolu ve ventilasyon desteğine ekip talimatıyla yardım et', rationale: 'Havayolu desteği hastanın durumuna ve yetkili ekibin kararına göre sağlanır.' },
      { step: 3, action: 'Oksijen satürasyonu ile ventilasyonu birlikte izle', rationale: 'Oksijen satürasyonu tek başına ventilasyonu göstermeyebilir; uygun izlem ekiple sürdürülmelidir.' },
      { step: 4, action: 'Sedasyon ve solunum eğilimini sık aralıklarla yeniden değerlendir', rationale: 'Yanıtın ve kötüleşmenin erken fark edilmesi bakımın sürdürülmesine yardımcı olur.' },
      { step: 5, action: 'Son opioid zamanını ve ek sedatifleri ekibe bildir', rationale: 'İlaç zaman çizgisi klinik değerlendirme için bağlam sağlar.' }
    ],
    requiredActions: [
      { id: 'opioid_call', type: 'keyword', keywords: ['solunum baskılanmasını bildir'], label: 'Solunum baskılanmasını bildir', impact: { hr: 4 } },
      { id: 'opioid_support', type: 'keyword', keywords: ['havayolu ventilasyon desteğine yardım et'], label: 'Havayolu/ventilasyon desteğine yardım et', impact: { spo2: 8, etco2: -12, hr: 8, bpSys: 8 } },
      { id: 'opioid_monitor', type: 'keyword', keywords: ['satürasyon ve ventilasyonu izle'], label: 'Satürasyon ve ventilasyonu birlikte izle', impact: {} },
      { id: 'opioid_reassess', type: 'keyword', keywords: ['sedasyon ve solunumu yeniden değerlendir'], label: 'Sedasyon ve solunumu yeniden değerlendir', impact: { spo2: 3, etco2: -7, hr: 6, bpSys: 6 } },
      { id: 'opioid_med_history', type: 'keyword', keywords: ['opioid ve sedatif zamanlarını bildir'], label: 'Opioid/sedatif zamanlarını bildir', impact: {} }
    ],
    quickActions: [
      { label: 'Solunum Baskılanmasını Bildir', keywords: ['solunum baskılanmasını bildir'] },
      { label: 'Havayolu/Ventilasyona Yardım Et', keywords: ['havayolu ventilasyon desteğine yardım et'] },
      { label: 'Satürasyon ve Ventilasyonu İzle', keywords: ['satürasyon ve ventilasyonu izle'] },
      { label: 'Sedasyon/Solunumu Yeniden Değerlendir', keywords: ['sedasyon ve solunumu yeniden değerlendir'] },
      { label: 'İlaç Zamanlarını Bildir', keywords: ['opioid ve sedatif zamanlarını bildir'] }
    ],
    explanation: 'Derlenmede opioid ilişkili solunum baskılanması riski, ekip çağrısı, uygun solunum izlemi ve yetkili ekibin desteğini koordine etmeye odaklanır.'
  },
  {
    id: 'residual_neuromuscular_block',
    title: 'Derlenmede Rezidüel Nöromüsküler Blok',
    badge: 'Postop Havayolu',
    completionThreshold: 5,
    patient: { age: 51, sex: 'Kadın', weight: 68, height: 162, asa: 'ASA 2', operation: 'Laparoskopik jinekolojik cerrahi; derlenme ünitesi', history: 'Genel anestezi ve nöromüsküler blokör kullanımı' },
    symptoms: 'Hasta uyanık görünmesine karşın öksürüğü zayıf, başını kaldırmakta ve derin nefes almakta güçlük çekiyor; solunum yüzeysel ve SpO2 düşüyor.',
    initialVitals: { hr: 96, bpSys: 112, bpDia: 70, spo2: 90, etco2: 48, ppeak: 16, temp: 36.1, bis: 82 },
    recoveryTargets: { hr: 80, bpSys: 118, bpDia: 72, spo2: 98, etco2: 38, ppeak: 16, temp: 36.3 },
    decayRates: { spo2: -0.8, etco2: 0.6 },
    seniorTip: 'EĞİTİM SENARYOSU: Anestezi ekibini çağırın, havayolu ve ventilasyonu destekleyin. Kantitatif nöromüsküler izlem ve geri döndürme planının doğrulanmasını uzman ekiple koordine edin.',
    idealSteps: [
      { step: 1, action: 'Kas güçsüzlüğünü bildir ve anestezi ekibini çağır', rationale: 'Rezidüel blok şüphesi havayolu güvenliği ve ventilasyon açısından değerlendirilmelidir.' },
      { step: 2, action: 'Havayolu açıklığı ve solunum desteğine yardım et', rationale: 'Yetersiz kas gücü solunum ve koruyucu refleksleri etkileyebilir.' },
      { step: 3, action: 'Kantitatif nöromüsküler izlem ölçümünü ekipçe doğrula', rationale: 'Nöromüsküler toparlanma klinik görünümle tek başına güvenilir biçimde belirlenemez.' },
      { step: 4, action: 'Geri döndürme planını ve uygulama kaydını ekipçe kontrol et', rationale: 'İlaç ve doz kararları sorumlu anestezi uzmanı tarafından yönetilir.' },
      { step: 5, action: 'Solunum gücü ve oksijenasyonu yeniden değerlendir', rationale: 'İzlem ve yeniden değerlendirme, derlenme güvenliği için sürdürülmelidir.' }
    ],
    requiredActions: [
      { id: 'nmb_call', type: 'keyword', keywords: ['rezidüel blok şüphesini bildir'], label: 'Rezidüel blok şüphesini bildir', impact: {} },
      { id: 'nmb_support', type: 'keyword', keywords: ['havayolu ve solunuma destek ol'], label: 'Havayolu/solunuma destek ol', impact: { spo2: 5, etco2: -5, hr: -8 } },
      { id: 'nmb_quantitative', type: 'keyword', keywords: ['kantitatif nöromüsküler ölçümü doğrula'], label: 'Kantitatif nöromüsküler ölçümü doğrula', impact: {} },
      { id: 'nmb_plan', type: 'keyword', keywords: ['geri döndürme planını doğrula'], label: 'Geri döndürme planını ekipçe doğrula', impact: {} },
      { id: 'nmb_reassess', type: 'keyword', keywords: ['solunum gücü ve oksijenasyonu değerlendir'], label: 'Solunum gücü ve oksijenasyonu değerlendir', impact: { spo2: 3, etco2: -5, hr: -8 } }
    ],
    quickActions: [
      { label: 'Rezidüel Blok Şüphesini Bildir', keywords: ['rezidüel blok şüphesini bildir'] },
      { label: 'Havayolu/Solunuma Destek Ol', keywords: ['havayolu ve solunuma destek ol'] },
      { label: 'Kantitatif Ölçümü Doğrula', keywords: ['kantitatif nöromüsküler ölçümü doğrula'] },
      { label: 'Geri Döndürme Planını Doğrula', keywords: ['geri döndürme planını doğrula'] },
      { label: 'Solunum ve Oksijenasyonu Değerlendir', keywords: ['solunum gücü ve oksijenasyonu değerlendir'] }
    ],
    explanation: 'Bu vaka derlenme döneminde rezidüel blok farkındalığı, kantitatif izlemin önemi ve havayolu desteğinin koordinasyonunu öğretir.'
  },
  {
    id: 'postoperative_stroke',
    title: 'Derlenmede Akut İnme Bulguları',
    badge: 'Nörolojik Acil',
    completionThreshold: 5,
    patient: { age: 72, sex: 'Erkek', weight: 76, height: 170, asa: 'ASA 3', operation: 'Kalça artroplastisi sonrası derlenme', history: 'Atriyal fibrilasyon; antikoagülan öyküsü teyit edilmeli' },
    symptoms: 'Derlenmede yeni yüz asimetrisi, tek taraflı güçsüzlük ve konuşmada bozulma fark ediliyor; bulguların başlangıç zamanı netleştirilmeli.',
    initialVitals: { hr: 108, bpSys: 168, bpDia: 92, spo2: 95, etco2: 34, ppeak: 16, temp: 36.4, bis: 84 },
    recoveryTargets: { hr: 90, bpSys: 146, bpDia: 84, spo2: 97, etco2: 35, ppeak: 16, temp: 36.5 },
    decayRates: { hr: 0.2 },
    seniorTip: 'EĞİTİM SENARYOSU: Kurumun inme yanıtını hemen etkinleştirin. Son normal görülme zamanını kaydedin ve yeni nörolojik bulguları acil ekibe iletin.',
    idealSteps: [
      { step: 1, action: 'Yeni nörolojik bulguları fark edip inme yanıtını etkinleştir', rationale: 'Zamana duyarlı inme değerlendirmesi geciktirilmemelidir.' },
      { step: 2, action: 'Son normal görülme zamanını doğrula ve kaydet', rationale: 'Zaman bilgisi klinik değerlendirme ve sonraki kararlar için kritiktir.' },
      { step: 3, action: 'Bulguları ve başlangıç zamanını acil ekibe aktar', rationale: 'Yapılandırılmış hızlı iletişim ekip yanıtını destekler.' },
      { step: 4, action: 'Oksijenasyon ve vital bulguları izle', rationale: 'Eş zamanlı fizyolojik değişiklikler ekibe iletilmelidir.' },
      { step: 5, action: 'İlaç/antikoagülan öyküsünü ve olay kaydını hazırla', rationale: 'İlaç öyküsü ve kayıtlar değerlendirme ekibine aktarılmalıdır.' }
    ],
    requiredActions: [
      { id: 'stroke_activate', type: 'keyword', keywords: ['inme yanıtını etkinleştir'], label: 'İnme yanıtını etkinleştir', impact: {} },
      { id: 'stroke_time', type: 'keyword', keywords: ['son normal zamanını kaydet'], label: 'Son normal zamanını kaydet', impact: {} },
      { id: 'stroke_report', type: 'keyword', keywords: ['bulguları acil ekibe aktar'], label: 'Bulguları acil ekibe aktar', impact: {} },
      { id: 'stroke_monitor', type: 'keyword', keywords: ['oksijenasyon ve vital bulguları izle'], label: 'Oksijenasyon ve vital bulguları izle', impact: {} },
      { id: 'stroke_history', type: 'keyword', keywords: ['antikoagülan ve ilaç öyküsünü hazırla'], label: 'Antikoagülan/ilaç öyküsünü hazırla', impact: {} }
    ],
    quickActions: [
      { label: 'İnme Yanıtını Etkinleştir', keywords: ['inme yanıtını etkinleştir'] },
      { label: 'Son Normal Zamanını Kaydet', keywords: ['son normal zamanını kaydet'] },
      { label: 'Bulguları Acil Ekibe Aktar', keywords: ['bulguları acil ekibe aktar'] },
      { label: 'Vital Bulguları İzle', keywords: ['oksijenasyon ve vital bulguları izle'] },
      { label: 'Antikoagülan Öyküsünü Hazırla', keywords: ['antikoagülan ve ilaç öyküsünü hazırla'] }
    ],
    explanation: 'Yeni fokal nörolojik bulgular acil klinik değerlendirme gerektirir; bu eğitim akışı kurumun inme kodunun yerine geçmez.'
  },
  {
    id: 'perioperative_pulmonary_embolism',
    title: 'Ani Hipoksemi ve Pulmoner Emboli Şüphesi',
    badge: 'Postop Dolaşım',
    completionThreshold: 5,
    patient: { age: 64, sex: 'Kadın', weight: 74, height: 164, asa: 'ASA 3', operation: 'Diz artroplastisi sonrası derlenme', history: 'Venöz tromboemboli risk etmenleri; profilaksi kaydı gözden geçirilmeli' },
    symptoms: 'Derlenmede aniden dispne, taşikardi ve oksijen satürasyonunda düşme gelişiyor; EtCO₂ düşüyor ve tansiyon gerilemeye başlıyor.',
    initialVitals: { hr: 136, bpSys: 86, bpDia: 52, spo2: 82, etco2: 20, ppeak: 18, temp: 36.6, bis: 82 },
    recoveryTargets: { hr: 98, bpSys: 110, bpDia: 66, spo2: 95, etco2: 30, ppeak: 18, temp: 36.6 },
    decayRates: { hr: 0.8, bpSys: -0.9, spo2: -0.9, etco2: -0.5 },
    seniorTip: 'EĞİTİM SENARYOSU: Ani değişikliği ve emboli olasılığını acil klinik ekibe bildirin; oksijenasyon ve monitör desteğini ekip talimatıyla sürdürün. Tanı ve tedavi uzman ekibin sorumluluğundadır.',
    idealSteps: [
      { step: 1, action: 'Ani solunum/dolaşım değişikliğini bildir ve acil yardım çağır', rationale: 'Ani hipoksemi ve hipotansiyon hızlı ekip değerlendirmesi gerektirir.' },
      { step: 2, action: 'Oksijenasyon desteğini ekip talimatıyla sürdür', rationale: 'Hipoksemiye yönelik destek yetkili ekip ve kurum protokolüne göre koordine edilir.' },
      { step: 3, action: 'EtCO₂, SpO₂ ve tansiyon eğilimini birlikte izle', rationale: 'Birden fazla monitör eğiliminin birlikte aktarılması önemlidir.' },
      { step: 4, action: 'Tromboemboli risklerini ve cerrahi zaman çizgisini bildir', rationale: 'Risk ve yakın dönem cerrahi bilgileri klinik değerlendirmeye katkı sağlar.' },
      { step: 5, action: 'Yanıtı tekrar değerlendir ve acil bakım devrini hazırla', rationale: 'Değişimin seyri ve bakım devri eksiksiz aktarılmalıdır.' }
    ],
    requiredActions: [
      { id: 'pe_call', type: 'keyword', keywords: ['ani değişikliği bildir ve yardım çağır'], label: 'Ani değişikliği bildir ve yardım çağır', impact: { hr: -6 }, optional: true },
      { id: 'pe_oxygen', type: 'keyword', keywords: ['oksijenasyon desteğini sürdür'], label: 'Oksijenasyon desteğini sürdür', impact: { spo2: 10, hr: -14, etco2: 4 } },
      { id: 'pe_monitor', type: 'keyword', keywords: ['etco2 spo2 ve tansiyonu izle'], label: 'EtCO₂, SpO₂ ve tansiyonu izle', impact: {} },
      { id: 'pe_risk', type: 'keyword', keywords: ['tromboemboli riskini bildir'], label: 'Tromboemboli riskini bildir', impact: {} },
      { id: 'pe_handoff', type: 'keyword', keywords: ['yanıtı değerlendir ve devri hazırla'], label: 'Yanıtı değerlendir ve devri hazırla', impact: { bpSys: 18, bpDia: 10, spo2: 3, etco2: 6, hr: -18 } }
    ],
    quickActions: [
      { label: 'Ani Değişikliği Bildir / Yardım Çağır', keywords: ['ani değişikliği bildir ve yardım çağır'] },
      { label: 'Oksijenasyon Desteğini Sürdür', keywords: ['oksijenasyon desteğini sürdür'] },
      { label: 'Monitör Eğilimlerini İzle', keywords: ['etco2 spo2 ve tansiyonu izle'] },
      { label: 'Tromboemboli Riskini Bildir', keywords: ['tromboemboli riskini bildir'] },
      { label: 'Yanıt ve Bakım Devrini Hazırla', keywords: ['yanıtı değerlendir ve devri hazırla'] }
    ],
    explanation: 'Bu senaryo akut pulmoner emboli tanısı koydurmaz; ani hipoksemi ve dolaşım bozulmasında erken eskalasyon ve ekip iletişimi pratiğidir.'
  },
  {
    id: 'postoperative_delirium',
    title: 'İleri Yaş Hastada Derlenme Deliryumu',
    badge: 'Postop Nörolojik',
    completionThreshold: 5,
    patient: { age: 79, sex: 'Kadın', weight: 62, height: 158, asa: 'ASA 3', operation: 'Abdominal cerrahi sonrası derlenme', history: 'Hafif bilişsel bozukluk; işitme cihazı kullanıyor' },
    symptoms: 'Hasta derlenmede dalgalanan dikkat, yönelim bozukluğu ve ajitasyon gösteriyor; monitör kablolarını çıkarmaya çalışıyor.',
    initialVitals: { hr: 112, bpSys: 154, bpDia: 84, spo2: 91, etco2: 36, ppeak: 16, temp: 37.2, bis: 78 },
    recoveryTargets: { hr: 88, bpSys: 130, bpDia: 74, spo2: 96, etco2: 36, ppeak: 16, temp: 36.9 },
    decayRates: { hr: 0.4, spo2: -0.3 },
    seniorTip: 'EĞİTİM SENARYOSU: Hastayı yaralanmaya karşı güvenli tutun, değişikliği anestezi ekibine bildirin ve oksijenasyon, vital bulgular, ağrı ve temel geri döndürülebilir etmenlerin değerlendirilmesine yardımcı olun.',
    idealSteps: [
      { step: 1, action: 'Yeni konfüzyon/ajitasyonu ekibe bildir', rationale: 'Yeni mental durum değişikliği klinik değerlendirme gerektirir.' },
      { step: 2, action: 'Hastayı düşme ve cihaz çekme riskine karşı güvenli tut', rationale: 'Sakin, gözetimli çevre hastanın yaralanma riskini azaltmaya yardımcı olur.' },
      { step: 3, action: 'Oksijenasyon, vital bulgular ve ağrı durumunu bildir', rationale: 'Temel fizyolojik sorunlar ekip tarafından değerlendirilmelidir.' },
      { step: 4, action: 'Gözlük/işitme cihazı ve bazal bilişsel durumu doğrula', rationale: 'Duyusal destek ve hastanın bazal durumunun bilinmesi değerlendirmeyi destekler.' },
      { step: 5, action: 'Başlangıç zamanını ve seyri kaydedip bakım devrini yap', rationale: 'Deliryumun dalgalanan seyri ve başlangıç zamanı devirde aktarılmalıdır.' }
    ],
    requiredActions: [
      { id: 'delirium_report', type: 'keyword', keywords: ['mental durum değişikliğini bildir'], label: 'Mental durum değişikliğini bildir', impact: {} },
      { id: 'delirium_safety', type: 'keyword', keywords: ['hastayı yaralanmaya karşı güvenli tut'], label: 'Hastayı yaralanmaya karşı güvenli tut', impact: { hr: -8 } },
      { id: 'delirium_basics', type: 'keyword', keywords: ['oksijenasyon vital ve ağrıyı değerlendir'], label: 'Oksijenasyon, vital ve ağrıyı değerlendir', impact: { spo2: 5, hr: -14, bpSys: -18, bpDia: -8 } },
      { id: 'delirium_baseline', type: 'keyword', keywords: ['duyusal destek ve bazali doğrula'], label: 'Duyusal desteği ve bazal durumu doğrula', impact: {} },
      { id: 'delirium_handoff', type: 'keyword', keywords: ['başlangıcı kaydet ve devret'], label: 'Başlangıç zamanını kaydet ve devret', impact: {} }
    ],
    quickActions: [
      { label: 'Mental Durum Değişikliğini Bildir', keywords: ['mental durum değişikliğini bildir'] },
      { label: 'Hastayı Güvenli Tut', keywords: ['hastayı yaralanmaya karşı güvenli tut'] },
      { label: 'Oksijenasyon/Vital/Ağrıyı Değerlendir', keywords: ['oksijenasyon vital ve ağrıyı değerlendir'] },
      { label: 'Duyusal Destek ve Bazali Doğrula', keywords: ['duyusal destek ve bazali doğrula'] },
      { label: 'Başlangıcı Kaydet ve Devret', keywords: ['başlangıcı kaydet ve devret'] }
    ],
    explanation: 'Bu eğitim vakası yeni mental durum değişikliğini güvenli biçimde fark etme, temel değerlendirmeyi ekiple koordine etme ve devir kaydına odaklanır.'
  },
  {
    id: 'perioperative_hypothermia',
    title: 'Perioperatif Hipotermi ve Titreme',
    badge: 'Isı Yönetimi',
    completionThreshold: 5,
    patient: { age: 63, sex: 'Erkek', weight: 70, height: 169, asa: 'ASA 2', operation: 'Uzun süren ürolojik cerrahi sonrası derlenme', history: 'Uzun operasyon; ameliyathane ısı kaybı riski' },
    symptoms: 'Derlenmede hasta belirgin titriyor; ölçülen sıcaklık 35°C altında ve oksijen tüketimi artmış görünüyor.',
    initialVitals: { hr: 104, bpSys: 118, bpDia: 72, spo2: 94, etco2: 34, ppeak: 16, temp: 34.6, bis: 80 },
    recoveryTargets: { hr: 82, bpSys: 120, bpDia: 74, spo2: 97, etco2: 36, ppeak: 16, temp: 36.4 },
    decayRates: { hr: 0.2, temp: -0.15 },
    seniorTip: 'EĞİTİM SENARYOSU: Sıcaklığı uygun yöntemle yeniden ölçüp trendi bildirin; aktif ısıtma ve transfer planını kurum protokolüne göre ekipçe koordine edin.',
    idealSteps: [
      { step: 1, action: 'Düşük sıcaklığı doğrula ve anestezi ekibine bildir', rationale: 'Ölçümün ve sıcaklık eğiliminin doğrulanması yönetim planını destekler.' },
      { step: 2, action: 'Aktif ısıtmayı kurum protokolüne göre başlatmaya yardım et', rationale: 'Aktif ısıtma ve güvenli ekipman kullanımı ekip talimatıyla uygulanmalıdır.' },
      { step: 3, action: 'Sıcaklık ve vital bulguların eğilimini izle', rationale: 'Isıtma yanıtı ve eşlik eden fizyolojik değişiklikler izlenmelidir.' },
      { step: 4, action: 'Isıtma cihazı ve örtülerin güvenli yerleşimini kontrol et', rationale: 'Cihazın doğru ve güvenli kullanımı cilt/ısı kaynaklı yaralanma riskini önlemeye yardımcı olur.' },
      { step: 5, action: 'Transfer öncesi sıcaklığı ve devam planını devret', rationale: 'Isı yönetimi bakım devrinde sürdürülmelidir.' }
    ],
    requiredActions: [
      { id: 'hypothermia_confirm', type: 'keyword', keywords: ['sıcaklığı doğrula ve bildir'], label: 'Sıcaklığı doğrula ve bildir', impact: {} },
      { id: 'hypothermia_warm', type: 'keyword', keywords: ['aktif ısıtmayı koordine et'], label: 'Aktif ısıtmayı koordine et', impact: { temp: 1.4, hr: -14, spo2: 3 } },
      { id: 'hypothermia_monitor', type: 'keyword', keywords: ['sıcaklık ve vital eğilimini izle'], label: 'Sıcaklık/vital eğilimini izle', impact: { temp: 0.2 } },
      { id: 'hypothermia_safety', type: 'keyword', keywords: ['ısıtma cihazı güvenliğini kontrol et'], label: 'Isıtma cihazı güvenliğini kontrol et', impact: {} },
      { id: 'hypothermia_handoff', type: 'keyword', keywords: ['sıcaklık planını devret'], label: 'Sıcaklık planını devret', impact: {} }
    ],
    quickActions: [
      { label: 'Sıcaklığı Doğrula ve Bildir', keywords: ['sıcaklığı doğrula ve bildir'] },
      { label: 'Aktif Isıtmayı Koordine Et', keywords: ['aktif ısıtmayı koordine et'] },
      { label: 'Sıcaklık/Vital Eğilimini İzle', keywords: ['sıcaklık ve vital eğilimini izle'] },
      { label: 'Isıtıcı Güvenliğini Kontrol Et', keywords: ['ısıtma cihazı güvenliğini kontrol et'] },
      { label: 'Isı Planını Devret', keywords: ['sıcaklık planını devret'] }
    ],
    explanation: 'Perioperatif ısı yönetimi ölçüm, ekipman güvenliği, aktif ısıtma koordinasyonu ve bakım devrini içerir.'
  },
  {
    id: 'postoperative_visual_loss',
    title: 'Derlenmede Yeni Görme Kaybı',
    badge: 'Postop Acil Değerlendirme',
    completionThreshold: 5,
    patient: { age: 58, sex: 'Erkek', weight: 88, height: 180, asa: 'ASA 3', operation: 'Uzun süreli prone omurga cerrahisi sonrası', history: 'Uzun operasyon; yüz/göz basısı ve pozisyon kayıtları gözden geçirilmeli' },
    symptoms: 'Hasta uyandığında bir gözünde bulanık görme ve görme alanı kaybı olduğunu bildiriyor; yakınması yeni başlamış.',
    initialVitals: { hr: 92, bpSys: 138, bpDia: 82, spo2: 97, etco2: 36, ppeak: 17, temp: 36.4, bis: 80 },
    recoveryTargets: { hr: 82, bpSys: 128, bpDia: 78, spo2: 98, etco2: 36, ppeak: 17, temp: 36.4 },
    decayRates: {},
    seniorTip: 'EĞİTİM SENARYOSU: Yeni görme yakınmasını acil olarak anestezi ve cerrahi ekibe iletin; başlangıç zamanını kaydedin ve hızlı uzman değerlendirmesini koordine edin.',
    idealSteps: [
      { step: 1, action: 'Yeni görme değişikliğini hemen anestezi ve cerrahi ekibe bildir', rationale: 'Ameliyat sonrası yeni görme kaybı gecikmeden değerlendirilmelidir.' },
      { step: 2, action: 'Yakınmanın başlangıç zamanını ve tarafını kaydet', rationale: 'Zaman ve taraf bilgisi uzman değerlendirmesi için temel veridir.' },
      { step: 3, action: 'Pozisyon, yüz/göz basısı ve operasyon süresini bildir', rationale: 'İntraoperatif pozisyon bilgisi değerlendirme ekibine aktarılmalıdır.' },
      { step: 4, action: 'Vital bulguları ve eşlik eden nörolojik belirtileri izle', rationale: 'Eşlik eden bulgular ve fizyolojik durum ekipçe değerlendirilir.' },
      { step: 5, action: 'Acil uzman değerlendirmesini ve güvenli bakım devrini koordine et', rationale: 'Tanı ve tedavi için uygun uzman ekip değerlendirmesi gerekir.' }
    ],
    requiredActions: [
      { id: 'vision_report', type: 'keyword', keywords: ['görme kaybını hemen bildir'], label: 'Görme kaybını hemen bildir', impact: {} },
      { id: 'vision_time', type: 'keyword', keywords: ['başlangıç zamanını kaydet'], label: 'Başlangıç zamanını kaydet', impact: {} },
      { id: 'vision_position', type: 'keyword', keywords: ['pozisyon ve operasyon süresini aktar'], label: 'Pozisyon/operasyon süresini aktar', impact: {} },
      { id: 'vision_monitor', type: 'keyword', keywords: ['vital ve nörolojik bulguları izle'], label: 'Vital ve nörolojik bulguları izle', impact: {} },
      { id: 'vision_consult', type: 'keyword', keywords: ['acil uzman değerlendirmesini koordine et'], label: 'Acil uzman değerlendirmesini koordine et', impact: {} }
    ],
    quickActions: [
      { label: 'Görme Kaybını Hemen Bildir', keywords: ['görme kaybını hemen bildir'] },
      { label: 'Başlangıç Zamanını Kaydet', keywords: ['başlangıç zamanını kaydet'] },
      { label: 'Pozisyon/Operasyon Bilgisini Aktar', keywords: ['pozisyon ve operasyon süresini aktar'] },
      { label: 'Vital/Nörolojik Bulguları İzle', keywords: ['vital ve nörolojik bulguları izle'] },
      { label: 'Acil Uzman Değerlendirmesini Koordine Et', keywords: ['acil uzman değerlendirmesini koordine et'] }
    ],
    explanation: 'Yeni görme kaybı acil klinik değerlendirme gerektirir; simülasyon spesifik tanı koymaz veya tedavi önermez.'
  },
  {
    id: 'perioperative_cardiac_arrest',
    title: 'Ameliyathane / Derlenmede Kardiyak Arrest',
    badge: 'Resüsitasyon',
    completionThreshold: 5,
    patient: { age: 61, sex: 'Kadın', weight: 70, height: 163, asa: 'ASA 3', operation: 'Ameliyat sonrası derlenme alanı', history: 'Yeni yanıtsızlık ve normal olmayan solunum; ekip çağrısı gecikmemeli' },
    symptoms: 'Hasta yanıtsız hale geliyor, normal solunumu ve nabzı alınamıyor; monitör ritmi acil ekip değerlendirmesi gerektiriyor.',
    initialVitals: { hr: 32, bpSys: 42, bpDia: 24, spo2: 58, etco2: 12, ppeak: 18, temp: 36.1, bis: 10 },
    recoveryTargets: { hr: 88, bpSys: 106, bpDia: 64, spo2: 96, etco2: 34, ppeak: 18, temp: 36.2 },
    decayRates: { hr: -0.4, bpSys: -0.7, spo2: -0.8, etco2: -0.3 },
    seniorTip: 'EĞİTİM SENARYOSU: Kurumun acil yanıtını/kod çağrısını etkinleştirin, eğitim ve yerel protokole göre resüsitasyon ekibine yardım edin ve defibrilatörü hazır edin.',
    idealSteps: [
      { step: 1, action: 'Kod çağrısını etkinleştir ve acil ekibi çağır', rationale: 'Kardiyak arrest şüphesinde hızlı ekip aktivasyonu gerekir.' },
      { step: 2, action: 'Eğitim ve kurum protokolüne göre CPR desteğine başla', rationale: 'Resüsitasyon yalnızca eğitim ve kurum algoritması çerçevesinde yürütülmelidir.' },
      { step: 3, action: 'Defibrilatörü ve acil ekipmanı hazırla; ritim değerlendirmesine yardım et', rationale: 'Ekipman hazırlığı ve ritim kontrolü ekip liderinin yönlendirmesiyle yapılır.' },
      { step: 4, action: 'Havayolu/oksijenasyon desteğini ekiple koordine et', rationale: 'Havayolu ve ventilasyon müdahaleleri resüsitasyon ekibince koordine edilir.' },
      { step: 5, action: 'Olay zamanlarını ve bakım devrini kaydet', rationale: 'Zaman çizelgesi ve yapılan işlemler resüsitasyon sonrası devir için gereklidir.' }
    ],
    requiredActions: [
      { id: 'arrest_code', type: 'keyword', keywords: ['kod çağrısını etkinleştir'], label: 'Kod çağrısını etkinleştir', impact: {} },
      { id: 'arrest_cpr', type: 'keyword', keywords: ['protokole göre cpr desteği'], label: 'Protokole göre CPR desteği', impact: { hr: 38, bpSys: 38, bpDia: 22, etco2: 14 } },
      { id: 'arrest_defib', type: 'keyword', keywords: ['defibrilatörü hazırla'], label: 'Defibrilatörü hazırla', impact: { hr: 12, bpSys: 14, bpDia: 10 } },
      { id: 'arrest_airway', type: 'keyword', keywords: ['havayolu oksijenasyon desteğini koordine et'], label: 'Havayolu/oksijenasyon desteğini koordine et', impact: { spo2: 28, etco2: 6 } },
      { id: 'arrest_document', type: 'keyword', keywords: ['olay zamanlarını kaydet'], label: 'Olay zamanlarını kaydet', impact: {} }
    ],
    quickActions: [
      { label: 'Kod Çağrısını Etkinleştir', keywords: ['kod çağrısını etkinleştir'] },
      { label: 'Protokole Göre CPR Desteği', keywords: ['protokole göre cpr desteği'] },
      { label: 'Defibrilatörü Hazırla', keywords: ['defibrilatörü hazırla'] },
      { label: 'Havayolu/Oksijenasyonu Koordine Et', keywords: ['havayolu oksijenasyon desteğini koordine et'] },
      { label: 'Olay Zamanlarını Kaydet', keywords: ['olay zamanlarını kaydet'] }
    ],
    explanation: 'Bu senaryo yalnızca eğitim ve kurumun resüsitasyon protokolüne göredir; gerçek olayda kod ekibi ve güncel eğitim algoritması izlenmelidir.'
  },
  {
    id: 'perioperative_allergy_reaction',
    title: 'Perioperatif Alerjen Maruziyeti',
    badge: 'Alerji / Ekip Güvenliği',
    completionThreshold: 4,
    patient: { age: 36, sex: 'Kadın', weight: 68, height: 164, asa: 'ASA 2', operation: 'Elektif jinekolojik cerrahi', history: 'Önceki ameliyatta lateks teması sonrası kaşıntı ve ürtiker; notlar arasında ilaç alerjisi belirsizliği' },
    symptoms: 'Yeni antibiyotik uygulamasından kısa süre sonra yaygın kızarıklık ve ürtiker görülüyor; tansiyon düşme eğiliminde, havayolu basıncı yükseliyor. Hasta öyküsünde penisilin sonrası dudak şişmesi notu var.',
    initialVitals: { hr: 118, bpSys: 86, bpDia: 52, spo2: 91, etco2: 30, ppeak: 28, temp: 36.6, bis: 48 },
    recoveryTargets: { hr: 86, bpSys: 116, bpDia: 70, spo2: 98, etco2: 36, ppeak: 20, temp: 36.6 },
    decayRates: { bpSys: -1.2, bpDia: -0.8, spo2: -0.4, ppeak: 0.3 },
    seniorTip: 'EĞİTİM SENARYOSU: Maruziyeti ekipçe durdurma/ doğrulama, yardım çağırma, havayolu-solunum-dolaşımın yakından izlenmesi ve kurumun anafilaksi algoritmasının yetkili ekipçe uygulanmasını koordine edin. Bu vaka ilaç dozu önermez.',
    idealSteps: [
      { step: 1, action: 'Şüpheli tetikleyiciyi ve uygulama zamanını ekibe bildir', rationale: 'Zaman ilişkisi ve olası tetikleyici ekip değerlendirmesine bağlam sağlar.' },
      { step: 2, action: 'Yardım çağır ve kurum anafilaksi yanıtını başlat', rationale: 'Ekip aktivasyonu ve kurum algoritmasının izlenmesi gerekir.' },
      { step: 3, action: 'Havayolu, solunum, dolaşım ve monitör trendlerini izle', rationale: 'Tepkinin şiddeti ve seyri seri klinik değerlendirmeyle izlenir.' },
      { step: 4, action: 'Alerji/lateks öyküsünü doğrula ve kaydet', rationale: 'Gelecek bakım ve malzeme seçimi için reaksiyon öyküsü kaydı önemlidir.' }
    ],
    requiredActions: [
      { id: 'allergy_trigger', type: 'keyword', keywords: ['alerjeni kes', 'tetikleyiciyi bildir'], label: 'Olası tetikleyiciyi durdurma/doğrulama sürecini ekiple başlat', impact: { hr: -8, ppeak: -2 } },
      { id: 'allergy_help', type: 'keyword', keywords: ['yardım çağır', 'anafilaksi yanıtını başlat'], label: 'Yardım çağır ve kurum yanıtını başlat', impact: {} },
      { id: 'allergy_monitor', type: 'keyword', keywords: ['havayolu solunum dolaşımı izle', 'vital bulguları izle'], label: 'ABC ve monitör eğilimlerini izle', impact: { bpSys: 20, bpDia: 12, spo2: 5, ppeak: -5, hr: -18, etco2: 4 } },
      { id: 'allergy_record', type: 'keyword', keywords: ['alerji öyküsünü kaydet', 'lateks alerjisini bildir'], label: 'Alerji ve reaksiyon öyküsünü doğrula/kaydet', impact: {} }
    ],
    quickActions: [
      { label: 'Tetikleyiciyi Ekipçe Doğrula', keywords: ['tetikleyiciyi bildir'] },
      { label: 'Yardım Çağır / Yanıtı Başlat', keywords: ['anafilaksi yanıtını başlat'] },
      { label: 'ABC ve Monitörü İzle', keywords: ['havayolu solunum dolaşımı izle'] },
      { label: 'Alerji Öyküsünü Kaydet', keywords: ['alerji öyküsünü kaydet'] }
    ],
    explanation: 'Kurgusal eğitim vakasıdır. Gerçek klinik yönetim yerel protokol ve uzman ekip tarafından yürütülmelidir.'
  },
  {
    id: 'operating_room_fire',
    title: 'Ameliyathane Yangını / Duman Olayı',
    badge: 'Ameliyathane Güvenliği',
    completionThreshold: 5,
    patient: { age: 43, sex: 'Erkek', weight: 75, height: 176, asa: 'ASA 2', operation: 'Baş-boyun cerrahisi; elektrokoter kullanımı', history: 'Oksijen kaynağı ve enerji cihazları aynı cerrahi alanda' },
    symptoms: 'Cerrahi örtü yakınında duman ve alev fark ediliyor; hasta havayolunun ve çevredeki yanıcı materyalin etkilenme olasılığı var.',
    initialVitals: { hr: 118, bpSys: 126, bpDia: 76, spo2: 89, etco2: 32, ppeak: 22, temp: 36.5, bis: 50 },
    recoveryTargets: { hr: 88, bpSys: 120, bpDia: 74, spo2: 97, etco2: 36, ppeak: 18, temp: 36.5 },
    decayRates: { spo2: -0.8, hr: 0.5, ppeak: 0.3 },
    seniorTip: 'EĞİTİM SENARYOSU: Yangını yüksek sesle duyurun ve kurumun ameliyathane yangın yanıtını başlatın. Oksijen/enerji kaynağı, yanıcı materyal ve havayolu adımları eğitimli ekip tarafından yerel protokole göre yönetilmelidir.',
    idealSteps: [
      { step: 1, action: 'Yangını duyur ve ameliyathane yangın yanıtını başlat', rationale: 'Açık iletişim ve ekip aktivasyonu yangın güvenliği yanıtını başlatır.' },
      { step: 2, action: 'Oksijen ve enerji kaynaklarının yönetimini sorumlu ekiple koordine et', rationale: 'Kaynak kontrolü yetkili ekip ve tesisin yangın algoritmasına göre yapılmalıdır.' },
      { step: 3, action: 'Yanıcı materyal ve söndürme adımlarına ekip talimatıyla yardım et', rationale: 'Söndürme ve örtülerin yönetimi kurum prosedürüne göre yürütülmelidir.' },
      { step: 4, action: 'Hastanın havayolu, solunum ve yanık açısından değerlendirilmesini bildir', rationale: 'Duman/alev maruziyetinden sonra hasta değerlendirmesi klinik ekipçe yapılmalıdır.' },
      { step: 5, action: 'Olayı, kaynakları ve hasta durumunu kaydet; devir yap', rationale: 'Olay sonrası klinik takip ve güvenlik incelemesi için kayıt gerekir.' }
    ],
    requiredActions: [
      { id: 'fire_announce', type: 'keyword', keywords: ['yangını duyur ve yardım çağır'], label: 'Yangını duyur ve yardım çağır', impact: {} },
      { id: 'fire_sources', type: 'keyword', keywords: ['oksijen enerji kaynaklarını koordine et'], label: 'Oksijen/enerji kaynaklarını koordine et', impact: {} },
      { id: 'fire_extinguish', type: 'keyword', keywords: ['söndürme adımlarına yardım et'], label: 'Söndürme adımlarına yardım et', impact: { hr: -10 } },
      { id: 'fire_patient', type: 'keyword', keywords: ['havayolu duman maruziyetini bildir'], label: 'Havayolu/duman maruziyetini bildir', impact: { spo2: 8, ppeak: -4, hr: -16, etco2: 4 } },
      { id: 'fire_document', type: 'keyword', keywords: ['yangın olayını kaydet ve devret'], label: 'Yangın olayını kaydet ve devret', impact: {} }
    ],
    quickActions: [
      { label: 'Yangını Duyur / Yardım Çağır', keywords: ['yangını duyur ve yardım çağır'] },
      { label: 'Kaynakları Ekipçe Koordine Et', keywords: ['oksijen enerji kaynaklarını koordine et'] },
      { label: 'Söndürme Adımlarına Yardım Et', keywords: ['söndürme adımlarına yardım et'] },
      { label: 'Havayolu/Duman Maruziyetini Bildir', keywords: ['havayolu duman maruziyetini bildir'] },
      { label: 'Olayı Kaydet ve Devret', keywords: ['yangın olayını kaydet ve devret'] }
    ],
    explanation: 'Bu vaka yangın farkındalığı, ekip iletişimi ve kurumun ameliyathane yangın planına uyumu çalıştırır; gerçek olayda tesis protokolü izlenmelidir.'
  }
];

export const SCENARIO_CLINICAL_CONTEXT = {
  perioperative_allergy_reaction: {
    story: 'Öyküde lateks teması sonrası ürtiker ve penisilin sonrası dudak şişmesi kaydı var. Antibiyotik uygulamasından kısa süre sonra cilt ve dolaşım bulguları değişiyor.',
    allergies: 'Penisilin sonrası olası anjiyoödem; lateks duyarlılığı şüphesi. Reaksiyon ve tetikleyici ekipçe teyit edilmeli.',
    comorbidities: 'Mevsimsel alerjik rinit.',
    medications: 'Perioperatif ilaç çizelgesi ve uygulama saatleri ekipçe gözden geçirilmeli.',
    bloodGas: [ { label: 'pH', value: '7.31', unit: '' }, { label: 'PaCO₂', value: '47', unit: 'mmHg' }, { label: 'PaO₂', value: '72', unit: 'mmHg' }, { label: 'HCO₃⁻', value: '23', unit: 'mmol/L' }, { label: 'Laktat', value: '2.8', unit: 'mmol/L' }, { label: 'Hb', value: '12.4', unit: 'g/dL' } ],
    interpretation: 'Örnek değerler kurgusaldır ve tanı koydurmaz; seri klinik değerlendirme ve ekip yanıtı ile birlikte ele alınır.',
    actionFocus: 'Tetikleyici/zaman bilgisini paylaşma, yardım çağırma, ABC/monitör izlemi ve reaksiyon öyküsünü kaydetme.',
    references: [{ label: 'ASA temel anestezi izlem standardı', url: 'https://www.asahq.org/standards-and-practice-parameters/standards-for-basic-anesthetic-monitoring' }]
  },
  mh_crisis: {
    story: 'Öyküde çocuklukta anestezi sonrası açıklanamayan yüksek ateş nedeniyle yoğun bakım yatışı olduğu belirtiliyor. Ameliyat sırasında uçucu anestezik uygulanmış; aile öyküsü ayrıntısı henüz doğrulanmamış.',
    allergies: 'Bilinen ilaç alerjisi yok; önceki anestezi olayı ayrıca değerlendirilmelidir.',
    comorbidities: 'Olası kişisel/ailevi malign hipertermi yatkınlığı.',
    medications: 'Düzenli ilaç bilgisi mevcut değil.',
    bloodGas: [
      { label: 'pH', value: '7.18', unit: '' },
      { label: 'PaCO₂', value: '66', unit: 'mmHg' },
      { label: 'PaO₂', value: '210', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '24', unit: 'mmol/L' },
      { label: 'Laktat', value: '5.2', unit: 'mmol/L' },
      { label: 'K⁺', value: '5.6', unit: 'mmol/L' },
      { label: 'Hb', value: '14.2', unit: 'g/dL' }
    ],
    interpretation: 'Simülasyon örneğinde asidemi, hiperkapni ve laktat yüksekliği mevcut; potasyum da yakından izlenmeli. Değerler tek başına tanı koydurmaz.',
    actionFocus: 'Uçucu ajan maruziyetini durdurma, yardım çağırma, oksijenasyon ve uzman ekibin malign hipertermi protokolünü uygulamasını koordine etme.',
    references: [{ label: 'MHAUS: Akut malign hipertermi yönetimi', url: 'https://www.mhaus.org/healthcare-professionals/managing-a-crisis/' }]
  },
  laryngospasm: {
    story: 'Çocukta yakın zamanda üst solunum yolu enfeksiyonu ve sekresyon öyküsü var. Tonsillektomi sonrası ekstübasyon döneminde havayolu refleksleri tetikleniyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Yakın zamanda geçirilmiş üst solunum yolu enfeksiyonu.',
    medications: 'Düzenli ilaç yok; uygulanan anestezikler vaka akışında gösterilir.',
    bloodGas: [
      { label: 'pH', value: '7.19', unit: '' },
      { label: 'PaCO₂', value: '61', unit: 'mmHg' },
      { label: 'PaO₂', value: '52', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '23', unit: 'mmol/L' },
      { label: 'Laktat', value: '2.8', unit: 'mmol/L' },
      { label: 'Hb', value: '12.1', unit: 'g/dL' }
    ],
    interpretation: 'Örnek kan gazında hipoksemi ve hiperkapni görülüyor; havayolu açıklığı ve oksijenasyon acil ekip değerlendirmesi gerektirir.',
    actionFocus: 'Yardım çağırma, oksijenasyon ve havayolu açıklığının yetkin ekipçe değerlendirilmesi.'
  },
  anaphylaxis: {
    story: 'Hasta daha önce penisilin aldıktan sonra yaygın kurdeşen ve dudak şişmesi yaşadığını anlatmış; mevcut ameliyat öncesi kayıtta alerji uyarısı gözden kaçmış. Antibiyotik uygulamasından kısa süre sonra dolaşım ve solunum bulguları bozuluyor.',
    allergies: 'Penisilin sonrası ürtiker ve anjiyoödem öyküsü; tetikleyici ilaç ekiple doğrulanmalı.',
    comorbidities: 'Mevsimsel alerjik rinit.',
    medications: 'Düzenli antihistaminik; son kullanım zamanı bilinmiyor.',
    bloodGas: [
      { label: 'pH', value: '7.26', unit: '' },
      { label: 'PaCO₂', value: '31', unit: 'mmHg' },
      { label: 'PaO₂', value: '62', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '14', unit: 'mmol/L' },
      { label: 'Laktat', value: '4.8', unit: 'mmol/L' },
      { label: 'Hb', value: '12.8', unit: 'g/dL' }
    ],
    interpretation: 'Simülasyon örneğinde hipoksemi, düşük bikarbonat ve laktat yüksekliği dolaşım/oksijen sunumu bozulmasıyla birlikte değerlendirilmelidir.',
    actionFocus: 'Şüpheli tetikleyiciyi durdurma, acil yardım çağırma ve kurumun perioperatif anafilaksi protokolünü uzman ekiple izleme.'
  },
  tension_pneumo: {
    story: 'KOAH ve amfizem nedeniyle ventilasyon rezervi kısıtlı. Santral kateter girişimi ve pnömoperitoneum sonrasında ani tek taraflı solunum sesi kaybı ve dolaşım bozulması gelişiyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'KOAH, amfizem.',
    medications: 'Evde kısa etkili bronkodilatör kullanıyor; son kullanım bilgisi doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.23', unit: '' },
      { label: 'PaCO₂', value: '58', unit: 'mmHg' },
      { label: 'PaO₂', value: '55', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '23', unit: 'mmol/L' },
      { label: 'Laktat', value: '3.8', unit: 'mmol/L' },
      { label: 'Hb', value: '13.4', unit: 'g/dL' }
    ],
    interpretation: 'Örnek kan gazında hipoksemi ve hiperkapni, yüksek basınç ve tek taraflı muayene bulgusuyla birlikte yorumlanmalıdır.',
    actionFocus: 'Acil yardım, oksijenasyon ve olası mekanik/plevral sorunun uzman ekipçe değerlendirilmesi.'
  },
  last_toxicity: {
    story: 'Rejyonal blok sırasında lokal anestezik uygulanmış. Hasta başlangıçta ağız çevresinde uyuşma ve metalik tat tarif etmiş; bu uyarılar sonrasında nöbet ve ritim bozukluğu gelişmiş.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Bilinen kardiyak hastalık yok; lokal anestezik uygulaması ve toplam doz kaydı kontrol edilmeli.',
    medications: 'Düzenli ilaç yok.',
    bloodGas: [
      { label: 'pH', value: '7.14', unit: '' },
      { label: 'PaCO₂', value: '56', unit: 'mmHg' },
      { label: 'PaO₂', value: '78', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '18', unit: 'mmol/L' },
      { label: 'Laktat', value: '4.5', unit: 'mmol/L' },
      { label: 'K⁺', value: '4.8', unit: 'mmol/L' },
      { label: 'Hb', value: '13.8', unit: 'g/dL' }
    ],
    interpretation: 'Asidemi ve hiperkapni nöbet/hipoventilasyon ve dolaşım bozulması bağlamında değerlendirilmelidir; klinik ekip seri ölçümleri yorumlar.',
    actionFocus: 'Yardım çağırma, oksijenasyon ve kurumun lokal anestezik sistemik toksisite kontrol listesini uzman ekiple izleme.'
  },
  massive_hemorrhage: {
    story: 'Revizyon cerrahisinde kanama beklenenden fazla. Hasta apiksaban kullandığını bildirmiş; son doz zamanı ve böbrek fonksiyonu henüz teyit edilmemiş. Cerrahi saha ve aspiratör kaybı birlikte değerlendirilmeli.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Atriyal fibrilasyon, kronik böbrek hastalığı evre 3; antikoagülan kullanımı.',
    medications: 'Apiksaban; son doz zamanı doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.24', unit: '' },
      { label: 'PaCO₂', value: '31', unit: 'mmHg' },
      { label: 'PaO₂', value: '174', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '14', unit: 'mmol/L' },
      { label: 'Laktat', value: '6.1', unit: 'mmol/L' },
      { label: 'Hb', value: '7.1', unit: 'g/dL' },
      { label: 'Trombosit', value: '93', unit: '10⁹/L' },
      { label: 'Fibrinojen', value: '150', unit: 'mg/dL' },
      { label: 'İyonize Ca²⁺', value: '0.94', unit: 'mmol/L' }
    ],
    interpretation: 'Simülasyon örneğinde laktat/asidemi, düşük hemoglobin ve koagülasyonla ilişkili sonuçlar dikkat çekiyor. Trend, kanama hızı, örnek zamanı ve yerel protokolle ekipçe birlikte değerlendirilmelidir; tek bir değer transfüzyon kararı verdirmez.',
    actionFocus: 'Cerrahi kanama kontrolü, masif kanama protokolü/kan bankası iletişimi, kimlik doğrulama, ısı ve seri laboratuvar izleminin ekipçe koordinasyonu.',
    references: [
      { label: 'European guideline: major bleeding and coagulopathy after trauma', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9977110/' },
      { label: 'NICE: Blood transfusion guideline', url: 'https://www.nice.org.uk/guidance/ng24' }
    ]
  },
  difficult_airway: {
    story: 'Önceki anestezi notunda zor maske ventilasyonu ve başarısız ilk entübasyon girişimi kayıtlı. Hasta boyun hareketinde kısıtlılık tarifliyor; ekip önceden belirlenmiş zor havayolu planını doğruluyor.',
    allergies: 'Lateks alerjisi öyküsü; ekip ortam ve malzeme hazırlığını doğrulamalı.',
    comorbidities: 'Obstrüktif uyku apnesi şüphesi, boyun hareket kısıtlılığı.',
    medications: 'Gece CPAP kullandığını bildiriyor; kullanım uyumu bilinmiyor.',
    bloodGas: [
      { label: 'pH', value: '7.18', unit: '' },
      { label: 'PaCO₂', value: '68', unit: 'mmHg' },
      { label: 'PaO₂', value: '48', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '25', unit: 'mmol/L' },
      { label: 'Laktat', value: '2.3', unit: 'mmol/L' },
      { label: 'Hb', value: '12.3', unit: 'g/dL' }
    ],
    interpretation: 'Örnek, hipoksemiyle birlikte belirgin hiperkapni/asidemi gösteriyor; oksijenasyon, ventilasyon ve kapnografi ekipçe yeniden değerlendirilmelidir.',
    actionFocus: 'Zor havayolu planı ve yardım çağrısı, oksijenizasyon, ekipman/devre kontrolü ve uzman ekibin algoritmasına göre kurtarma planı.',
    references: [{ label: 'ASA difficult airway decision-tree tool (2022 guideline)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8986631/' }]
  },
  severe_bronchospasm: {
    story: 'Astım tanısı var; hasta son günlerde kurtarıcı inhaler kullanımının arttığını belirtiyor. Antibiyotik ve lateks alerjisi yok. Anestezi sonrası ekspirasyon uzuyor ve ventilatör basınçları yükseliyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Astım; son günlerde artan kurtarıcı inhaler kullanımı.',
    medications: 'İnhale kortikosteroid ve gerektiğinde kısa etkili bronkodilatör.',
    bloodGas: [
      { label: 'pH', value: '7.20', unit: '' },
      { label: 'PaCO₂', value: '65', unit: 'mmHg' },
      { label: 'PaO₂', value: '61', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '25', unit: 'mmol/L' },
      { label: 'Laktat', value: '2.7', unit: 'mmol/L' },
      { label: 'Hb', value: '14.1', unit: 'g/dL' }
    ],
    interpretation: 'Hiperkapni, hipoksemi ve yüksek havayolu basınçları birlikte ele alınmalı; tüp/devre sorunu ve bronkospazm ayırımı klinik ekiple yapılmalıdır.',
    actionFocus: 'Oksijen desteği, ekip çağrısı, tüp/devre kontrolü, bronkospazm tedavisinin uzman istemi ve yanıtın yeniden değerlendirilmesi.'
  },
  high_neuraxial_block: {
    story: 'Sezaryen için spinal anestezi uygulanmış. Hasta blok sonrası uyuşmanın hızla yükseldiğini ve nefesinin daraldığını söylüyor; obstetrik ve anestezi ekipleri aynı anda bilgilendiriliyor.',
    allergies: 'Klorheksidinle temas sonrası döküntü öyküsü; kayıt ekipçe doğrulanmalı.',
    comorbidities: 'Gebeliğin 38. haftası; gebelik hipertansiyonu öyküsü.',
    medications: 'Gebelikte kullandığı antihipertansifin adı ve son dozu doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.30', unit: '' },
      { label: 'PaCO₂', value: '36', unit: 'mmHg' },
      { label: 'PaO₂', value: '92', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '18', unit: 'mmol/L' },
      { label: 'Laktat', value: '2.6', unit: 'mmol/L' },
      { label: 'Hb', value: '10.4', unit: 'g/dL' }
    ],
    interpretation: 'Gebeliğe özgü fizyolojik değerler ve örnekleme zamanı dikkate alınmalı; klinik bulgu, tansiyon eğilimi ve solunum değerlendirmesi tek laboratuvar sonucundan daha geniş yorum gerektirir.',
    actionFocus: 'Anestezi/obstetrik ekip çağrısı, anne havayolu-solunum-dolaşım değerlendirmesi, uygun pozisyon ve fetal/anne izleminin ekipçe koordinasyonu.'
  },
  transfusion_reaction: {
    story: 'Ameliyat sırasında kan ürünü verilmeye başlanmış. Başlangıç ateşi ve kimlik kontrolü kaydı gözden geçiriliyor; infüzyon sırasında yeni başlayan ateş, titreme ve hipotansiyon gelişiyor.',
    allergies: 'Bilinen ilaç alerjisi yok; önceki transfüzyon reaksiyonu kaydı sorgulanmalı.',
    comorbidities: 'Kalp yetersizliği öyküsü; hacim yüklenmesi açısından ekipçe izlenmeli.',
    medications: 'Beta bloker kullanımı; son doz bilgisi teyit edilmeli.',
    bloodGas: [
      { label: 'pH', value: '7.27', unit: '' },
      { label: 'PaCO₂', value: '33', unit: 'mmHg' },
      { label: 'PaO₂', value: '72', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '16', unit: 'mmol/L' },
      { label: 'Laktat', value: '4.3', unit: 'mmol/L' },
      { label: 'Hb', value: '9.2', unit: 'g/dL' }
    ],
    interpretation: 'Hipoksemi, asidemi ve laktat yüksekliği klinik tabloyla birlikte değerlendirilmelidir. Transfüzyon reaksiyonu araştırması, örnek ve ürün takibi kan bankası/kurum protokolüne göre yürütülür.',
    actionFocus: 'Şüpheli transfüzyonu durdurma, ABC değerlendirmesi, kan bankası ve ekibe bildirim, hasta-ürün kimlik kontrolü ve hemovijilans.',
    references: [{ label: 'Canadian Blood Services: Transfusion reactions', url: 'https://professionaleducation.blood.ca/en/transfusion/clinical-guide/transfusion-reactions' }]
  },
  perioperative_aspiration: {
    story: 'Acil cerrahi nedeniyle açlık süresi kısıtlı. İndüksiyon sırasında mide içeriği fark ediliyor ve solunum bulguları bozuluyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Gastroözofageal reflü; acil cerrahi.',
    medications: 'Düzenli proton pompa inhibitörü kullandığını bildiriyor.',
    bloodGas: [
      { label: 'pH', value: '7.29', unit: '' },
      { label: 'PaCO₂', value: '48', unit: 'mmHg' },
      { label: 'PaO₂', value: '58', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '23', unit: 'mmol/L' },
      { label: 'Laktat', value: '2.1', unit: 'mmol/L' },
      { label: 'Hb', value: '12.6', unit: 'g/dL' }
    ],
    interpretation: 'Örnek değerler oksijenasyon ve ventilasyon bulgularıyla birlikte değerlendirilmelidir; aspirasyon şüphesi tek bir laboratuvar sonucuyla doğrulanamaz.',
    actionFocus: 'Olayı bildirme, havayolu/aspirasyon desteği, monitör eğilimlerini izleme ve ekipçe yeniden değerlendirme.',
    references: [{ label: 'ASA: Preoperative Fasting Guidelines', url: 'https://doi.org/10.1097/ALN.0000000000001452' }]
  },
  pacu_opioid_ventilatory_impairment: {
    story: 'Derlenme ünitesinde opioid analjezisi sonrası hasta giderek uyukluyor. Uyku apnesi öyküsü nedeniyle solunum izlemi ve ilaç zaman çizelgesi özellikle gözden geçiriliyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Obstrüktif uyku apnesi.',
    medications: 'Ameliyat sonrası opioid analjezisi; son uygulama zamanı ekip kaydından doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.27', unit: '' },
      { label: 'PaCO₂', value: '58', unit: 'mmHg' },
      { label: 'PaO₂', value: '61', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '25', unit: 'mmol/L' },
      { label: 'Laktat', value: '1.8', unit: 'mmol/L' },
      { label: 'Hb', value: '13.1', unit: 'g/dL' }
    ],
    interpretation: 'Örnek hiperkapni ve hipoksemi içerir; oksijen desteği kullanımı ve örnekleme zamanı dikkate alınarak klinik ekipçe yorumlanmalıdır.',
    actionFocus: 'Erken ekip çağrısı, uygun solunum/ventilasyon izlemi, destek ve ilaç zaman çizelgesinin devri.',
    references: [{ label: 'APSF: Monitoring for Opioid-Induced Respiratory Depression', url: 'https://www.apsf.org/article/monitoring-for-opioid-induced-respiratory-depression/' }]
  },
  residual_neuromuscular_block: {
    story: 'Genel anestezi sonrası derlenmede hasta uyanık görünmesine karşın kas gücü, öksürüğü ve derin nefes alması zayıf. Nöromüsküler blokör ve geri döndürme kayıtları ekipçe inceleniyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Bilinen nöromüsküler hastalık yok.',
    medications: 'İntraoperatif nöromüsküler blokör; uygulama ve antagonizma kaydı doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.31', unit: '' },
      { label: 'PaCO₂', value: '50', unit: 'mmHg' },
      { label: 'PaO₂', value: '68', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '24', unit: 'mmol/L' },
      { label: 'Laktat', value: '1.5', unit: 'mmol/L' },
      { label: 'Hb', value: '12.0', unit: 'g/dL' }
    ],
    interpretation: 'Hipoventilasyonla uyumlu örnek değerler klinik kas gücü, ventilasyon izlemi ve kantitatif nöromüsküler ölçümle birlikte ele alınmalıdır.',
    actionFocus: 'Havayolu desteği, kantitatif nöromüsküler izlem ve uzman ekibin geri döndürme planının doğrulanması.',
    references: [{ label: 'ASA: 2023 Neuromuscular Blockade Guidelines', url: 'https://doi.org/10.1097/ALN.0000000000004379' }]
  },
  postoperative_stroke: {
    story: 'Kalça cerrahisi sonrası derlenmede hastanın konuşması değişiyor; yüzünde asimetri ve bir kolda güçsüzlük fark ediliyor. Antikoagülan öyküsü ve son normal görülme zamanı henüz kesin değil.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Atriyal fibrilasyon; yeni fokal nörolojik bulgu.',
    medications: 'Antikoagülan kullanımı olası; ilaç ve son doz bilgisi ekiple doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.39', unit: '' },
      { label: 'PaCO₂', value: '39', unit: 'mmHg' },
      { label: 'PaO₂', value: '88', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '24', unit: 'mmol/L' },
      { label: 'Laktat', value: '1.3', unit: 'mmol/L' },
      { label: 'Hb', value: '10.8', unit: 'g/dL' }
    ],
    interpretation: 'Bu örnek tek başına akut fokal nörolojik bulguları açıklamaz veya inme tanısı koydurmaz; zaman bilgisi ve acil klinik değerlendirme önemlidir.',
    actionFocus: 'İnme yanıtını etkinleştirme, son normal zamanını kaydetme ve ilaç öyküsünü ekibe aktarma.',
    references: [{ label: 'American Stroke Association: Stroke Warning Signs', url: 'https://www.stroke.org/en/about-stroke/stroke-symptoms' }]
  },
  perioperative_pulmonary_embolism: {
    story: 'Alt ekstremite artroplastisi sonrası derlenmede ani dispne ve oksijenasyon bozulması gelişiyor. Cerrahi ve tromboemboli risk bilgileri ekipçe gözden geçiriliyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Yakın dönem büyük ortopedik cerrahi; venöz tromboemboli risk etmenleri.',
    medications: 'Tromboemboli profilaksisi planı ve uygulama zamanı doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.31', unit: '' },
      { label: 'PaCO₂', value: '29', unit: 'mmHg' },
      { label: 'PaO₂', value: '54', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '18', unit: 'mmol/L' },
      { label: 'Laktat', value: '3.2', unit: 'mmol/L' },
      { label: 'Hb', value: '11.4', unit: 'g/dL' }
    ],
    interpretation: 'Hipoksemi ve düşük PaCO₂ özgül değildir; ani klinik değişiklik ve cerrahi bağlam acil ekipçe değerlendirilmelidir.',
    actionFocus: 'Acil yardım, oksijenasyon ve monitör eğilimlerinin ekipçe izlenmesi; tanı ve tedavi uzman ekibin sorumluluğundadır.',
    references: [{ label: 'ESC: Acute Pulmonary Embolism Guideline', url: 'https://doi.org/10.1093/eurheartj/ehz405' }]
  },
  postoperative_delirium: {
    story: 'İleri yaştaki hasta derlenmede dalgalanan dikkat ve yönelim bozukluğu gösteriyor. Ailesi bazal bilişsel durumu ve işitme cihazı kullanımı hakkında bilgi veriyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Hafif bilişsel bozukluk; ileri yaş.',
    medications: 'Düzenli ilaç listesi ve ameliyat sırasında verilen sedatifler gözden geçirilmeli.',
    bloodGas: [
      { label: 'pH', value: '7.37', unit: '' },
      { label: 'PaCO₂', value: '41', unit: 'mmHg' },
      { label: 'PaO₂', value: '74', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '23', unit: 'mmol/L' },
      { label: 'Laktat', value: '1.6', unit: 'mmol/L' },
      { label: 'Hb', value: '11.2', unit: 'g/dL' }
    ],
    interpretation: 'Laboratuvar değerleri tek başına deliryum nedenini belirlemez; oksijenasyon, ağrı, ilaçlar ve hastanın bazal durumu ekipçe ele alınmalıdır.',
    actionFocus: 'Yaralanmayı önleme, temel fizyolojik değerlendirme, duyusal destek ve başlangıç zamanının kaydı.',
    references: [{ label: 'AGS: Postoperative Delirium in Older Adults', url: 'https://doi.org/10.1111/jgs.13281' }]
  },
  perioperative_hypothermia: {
    story: 'Uzun operasyon sonrası hasta titreyerek derlenmeye geliyor. Sıcaklık düşük ölçülüyor; ısıtma cihazı, ölçüm yöntemi ve transfer planı tekrar gözden geçiriliyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Uzun operasyon; perioperatif ısı kaybı riski.',
    medications: 'Düzenli ilaç bilgisi mevcut değil.',
    bloodGas: [
      { label: 'pH', value: '7.34', unit: '' },
      { label: 'PaCO₂', value: '42', unit: 'mmHg' },
      { label: 'PaO₂', value: '86', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '22', unit: 'mmol/L' },
      { label: 'Laktat', value: '1.7', unit: 'mmol/L' },
      { label: 'Hb', value: '12.4', unit: 'g/dL' }
    ],
    interpretation: 'Kan gazı örneği hipoterminin tanısı veya şiddetini belirlemez; sıcaklık uygun yöntemle ölçülüp klinik bağlamda değerlendirilmelidir.',
    actionFocus: 'Sıcaklığı doğrulama, protokole uygun aktif ısıtma koordinasyonu, cihaz güvenliği ve bakım devri.',
    references: [{ label: 'NICE CG65: Inadvertent Perioperative Hypothermia', url: 'https://www.nice.org.uk/guidance/cg65/chapter/Recommendations' }]
  },
  postoperative_visual_loss: {
    story: 'Uzun prone omurga cerrahisi sonrası hasta yeni başlayan bulanık görme ve görme alanı kaybı bildiriyor. Pozisyon, yüz/göz basısı ve olayın başlangıç zamanı araştırılıyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Uzun süreli prone cerrahi; görme yakınması yeni.',
    medications: 'Düzenli ilaç bilgisi mevcut değil.',
    bloodGas: [
      { label: 'pH', value: '7.38', unit: '' },
      { label: 'PaCO₂', value: '40', unit: 'mmHg' },
      { label: 'PaO₂', value: '92', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '24', unit: 'mmol/L' },
      { label: 'Laktat', value: '1.2', unit: 'mmol/L' },
      { label: 'Hb', value: '10.6', unit: 'g/dL' }
    ],
    interpretation: 'Normal ya da hafif değişmiş kan gazı yeni görme kaybını dışlamaz; acil uzman değerlendirmesi gereklidir.',
    actionFocus: 'Görme yakınmasının ve başlangıç zamanının bildirilmesi, pozisyon bilgilerinin paylaşılması ve acil değerlendirme.',
    references: [{ label: 'ASA: Perioperative Visual Loss Advisory', url: 'https://doi.org/10.1097/ALN.0000000000002503' }]
  },
  perioperative_cardiac_arrest: {
    story: 'Derlenme ünitesinde hasta aniden yanıtsızlaşıyor. Normal solunum ve nabız alınamıyor; kod çağrısı ve resüsitasyon ekibi aktivasyonu gerekiyor.',
    allergies: 'Bilinen ilaç alerjisi yok; kayıtlar ekipçe doğrulanmalı.',
    comorbidities: 'Koroner arter hastalığı öyküsü.',
    medications: 'Kardiyak ilaçlar ve perioperatif ilaç kaydı acil ekibe aktarılmalı.',
    bloodGas: [
      { label: 'pH', value: '7.08', unit: '' },
      { label: 'PaCO₂', value: '62', unit: 'mmHg' },
      { label: 'PaO₂', value: '42', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '18', unit: 'mmol/L' },
      { label: 'Laktat', value: '7.2', unit: 'mmol/L' },
      { label: 'Hb', value: '11.8', unit: 'g/dL' }
    ],
    interpretation: 'Bu kurgusal örnek ağır asidemi ve hipoksemi gösterir; resüsitasyon sırasında örnek zamanı ve ekip müdahaleleriyle birlikte değerlendirilmelidir.',
    actionFocus: 'Kod çağrısı, güncel eğitim/kurum protokolüne göre resüsitasyon desteği, defibrilatör ve zaman kaydı.',
    references: [{ label: 'AHA: CPR and ECC Guidelines', url: 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines' }]
  },
  operating_room_fire: {
    story: 'Baş-boyun cerrahisi sırasında enerji cihazı kullanılan alanda örtü yakınında duman ve alev fark ediliyor. Ekip yangın planını devreye alırken havayolunun maruziyetini de değerlendiriyor.',
    allergies: 'Bilinen ilaç alerjisi yok.',
    comorbidities: 'Acil değerlendirme gerektiren olası duman/ısı maruziyeti.',
    medications: 'İntraoperatif anestezikler vaka kaydından doğrulanmalı.',
    bloodGas: [
      { label: 'pH', value: '7.32', unit: '' },
      { label: 'PaCO₂', value: '44', unit: 'mmHg' },
      { label: 'PaO₂', value: '60', unit: 'mmHg' },
      { label: 'HCO₃⁻', value: '22', unit: 'mmol/L' },
      { label: 'Laktat', value: '2.0', unit: 'mmol/L' },
      { label: 'Hb', value: '13.0', unit: 'g/dL' }
    ],
    interpretation: 'Örnek gazlar duman maruziyetinin tüm etkilerini göstermez; havayolu ve hasta değerlendirmesi uzman ekipçe yapılmalıdır.',
    actionFocus: 'Yangını duyurma, ameliyathane yangın planını başlatma, kaynakların ekipçe yönetimi ve hasta değerlendirmesini koordine etme.',
    references: [{ label: 'ASA: Prevention and Management of OR Fires', url: 'https://doi.org/10.1097/ALN.0b013e31827773d2' }]
  }
};
