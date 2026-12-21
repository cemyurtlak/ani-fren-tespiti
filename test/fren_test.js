const { FrenIzleyici, anaAracSec } = require('../js/fren.js');
let gecen = 0, kalan = 0;
function ok(ad, kosul) { if (kosul) gecen++; else { kalan++; console.log('BAŞARISIZ:', ad); } }

// Senaryo 1: araç yaklaşıyor, 2 sn'de fren lambası yanıyor -> tek uyarı
{
  const iz = new FrenIzleyici();
  let uyarilar = [];
  for (let k = 0; k < 60; k++) {
    const t = k / 15;                       // 15 fps, 4 sn
    const w = 100 + k * 2;                  // kutu büyüyor (yaklaşıyor)
    const kirmizi = t >= 2.0 && t < 2.8 ? 0.25 : 0.01;  // fren lambası 0.8 sn
    const o = iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, kirmizi);
    if (o) uyarilar.push(o);
  }
  ok('yaklaşma+fren tek uyarı üretir', uyarilar.length === 1);
}

// Senaryo 2: araç sabit mesafede, fren lambası yanıyor -> uyarı yok (yaklaşma yok)
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const o = iz.kare(t, { kutu: [300, 200, 150, 120] }, t >= 2 && t < 2.8 ? 0.25 : 0.01);
    if (o) n++;
  }
  ok('sabit mesafede fren lambası tek başına uyarı vermez', n === 0);
}

// Senaryo 3: araç yaklaşıyor ama fren yok -> uyarı yok
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const o = iz.kare(t, { kutu: [300, 200, 100 + k * 2, (100 + k * 2) * 0.8] }, 0.01);
    if (o) n++;
  }
  ok('fren yokken yaklaşma uyarı vermez', n === 0);
}

// Senaryo 4: tek karelik kırmızı parıltı (gürültü) -> uyarı yok
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 60; k++) {
    const t = k / 15;
    const o = iz.kare(t, { kutu: [300, 200, 100 + k * 2, (100 + k * 2) * 0.8] }, k === 30 ? 0.4 : 0.01);
    if (o) n++;
  }
  ok('tek karelik parıltı uyarı vermez', n === 0);
}

// Senaryo 5: aynı fren için iki uyarı üst üste gelmez (bekleme süresi)
{
  const iz = new FrenIzleyici();
  let n = 0;
  for (let k = 0; k < 120; k++) {
    const t = k / 15;
    const w = 100 + k * 1.5;
    const kirmizi = (k % 30) < 6 ? 0.25 : 0.01;  // 0.4 sn'de bir fren
    const o = iz.kare(t, { kutu: [300, 200, w, w * 0.8] }, kirmizi);
    if (o) n++;
  }
  ok('bekleme süresi uyarıları sınırlar', n >= 1 && n <= 3);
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

console.log(`geçen: ${gecen}, kalan: ${kalan}`);
process.exit(kalan ? 1 : 0);
