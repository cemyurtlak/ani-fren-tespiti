# Devam Notları

## Çalışma kuralları
- Her değişiklikten sonra `GELISTIRME_GUNLUGU.md`'ye yeni aşama eklenir (en yeni en üstte);
  özellik/kullanım değişirse `README.md`, yeni karar veya sorun çıkarsa bu dosya güncellenir.
- Kod, değişken adları, arayüz ve yorumlar Türkçe.
- Değişiklikten sonra `node testler.js` çalıştırılır; 20 kontrolün tamamı geçmelidir.
- **Veri uydurulmaz.** Yapay sinyallerle yapılan deneyler, dosya adlarında ve raporda
  açıkça "yapay/benzetim" diye işaretlenir. Gerçek araç verisi toplandığında rapordaki
  kırmızı örnek tablolar gerçek sayılarla değiştirilir.
- Ani fren denemeleri trafikte yapılmaz; kapalı veya sakin bir alanda, ehliyetli sürücüyle.

## Teknik kararlar ve nedenleri
| Karar | Neden |
|---|---|
| Yerçekimi yönü alçak geçiren süzgeçle kestiriliyor | Telefon araçta herhangi bir açıyla durabilir; sabit eksen varsayımı yanlış olur |
| Süzgeç uyarlamalı (fark > 1,0 m/s² iken donuyor) | Sabit süzgeç uzun frenlemeyi yerçekimi sanıp olayı 1,5 s yerine 0,36 s ölçüyordu |
| 5 örneklik hareketli ortalama | Yol titreşimini bastırır; tepe değeri çok az düşürür |
| Sert eşik 3,0 — ani eşik 5,0 m/s² | Alan yazındaki sert fren eşikleriyle uyumlu; Deney 1 ve 3 ile sınandı |
| En az süre 0,30 s | Kasis/çukur sarsıntıları (0,1 s) elenir (Test 5) |
| 1,0 s içindeki olaylar birleştirilir | Tek bir frenin iki olay sayılmasını engeller |
| Hız uydu konumundan (GPS) | Ek donanım gerekmesin; yoksa uygulama yine çalışır |
| Yayın GitHub Pages (https) | İvmeölçer yalnızca https/localhost'ta çalışır; yerel ağ adresi sürüşte işe yaramaz |
| Servis çalışanı, ağ öncelikli | Her açılışta yeni sürüm gelsin, ağ yoksa önbellek açılsın |
| Screen Wake Lock + IndexedDB | Ekran kapanınca ivmeölçer durur; sayfa kapansa da ölçüm kaybolmasın |
| Algoritma ayrı dosyada, saf fonksiyonlar | Node.js'te test edilebilsin; arayüzden bağımsız olsun |

## Kod haritası
- `js/algoritma.js`
  - `alcakGeciren`, `hareketliOrtalama` — süzgeçler
  - `yatayIvme(ornekler, alfa, dondurmaEsigi, donmusAlfa)` — yerçekimini ayırır (uyarlamalı)
  - `olaylariBul(ornekler, ayar, hizlar)` — olay listesi
  - `basarim(bulunan, gercek, tolerans)` — kesinlik, duyarlılık, F1
  - `VARSAYILAN` — eşikler ve süreler
- `js/uygulama.js` — `ivmeGeldi`, `konumGeldi`, `ciz`, `listeYenile`, `indir`, benzetim kipi
- `testler.js` — `sinyalUret` ile yapay sinyal; 10 başlık altında 20 kontrol
- `deneyler.js` — Deney 1 (şiddet), 2 (gürültü), 3 (eşik), 4 (süzgeç), 5 (eğim)

## Bilinen sorunlar ve eksikler
1. **Gerçek yol denemesi yapılmadı.** Projenin en önemli eksiği budur. Uygulama artık yayınlanabilir hâle geldi; deneme
   telefonda, yayın bağlantısından yapılmalı.
2. Yapay gürültü beyaz gürültüdür; gerçek yol titreşimi düşük frekanslı bileşen içerir ve
   yanlış alarm üretebilir. Deney 2'nin sonucu bu nedenle iyimser olabilir.
3. Örnekleme hızı tarayıcıya ve cihaza göre değişir (genellikle 50–60 Hz). Uygulama ölçüm
   sonunda gerçek örnekleme hızını yazar; rapora bu değer yazılmalıdır.
4. Yanal ivme (keskin viraj) ile boyuna ivme (fren) birbirinden ayrılmıyor; ikisi de yatay
   ivme büyüklüğüne giriyor. Ayrıştırma için hareket yönünün kestirilmesi gerekir.
5. Konum verisi tünelde kesilir; hız düşüşü o olaylarda boş kalır.

## Sonraki adımlar
1. **Gerçek sürüş verisi toplama.** Ehliyetli bir sürücüyle, kapalı/sakin bir alanda planlı
   denemeler: hafif fren, orta fren, sert fren, kasis, keskin viraj — her biri en az 10 tekrar.
   Her denemede gözlemci olayın saatini not eder (gerçek etiket).
2. Toplanan kayıtları benzetim kipinde çözümleyip `basarim()` ile kesinlik ve duyarlılık hesaplama.
3. Eşik taramasını gerçek veriyle tekrarlayıp en iyi eşiği belirleme.
4. Viraj / fren ayrımı için hareket yönü kestirimi eklemek.
5. Raporun kırmızı bölümlerini gerçek sayılarla değiştirmek.
