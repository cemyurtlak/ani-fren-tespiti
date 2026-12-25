# Geliştirme Günlüğü — Öndeki Araç Fren Tespiti

## Aşama 16 — 25 Aralık 2026: Rapora gerçek saha sonuçları + kaynak kontrolü
**İstek:** Saha testi sonuçları neden boş; gönderilen tüm video ve verilerle doldurulsun; kaynak linkleri denensin; raporda eksik kalmasın.
**Yapılanlar:**
- Google E-Tablolar'daki 6 gerçek sürüş oturumu (14,8 dk, 11.131 kare, ort. 12,6 kare/s) Tablo 7 olarak eklendi; 9 uyarının ekran kaydı/fotoğrafla sınıflandırması (1 doğru, 8 yanlış) ve sürümlere göre yanlış alarm/dk (0,92 → 0,34 → 0) Tablo 8 olarak eklendi; ekran kayıtlarının yeniden oynatma karşılaştırması metne yazıldı.
- 3.6'ya gerçek trafik sürüşlerinin yöntemi, 3.8'e etik notu eklendi; kontrollü test tablosu Tablo 9 oldu (kırmızı örnek veri); Sonuç'a sahadan çıkan bulgular ve H1–H4 değerlendirmesi (kırmızı, örnek veriye dayalı uyarısıyla) eklendi; sınırlılıklar güncellendi; özet güncellendi (239 kelime). Rapor 20 sayfa.
- Kaynaklar: 19 DOI'nin tamamı doi.org'da kayıtlı ve doğru adrese gidiyor; KGM 2024 PDF'i, WHO 2023 raporu, GitHub ve uygulama linkleri açılıyor. Linki olmayan 3 kaynağa link eklendi (Hayward 1972 → TRID, Lucas–Kanade 1981 → IJCAI PDF, Sandler 2018 → DOI).
**Değişen dosyalar:** rapor.

## Aşama 15 — 25 Aralık 2026: "İki gerçek fren yakalandı" ifadesi kaldırıldı
**İstek:** Videoda ve raporda "şu ana kadar iki gerçek freni doğru yakaladık" denmesin; videodaki "Şu ana kadar ölçülenler" bölümü kaldırılsın, doğrudan teşekküre geçilsin.
**Yapılanlar:** Videodan sonuçlar sahnesi ve o cümlenin seslendirmesi çıkarıldı (1 dk 44 sn, 8,4 MB). Raporda özetteki "düzeltilmiş sürüm sonraki sürüşte öndeki aracın frenini sahada doğru uyarmıştır" ve Bölüm 5.4'teki "ikinci kez doğru yakalamış" cümleleri çıkarıldı (özet 229 kelime, 18 sayfa).
- Ek: son aşamadan sonraki boşluk kırpıldı; "İzlediğiniz için teşekkür ederiz" 1:37'de başlıyor (video 1 dk 42 sn, 8,3 MB).
**Değişen dosyalar:** rapor, jüri videosu.

## Aşama 14 — 25 Aralık 2026: Jüri videosuna üç sesli seslendirme
**İstek:** Üç ElevenLabs sesinin (Ece, Aylin, Derya) üçü de kullanılsın, bölümleri farklı kişiler anlatsın; ikinci ElevenLabs hesabı kullanılsın.
**Yapılanlar:** 9 cümlelik metin ikinci hesapta eleven_v4 ile seslendirildi (yaklaşık 1.150 kredi): Ece açılış, problem ve kapanış; Aylin Aşama 1–3; Derya Aşama 4–5 ve sonuçlar. Sahne süreleri konuşmaya göre uzatıldı; uyarı anlarında konuşma yok, bipler kırmızı ekranın ilk karesinde (ölçüldü). Video: 1 dk 57 sn, 9,4 MB (sınır 3 dk / 10 MB), müzik yok, tarih yok.
**Değişen dosyalar:** jüri videosu (AniFrenTespiti.mp4). Kod değişmedi.

## Aşama 13 — 25 Aralık 2026: Uyarı sesi gecikmesi + jüri videosu düzeltmeleri
**İstek:** Kırmızı ekran sesten önce geliyor, ses öncelikli olsun; videoda tarih olmasın, "nasıl çalışır" sahnesi çıksın, bipler kırmızı ekranla tam çakışsın, açılışta yazılımın gerçek trafikte gösterileceği belirtilsin; ElevenLabs ile öğrenci/çocuk sesi seslendirme (önce ses örneği).
**Yapılanlar:**
- Ekran kaydında bip, kırmızı ekrandan yaklaşık 0,6 sn sonra geliyordu. Düzeltme (js/app.js): uyarı olay kaydından (fotoğraf + gönderim) önce çalışıyor; bipler önce başlatılıp kırmızı ekran sesin hoparlöre ulaştığı ana (outputLatency, en çok 0,3 sn) denk getiriliyor; ses bağlamı askıdaysa açılması beklenip ses ve ekran birlikte veriliyor; duyulmayacak kısıklıkta sürekli bir "canlı tutma" sesi Android ses çıkışının kapanmasını önlüyor. sw.js önbelleği onfren-v11.
- Jüri videosu yeniden üretildi: 1 dk 28 sn, 7,3 MB. Açılış gerçek ekran kaydı üzerinde ("Bu videoda yazılımımızı gerçek trafikte çalışırken göreceksiniz"), tarih yok, "nasıl çalışır" sahnesi yok, bipler kırmızı ekranın ilk karesinde başlıyor (ölçüldü).
- ElevenLabs: çocuk sesi tasarımı ElevenLabs güvenlik kuralı nedeniyle engellendi; en yakın genç kız sesiyle ("Ece") örnek üretildi. Tam seslendirme için kredi yetersiz (kalan ~49).
**Değişen dosyalar:** js/app.js, sw.js, GELISTIRME_GUNLUGU.md, DEVAM_NOTLARI.md; video.
**Test:** 39 birim testi geçti; uçtan uca test 2 uyarı + 2 kayıt gönderimi, JS hatası yok; ses testi bip başlatıyor, konuşma yok.

## Aşama 12 — 25 Aralık 2026: Rapora aşama görselleri + jüri videosu
**İstek:** Testlerin ekran görüntüleri aşama aşama rapora konsun; tüm videolarla kurallara uygun jüri videosu hazırlansın.
**Yapılanlar:**
- Rapora Şekil 5 (23 Aralık ham verisi: kutu alanı, kaçırılan kareler, fren lambası anı, yeni sürümün uyarısı) ve Şekil 6 (a: 24 Ara sabah yan şerit kilidi, b: 24 Ara akşam sağ şerit freni, c: 25 Ara doğru uyarı) eklendi. Rapor 18 sayfa.
- Jüri videosu `AniFrenTespiti.mp4`: 1 dk 42 sn, 7,8 MB, 1280×720 (sınır 3 dk / 10 MB). Sahne sırası: başlık, problem, nasıl çalışır, Aşama 1–5 (ekran kaydı + yakınlaştırılmış kamera + açıklama), sonuçlar, kapanış. Ses: yalnız uygulamanın bip sesleri, müzik yok. Öğrenci/okul adı yok.
- Tüm karelerde plakalar otomatik bulanıklaştırıldı (model tespitleri + ekrandaki kutular).
**Değişen dosyalar:** rapor (Proje_Raporu.docx/.pdf), jüri videosu. Üretim betikleri çalışma ortamında (/home/claude/jvid: render.py, ortak.py, grafik.py). Uygulama kodu değişmedi.
**Test:** Video kareleri ve ses (4 bip) kontrol edildi; rapor sayfaları görsel olarak kontrol edildi.

## Aşama 11 — 25 Aralık 2026: Saha doğrulaması (v10)
**İstek:** "Sanırım çalıştı" — 137 sn sürüş ekran kaydı ve otomatik yüklenen veriler incelensin.
**Yapılanlar:**
- Oturum 20261225052238_y8ya: 1736 kare, 12,9 kare/s, 1 uyarı (102,26 sn).
- Uyarı fotoğrafı + ham CSV incelendi: hedef kendi şeritteki öndeki otomobil (merkez %47), stop lambaları yanık, alan 1 sn'de ~2000→4000 px, TTC 3,7 sn (sonra en düşük 1,75). Lamba artışı 0,026 (eşik 0,015). **Doğru uyarı.** Yan şerit kaynaklı yanlış alarm yok.
- Not: uyarıdan hemen önce takip ~0,6 sn koptu (taban sıfırlandı); lamba artışı eşiğe yakın. Ekran kaydının yeniden oynatılmasında 102 sn'deki uyarı çıkmadı, 11,5 sn'de çok yakın öndeki araç için bir uyarı çıktı (ekran kaydı düşük çözünürlüklü; sahadaki ham veri esas alınır).
- Rapor Bölüm 5.4'e ikinci gerçek tespit eklendi, özet güncellendi (17 sayfa, özet 239 kelime).
**Değişen dosyalar:** GELISTIRME_GUNLUGU.md, rapor (Proje_Raporu.docx/.pdf). Kod değişmedi.
**Test:** 39 birim testi geçiyor (kod değişmedi).

## Aşama 10 — Dikey telefon ve şerit ortası kısır döngüsü (25 Aralık 2026)
- İstek: Yeni ekran kaydı (118 sn) ve yeni verilerin incelenmesi.
- Bulgu: 24 Aralık 17:11 oturumunda (116 sn) 64,6 sn'de 1 uyarı — yanlış alarm. Telefon dikey takılmış (720 genişlik); bizim şerit boştu,
  takip edilen kutu sağ şeritte fren yapan Citroën (merkez %76, genişlik 129 px → şerit ortasına 1,47 araç genişliği). Şerit kuralı görüntü
  genişliğine göre (±%30) olduğu için dikey görüntüde yan şerit aracı aday sayıldı. Ayrıca oynatmada şerit ortası öğrenmesinin yan şerit
  araçlarını izleyerek 0,50'den 0,75'e kaydığı (kısır döngü) ve Durdur'da bu değerin telefona kaydedildiği görüldü. 17:10 oturumu: uyarı yok.
- Yapılanlar: Şerit kuralı araç genişliğine göre (|merkez − şerit ortası| / kutu genişliği ≤ 1,2); puan ağırlığı da buna göre.
  Otomatik öğrenme yalnızca şerit ortasına ≤ 0,4 araç genişliği yakın araçlardan, 0,005 hızla ve elle ayar/başlangıçtan en fazla ±0,1.
  Öğrenilen değer artık kaydedilmiyor; yalnızca dokunarak yapılan elle ayar saklanıyor (fren-serit-elle), eski kayıtlı değer temizleniyor. SW onfren-v10.
- Değişen dosyalar: js/fren.js, js/app.js, sw.js, test/fren_test.js, Proje_Raporu.docx/.pdf.
- Test durumu: 39/39 birim testi. Gerçek model oynatması (4 video, 5400 kare): yeni sürüm 0 yanlış alarm; 23 Aralık ani freni 62,3 sn'de yakalanıyor.

## Aşama 9 — Saha ekran kayıtları: yanlış alarmlar giderildi (24 Aralık 2026)
- İstek: 3 ekran kaydı (37, 161, 134 sn) gönderildi; 24 Aralık 08:17 oturumunda 5,5 dk'da 7 uyarı.
- Bulgu: Uyarı bipi kayıtlarda var (ses çalışıyor). Uyarılar yanlıştı: takip yan şeritteki uzak taksiye kilitlenip bırakmadı
  (Aşama 8 "hedefi koru" yan etkisi); soldan giren kırmızı pikabın gövdesi fren lambası sanıldı. Model öndeki beyaz minibüsü sık kaçırıyor.
- Yapılanlar: Öndeki araç puanı (alan × merkez ağırlığı², ±%30); daha öndeki araç 2 kat puanla görülürse hedef değişir; kutu genişliği < %8 ise
  yaklaşma sayılmaz; yeni hedefte en az 4 taban karesi; saniyede > %8 yana kayan araçta fren sayılmaz. SW onfren-v8. Rapor güncellendi.
- Oynatma düzeneği (/home/claude/oynat, depoda değil): ekran kaydından kamera bölgesi (540x403 @ 90,125) kesildi, uygulama çizgileri maskelendi,
  tfjs-node + COCO-SSD lite her kareye uygulandı (3990 kare). Sonuç: şu anki sürüm 2 yanlış alarm, yeni sürüm 0; 23 Aralık gerçek ani fren
  hâlâ 62,3 sn'de yakalanıyor. mobilenet_v2 denendi: öndeki aracı %57 (lite %63) gördü, daha yavaş → lite'ta kalındı.
- Ek (Cem: "bazen yan şeritteki araçları görüyor"): bir kayıtta telefon yana dönüktü, kendi şerit görüntünün sağındaydı.
  Şerit ortası artık sabit 0,5 değil: yakın (genişlik ≥ %20) takip edilen araçtan %2 hızla öğreniliyor (0,25–0,75), ekrana dokununca elle
  ayarlanıyor, localStorage 'fren-serit' ile hatırlanıyor; ekranda kesikli camgöbeği çizgi. SW onfren-v9.
- Değişen dosyalar: js/fren.js, js/app.js, index.html, sw.js, test/fren_test.js, Proje_Raporu.docx/.pdf.
- Test durumu: 37/37 birim testi; uçtan uca tarayıcı testi (dokunma ayarı 0,599 kaydedildi, JS hatası yok); oynatmada 0 yanlış alarm,
  23 Aralık ani freni 62,3 sn'de yakalanıyor.

## Aşama 8 — Gerçek ani fren kaydı incelendi; hedef takibi düzeltildi (23 Aralık 2026)
- İstek: Sahada öndeki araç ani fren yaptı, uyarı gelmedi; ses çıkmıyor; ölçümler incelensin.
- Bulgu (Drive ham verisi, 116 sn, 1462 kare): 61,2 sn'de fren lambası doğru algılandı, 62,1 sn'de yaklaşma (TTC 3,6) algılandı. Model öndeki
  aracı her 3-4 karede kaçırınca uzaktaki küçük araca geçiliyor, ölçüm sıfırlanıp fren bilgisi siliniyordu. Dönüşte lamba zaten yanık
  olduğu için %60 göreli eşik aşılamadı. Ses: uyarı olmadığı için uyarı sesi de yoktu (başlangıçtaki "Takip başladı" konuşması normal).
- Yapılanlar: FrenIzleyici.sec(): önceki kutuyla örtüşen aday seçilir, kısa kayıpta başka araca geçilmez. Göreli lamba eşiği %30.
  Ham kayda kutu_x/y/w/h ve aday_sayisi eklendi. "Uyarı sesini dene" düğmesi. Cem'in isteğiyle uyarı: 4 kısa güçlü bip, 3 sn kırmızı
  yazılı ekran, titreşim; konuşan sesli uyarı (speechSynthesis) tamamen kaldırıldı. SW onfren-v7. Rapor güncellendi.
  Ses testi (başsız Chrome): Ses testi düğmesinde ve sürüşteki uyarıda bip osilatörü 'running' ses bağlamında başlatıldı, konuşma çağrısı yok.
- Değişen dosyalar: js/fren.js, js/app.js, index.html, sw.js, test/fren_test.js, Proje_Raporu.docx/.pdf.
- Test durumu: Gerçek kayıt yeniden oynatıldı: önceki sürüm 0 uyarı (sahadaki gibi), yeni sürüm 62,3 sn'de tek uyarı (TTC 3,3), yanlış alarm yok.
  31/31 birim testi; uçtan uca tarayıcı testi hatasız.

## Aşama 7 — Ham ölçüm verisinin otomatik Google'a yüklenmesi (23 Aralık 2026)
- İstek: Ölçüm verileri Google'a gidiyor sanılıyordu; incelendi mi?
- Bulgu: E-Tablolar'da yalnızca 21 Aralık TEST satırı vardı. Sistem sadece uyarı anlarını gönderiyordu; denemelerde uyarı olmadığı için hiç veri gitmedi.
- Yapılanlar: Oturum ham verisi her dakika, Durdur'da ve uygulama arka plana alınınca Drive'a CSV olarak (aynı dosyanın üzerine) yükleniyor;
  "Oturumlar" sayfasına özet satırı yazılıyor/güncelleniyor. Apps Script 3. sürüm aynı adrese dağıtıldı (LockService ile eşzamanlı yazım koruması).
- Değişen dosyalar: js/kayit.js, js/app.js, apps-script/Code.gs, sw.js (onfren-v5), README.md.
- Test durumu: Canlı uç noktaya TEST oturumu iki kez gönderildi → tek dosya, tek satır (güncelleme çalışıyor). Uçtan uca testte Durdur'da
  272 satırlık ham veri ve özet gönderildi; 28/28 birim testi geçti.

## Aşama 6 — Fren lambası tespiti gerçek veriye göre yeniden yazıldı; canlı gösterge ve ham veri (23 Aralık 2026)
- İstek: Kontrollü fren denemelerinde hiç uyarı alınamadı; sistem yeterince hassas değil mi?
- Bulgu: Gerçek ekran görüntüsünde yanan stoplar lamba bandının ~%1'i; eski koşul %8 artış bekliyordu, gerçek trafikte hiç sağlanamazdı.
  Lamba merkezleri kamerada beyaz/pembe (ör. 234,85,87). Eski kural turuncu/sarıyı da sayabiliyordu.
- Yapılanlar: Lamba piksel kuralı (doygun kırmızı + parlak merkez, g≈b şartı); eşik max(0,004; taban×0,6); bant %5–%75 (3. stop dahil).
  Ekrana "Fren lambası" ve "Yaklaşma (TTC)" canlı göstergeleri; "Ham ölçüm verisini indir (CSV)" (her kare). SW önbellek onfren-v4. Rapor güncellendi.
- Değişen dosyalar: js/fren.js, js/app.js, index.html, sw.js, test/fren_test.js, README.md, Proje_Raporu.docx/.pdf.
- Test durumu: 28/28 birim testi; uçtan uca testte uyarı, göstergeler ve ham CSV (272 satır) çalıştı, JS hatası yok.

## Aşama 5 — Gerçek trafikte ilk deneme ve TTC'ye dayalı karar (23 Aralık 2026)
- İstek: Gerçek trafikte alınan iki ekran görüntüsünün değerlendirilmesi; sistemin tüm frenleri mi ani frenleri mi algıladığı sorusu.
- Bulgular: Android telefonda 11,0–12,2 kare/sn; öndeki araç ve lamba bandı doğru. Model kendi aracın kaputunu araç olarak işaretliyor.
  Sabit %20 büyüme eşiği (≈ TTC 11,5 sn) yakın mesafede olağan frenlerde de uyarı üretebiliyordu.
- Yapılanlar: Yaklaşma kararı TTC ≤ 4 sn'ye bağlandı (en az 0,5 sn pencere, en az %5 büyüme). Üst kenarı görüntünün alt %30'unda kalan
  kutular kaput sayılıp seçilmiyor ve çizilmiyor. Rapor güncellendi: gerçek trafik bölümü ve Şekil 4 (plakalar bulanık), Tablo 6'da gerçek
  Android kare hızı, S7 senaryosu, TTC eşiği, Şekil 1–2 yenilendi.
- Değişen dosyalar: js/fren.js, js/app.js, test/fren_test.js, README.md, Proje_Raporu.docx/.pdf.
- Test durumu: 20/20 birim testi geçti; uçtan uca tarayıcı testi: uyarı TTC 3,8 sn ile verildi, kayıt ve CSV çalıştı, hata yok.

## Aşama 4 — Proje raporu (kamera tabanlı) yeniden yazıldı (21 Aralık 2026)
- İstek: Eski ivmeölçer raporu yerine kamera tabanlı projenin raporunun komple yazılması.
- Yapılanlar: `Proje_Raporu.docx/.pdf` (14 sayfa, 2204-A şablon sırası, Times New Roman 12, 2,5 cm). Özet 230 kelime,
  24 doğrulanmış APA kaynak, 3 şekil (akış şeması, TTC grafiği, uçtan uca test ekranı), 7 tablo. Kod incelemesi,
  17 birim testi ve tarayıcı testi gerçek bulgu; telefon başarımı (Tablo 6) ve saha testi (Tablo 7) kırmızı
  "örnek veridir" uyarılı. Danışman adı kırmızı yer tutucu.
- Değişen dosyalar: Proje_Raporu.docx, Proje_Raporu.pdf (yalnızca bilgisayardaki proje klasöründe; depoda yok).
- Test durumu: PDF'e dönüştürülüp sayfa sayısı ve görünüm kontrol edildi.

## Aşama 3 — Baştan kod incelemesi ve hata düzeltmeleri (21 Aralık 2026)
- İstek: Yazılımın baştan kontrol edilmesi; bulunan hata ve eksiklerin düzeltilmesi.
- Bulunan hatalar ve yapılanlar:
  - **Fren lambası yanlış bölgede aranıyordu** (kutunun alt %40'ı = tampon/plaka/tekerlek). Lamba bandı
    kutu yüksekliğinin %15–%75'i yapıldı (`bantUst`, `bantAlt`). Uygulamada bant kırmızı çerçeveyle çiziliyor.
  - **`birlesmePenceresi` kullanılmıyordu**; yaklaşma ve fren aynı karede olmak zorundaydı. Gerçekte lamba
    önce yanar, mesafe sonra kapanır. Artık 1,5 sn pencere içinde birlikte görülmesi yeterli.
  - **Tek karelik tespit kaybı geçmişi sıfırlıyordu.** 0,5 sn tolerans eklendi.
  - **Hedef değişimi denetlenmiyordu** (araya giren araç sahte yaklaşma). IoU < 0,2 ise ölçüm sıfırlanıyor.
  - Kutu alanı son 3 karenin medyanıyla yumuşatıldı; olaylara TTC (çarpışmaya kalan süre) ve `frenOnce` eklendi.
  - **iPhone'da ses:** her uyarıda yeni AudioContext açılıyordu (iOS dokunuşsuz sesi engeller). Ses bağlamı
    ve konuşma motoru Başlat dokunuşunda bir kez açılıyor.
  - Kayıt kuyruğu: eşzamanlı gönderim kilidi (çift kayıt/kayıp önlendi), hafıza dolunca önce eski
    görüntüler atılıyor, açılışta bekleyen kayıtlar gönderiliyor, kayda olay zamanı ve kimlik (id) eklendi.
  - Service worker POST isteklerini önbelleğe almaya çalışıyordu (hata); yalnızca GET ve bilinen kaynaklar
    ele alınıyor. Önbellek `onfren-v3`.
  - "Ana ekrana ekle" önerisi engellenip kullanılmıyordu; düğme eklendi. Manifest yönü `any`.
  - CSV: Türkçe Excel için ondalık virgül, UTF-8 BOM, zaman/grup/TTC sütunları.
  - Durdur: kamera ve çizim temizleniyor; yeniden Başlat'ta iki döngü çalışması engellendi; kamera izni
    hataları Türkçe açıklanıyor.
  - Apps Script: Sheets'e olayın gerçek zamanı, `ttc_sn` ve `fren_once` sütunları; aynı kayıt tekrar
    gelirse yazılmıyor (CacheService); görüntüler herkese açık paylaşılmıyor. 2 numaralı sürüm olarak
    aynı adrese dağıtıldı.
- Değişen dosyalar: js/fren.js, js/app.js, js/kayit.js, sw.js, index.html, manifest.webmanifest,
  apps-script/Code.gs, test/fren_test.js, README.md, DEVAM_NOTLARI.md.
- Test durumu: `node test/fren_test.js` 17/17 geçti (eski kod yeni gerçekçi senaryolarda başarısızdı:
  lamba önce yanınca 0 uyarı, tek kare kayıpta 0 uyarı, lamba bandında kırmızı oranı 0). Başsız Chrome'da
  sahte kamera videosu ile uçtan uca test: uyarı, kayıt gönderimi, CSV ve durdurma çalıştı, JS hatası yok.
  Gerçek COCO-SSD modeli tarayıcıda yüklendi ve çalıştı (WebGL). Apps Script: GET çalışıyor, yanlış
  anahtar reddediliyor. Gerçek telefon ve gerçek araç testi hâlâ yapılmadı.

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
