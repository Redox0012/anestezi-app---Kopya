# Fizyoloji geçişi

## Yapı

`src/engines/physio/index.js` uygulamanın ortak giriş noktasıdır. Hasta durumunu
ve zaman ilerlemesini yalnızca `engine.js` yönetir. Hasta, ilaç, risk,
ventilatör ve ilaç girdisi modülleri aynı klasörde kalır.

- `arrest.js` perioperatif kardiyak arrest modelidir: risk entegratörü, ritim, KPR/CPP,
  defibrilasyon, ROSC/exitus ve geri döndürülebilir nedenlerin fizyolojiden okunması.
  `engine.js` her alt adımın sonunda `arrestStep` çağırır. Acil'de risk, senaryoya
  kalibre (ekranda görünen) değerlerle hesaplanır (`sim.cal`).
- `exposure.js` göreli eğitim maruziyeti, doz yanıtı, duyarlılık ve etkileşim
  yardımcılarını içerir.
- `teachingResponse.js` tanınmayan ilaçlarda ve eğitim değerlendirmesinde
  kullanılan eski mekanizma hesaplarını korur. Ayrı bir hasta durumu ilerletmez.
- `teachingDoseResponse.js` eğitim doz değerlendirmesinin sınıf ve aşırı doz
  tablolarını içerir. Doz girdisi doğrulaması `DrugKnowledge.js` içinde kalır.
- `scenarioDynamics.js` Acil'in yazılı senaryo hedeflerine geçişini ve ilk
  solunum önizlemesinin kullanılan alanlarını korur. Gerçek zamanlı gaz
  değişimi ve ventilatör mekaniği ana motorun `step` ve
  `previewVentilation` işlevlerinden gelir.
- `acilPhysio.js` ve `useIdamePhysio.js` ekranların senaryo ve aşama
  bağlantılarıdır. Acil'in senaryo hedefi ile motor farkını birleştirmesi
  korunmuştur.

## Kaldırılan girişler

`src/engines/PharmacologyEngine.js` ve `src/engines/PhysiologyEngine.js`
kaldırıldı. Kullanılan hesaplar yukarıdaki modüllere dağıtıldı. Eski
solunum yardımcısının kullanılmayan çıktı alanları yerine ana motorun
ventilasyon önizlemesi ve anlık görüntüsü kullanılır. Acil'de kullanılan
başlangıç hızı ve hacmi için ayrı bir uyumluluk önizlemesi korunur.

## Karşılaştırma

Geçiş öncesi Acil senaryo adaptörü, üç senaryoda aynı rastgelelik tohumu,
ilaç girdisi ve ventilatör değişiklikleriyle kaydedildi.
`migrationParity.test.js` bu çıktıları ve eğitim yanıtı örneklerini
`migration-baseline.json` ile karşılaştırır. Aynı test dosyası eski
solunum yardımcısından kaydedilen 54 hız/hacim örneğini de doğrular.

Geçiş sırasında eski kaynaklar ayrı bir yerel kopyada çalıştırıldı. Acil
senaryosu (o sırada 21) ve 74 ilaç için üç zaman noktasında doz yanıtı, maruziyet ve
mekanizma çıktıları karşılaştırıldı. 687 karşılaştırma eşit sonuç verdi.
Bu tek seferlik karşılaştırma eski motor dosyaları silinmeden yapıldı.

Eski solunum formülü ile ana motorun önizlemesi her koşulda eşdeğer değildir.
Örneğin yeni oluşturulmuş, değişkenliği kapalı bir yetişkin örneğinde VCV
ayar hızı 12 iken eski önizleme 12, ana motor 14 gösterdi. Ana motorun uyanık
hasta çabası ve mekanik hesabı farklıdır. PCV'de eski sabit uyum yaklaşımı
ile ana motorun soluk süresi ve direnç hesabı da farklı hacimler üretebilir.
Bu nedenle Acil'in başlangıç hedefi doğrudan yeni önizleme değeriyle
değiştirilmedi.

## Kontrol ve sınırlar

`npm test`, `npm run lint` ve `npm run build` çalıştırılmalıdır.
Karşılaştırmalar örnek senaryoları kapsar. Tüm olası hasta ve ilaç
birleşimlerini veya klinik doğruluğu kanıtlamaz. Eğitim modelleri ve
senaryo uyumluluk hesapları için uzman incelemesi ve etkileşimli ekran
kontrolü hâlâ gereklidir.

## Arrest sürümü sonrası taban dosyası

2.12.0'da arrest, K⁺/glukoz/aritmojenite, ventilatör bedelleri ve arrestte akışa bağlı
EtCO₂ eklendi. Parite vakaları şok/hipovolemili senaryolarda 100 mg propofol verdiği için
artık arrest ile sonuçlanabilir; `migration-baseline.json` bu davranış değişikliğiyle
bilinçli olarak yeniden üretildi. Ham ilaç/maruziyet/mekanizma eşitlikleri
(`scenario-preview-baseline.json`, doz yanıtı örnekleri) değişmedi.
