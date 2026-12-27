# Proje yapısı ve geliştirme notları

## Özellik bazlı klasörler

- `src/App.jsx`: yalnızca üst menü, sekme geçişleri, ortak ses/favori durumu ve tembel yüklenen (lazy) ekranlar.
- `src/features/acil/`: Acil simülasyon ekranı modülleri.
  - `AcilPage.jsx`: sayfa düzeni, monitör ve ventilatör bağlantısı.
  - `useAcilSim.js`: simülasyon zamanlayıcısı, ilaç uygulama, puanlama ve devir-teslim mantığı.
  - `ScenarioPicker.jsx`: vaka arama, rastgele seçim ve liste.
  - `PatientCard.jsx`: hasta profili, alerji uyarısı ve kan gazı kartı.
  - `DrugCabinetForm.jsx`: ilaç dolabı formu, hızlı müdahaleler, komut arama ve akış kaydı.
  - `AcilDebrief.jsx`: vaka sonu değerlendirme ve adım sınıflandırması.
  - `HandoffPanel.jsx`: SBAR devir-teslim özeti ve kopyalama.
  - `ArrestPanel.jsx`: ACLS arrest paneli (kod, KPR, ped, ritim kontrolü, şok, adrenalin/amiodaron, CPP göstergesi).
  - `ArrestDebrief.jsx`: vaka sonu arrest değerlendirmesi (adım adım ACLS puanı ve neden).
- `src/features/idame/`: İdame simülasyon ekranı modülleri (`src/IdameWorkflow.jsx` uyumluluk için burayı re-export eder).
  - `IdamePage.jsx`: aşama akışı, monitör, ventilatör, olay penceresi ve KPR desteği.
  - `IdameSidebar.jsx`: vaka kütüphanesi ve hasta profili.
  - `AnamnesisStep.jsx`: hasta görüşmesi sohbeti ve hızlı sorular.
  - `MedicationForm.jsx`: ortak ilaç satırları, birim seçimi ve canlı doz kontrolü.
  - `IdameReview.jsx`: puan kırılımı ve değerlendirme özeti.
  - `BloodGasCard.jsx`: kan gazı ve anamnez notları kartı.
  - `constants.js`: aşama listesi, kontrol maddeleri ve varsayılan ventilatör ayarları.
- `src/components/monitor/`: ana idame monitörü ve kompakt mini monitör bileşenleri.
- `src/components/ventilator/`: ventilatör arayüzü, körük animasyonu ve solunum döngüsü modeli.
- `src/engines/`: fizyoloji ve farmakoloji hesaplama motorları (`src/engines/physio/` ana motordur; `arrest.js` arrest/KPR/ROSC modelidir).
- `src/data/`: vaka, ilaç ve senaryo sabit verileri.
- `src/utils/`: ekranlardan bağımsız yardımcı fonksiyonlar (`acilScoring.js` puanlama, `acilMatching.js` serbest metin komut eşleştirme).

## Yapay zekâ / token tasarrufu ipucu

Küçük bir değişiklik isterken tüm proje yerine yalnızca ilgili modül dosyasını paylaş. `node_modules/`, `dist/`, `package-lock.json` ve (metin değişikliği yoksa) `src/data/*.js` dosyalarını paylaşmana gerek yoktur.

## Geliştirme kuralı

Yeni bir özellik eklerken önce ilgili özelliğin klasörünü bul. Arayüz, stil ve hesaplama mantığını kendi alanında tut. Mevcut import yolları için `src/Ventilator.jsx`, `src/IdameMonitor.jsx` ve `src/IdameWorkflow.jsx` uyumluluk giriş noktaları olarak bırakılmıştır.

## Kontrol

- `npm test`: Node tabanlı testleri çalıştırır.
- `npm run build`: Vite üretim derlemesini oluşturur.
- `npm run lint`: ESLint kontrolünü çalıştırır.
