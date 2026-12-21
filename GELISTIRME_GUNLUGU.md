# Geliştirme Günlüğü — Öndeki Araç Fren Tespiti

## Aşama 2 — Otomatik kayıt (Google Sheets + Drive)
- İstek: Olayların ve ekran görüntülerinin otomatik olarak Google Sheets ve Drive'a gönderilmesi.
- Yapılanlar: `apps-script/Code.gs` (Sheets satırı + Drive görüntü dosyası, `kurulum()` ile tek seferde oluşturma, token kontrolü); `js/kayit.js` (olay ve alarm anı kare görüntüsü gönderimi, çevrimdışı kuyruk); `js/config.js` (KAYIT_URL, KAYIT_TOKEN); grup adı alanı; service worker `onfren-v2`.
- Değişen dosyalar: index.html, js/app.js, sw.js; yeni: apps-script/Code.gs, js/kayit.js, js/config.js.
- Test durumu: `node test/fren_test.js` 6/6 geçti; app.js, kayit.js, config.js sözdizimi tamam. Apps Script ve gerçek gönderim henüz test edilmedi (kurulum sonrası yapılacak).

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
