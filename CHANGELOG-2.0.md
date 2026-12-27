# Anestezi Konsolu — geliştirme notları

## 2.12.0 — Arrest protokolü, müdahale bedeli ve ventilatör fizyolojisi
- **Arrest modeli (`src/engines/physio/arrest.js`)**: hasta kötüleştikçe arrest riski birikir (perfüzyon, hipoksi, bradikardi, aritmojenite); eşik aşılınca arrest başlar. Ritim nedene göre seçilir (VF / nabızsız VT / NEA / asistoli). Arrest riski senaryoya kalibre, **ekranda görünen** değerlerden hesaplanır.
- **Dolaşım KPR'ye bağlı**: koroner perfüzyon basıncı (CPP) kompresyon kalitesi, preload (hipovolemi), adrenalin, asidoz ve ventilasyon şekline göre hesaplanır. KPR yokken akış yoktur; ilaçlar yalnızca KPR ile dolaşıma ulaşır; EtCO₂ akışa bağlıdır (akışsız ≈ 0, iyi KPR ≈ 10–20, ROSC'ta sıçrama).
- **ACLS eylemleri**: kod ekibini çağır (90 sn sonra ekip gelir), KPR başlat/durdur, kompresör değiştir (tek kişi yorulur), defibrilatörü hazırla, ritim/nabız kontrolü (≤10 sn duraklama), şok 200 J, adrenalin 1 mg, amiodaron 300 mg. Şoklanamaz ritimde şok etkisizdir ve puan kırar. Serbest metin komutları da çalışır ("kpr başlat", "mavi kod", "şok ver").
- **ROSC / exitus**: ROSC; CPP, geri döndürülebilir nedenin **fizyolojiden okunan** çözümü (hipoksi, hipovolemi, hiperkalemi, LAST, obstrüksiyon, anafilaksi, MH), adrenalin, ritim, asidoz, potasyum ve süreye bağlıdır. Akışsız süre > 7 dk veya toplam > 25 dk → exitus (eğitim için kısaltılmış süreler). ROSC sonrası miyokard sersemlemesi ve yeniden arrest riski.
- **Müdahale bedeli**: potasyum ve glukoz durumları eklendi. Adrenalin yüksek dozda aritmojenik ve K⁺'yi düşürür; süksinilkolin riskli hastada K⁺'yi yükseltir; insülin dekstrozsuz hipoglisemi yapar; bikarbonat CO₂ yükler; beta bloker reaktif havayolunda bronkospazmı artırır; sıvılar Hb'yi seyreltir ve aşırı yüklenmede şantı artırır; neostigminde yüksek doz bradikardi; amiodaron hipotansiyon yapar. Kontrendike ilaçların reaksiyonu (örn. süksinilkolin + hiperK riski) artık Acil'de gecikmeli olarak **gerçekten** tetiklenir. Motorda modeli olan ilaçlarda aşırı doz için sabit "çöküş kısayolu" kaldırıldı (etki motordan gelir).
- **Ventilatör bedeli**: şiddetli hava hapsinde preload düşüşü, tansiyon pnömotoraks (venöz dönüş baskısı), barotravma (yüksek plato basıncı → pnömotoraks), VILI (yüksek plato/sürücü basınç/VT → kompliyans düşer, şant artar), yüksek FiO₂ + düşük PEEP → absorpsiyon atelektazisi, KPR sırasında hiperventilasyon/yüksek ortalama basınç → CPP düşer.
- **Puanlama**: hız artık **gerekli adımların bittiği klinik (simülasyon) süreye** göre ölçülür; "Vakayı sonlandır" anına, duraklatmaya ve hız çarpanına bağlı değildir. Süre bütçesi senaryoya göre ayarlanır. İlaç adımı olmayan vakada ilaç puanı artık bedava değildir (tamamlanmaya bağlı); hiç adım yapılmadan bitirilen vaka 0 alır (stabilizasyon da kapalı). Arrest olduysa 20 puanlık ACLS boyutu eklenir, diğer bileşenler ×0.8 olur, iyatrojenik arrest −8, exitus tavanı 35.
- **Komut eşleştirme (`utils/acilMatching.js`)**: olumsuz komutlar ("ekip çağırma"), doz içeren girişler ("propofol 100 mg") ve tek başına aşırı genel kelimeler ("100", "o2", "gaz") artık adım tamamlamaz.
- **Kan gazı**: K⁺ ve glukoz doğrudan hasta fizyolojisinden gelir.
- **Monitör**: VF dalga formu, NEA/VF alarmları, arrestte SpO₂ sinyali yok.
- Testler 55 → 83 (arrest motoru, ilaç/ventilatör bedelleri, eşleştirme, puanlama, senaryo verisi şeması). `migration-baseline.json` bilinçli olarak yeniden üretildi (arrest ve EtCO₂ davranışı değişti).
- Not: Acil senaryo sayısı 17'dir (2.11 sonrası yenileme). Zaman ve olasılık parametreleri eğitim amaçlıdır; klinik karar desteği değildir.

## 2.11.0 — Ventilatör, rehber ve görünüm
- **Yeni ventilatör iş istasyonu**: cam fanus içinde yükselen körük (SVG, nefesle senkron), canlı basınç/akım/hacim dalga formları, P–V ve akım–hacim döngüleri, 12 canlı ölçüm (Ppeak, Pplat, PEEP, VTe, MVe, RR, FiO₂, EtCO₂, SpO₂, ΔP, Cdin, Raw), alarm şeridi (yüksek basınç, apne, düşük MV, oto-PEEP, sürücü basınç, SpO₂, EtCO₂), −/+ ile basılı tutarak ayar, **İ:E oranı**, basınç sınırı, **O₂ flush**, **akciğer açma manevrası**, vaka varsayılanına dön. VCV / PCV / PSV modları.
- **Ventilatör gerçekten etki eder**: Motor İ:E, akciğer açma (atelektazi), oto-PEEP ve patolojik şantı destekler. Acil'de senaryonun EtCO₂/SpO₂/tepe basıncı hedefleri patolojik parametrelere (CO₂ üretimi, şant, bronkospazm) çevrilir; FiO₂, PEEP, RR, VT ve İ:E değişince değerler bu zeminde fizyolojik olarak değişir (hipoksemik hastada FiO₂ ve özellikle PEEP SpO₂’yi yükseltir; RR artışı EtCO₂’yi gecikmeli düşürür). Eskiden ventilatör değişince hedefler vaka başlangıcına sıfırlanıyordu.
- **NİBP yalnızca elle** ölçülür; tansiyon düşünce otomatik ölçüm kaldırıldı.
- **Ayarlar/Rehber sekmesine geçince simülasyon kapanmaz**: açılan sekmeler bellekte kalır, görünmeyen simülasyon duraklar.
- **İlaç rehberi**: kategoriye göre SVG ilaç görselleri (ampul, flakon, şırınga, sıvı torbası, vaporizatör şişesi), büyütülmüş isimler ve başlıklar, tek sıvı hesaplayıcı (fazladan açılır pencere kaldırıldı).
- **Genel görünüm**: animasyonlu renk küreleri ve nokta ızgarası, parıltılı üst çubuk, cam kartlarda ışık/yükselme, monitörde tarama çizgisi, düğmelerde parıltı süpürmesi, odak halkaları ve ince kaydırma çubukları (Polish.css).
- Testler 31.

## 2.10.0 — Fizyolojik hasta motoru
- **Yeni motor (`src/engines/physio/`)**: gerçek farmakokinetik (Schnider/Paedfusor propofol, Minto remifentanil, 3 kompartmanlı fentanil, midazolam, ketamin, etomidat, tiyopental, deksmedetomidin, rokuronyum, süksinilkolin vb.) + etki-bölgesi (ke0) gecikmesi. Etkiler tablo değil, Hill/Emax farmakodinamiğiyle hesaplanır; sabit "nabız 10 düşer" değerleri kaldırıldı.
- **Dolaşım**: kalp debisi = nabız × atım hacmi; ortalama basınç = debi × SVR; preload (kan hacmi, venodilatasyon, PEEP/ortalama havayolu basıncı), kontraktilite, afterload, baroreflekse bağlı sempatik ton (yaşa, anesteziye, beta bloker ve spinal bloğa göre zayıflar). Bu yüzden propofol hipovolemide veya kalp yetersizliğinde çok daha fazla hipotansiyon yapar; fenilefrin refleks bradikardi, ketamin taşikardi/hipertansiyon, etomidat hemodinami koruması, spinalde hipotansiyon ve Bezold–Jarisch bradikardisi kendiliğinden ortaya çıkar.
- **Solunum**: ölü boşluk, iki kompartmanlı CO₂ dinamiği (solunum hızı/tidal volüm değişince EtCO₂ dakikalar içinde ve gecikmeli değişir), CO₂ yanıt eğrisi, opioid/hipnotik apnesi, alveoler O₂ deposu (preoksijenasyon ve apne süresi), şant ve V/Q modeli ile SpO₂, uyum/direnç/oto-PEEP, bronkospazm, göğüs duvarı rijiditesi, uyanan hastanın ventilatör üstüne solunumu.
- **Uçucu ajanlar**: dört kompartmanlı alım/dağılım modeli (sevofluran, desfluran, izofluran, N₂O); alveoler konsantrasyon ventilasyona ve debiye bağlıdır, MAC yaşa göre değişir, uyanma süresi maruziyete bağlıdır.
- **Nöromüsküler blok**: rokuronyum/vekuronyum/atrakuryum/sisatrakuryum/süksinilkolin TOF ile; sugammadeks stokiyometrik bağlanır (eksik doz → geç/yetersiz geri dönüş), neostigmin yalnızca bloğun başladığı toparlanmada etkilidir ve muskarinik yan etki yapar; psödokolinesteraz eksikliğinde süksinilkolin saatlerce sürer.
- **Bireysel değişkenlik**: her hasta için yaş, kilo, boy, ASA, hacim durumu, kronik hastalık ve ilaç kullanımına ek olarak rastgele duyarlılık farkı.
- **Hastaya özgü riskler (`risk.js`)**: yumurta/soya/yer fıstığı alerjisi → propofol, kas gevşetici alerjisi, ailede malign hipertermi → uçucu ajan/süksinilkolin, hiperkalemi riski → süksinilkolin, astım/KOAH → beta bloker/morfin/neostigmin, antikoagülan → spinal, MAOİ → petidin. Reaksiyon fizyolojik olarak başlar (anafilaksi: vazodilatasyon, kapiller sızıntı, bronkospazm; MH: hipermetabolizma; hiperK: kardiyak depresyon) ve adrenalin, sıvı, dantrolen, kalsiyum gibi tedavilerle düzelir. Değerlendirme ekranında kanıt düzeyini de içeren açıklama gösterilir.
- **İdame**: vitaller artık bu motordan gelir; vaka başına ilaç/alerji bilgileri eklendi (yumurta alerjisi, soya/fıstık alerjisi, MH ailesi, kolinesteraz eksikliği, antikoagülan, astım + metoprolol). Uyandırma aşamasında volatil ve infüzyonlar otomatik kapatılır. Dantrolen ve kalsiyum klorür ilaç listesine eklendi. "Hasta gözlemi" kutusu klinik bulguları (ürtiker, wheezing, kas sertliği…) gösterir.
- **Acil**: senaryonun yazılı patolojisi korunur; ilaçların ve ventilatör ayarlarının etkisi motordan fark (ofset) olarak eklenir. 41 ilaç motorlu, sıvılar (kristalloid/kolloid/kan) dahil.
- **İdame monitör ses düğmesi** artık üstteki düğmeyle çalışır. Ventilatör/araba benzeri NİBP pompa sesi kaldırıldı. Gerçekçi Mod sekmesi şimdilik kapalı.
- **İlaç rehberi baştan tasarlandı**: arama + kategori çipleri, liste/detay düzeni, başlangıç/süre/eliminasyon, etki mekanizması, hasta üzerindeki etkiler, uyarılar, etkileşimler, klinik ipuçları ve motorun hesapladığı zirve/etki yarılanma süresi. Mevcut endikasyon, doz, tekniker notu ve vaka bağlantıları korundu.
- Testler 11 → 27 (klinik doğrulama testleri: propofol/hipovolemi, rokuronyum, süksinilkolin, sugammadeks/neostigmin, fenilefrin, ventilasyon–EtCO₂, apne süresi, spinal, anafilaksi, volatil, oto-PEEP, alerji kuralları, ilaç adı çözümleme).
- Hata düzeltmeleri: "Remifentanil" adı "fentanil" olarak eşleşiyordu; İdame'de ses düğmesi çalışmıyordu; Acil'de ventilatör ayarı değişince EtCO₂/SpO₂ hedefleri vaka başlangıcına sıfırlanıyordu.

## 2.9.0
- **Gerçekçi monitör sesleri** (`src/monitorSound.js` baştan yazıldı): SpO₂ nabız tonu saturasyon düştükçe alçalır (%100 → 880 Hz, %80 → ~392 Hz); EKG/QRS tonu kısa ve sabit perdelidir; alarmlar IEC 60601-1-8 yapısındadır (yüksek: 5 darbelik iki salvo, orta: 3 darbe, düşük: 2 darbe, harmonikli darbeler, gerçekçi tekrar aralığı). NİBP için pompa motoru, vana tıkları ve tahliye sesi eklendi. Tüm sesler ortak bir sıkıştırıcıdan geçer.
- **Ayarlar sekmesi**: genel/nabız/alarm/efekt ses düzeyleri, nabız tonu kaynağı (otomatik/SpO₂/EKG), SpO₂ perde takibi, alarm sesi (standart/yumuşak) ve sıklığı, NİBP pompa sesi, varsayılan simülasyon hızı, animasyonları azalt, veri yedekleme/geri yükleme/silme, her ses için deneme düğmeleri.
- **Hata düzeltmeleri**: monitör dalgalarında `signal/perfusion/obstruction` değerleri eski kalıyordu (pleth genliği ve obstrüktif kapnografi artık canlı güncellenir); bozuk farmakoloji testi düzeltildi; React kural ihlalleri (render sırasında ref yazma, tanımdan önce kullanım, saf olmayan çağrılar) giderildi; kullanılmayan kod ve eski `main-electron.js` kaldırıldı; `ErrorBoundary` eklendi.
- **Yapı**: `App.jsx` 3.192 → ~1.900 satır. Vaka/ilaç verileri `src/data/`, yardımcılar `src/utils/` altına taşındı. Ölü kod (kullanılmayan monitör dalgası ve eski İdame bileşeni) silindi. Sekmeler `React.lazy` ile ayrı parçalardan yüklenir.
- **Gerçekçi Mod** artık bir sekme (Beta).
- Testler 8 → 11; `npm test` tüm `*.test.js` dosyalarını çalıştırır. `npm run lint` hatasız.

## 2.8.1
- Ortak farmakoloji modülü eklendi: simülatör maruziyetine göre doğrusal olmayan etki şiddeti, ilaç sınıfına göre başlangıç/azalma profili, hasta duyarlılığı ve birlikte kullanılan depresanların birleşik etkisi.
- Her iki simülasyonda ilaç yanıtı zamanla monitöre ilerler; idame ilaçlarının HR, basınç, solunum/EtCO₂, BIS ve TOF yanıtları uygulama zamanı ve aşamayla ilişkilendirildi.
- Ortak fizyoloji yardımcıları acil ve idame ekranlarında HR/RR/basınç/SpO₂/EtCO₂/BIS/TOF güncellemeleri, ventilasyon etkileri ve OAB hesabı için kullanılır.
- İdame ve acil ekranlarına ayarlanabilir VCV/PCV/spontan ventilatör paneli eklendi. RR, VT, PEEP ve FiO₂ eğitimsel EtCO₂, SpO₂ ve havayolu basıncına yansır.
- Monitör dalgaları EtCO₂ ve oksijenasyon eğilimlerine göre değişir; 5 dakikalık HR/SpO₂ trendi ve alarm geçmişi eklendi.
- Her iki modda duraklatma ve 1×/2×/4× simülasyon hızı eklendi; ilaçların etki saati hız ve duraklatma ile birlikte ilerler.
- Ventilatör modları VCV, PCV ve spontan olarak seçilebilir. PCV’de inspiratuvar basınç ve PEEP, hesaplanan eğitimsel tidal volümü belirler.
- Basınç değişikliği ortak hemodinamik yanıtı; dolaşım/perfüzyon değişikliği pleth amplitüdünü etkiler.
- Alarm sesleri tek ortak monitör motoruna bırakıldı; çift bip/alarm katmanı kaldırıldı ve acil ekrandaki eksik alarm fonksiyonları kaynak olmaktan çıkarıldı.
- İdameye lateks duyarlılığı ve OSA/opioid sonrası derlenme; acil simülasyona perioperatif alerjen maruziyeti vakası eklendi. Alerji/reaksiyon öyküleri hasta profilinde görünür.
- `npm test` ile farmakoloji/fizyoloji için beş deterministik test eklendi.
- Bu model klinik olarak doğrulanmış hasta-özel farmakokinetik/farmakodinamik model değildir ve doz önermez.

## 2.8.1 (devam)

- İntraoperatif simülasyonun mevcut 20 vaka kütüphanesi korunup hasta öyküsü, alerji, eşlik eden hastalık ve ilaç bilgileri hasta panelinde daha görünür hale getirildi.
- İdame/indüksiyon simülasyonunun 19 vakalık kütüphanesi korundu; bilinen alerji/duyarlılık her zaman hasta profilinde gösteriliyor.
- Ana simülasyona çevrimdışı, kural tabanlı “Akıllı Eğitmen” vaka sonu analizi eklendi. İnternet, API anahtarı veya ücretli servis kullanmaz. Bu bir üretken yapay zekâ değildir.
- Ana simülasyonda seçilen ilaçların basitleştirilmiş eğitim amaçlı farmakolojik etkileri hastanın simüle edilen monitör hedeflerine yansıtılır. Doz girdisi, simülatörün dahili eğitim referans bandına göre etkiyi ölçekler; düşük/yüksek bant uyarısı ve puan etkisi üretir.
- İlaç/doz puanı ana simülasyonda ayrı bir 10 puanlık bileşen olarak gösterilir. Yanlış birim, senaryo dışı ilaç ve referans bandı dışındaki girişler puan kesintisi oluşturabilir.
- İdame simülasyonunda genel puan; iş akışı tamamlama ve ilaç kayıt bütünlüğünü birlikte gösterir. İlaç/dozun klinik doğruluğunu puanladığı iddia edilmez.
- İlaç rehberindeki doz hesaplayıcı ve ekranda gösterilen otomatik sayısal dozlar kaldırıldı. İlaçların amaçları, dikkat noktaları ve simülatördeki olası etkileri gösterilir; klinik dozlar güncel ürün bilgisi ve kurum protokolünden doğrulanmalıdır.
- Arayüz animasyonları, kart derinliği, odak görünümü, mobil yerleşim ve alerji uyarıları iyileştirildi.

## Çalıştırma

1. ZIP'i yeni bir klasöre çıkar.
2. O klasörde terminal aç.
3. `npm install`
4. `npm run dev`

Electron için: `npm run electron` (önce uygulamanın web geliştirme sunucusu/çalışma akışı proje ayarına göre başlatılmalıdır).

## Önemli eğitim sınırı

Bu uygulama kurgusal eğitim simülatörüdür; klinik karar destek sistemi, reçete aracı veya gerçek hasta bakım talimatı değildir. Monitör tepkileri ve ilaç etkileri sadeleştirilmiş, deterministik eğitim katsayılarıdır; gerçek fizyoloji, doz güvenliği veya tedavi etkinliği doğrulaması sayılmaz. Gerçek klinik uygulamada sorumlu anestezi uzmanı, güncel ürün bilgisi ve kurum protokolleri esas alınmalıdır.

## 2.8.0
- Tüm ilaçlara etki tanımı: acil (58 ilaç eklendi, BIS dahil) ve idame (tüm ilaç seçenekleri). Idame'de Pantoprazol (mide koruyucu).
- Acil monitör: idame monitörünün aynısı + Ppeak, sıcaklık, BIS, OAB. Acil alarmı idame monitörünün alarm/sustur sistemiyle.
- Idame: körük (ventilatör) animasyonu, sohbet otomatik aşağı kayar, ilaç uygulama/komut ses efektleri (acil ve idame).
- Acil ilaç seçici: arama (ad, grup, endikasyon), grup filtresi, son kullanılanlar, klavye gezinme.
- Sınav: doğru/yanlış, kullanım amacı, 29 antidot/vaka sorusu; tekrar azaltma.
- Profilde isim; hasta bazı cevaplarda ismini kullanır.

## 2.7.0
- Ses: ortak monitör ses motoru; yüksek/orta öncelikli alarm desenleri, olay başlangıç sireni, başarı/başarısızlık sesleri.
- Monitör alarmı (idame ve acil): öncelik, “Sustur” ile 2 dk geri sayımlı gerçekçi susturma (üst öncelik gelirse yeniden çalar).
- İdame olayları erken tetiklenir (idame 4–8 sn, uyandırma ≈10 sn); olay sırasında monitör alarm verir.
- İlaç etki motoru: doz/kabul üst sınırı oranına göre kademeli çöküş; ölümcül aşırı doz (örn. 5 aylık bebeğe 200 mg propofol) hipotansiyon+bradikardi+desatürasyon ve puan sınırı (%30). Acil simülasyonda da aşırı doz çöküşü.
- İdame ilaç satırlarında onay tiki (onaylanmayan doz uygulanmaz/puanlanmaz).
- İdame düzeni: anamnez notları hasta profilinin altına, Hb kan gazı kartına taşındı.
- Sınav/Hesap penceresi artık ekran ortasında (portal). Cyan arka plan görselleri, ilaç kartı ikonları, animasyonlar.

## 2.6.0
- İdame: açık sarı + açık mor, koyu yazılı okunaklı tema (monitör koyu kalır).
- İdame: vaka sırasında rastgele olaylar (hipotansiyon, bradikardi, taşikardi, hipertansiyon, desatürasyon, kanama, bronkospazm, EtCO₂ yükselmesi; uyanmada laringospazm, rezidüel blok, hipertansiyon, titreme). Vaka başına en fazla 2 olay, olaysız vaka da olabilir, son olaylar tekrarlanmaz. Olay penceresi: canlı monitör, ilaç uygulama, hızlı komutlar, uzman görüşü (−%15); puana “Olay yönetimi” olarak eklenir.
- Rehber: “Sınav & Hesap Pratiği” (aralıklı tekrarlı ilaç sınavı, refleks modu, 3 seviye hesap pratiği, formül kartı); sonuçlar profile işlenir.

## 2.5.0
- İdame: açık/koyu sarımsı palet, mor vurgular (adım çubuğu, seçili vaka, butonlar, skor çubukları), yeni animasyonlar (ECG şeridi, konfeti, skor sayacı, kademeli vaka listesi).
- İdame: ilaç seçince aşama otomatik ayarlanır (rokuronyum → Kas gevşetici); idame adımında kas gevşetici tekrar dozu eklenebilir.
- İdame anamnez: günlük sohbet (nasılsın, heyecan, üşüme, uyku, teşekkür vb.) anlaşılır; çocukta veli ağzından cevap.
- Acil: komut kutusuna ilaç adı yazınca ilaç önerisi çıkar, tıklayınca ilaç uygulama alanına aktarılır; ilaç seçiminde arama kutusu.
- Rehber: üstteki bilgilendirme kutusu kaldırıldı.

## 2.4.0
- Acil: vaka otomatik bitmez; tüm gerekli adımlar bitince “tamamlandı” sesi gelir, devam edilebilir. “Vakayı sonlandır” düğmesiyle değerlendirme açılır.
- İlaç çekmecesi 35 ilaç/sıvı genişledi (inhalasyon ajanları, kas gevşetici, NSAİİ, vazoaktif, antiaritmik, obstetrik, sıvılar).
- Rehberde sıvı hesaplayıcı (4-2-1, açlık açığı, cerrahi kayıp, MABL, saatlik plan).
- İdame: amber ana renk (mor 1-2 yerde), monitör küçültüldü, anamnezde serbest soru yazma ve doğal hasta cevapları.

## 2.3.0
- İdame simülasyonu koyu mor temaya geçti; yeni canvas tabanlı monitör (akan EKG/pleth/kapnografi, canlı değerler, NİBP ölçüm animasyonu, alarm ve SpO₂ ile değişen bip sesi).
- Anamnezde monitör kaldırıldı; indüksiyonda "Hepsini bağla" düğmesi.
- Seçenekler anlaşılır hale getirildi (ısıtma, kan hazırlığı, damar yolu, preoksijenasyon, TOF, uyandırma, postop).
- Yeni puanlama (100): iş akışı 30, plan 20, ilaç kapsamı 20, doz doğruluğu 20, güvenlik 10. Dozlar kiloya/yaşa göre standart aralıklarla karşılaştırılır; girilen dozlar monitördeki nabız/tansiyonu etkiler.
- İlaç rehberinde her ilaca bilgilendirici doz eklendi.
- Acil simülasyonda alarm sesi yavaşlatıldı (ayrı aralık).

## 2.2.0
- İlaç motoru: tekrar dozlarda azalan etki, kümülatif doz uyarısı, sinerjik depresyon, alerji çakışma uyarısı.
- İlaç rehberi: favoriler, rastgele ilaç, ilacın geçtiği vakalar, animasyonlu kartlar.
- Vaka verisi doğrulandı: 20 vaka, 40 ilaç, tüm ilaç ve bağlam referansları tutarlı.

## 2.1.0
- Electron düzeltildi (`main-electron.cjs`, güvenli ayarlar, build çıktısını açar).
- Tailwind CDN kaldırıldı; paket olarak kuruldu, Inter yazı tipi yerelden yüklenir (tamamen çevrimdışı).
- Yeni "Profilim" sekmesi: skor geçmişi, seri, seviye, zayıf vakalar, sık kaçırılan adımlar, sıfırlama.
- Yeni animasyonlar, cam kart stili, odak halkaları, hareket azaltma desteği.


## Bakım güncellemesi – modülerleştirme ve hata düzeltmeleri

- Türkçe virgüllü ondalık ilaç girişleri için ortak sayı ayrıştırıcı eklendi; binlik ayırıcı içeren değerler de desteklenir.
- İdame simülasyonuna, ana monitör görünüm dışına çıktığında görünen kompakt sabit mini monitör eklendi.
- Ventilatör uygulaması `src/components/ventilator/` altında toplandı; körük animasyonu ve solunum döngüsü modeli ayrı dosyalara ayrıldı. Eski `src/Ventilator.jsx` yolu geriye dönük uyumluluk için korundu.
- P–V ve akım–hacim döngü paneli ile Cdin/Raw ekran göstergeleri kaldırıldı; temel dalga formları ve ventilatör kontrolleri korundu.
- Körük sayısal göstergesi artık rezervuarın kalan hacmi yerine soluk sırasında verilen tidal hacim ilerlemesini gösterir.
- Monitör bileşenleri `src/components/monitor/` altında gruplandı.
- Ayarlar dışındaki ana sekmelere geçildiğinde aktif vaka sıfırlanır; Ayarlar'a geçişte vaka korunur.
- Kullanılmayan eski Electron giriş dosyasındaki Node entegrasyonu kapatıldı.

Not: Bu güncelleme kaynak kodu seviyesinde test edildi. Tam Vite build kontrolü bağımlılıklar (özellikle React/Vite) kurulum ortamında bulunmadığı için tamamlanamadı. ETT ile ilgili bildirilen 79 yaş vaka hatası bu ZIP'ten tek başına yeniden üretilemedi; gerçek hata mesajı/ekran görüntüsüyle ayrıca teşhis edilmelidir.


## Sonraki bakım paketi
- İdame vakalarındaki eksik kan gazı/hemoglobin kayıtları artık ekranda güvenli biçimde `—` gösterir; tanımlanmamış laboratuvar değerleri uydurulmaz ve `pH` erişim hatası oluşmaz.
- Hasta görüşme kaydı eksik olan vakalarda boş veri nedeniyle ekran çökmez; ilgili bilginin ayrıca doğrulanması gerektiği gösterilir.
- Havayolu seçeneği metin veya dizi olabilecek şekilde normalize edildi; seçenekli vakalarda `airway.split is not a function` puanlama hatası giderildi.
- İdame büyük monitörü, mini monitör ve ventilatör sayısal göstergeleri aynı fizyoloji snapshot'ından beslenir. İdame monitöründeki yapay gecikme/rastgele sayısal sapma kaldırıldı; acil durum monitörlerinin eski davranışı korundu.
- Ppeak/Pplat gösterimleri tam sayı olarak biçimlendirildi; motorun iç hesap hassasiyeti değiştirilmedi.
- Gaz değişim modelinin ventilasyon ayarı değişikliklerine yanıtı eğitim simülasyonunda sınırlı ölçüde hızlandırıldı. Model klinik olarak doğrulanmış değildir.
- Mini monitörde NİBP kırmızı, EtCO₂ sarı yapıldı; EKG çizgisine hafif animasyon eklendi.
- İdame vaka verileri, seçenekli havayolu ve eksik görüşme alanları için regresyon testleri eklendi.
