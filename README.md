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
3. Sistem öndeki aracı bulunca kutusunu sarı çerçeveyle, fren lambalarının arandığı bandı kırmızı çerçeveyle gösterir.
4. Öndeki aracın fren lambası yanar ve araç yaklaşırsa (1,5 sn içinde ikisi birlikte) ekranda kırmızı uyarı yazısı çıkar,
   dört kısa bip çalar ve telefon titreşir. "Uyarı sesini dene" düğmesiyle ses önceden denenebilir.
5. Ekrandaki iki gösterge (Fren lambası, Yaklaşma/TTC) koşul sağlanınca kırmızıya döner; hangi koşulun
   eksik kaldığı buradan görülür.
6. Bitince **Durdur**, olayları **CSV** olarak indirin (Türkçe Excel uyumlu: `;` ayırıcı, ondalık virgül).
7. **Ham ölçüm verisi:** her karenin ölçümü (TTC, lamba oranı, taban, eşik). Her dakika, Durdur'da ve uygulama arka plana
   alınınca otomatik olarak Drive'a (`ham_<grup>_<oturum>.csv`) yüklenir; E-Tablolar'daki **Oturumlar** sayfasına özet satırı
   yazılır (en küçük TTC, en büyük lamba artışı, uyarı sayısı, kare hızı). Telefondan da indirilebilir.
8. **Grup adı** isteğe bağlıdır; kayıtları sınıf/grup bazında ayırmaya yarar. Boş bırakılabilir.

**Güvenlik:** Telefona sürüş sırasında bakılmaz. Testler güvenli bir alanda, sürücü dışında biri
telefonu tutarak yapılır. Uyarı "olası ani fren" anlamına gelir; kesin ölçüm değildir.

## Nasıl çalışır
1. **Tespit:** TensorFlow.js + COCO-SSD (lite_mobilenet_v2) her karede araçları bulur.
2. **Şerit ortası:** Telefon yana dönükse ekranda önünüzdeki araca bir kez dokunun (kesikli camgöbeği çizgi); bu ayar hatırlanır.
   Uygulama tam ortadaki yakın araçlardan yalnızca küçük (±%10) ince ayar yapar. Bir araç, merkezi şerit ortasına kendi genişliğinin
   1,2 katından uzaksa yan şeritte sayılır (telefonun dikey/yatay takılmasından etkilenmez).
2b. **Ana şerit:** Görüntünün ortasındaki en büyük araç seçilir (yan şeritler ve görüntünün en altındaki kendi kaputumuz alınmaz).
3. **Takip:** Her karede önceki kutuyla örtüşen (IoU ≥ 0,2) aday seçilir. Model öndeki aracı birkaç kare kaçırırsa başka
   araca geçilmez; 0,5 saniyeden uzun kayıpta ortadaki en büyük araca geçilir.
4. **Tehlikeli yaklaşma:** Son 3 karenin medyanıyla yumuşatılmış kutu alanının büyümesinden çarpışmaya
   kalan süre (TTC) hesaplanır. TTC 4 saniyenin altına inerse tehlikeli yaklaşma sayılır. Böylece mesafenin
   yavaş kapandığı olağan frenlerde (şehir trafiği) uyarı verilmez; yalnızca ani frenler yakalanır.
5. **Fren lambası:** Kutu yüksekliğinin %5–%75 bandında (üçüncü stop dahil) yanan lamba pikselleri sayılır:
   doygun kırmızı ya da kameranın beyaza/pembeye kaçırdığı parlak lamba merkezi (turuncu sinyal ve sarı sayılmaz).
   Oran, son 0,3–1,5 sn'lik tabanı hem 0,004 hem tabanın %30'u kadar aşarsa (2 ardışık kare) fren sayılır.
   Gerçek trafikte yanan stoplar bandın ~%1'i kadardır; eşikler buna göre seçildi.
6. **Uyarı:** Yaklaşma ve fren 1,5 saniyelik pencere içinde birlikte görülürse uyarı verilir
   (gerçekte lamba önce yanar, mesafe sonra kapanır); iki uyarı arası en az 3 saniye.

## Dosya yapısı
```
ani-fren-tespiti/
├─ index.html               arayüz
├─ js/fren.js               tespit mantığı (saf JS, test edilebilir)
├─ js/app.js                kamera, model, çizim, uyarı, CSV
├─ js/kayit.js              Sheets/Drive'a gönderim, çevrimdışı kuyruk
├─ js/config.js             KAYIT_URL ve KAYIT_TOKEN
├─ apps-script/Code.gs      Google Apps Script kayıt alıcısı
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
31 mantık testi: gerçek kayıttaki hedef kaybı senaryosu; %1 büyüklüğünde stop lambası algılanır; kırmızı gövde ve turuncu sinyal fren sayılmaz; yavaş yaklaşan olağan fren → uyarı yok; kaput araç sayılmaz; yaklaşma + fren → uyarı; fren lambası önce, yaklaşma sonra → uyarı; sabit mesafede
fren → uyarı yok; fren yok → uyarı yok; tek karelik parıltı → uyarı yok; bekleme süresi; tek karelik
tespit kaybı ölçümü bozmaz; uzun kayıp sıfırlar; araya giren araç sahte uyarı üretmez; ana şerit seçimi;
lamba bandı (tampon bölgesi sayılmaz); IoU ve TTC hesapları.

## Otomatik kayıt (Google Sheets + Drive)
1. `apps-script/Code.gs` içeriğini script.google.com'da yeni projeye yapıştırın.
2. `kurulum` fonksiyonunu bir kez çalıştırın; izinleri onaylayın. Günlükte Sheets ve Drive klasörü adresleri ile `KAYIT_TOKEN` görünür.
3. Dağıt > Yeni dağıtım > Web uygulaması (Yürüten: Ben, Erişim: Herkes). Verilen URL'yi ve token'ı `js/config.js` içine yazın.
4. Kayıt boş bırakılırsa uygulama yalnızca telefonda çalışır ve CSV indirilebilir.
5. Sheets sütunları: zaman (olayın gerçek zamanı), grup, saat_sn, yaklasma_orani, kirmizi_artis, alan_px,
   kirmizi_orani, goruntu_link, ttc_sn, fren_once. Görüntüler herkese açık paylaşılmaz (plaka içerebilir).
6. Kod değişince: Dağıt > Dağıtımları yönet > kalem > Sürüm: Yeni sürüm > Dağıt (adres değişmez).
