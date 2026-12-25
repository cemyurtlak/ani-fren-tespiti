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
- **Fren eşiği gerçek görüntüden (Aşama 6):** yanan stop bandın ~%1'i → mutlak 0,004 + göreli %60. Ham CSV ile ayarlanacak.
- **Fren lambası = kırmızı oran artışı:** Kutu yüksekliğinin %15–%75 bandı (alt kısım tampon/plaka olduğu
  için alınmaz). Kırmızı eşik (r>150, r>1.8g, r>1.8b) ilk tahmin; gerçek araçlarda ayarlanmalı.
- **Birleşme penceresi 1,5 sn:** Lamba önce yanar, kutu büyümesi sonra gelir; aynı kare şartı gerçek
  frenleri kaçırıyordu.
- **Takip = IoU + kayıp toleransı:** Basit ama telefonda hızlı; araya giren araçta ölçüm sıfırlanır.
- **Karar TTC ≤ 4 sn (Aşama 5):** sabit %20 büyüme eşiği yakında olağan frenlerde de uyarı veriyordu. 4 sn ≈ 3 × 1,25 sn tepki süresi.
- **Kaput filtresi:** üst kenarı görüntünün alt %30'unda kalan kutu seçilmez (gerçek trafikte model kaputu araç sandı).
- **TTC = dt·√r/(√r−1):** Kutu boyu mesafeyle ters orantılı varsayımı. 1 sn'de %20 alan artışı ≈ 11,5 sn TTC;
  yani yaklaşma eşiği tek başına "acil" değil, fren lambasıyla birlikte anlamlı.
- **Ses iPhone için Başlat dokunuşunda açılır** ve tüm uyarılarda aynı ses bağlamı kullanılır.
- **Görüntüler Drive'da herkese açık değil** (plaka/kişi içerebilir).
- **Yaklaşma = kutu alanı artışı:** Tek kamera gerçek mesafeyi ölçmez; ölçek yerine göreli büyüme kullanılır.
- **Uyarı, iki sinyalin birlikte görülmesi:** Tek sinyal (sadece fren ya da sadece yaklaşma) uyarı vermez.
- **Ağ öncelikli service worker:** Güncel sürüm öncelikli; çevrimdışı çalışma için önbellek.

## Kod haritası
- `js/fren.js`: `anaAracSec` (ana şerit aracı), `FrenIzleyici.kare` (takip, yaklaşma, fren, birleşme,
  bekleme, TTC), `kirmiziOrani` (lamba bandındaki kırmızı oranı), `iou`, `ttcHesapla`.
- `js/app.js`: kamera, model, döngü (`dongu`, `donguNo`), çizim, uyarı (`sesHazirla`, `sesCal`), CSV, ana ekrana ekle.
- `js/kayit.js`: kuyruk (`fren-kuyruk`), `kuyrugaGonder` (tek döngü kilidi), `olayKaydet`.
- `apps-script/Code.gs`: `kurulum`, `doPost` (tekrar engeli, gerçek olay zamanı), `doGet`.
- E2E test (depoda değil): sahte kamera videosu + başsız Chrome; gerekirse yeniden kurulabilir.

## Bilinen sorunlar / riskler
- Uyarı sesi gecikmesi Aşama 13'te düzeltildi; sahada telefonla tekrar doğrulanmalı (ekran kaydında bip ile kırmızı ekran aynı anda olmalı).
- Kırmızı eşik gece, yağmur ve kırmızı araçlarda yanılabilir.
- Telefonda kare hızı düşük olabilir; model yükleme süresi ölçülmedi.
- iPhone'da ses Başlat dokunuşunda açılıyor (Aşama 3); gerçek iPhone'da henüz doğrulanmadı.
- Üçüncü (yüksek) fren lambası lamba bandının dışında kalabiliyor (gerçek trafik görüntüsü).
- Gece arka lambalar sürekli yanık olduğundan fren lambası artışı daha az belirgin olabilir.
- `config.js` içindeki token herkese açık sayfada görünür; kötü niyetli biri sahte kayıt gönderebilir (okul projesi için kabul edildi).
- Yan şeritte ya da karşıdan gelen araçlar ana şerit filtresiyle elenir ama her yol geometrisinde doğru değildir.
- 25 Aralık saha uyarısı doğruydu ama lamba artışı eşiğe yakındı (0,026 / 0,015) ve öncesinde takip ~0,6 sn koptu (taban sıfırlandı). Yakın takipte kayıp toleransı (0,5 sn) ve taban sıfırlaması kontrollü denemelerde tekrar izlenmeli.

## Sonraki adımlar
- Jüri videosu (AniFrenTespiti.mp4) hazır, videoda tarih kullanılmaz; seslendirme ElevenLabs genç kız sesiyle eklenecek (kredi gerekiyor). Çocuk sesi tasarımı ElevenLabs'ta engelli. kontrollü deneme görüntüleri gelince Aşama 6 sahnesi eklenip yeniden üretilebilir (3 dk / 10 MB sınırı, plakalar bulanık, müzik yok).
0. Saha testinden sonra rapordaki kırmızı Tablo 6 ve Tablo 7 gerçek verilerle değiştirilmeli, H1–H4 sonuçları
   Sonuç ve Tartışma bölümüne yazılmalı. 2204-A son başvuru: 4 Ocak 2027, 17:30.
1. Gerçek telefonda (Android + iPhone) kamera, kare hızı ve model yükleme süresini ölç.
2. Fren lambası eşiklerini kayıtlı kısa videolarla ayarla (CSV çıktısı ile).
3. Sesli uyarının iPhone'da çalıştığını doğrula.
4. Saha testi: trafiğe kapalı alan, 3 aydınlatma × her biri en az 10 deneme; doğru uyarı, yanlış alarm ve
   lamba-uyarı gecikmesi ölçülecek (rapordaki plan).
