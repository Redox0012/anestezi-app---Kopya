# Bileşen klasörleri

- `monitor/`: ana idame monitörü ve mini monitör bileşenleri. Mini monitör büyük monitör ekrandayken gizlenir.
- `ventilator/`: ventilatör ekranı, körük animasyonu ve solunum döngüsü modeli.
- `utils/` (src/utils): ekranlardan bağımsız ortak yardımcı fonksiyonlar; ör. yerel sayı ayrıştırma.

Yeni geliştirmeleri ilgili özelliğin klasörüne ekle. Bir özelliğin UI bileşeni, stili ve hesaplama modeli mümkün olduğunca aynı klasörde tutulmalı. `src/Ventilator.jsx` eski import yollarını bozmamak için uyumluluk giriş noktasıdır.
