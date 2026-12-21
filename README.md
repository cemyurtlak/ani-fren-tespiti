# Ani Fren ve Sert Yavaşlama Tespit Uygulaması

TÜBİTAK 2204-A Lise Öğrencileri Araştırma Projeleri (2026-2027) — **Ana alan: Yazılım**
Tematik alan: **Akıllı Ulaşım Sistemleri**
Öğrenciler: 9B Birsen Eylül Gülmez, 9B Elvin Yeşildağ · Danışman: Cem Yurtlak
Okul: Özel Muratpaşa Yükseliş Koleji

## Projenin amacı

Araçlara ek bir donanım takmadan, yalnızca cep telefonunun ivmeölçeriyle sert yavaşlama ve
ani duruş olaylarını tespit eden; olayın zamanını, süresini, en yüksek yavaşlama değerini ve
(konum izni verilirse) hız düşüşünü kaydeden bir uygulama geliştirmek.

## Kurulum

**Telefona kurulum:** Öğrenci uygulamanın bağlantısını açar. Android'de Chrome "Uygulamayı yükle" önerir; iPhone'da
Safari'de paylaş düğmesi → **Ana Ekrana Ekle**. Kurulduktan sonra ana ekrandan açılır ve internet olmadan çalışır.
Her açılışta güncel sürüm kontrol edilir; yeni sürüm yayınlandığında bir sonraki açılışta otomatik gelir.

**Bilgisayarda deneme:** `BASLAT.bat` ile yerel sunucuyu açıp `http://localhost:8778/` adresini kullanın. Bilgisayarda
ivmeölçer yoktur; benzetim kipi kullanılır.

> İvmeölçer tarayıcılarda yalnızca **https** veya **localhost** üzerinde çalışır. Yerel ağdaki IP adresi (`http://192.168...`)
> ivmeölçeri açmaz; bu yüzden sürüşte uygulama yayındaki https bağlantısından kullanılmalıdır.

**Ölçüm sırasında:** Ekran açık kalmalıdır; uygulama ekran kilidini bunun için tutar. Ölçüm sürerken telefona dokunulmaz.
Ölçüm kapatılana kadar veri otomatik kaydedilir.

## Kullanım

1. Telefonu araç içinde bir tutucuya sabitleyin.
2. Araç hareket etmeden önce **Ölçümü başlat** düğmesine basın (iPhone'da ivmeölçer izni istenir).
3. Sürüş bitince **Durdur**. Olaylar tabloda listelenir.
4. **Ham kaydı indir** ham ivme verisini, **Olayları indir** bulunan olayları CSV olarak verir.

### Benzetim kipi
Alt taraftaki dosya seçme kutusundan bir kayıt dosyası (`t;x;y;z` ve isteğe bağlı `hiz_m_s`
sütunlu CSV) seçilir. Örnek dosya: `veri/ornek_surus_YAPAY.csv` — bu dosya **yapay olarak
üretilmiştir, gerçek sürüş kaydı değildir**; yalnızca uygulamanın denenmesi içindir.

## Algoritma

1. **Yerçekiminin ayrılması.** Telefon araçta herhangi bir açıyla durabilir. Yerçekimi yönü
   alçak geçiren süzgeçle kestirilir; ivme vektörünün bu yöne dik bileşeni yatay (ileri-geri
   ve yanal) ivmedir.
2. **Uyarlamalı süzgeç.** Sabit katsayılı bir süzgeç, bir saniyeden uzun süren frenlemeyi yavaş
   yavaş "yerçekimi" sanar ve olayı kısaltır. Bu nedenle ölçülen ivme kestirilen yerçekiminden
   1,0 m/s²'den fazla ayrıldığında kestirim neredeyse dondurulur. Deney 4 bu kararın etkisini ölçer.
3. **Düzleme.** Beş örneklik hareketli ortalama ile titreşim gürültüsü azaltılır.
4. **Olay bulma.** Yatay ivme sert eşiğin (3,0 m/s²) üzerinde en az 0,30 saniye kalırsa olay
   sayılır. Tepe değeri ani eşiği (5,0 m/s²) geçerse olay "ani duruş", geçmezse "sert yavaşlama"
   olarak sınıflanır. Bir saniyeden yakın olaylar birleştirilir.
5. **Hız düşüşü.** Konum izni verilmişse olayın başındaki ve sonundaki hız farkı hesaplanır.

## Dosya yapısı

```
9B BirsenEylul Elvin AniFrenTespiti/
├─ index.html              arayüz
├─ js/algoritma.js         tespit algoritması (tarayıcıda ve Node.js'te çalışır)
├─ js/uygulama.js          arayüz, ölçüm, grafik, CSV dışa aktarma, benzetim kipi
├─ testler.js              20 otomatik kontrol (node testler.js)
├─ deneyler.js             benzetim deneyleri (node deneyler.js)
├─ deneyler/olcut_deneyi.js   en az süre ve birleştirme ölçütlerinin etkisi (cd deneyler && node olcut_deneyi.js)
├─ veri/ornek_surus_YAPAY.csv   örnek kayıt (YAPAY veri)
├─ sonuclar/               deney çıktıları (CSV)
├─ tanitim_videosu.mp4     uygulamanın çalışma videosu
├─ Proje_Raporu.docx       TÜBİTAK proje raporu (ÖRNEK veriler kırmızı)
└─ README.md · GELISTIRME_GUNLUGU.md · DEVAM_NOTLARI.md
```

## Ölçülmüş sonuçlar (benzetim; gerçek araç denemesi henüz yapılmadı)

- Fren şiddeti 3,5 m/s² ve üzerindeki olayların tamamı bulundu (her şiddette 30 deneme).
- 3,0 m/s² ve altındaki olaylar bulunmadı (düzleme tepe değeri biraz düşürüyor).
- Fren olmayan 60 saniyelik sürüşlerde, gürültü standart sapması 2,0 m/s²'ye kadar
  yükseltildiğinde bile yanlış alarm üretilmedi (her düzeyde 20 deneme).
- Telefonun beş farklı eğim açısında bulma oranı %100 oldu.
- Uyarlamalı süzgeç, 1,5 saniyelik bir freni 1,44 saniye olarak ölçtü; sabit katsayılı
  süzgeç aynı freni 0,44 saniye olarak ölçtü.

## Sınırlılıklar

- Gerçek araçta yol denemesi henüz yapılmamıştır; yukarıdaki sonuçlar yapay sinyallerle alınmıştır.
- Yapay gürültü beyaz gürültüdür; gerçek yol titreşimi (bozuk zemin, kasis) farklı davranabilir.
- Hız bilgisi uydu konumundan gelir; tünelde ve yoğun yapılaşmada hız düşüşü hesaplanamayabilir.
- Uygulama frenin nedenini (trafik, yaya, kaza) ayırt etmez; yalnızca olayı tespit eder.
