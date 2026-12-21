# Devam Notları — Öndeki Araç Fren Tespiti

Bu dosya projeyi başka bir sohbette ya da hesapta sürdürecek kişi içindir. Değişiklik yapmadan önce
README.md, GELISTIRME_GUNLUGU.md ve bu dosyayı okuyun.

## Çalışma kuralları
1. Her değişiklikten sonra GELISTIRME_GUNLUGU.md'ye yeni aşamayı en üste ekleyin.
2. Özellik/kullanım/dosya yapısı değiştiyse README.md'yi güncelleyin.
3. Yeni karar, sorun ya da fikir çıktıysa bu dosyayı güncelleyin.
4. Mantık değişince önce `node test/fren_test.js` çalıştırın.

## Teknik kararlar ve nedenleri
- **Tarayıcı tabanlı PWA:** Android ve iPhone'da tek kod. Native uygulama için App Store/Play gerekir.
- **TensorFlow.js + COCO-SSD lite:** Telefonda çalışacak kadar hafif; ilk açılışta model indirilir.
- **Tespit ve mantık ayrı:** `fren.js` saf JS, Node'da test edilebiliyor. Kamera/model `app.js`'te.
- **Fren lambası = kırmızı oran artışı:** Kutunun alt %40'ı. Kırmızı eşik (r>150, r>1.8g, r>1.8b) ilk
  tahmin; gerçek araçlarda ayarlanmalı.
- **Yaklaşma = kutu alanı artışı:** Tek kamera gerçek mesafeyi ölçmez; ölçek yerine göreli büyüme kullanılır.
- **Uyarı, iki sinyalin birlikte görülmesi:** Tek sinyal (sadece fren ya da sadece yaklaşma) uyarı vermez.
- **Ağ öncelikli service worker:** Güncel sürüm öncelikli; çevrimdışı çalışma için önbellek.

## Kod haritası
- `js/fren.js`: `anaAracSec` (ana şerit aracı), `FrenIzleyici.kare` (yaklaşma + fren + bekleme),
  `kirmiziOrani` (kutu altındaki kırmızı oranı).
- `js/app.js`: kamera açma, model yükleme, döngü (`dongu`), çizim, uyarı (ses/titreşim/ekran), CSV.

## Bilinen sorunlar / riskler
- Kırmızı eşik gece, yağmur ve kırmızı araçlarda yanılabilir.
- Telefonda kare hızı düşük olabilir; model yükleme süresi ölçülmedi.
- iPhone'da sesli uyarı kullanıcı etkileşimi sonrası çalışır; Başlat düğmesi bunu sağlar.
- Yan şeritte ya da karşıdan gelen araçlar ana şerit filtresiyle elenir ama her yol geometrisinde doğru değildir.

## Sonraki adımlar
1. Gerçek telefonda (Android + iPhone) kamera, kare hızı ve model yükleme süresini ölç.
2. Fren lambası eşiklerini kayıtlı kısa videolarla ayarla (CSV çıktısı ile).
3. Sesli uyarının iPhone'da çalıştığını doğrula.
4. GitHub Pages'e yükle ve öğrencilere bağlantıyı ver.
