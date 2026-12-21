# Geliştirme Günlüğü

En yeni aşama en üstte.

---

## Aşama 5 — Telefonda kurulabilir uygulama, ekran kilidi ve otomatik kayıt

- **Tarih:** 21 Aralık 2026
- **İstek:** Uygulama GitHub Pages'te yayınlansın; öğrenciye yalnızca link gönderilsin. Link açılınca telefona "uygulama
  olarak yükle" seçeneği çıksın. Ölçüm kapatılana kadar kaydetsin. Uygulama güncellendikçe öğrencinin telefonundaki
  sürüm de güncellensin.
- **Neden:** Ivmeölçer yalnızca https ya da localhost üzerinde çalışıyor; yerel ağdaki `BASLAT.bat` sürüşte kullanılamıyor.
  Ayrıca ekran kapanınca tarayıcılar ivmeölçeri durduruyor, bu da uzun bir ölçümü bölerdi.
- **Yapılanlar:**
  - `manifest.webmanifest` eklendi (ad, simgeler, `display: standalone`). Android'de kurulum isteği, iPhone'da
    "Ana Ekrana Ekle" yönergesi gösteriliyor.
  - `sw.js` servis çalışanı eklendi. Her açılışta önce ağdan yeni sürüm denenir; ağ yoksa önbellekteki sürüm açılır.
    Sürüm numarası (`ani-fren-v3`) değişince eski önbellek silinir.
  - `js/uygulama.js`: ölçüm sürerken Screen Wake Lock ile ekran açık tutuluyor; sekme geri gelince kilit yeniden alınıyor.
  - Otomatik kayıt: ham veri 10 saniyede bir IndexedDB'ye yazılıyor. Sayfa kapansa ya da telefon yeniden başlasa da
    son ölçüm kaybolmuyor; açılışta "yarım kalan ölçüm bulundu" uyarısı çıkıyor ve "Ham kaydı indir" ile alınabiliyor.
  - Simgeler (`ikon-192.png`, `ikon-512.png`) oluşturuldu.
- **Değişen dosyalar:** index.html, js/uygulama.js, sw.js (yeni), manifest.webmanifest (yeni), ikon-192.png (yeni),
  ikon-512.png (yeni), README.md, DEVAM_NOTLARI.md, GELISTIRME_GUNLUGU.md
- **Test durumu:** Yerel sunucuda (http://localhost) sayfa hatasız açıldı, servis çalışanı kaydoldu, manifest 200 döndü.
  Gerçek ivmeölçer ve kurulum yalnızca telefonda denenebilir; bu adım henüz yapılmadı.

---

## Aşama 4 — Durum satırı hatası düzeltildi, alt yazılı kullanım videosu çekildi

- **Tarih:** 20 Aralık 2026
- **İstek:** Kullanım videoları alt yazılı olsun (yapay zekâ sesi yok); projelerin eksik ve mantıksız yerleri bulunup düzeltilsin.
- **Yapılanlar:**
  - Hata: eşik değiştirilince olay listesi güncelleniyor ama grafiğin altındaki durum satırı eski olay sayısını göstermeye devam ediyordu (liste '1 olay', satır '3 olay bulundu'). `js/uygulama.js` içinde `durumYaz()` eklendi; ayar değişince satır da güncelleniyor.
  - `tanitim_videosu.mp4` yeniden çekildi: 49 saniye, sessiz, Türkçe alt yazılı (dosya yükleme, olay listesi, eşik değişikliği, dışa aktarma). 0,33 MB.
- **Değişen dosyalar:** `js/uygulama.js`, `tanitim_videosu.mp4`, `GELISTIRME_GUNLUGU.md`
- **Test durumu:** `node testler.js`: 20 geçti, 0 kaldı. Videoda eşik 4,5 iken durum satırı ve liste aynı sayıyı (1) gösteriyor.

---

## Aşama 3 — Ölçüt deneyi gerçekten ölçüldü, tablolar yeniden numaralandı

- **Tarih:** 20 Aralık 2026
- **İstek:** Raporlar kabul alacak düzeyde olsun; eksik, açık ve mantıksız yerler bulunup düzeltilsin.
- **Yapılanlar:**
  - Rapordaki 'olay ölçütlerinin etkisi' tablosu ölçüme dayanmıyordu ('artış görüldü' gibi sayısız ifadeler). `deneyler/olcut_deneyi.js` yazıldı ve çalıştırıldı; tablo ölçülen sayılarla değiştirildi (30 yapay kayıt, 3 fren + 6 kasis sıçraması).
  - Bulgu: en az süre ölçütü kapalıyken kayıt başına 6,03 fazladan olay; iki ölçüt etkinken fazladan olay yok, ancak gürültü 0,8 m/s² iken 3 frenin ortalama 2,67'si bulunuyor (eşiğe yakın fren kaçabiliyor).
  - Örnek sürüş kaydında ölçütler kapatılınca da 3 olay bulunduğu rapora dürüstçe yazıldı.
  - Tablo numaraları sıraya kondu (1–7); her tablo metinde anıldı; 'aşağıdaki tablo' ifadesi kaldırıldı.
- **Değişen dosyalar:** `Proje_Raporu.docx`, `deneyler/olcut_deneyi.js`, `deneyler/olcut_deneyi_cikti.txt`, `README.md`, `GELISTIRME_GUNLUGU.md`
- **Test durumu:** Rapor yeniden derlendi; toplu denetim betiği (sayfa, özet, kaynak–atıf eşleşmesi, tablo sırası ve tablo atıfları) temiz. Deney tohumlu; her çalıştırmada aynı çıktı.

---

## Aşama 2 — Rapor 13 sayfaya genişletildi, benzetim kipi doğrulandı

- **Tarih:** 20 Aralık 2026
- **İstek:** Raporlar en az 13 sayfa, en az 20 APA kaynak, özet en az 220 kelime; kaynaklar tek tek doğrulansın; her şey hatasız olsun.
- **Yapılanlar:**
  - Rapor 13 sayfaya çıkarıldı; 24 APA kaynak Crossref üzerinden doğrulandı.
  - Tarayıcıdaki benzetim kipi (Playwright/Chromium) ile komut satırı aynı 3000 örneklik kayıtta karşılaştırıldı: ikisi de aynı 3 olayı buldu (10,06 / 30,08 / 50,04 s; tepe 4,74 / 3,85 / 6,68 m/s²), tarayıcı günlüğünde hata yok (rapor Tablo 8).
  - Telefon gürültü ölçümü henüz yapılmadı; raporda kırmızı 'yapılacak' olarak işaretli.
  - Yapay zekâ beyanı bölümü kaldırıldı.
- **Değişen dosyalar:** Proje_Raporu.docx, GELISTIRME_GUNLUGU.md
- **Test durumu:** 20/20 otomatik kontrol geçiyor; benzetim kipi = komut satırı. Gerçek yol denemesi bekliyor.

## Aşama 1 — Uygulamanın ve algoritmanın kurulması
**Tarih:** 20.12.2026

**İstek:** "Aniden duran ve yavaşlayan araçları cep telefonu uygulaması ile tespit eden yazılım"
(Google tablosundaki 46. sıra: 9B Birsen Eylül Gülmez, 9B Elvin Yeşildağ). Proje klasörü yoktu,
sıfırdan kuruldu.

**Yapılanlar:**
- `js/algoritma.js`: yerçekiminin ayrılması, uyarlamalı süzgeç, düzleme, eşik tabanlı olay bulma,
  olay birleştirme, hız düşüşü hesabı ve başarım ölçütleri (kesinlik, duyarlılık, F1).
- `js/uygulama.js` ve `index.html`: canlı ivme göstergesi, eşik çizgili grafik, olay tablosu,
  CSV dışa aktarma, ayar kutuları, sesli uyarı ve benzetim kipi.
- `testler.js`: 20 otomatik kontrol.
- `deneyler.js`: beş benzetim deneyi, çıktılar `sonuclar/` klasörüne CSV olarak yazılıyor.
- Güvenlik uyarısı arayüze eklendi (ani fren denemeleri trafikte yapılmamalı).

**Önemli bulgu:** İlk sürümde sabit katsayılı alçak geçiren süzgeç kullanılıyordu. Bu süzgeç,
bir saniyeden uzun süren frenlemeyi yavaş yavaş "yerçekimi" sanıp olayı kısaltıyordu: 1,5 saniyelik
bir fren 0,36 saniye olarak ölçülüyor ve testlerin yarısı kalıyordu. Çözüm, ölçülen ivme kestirilen
yerçekiminden 1,0 m/s²'den fazla ayrıldığında süzgeci neredeyse dondurmak oldu. Bu değişiklikten
sonra 20 testin tamamı geçti ve aynı fren 1,44 saniye olarak ölçüldü.

**Değişen dosyalar:** index.html, js/algoritma.js, js/uygulama.js, testler.js, deneyler.js,
veri/ornek_surus_YAPAY.csv, sonuclar/*.csv, BASLAT.bat, README.md, DEVAM_NOTLARI.md, bu dosya.

**Test durumu:** `node testler.js` → 20/20 geçti. Tarayıcıda benzetim kipi denendi: 3000 örneklik
örnek kayıtta üç olay (iki sert yavaşlama, bir ani duruş) doğru zamanlarda bulundu; eşik 4,5 m/s²
yapıldığında olay sayısı 1'e düştü. Sayfa hatası yok. Tanıtım videosu kaydedildi.
