# Geliştirme Günlüğü — Öndeki Araç Fren Tespiti

## Aşama 1 — İlk sürüm (21 Aralık 2026)
**İstek:** Telefon kamerası öndeki aracı takip etsin; öndeki araç ani fren yapınca uyarı versin.
Android ve iPhone'da çalışsın. Yazılım telefonda olsun.

**Yapılanlar**
- Yaklaşma + fren lambası mantığı `js/fren.js` içinde yazıldı (saf JS).
- Telefon arayüzü (`index.html`, `js/app.js`): kamera, COCO-SSD tespiti, sarı kutu, kırmızı uyarı ekranı,
  sesli uyarı (speechSynthesis + bip), titreşim, CSV dışa aktarma, ekran kilidi (Wake Lock).
- PWA: manifest, ağ öncelikli service worker.

**Değişen / yeni dosyalar:** index.html, js/fren.js, js/app.js, sw.js, manifest.webmanifest,
test/fren_test.js, README.md, ikonlar.

**Test durumu**
- `node test/fren_test.js`: 6/6 geçti (yaklaşma+fren uyarı verir; sabit mesafe, yaklaşma-yok ve
  tek karelik parıltı uyarı vermez; bekleme süresi; ana şerit seçimi).
- Sözdizimi kontrolü (node): fren.js, app.js, manifest geçerli.
- **Henüz yapılmadı:** gerçek telefonda kamera, model yükleme hızı, kare hızı, fren lambası tespiti,
  iPhone'da sesli uyarı. Bunlar gerçek bir araçta değil, güvenli bir alanda test edilmeli.
