const { FrenIzleyici, anaAracSec, onPuani, kaputMu, kirmiziOrani, iou, ttcHesapla } = require('../js/fren.js');
let gecen = 0, kalan = 0;
function ok(ad, kosul) { if (kosul) gecen++; else { kalan++; console.log('BAŞARISIZ:', ad); } }

// Senaryo 1: araç yaklaşıyor, 2 sn'de fren lambası yanıyor -> tek uyarı
{
  const iz = new FrenIzleyici();
  const uyarilar = [];
  for (let k = 0; k < 60; k++) {
    const t = k / 15;                       // 15 fps, 4 sn
    const w = 100 + k * 6;                  // kutu hızla büyüyor (ani fren, TTC < 4 sn)
    const kirmizi = t >= 2.0 && t < 2.8 ? 0.25 : 0.01;  // fren lambası 0.8 sn
    const o = iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, kirmizi);
    if (o) uyarilar.push(o);
  }
  ok('yaklaşma+fren tek uyarı üretir', uyarilar.length === 1);
  ok('olay TTC içerir', uyarilar[0] && uyarilar[0].ttc > 0);
}

// Senaryo 2: araç sabit mesafede, fren lambası yanıyor -> uyarı yok (yaklaşma yok)
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    if (iz.kare(t, { kutu: [300, 200, 150, 120] }, t >= 2 && t < 2.8 ? 0.25 : 0.01)) n++;
  }
  ok('sabit mesafede fren lambası tek başına uyarı vermez', n === 0);
}

// Senaryo 3: araç yaklaşıyor ama fren yok -> uyarı yok
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    if (iz.kare(t, { kutu: [300, 200, 100 + k * 6, (100 + k * 6) * 0.8] }, 0.01)) n++;
  }
  ok('fren yokken yaklaşma uyarı vermez', n === 0);
}

// Senaryo 4: tek karelik kırmızı parıltı (gürültü) -> uyarı yok
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    if (iz.kare(t, { kutu: [300, 200, 100 + k * 6, (100 + k * 6) * 0.8] }, k === 30 ? 0.4 : 0.01)) n++;
  }
  ok('tek karelik parıltı uyarı vermez', n === 0);
}

// Senaryo 5: aynı fren için iki uyarı üst üste gelmez (bekleme süresi)
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 120; k++) {
    const t = k / 15;
    const w = 100 + k * 5;
    const kirmizi = (k % 30) < 6 ? 0.25 : 0.01;
    if (iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, kirmizi)) n++;
  }
  ok('bekleme süresi uyarıları sınırlar', n >= 1 && n <= 3);
}

// Senaryo 6: gerçekçi sıra — fren lambası ÖNCE yanar, mesafe SONRA kapanır -> uyarı
{
  const iz = new FrenIzleyici();
  const uyarilar = [];
  for (let k = 0; k < 75; k++) {
    const t = k / 15;
    // 0–1.5 sn sabit mesafe, 1.5 sn'den sonra kutu büyümeye başlar
    const w = t < 1.5 ? 120 : 120 + (t - 1.5) * 80;
    const kirmizi = t >= 1.0 && t < 1.5 ? 0.25 : 0.01;   // lamba 1.0–1.5 sn arası "yeni yandı"
    const o = iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, kirmizi);
    if (o) uyarilar.push(o);
  }
  ok('fren lambası yaklaşmadan önce yanınca uyarı verilir', uyarilar.length === 1);
  ok('olay fren lambasının önce görüldüğünü kaydeder', uyarilar[0] && uyarilar[0].frenOnce === true);
}

// Senaryo 7: tek karelik tespit kaybı ölçümü sıfırlamaz
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const w = 100 + k * 6;
    const kirmizi = t >= 2.0 && t < 2.8 ? 0.25 : 0.01;
    const arac = k === 31 ? null : { kutu: [300, 200, w, w * 0.8] };   // fren anında bir kare kayıp
    if (iz.kare(t, arac, kirmizi)) n++;
  }
  ok('tek karelik kayıp uyarıyı engellemez', n === 1);
}

// Senaryo 7b: şehir trafiği — fren lambası yanıyor ama mesafe yavaş kapanıyor (TTC > 4 sn) -> uyarı yok
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const w = 100 + k * 2;                  // 1 sn'de alan ~%50 artıyor, TTC ≈ 5–8 sn
    if (iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, t >= 2.0 && t < 3.5 ? 0.25 : 0.01)) n++;
  }
  ok('yavaş yaklaşan frende (normal fren) uyarı yok', n === 0);
}

// Senaryo 8: uzun kayıp geçmişi sıfırlar
{
  const iz = new FrenIzleyici();
  for (let k = 0; k < 15; k++) iz.kare(k / 15, { kutu: [300, 200, 120, 96] }, 0.01);
  iz.kare(2.0, null, 0);   // 1 sn kayıp
  ok('uzun kayıp geçmişi sıfırlar', iz.gecmis.length === 0);
}

// Senaryo 9: araya başka araç girerse (kutu başka yerde ve büyük) sahte yaklaşma sayılmaz
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const arac = k < 30 ? { kutu: [500, 250, 100, 80] } : { kutu: [150, 150, 400, 320] };
    const kirmizi = k >= 30 ? 0.25 : 0.01;    // yeni aracın lambaları zaten yanık
    if (iz.kare(t, arac, kirmizi)) n++;
  }
  ok('hedef değişimi sahte uyarı üretmez', n === 0);
}

// Ana araç seçimi: yan şeritteki büyük araç yerine merkezdeki seçilir
{
  const t = anaAracSec([
    { sinif: 'car', skor: 0.9, kutu: [20, 300, 400, 300] },   // sol kenar, büyük
    { sinif: 'car', skor: 0.8, kutu: [600, 300, 120, 90] },   // merkez
    { sinif: 'person', skor: 0.99, kutu: [600, 300, 500, 500] },
  ], 1280, 720);
  ok('ana şerit aracı seçilir', t && t.kutu[0] === 600);
}

// Kendi kaputumuz (görüntünün en altındaki geniş kutu) araç sayılmaz
{
  const t = anaAracSec([
    { sinif: 'car', skor: 0.8, kutu: [20, 600, 1240, 115] },   // kaput: alt şerit, çok geniş
    { sinif: 'car', skor: 0.8, kutu: [500, 250, 260, 220] },   // öndeki araç
  ], 1280, 720);
  ok('kaput seçilmez', t && t.kutu[1] === 250);
  ok('kaputMu kontrolü', kaputMu([20, 600, 1240, 115], 720) && !kaputMu([500, 250, 260, 220], 720));
}

// Lamba bandı: kutunun üst-ortasındaki kırmızı sayılır, en alttaki (tampon/plaka) sayılmaz
{
  const G = 100, Y = 100;
  function resim(satirlar) {
    const d = new Uint8ClampedArray(G * Y * 4);
    for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) {
      const p = (j * G + i) * 4;
      const kirmizi = satirlar(j);
      d[p] = kirmizi ? 230 : 60; d[p + 1] = kirmizi ? 30 : 60; d[p + 2] = kirmizi ? 30 : 60; d[p + 3] = 255;
    }
    return d;
  }
  const lamba = resim(j => j >= 35 && j < 45);   // kutu yüksekliğinin %35–45'i
  const ucuncu = resim(j => j >= 7 && j < 11);   // üçüncü (yüksek) stop lambası
  const tampon = resim(j => j >= 88);            // en alt %12
  ok('lamba bandındaki kırmızı ölçülür', kirmiziOrani(lamba, G, [0, 0, 100, 100], Y) > 0.1);
  ok('üçüncü stop lambası ölçülür', kirmiziOrani(ucuncu, G, [0, 0, 100, 100], Y) > 0.03);
  ok('tampon bölgesindeki kırmızı ölçülmez', kirmiziOrani(tampon, G, [0, 0, 100, 100], Y) === 0);
}

// Gerçekçi lamba büyüklüğü: yanan stoplar bandın ~%1'i (gerçek trafik görüntüsünden ölçüldü) -> fren algılanır
{
  const iz = new FrenIzleyici();
  const uyarilar = [];
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const w = 100 + k * 6;
    const kirmizi = t >= 2.0 && t < 2.8 ? 0.010 : 0.0005;
    const o = iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, kirmizi);
    if (o) uyarilar.push(o);
  }
  ok('küçük (%1) stop lambası artışı algılanır', uyarilar.length === 1);
}

// Kırmızı gövdeli araç: taban yüksek (0,30), küçük dalgalanma fren sayılmaz
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const w = 100 + k * 6;
    if (iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, 0.30 + (k % 3) * 0.01)) n++;
  }
  ok('kırmızı gövdeli araçta dalgalanma uyarı vermez', n === 0);
}

// Renk kuralı: kırmızı stop ve beyaza kaçmış lamba merkezi sayılır; turuncu sinyal ve sarı sayılmaz
{
  const G = 10, Y = 10;
  function tekRenk(rr, gg, bb) {
    const d = new Uint8ClampedArray(G * Y * 4);
    for (let p = 0; p < G * Y; p++) { d[p * 4] = rr; d[p * 4 + 1] = gg; d[p * 4 + 2] = bb; d[p * 4 + 3] = 255; }
    return kirmiziOrani(d, G, [0, 0, 10, 10], Y);
  }
  ok('gerçek stop pikseli (234,85,87) sayılır', tekRenk(234, 85, 87) > 0.5);
  ok('doygun kırmızı (185,22,39) sayılır', tekRenk(185, 22, 39) > 0.5);
  ok('turuncu sinyal (255,160,20) sayılmaz', tekRenk(255, 160, 20) === 0);
  ok('sarı (255,204,0) sayılmaz', tekRenk(255, 204, 0) === 0);
  ok('sönük arka lamba (120,40,45) sayılmaz', tekRenk(120, 40, 45) === 0);
}

// Gerçek trafik kaydından (23 Aralık): öndeki araç ani fren yaparken model onu her 3-4 karede bir kaçırıyor
// ve uzaktaki küçük araç seçiliyordu. Hedef korunmalı ve tek uyarı verilmeli.
{
  const iz = new FrenIzleyici();
  const uyarilar = [];
  for (let k = 0; k < 75; k++) {
    const t = k / 12;
    const w = 180 + k * 6;                                      // öndeki araç hızla yaklaşıyor
    const yakin = { sinif: 'car', skor: 0.9, kutu: [640 - w / 2, 320 - w * 0.4, w, w * 0.8] };
    const uzak = { sinif: 'car', skor: 0.8, kutu: [520, 260, 70, 56] };
    const kayip = k % 4 === 1;                                  // model öndeki aracı bu karede göremedi
    const tes = kayip ? [uzak] : [yakin, uzak];
    const sec = iz.sec(tes, 1280, 720, t);
    const kirmizi = sec === yakin ? (t >= 2.0 ? 0.055 : 0.03) : 0.0; // lamba 2. saniyede yanıyor
    const o = iz.kare(t, sec, kirmizi);
    if (o) uyarilar.push(o);
  }
  ok('öndeki araç arada kaybolsa da hedef korunur ve ani fren yakalanır', uyarilar.length === 1);
}

// Hedef gerçekten kaybolursa (tolerans aşıldı) yeni araca geçilir
{
  const iz = new FrenIzleyici();
  const a = { sinif: 'car', skor: 0.9, kutu: [600, 300, 100, 80] };
  const b = { sinif: 'car', skor: 0.9, kutu: [600, 200, 80, 64] };   // aynı şeritte, başka araç (örtüşmüyor)
  for (let k = 0; k < 10; k++) iz.kare(k / 12, iz.sec([a], 1280, 720, k / 12), 0);
  ok('kısa kayıpta başka araca geçilmez', iz.sec([b], 1280, 720, 0.9) === null);
  ok('uzun kayıptan sonra yeni araca geçilir', iz.sec([b], 1280, 720, 2.0) === b);
}

// 24 Aralık saha kaydı: takip yandaki küçük taksiye kilitlenmişti, tam öndeki minibüs görülünce ona geçilmeli
{
  const iz = new FrenIzleyici();
  const taksi = { sinif: 'car', skor: 0.9, kutu: [160, 300, 50, 40] };       // sol tarafta, uzakta
  const minibus = { sinif: 'truck', skor: 0.8, kutu: [560, 220, 180, 170] };   // tam ortada, yakında
  for (let k = 0; k < 6; k++) iz.kare(k / 12, iz.sec([taksi], 1280, 720, k / 12), 0);   // minibüs görülmüyor
  ok('öndeki araç görününce yandaki küçük araçtan ona geçilir', iz.sec([taksi, minibus], 1280, 720, 0.5) === minibus);
}

// Kadraja yandan giren kırmızı gövdeli araç (24 Aralık kırmızı pikap) fren sayılmaz
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 30; k++) {
    const t = k / 12;
    const w = 200 + k * 12;                         // görünen kısmı büyüyor
    const cx = 330 + k * 12;                        // soldan ortaya doğru kayıyor (şerit değiştiriyor)
    const kirmizi = Math.min(0.4, 0.05 + k * 0.02); // gövde göründükçe kırmızı artıyor
    const sec = iz.sec([{ sinif: 'truck', skor: 0.9, kutu: [cx - w / 2, 250, w, w * 0.6] }], 1280, 720, t);
    if (iz.kare(t, sec, sec ? kirmizi : 0)) n++;
  }
  ok('kadraja giren kırmızı gövde uyarı vermez', n === 0);
}

// Uzaktaki küçük araç (genişlik < %8) yaklaşma sayılmaz
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 12; const w = 30 + k * 1.2;       // 1280'lik görüntüde 30–100 px
    const sec = iz.sec([{ sinif: 'car', skor: 0.9, kutu: [640 - w / 2, 300, w, w * 0.8] }], 1280, 720, t);
    if (iz.kare(t, sec, t >= 2 && t < 3 ? 0.03 : 0.0)) n++;
  }
  ok('uzaktaki küçük araçta uyarı yok', n === 0);
}

// Telefon yana dönük: kendi şeridimiz görüntünün sağında (%68). Yakın araçtan şerit ortası öğrenilir,
// sonra sol taraftaki (görüntü ortasına yakın) yan şerit aracı yerine kendi şeridimizdeki araç seçilir.
{
  const iz = new FrenIzleyici();
  const yakin = { sinif: 'car', skor: 0.9, kutu: [870 - 150, 300, 300, 240] };   // merkez %68, genişlik %23
  for (let k = 0; k < 150; k++) iz.kare(k / 12, iz.sec([yakin], 1280, 720, k / 12), 0);
  ok('şerit ortası otomatik olarak yalnızca sınırlı kayar (en fazla 0,1)', iz.merkez <= 0.6 + 1e-9);
  // Kısır döngü (24 Aralık akşam kaydı): yan şeritteki araçlar şerit ortasını kendine çekmemeli
  const iz3 = new FrenIzleyici();
  for (let k = 0; k < 600; k++) {
    const w = 160, yan = { sinif: 'car', skor: 0.9, kutu: [500 + 0.95 * w - w / 2 + 160, 300, w, 120] };
    iz3.kare(k / 12, iz3.sec([yan], 1280, 720, k / 12), 0);
  }
  ok('yan şerit aracı şerit ortasını kaydırmaz', Math.abs(iz3.merkez - 0.5) < 0.02);
  const iz2 = new FrenIzleyici(); iz2.seritAyarla(0.68);
  const kendi = { sinif: 'car', skor: 0.9, kutu: [870 - 60, 280, 120, 96] };       // bizim şerit, uzakta
  const yan = { sinif: 'car', skor: 0.9, kutu: [560 - 70, 280, 140, 112] };        // görüntü ortasında ama yan şerit
  ok('elle ayarlanan şerit ortasına göre kendi şeridimizdeki araç seçilir', iz2.sec([yan, kendi], 1280, 720, 0) === kendi);
}

// 24 Aralık akşam kaydı (dikey telefon, 720 genişlik): şeridimiz boş, sağ şeritte fren yapan araç yaklaşıyor -> aday değil
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 40; k++) {
    const t = k / 12, w = 100 + k * 3.5;
    const sag = { sinif: 'car', skor: 0.9, kutu: [550 - w / 2, 640, w, w * 0.72] };   // merkez x=550, uzaklık ≈ 1,5–2 araç genişliği
    const sec = iz.sec([sag], 720, 1280, t);
    if (iz.kare(t, sec, sec ? (t > 1 ? 0.012 : 0.008) : 0)) n++;
  }
  ok('dikey telefonda yan şeritteki fren yapan araç uyarı vermez', n === 0);
}

ok('ortadaki araç puanı yandakinden yüksek', onPuani([560, 200, 160, 120], 1280) > onPuani([100, 200, 300, 200], 1280));

// Yardımcılar
ok('IoU aynı kutu = 1', Math.abs(iou([0, 0, 10, 10], [0, 0, 10, 10]) - 1) < 1e-9);
ok('IoU ayrık kutu = 0', iou([0, 0, 10, 10], [20, 20, 5, 5]) === 0);
ok('TTC: 1 sn\'de %21 alan artışı ≈ 11 sn', Math.abs(ttcHesapla(1.21, 1) - 11) < 0.01);

console.log(`geçen: ${gecen}, kalan: ${kalan}`);
process.exit(kalan ? 1 : 0);
