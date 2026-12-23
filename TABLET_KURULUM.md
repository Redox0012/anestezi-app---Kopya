# Samsung Android tablette kullanım

Başlangıç sürümü `main` commit `85b7e0787a7656c8f655c3f07ad19928660ad793`.
PWA, mevcut web simülasyonunu kullanır. Masaüstü Electron çalıştırma yolu korunur.

## Yayın hazırlığı

1. Proje klasöründe `npm install` ve `npm run build` çalıştırın.
2. `dist` klasörünün **içeriğini** HTTPS sunucusunda yayımlayın. Alt klasör
   altında yayın da desteklenir. `index.html`, `sw.js`, `manifest.webmanifest`,
   `assets` ve `icons` aynı yayın dizininde bulunmalıdır.
3. Yerel bilgisayarda kontrol etmek için `npm run preview` kullanılabilir.
   Tabletin bilgisayarın yerel IP adresine HTTP ile bağlanması çevrimdışı
   kurulum için yeterli değildir. Tabletin erişebildiği HTTPS adresi gerekir.

Bu depo bir yayın adresi sağlamaz. Herkese açık yayın yapılacaksa içeriğin
paylaşılmasına izin verildiğinden emin olun.

## Tablete yükleme

1. Samsung tablette internet açıkken HTTPS adresini Chrome veya Samsung
   Internet ile açın.
2. Sayfanın altındaki **Çevrimdışı kullanım hazır** yazısını bekleyin.
3. Chrome menüsünden **Uygulamayı yükle** veya **Ana ekrana ekle** seçeneğini
   kullanın. Samsung Internet'te menüdeki ana ekrana ekleme seçeneğini
   kullanın. Menü adları tarayıcı sürümüne göre değişebilir.
4. Ana ekrandaki Anestezi simgesini açın. İlk yüklemeden sonra uçak modunda
   yeniden açarak Acil, İdame, ilaç rehberi ve sesleri kontrol edin.

## Kullanım ve sınırlar

- Simülasyonlar, ilaç rehberi, monitör ve ventilatör kodları yerel pakete
  dahildir. Harici kılavuz bağlantıları internet gerektirir.
- Sesin başlaması için ekrana dokunmak gerekebilir. Ekran kilitlenince veya
  uygulama arka plana geçince Android zamanlayıcıları duraklatabilir.
  Uzun vaka sırasında uygulamayı ön planda tutun.
- Profil, favoriler ve geçmiş tarayıcının yerel verisidir. Bilgisayarla
  otomatik eşitlenmez. Ayarlar'dan yedek indirip diğer cihazda geri yükleyin.
- Devir-teslim kopyalama tarayıcı izinlerine bağlıdır. Yedek indirme ve dosya
  seçimi Android'in dosya arayüzünü kullanır.
- Güncelleme bildirimi çıkarsa vakayı bitirdikten sonra güncellemeyi uygulayın.
  Tarayıcı verilerinin temizlenmesi çevrimdışı paketi ve yerel kayıtları silebilir.
- Bu paket eğitim amaçlıdır. Gerçek Samsung cihazında ses, dokunma ve
  çevrimdışı açılış ayrıca doğrulanmalıdır.
