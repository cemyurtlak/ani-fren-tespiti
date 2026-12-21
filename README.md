# Öndeki Araç Fren Tespiti

Telefonun kamerasıyla öndeki aracı izleyip **ani fren** yaptığını tespit eden ve sürücüyü uyaran
web uygulaması (PWA). Android ve iPhone'da tarayıcıdan çalışır.

## Kurulum (telefon)
- Android Chrome: bağlantıyı açın, "Uygulamayı yükle" seçin.
- iPhone Safari: paylaş düğmesi → **Ana Ekrana Ekle**.
- Kamera ve ekran kilidi için https bağlantısı gerekir (GitHub Pages bunu sağlar).

## Kullanım
1. Telefonu ön cama, öndeki araç görünecek şekilde sabitleyin.
2. Araç hareket etmeden **Başlat**'a basın (kamera izni istenir).
3. Sistem öndeki aracı bulunca kutusunu sarı çerçeveyle gösterir.
4. Öndeki araç yaklaşırken fren lambası yanarsa ekran kırmızıya döner ve sesli uyarı verilir.
5. Bitince **Durdur**, olayları **CSV** olarak indirin.

**Güvenlik:** Telefona sürüş sırasında bakılmaz. Testler güvenli bir alanda, sürücü dışında biri
telefonu tutarak yapılır. Uyarı "olası ani fren" anlamına gelir; kesin ölçüm değildir.

## Nasıl çalışır
1. **Tespit:** TensorFlow.js + COCO-SSD (lite_mobilenet_v2) her karede araçları bulur.
2. **Ana şerit:** Görüntünün ortasındaki en büyük araç seçilir (yan şeritler alınmaz).
3. **Yaklaşma:** Kutunun alanı son 1 saniyede en az %20 büyürse araç yaklaşıyor sayılır.
4. **Fren lambası:** Kutunun alt kısmındaki parlak kırmızı piksel oranı, son 0,3–1,5 saniyedeki
   tabana göre belirgin artarsa fren sayılır (en az 2 ardışık kare).
5. **Uyarı:** Yaklaşma ve fren aynı anda görülürse uyarı verilir; iki uyarı arası en az 3 saniye.

## Dosya yapısı
```
OnFrenUyari/
├─ index.html               arayüz
├─ js/fren.js               tespit mantığı (saf JS, test edilebilir)
├─ js/app.js                kamera, model, çizim, uyarı, kayıt
├─ sw.js                    çevrimdışı önbellek (ağ öncelikli)
├─ manifest.webmanifest     ana ekrana ekleme bilgisi
├─ test/fren_test.js        mantık testleri (node test/fren_test.js)
├─ ikon-192.png, ikon-512.png
├─ README.md, GELISTIRME_GUNLUGU.md, DEVAM_NOTLARI.md
```

## Testler
```
node test/fren_test.js
```
Mantık testleri: yaklaşma + fren → uyarı; sabit mesafede fren → uyarı yok; fren yok → uyarı yok;
tek karelik parıltı → uyarı yok; bekleme süresi; ana şerit seçimi.

## Otomatik kayıt (Google Sheets + Drive)
1. `apps-script/Code.gs` içeriğini script.google.com'da yeni projeye yapıştırın.
2. `kurulum` fonksiyonunu bir kez çalıştırın; izinleri onaylayın. Günlükte Sheets ve Drive klasörü adresleri ile `KAYIT_TOKEN` görünür.
3. Dağıt > Yeni dağıtım > Web uygulaması (Yürüten: Ben, Erişim: Herkes). Verilen URL'yi ve token'ı `js/config.js` içine yazın.
4. Kayıt boş bırakılırsa uygulama yalnızca telefonda çalışır ve CSV indirilebilir.
