/*
 * Öndeki araç fren tespiti — saf mantık (tarayıcıda ve Node.js'te çalışır).
 *
 * Girdi: her kare için
 *   - zaman (sn), seçilen araç ({sinif, skor, kutu:[x, y, w, h]} ya da null)
 *   - kirmizi: kutunun lamba bandındaki parlak kırmızı piksel oranı (0–1)
 * Çıktı: uyarı olayı (fren lambası + TTC eşiğinin altına inen yaklaşma, birleşme penceresi içinde birlikte).
 */

const ARAC_SINIFLARI = ['car', 'truck', 'bus', 'motorcycle'];

const VARSAYILAN = {
  skorEsigi: 0.5,          // model güven eşiği
  ttcEsigi: 4.0,           // çarpışmaya kalan süre (TTC) bunun altına inerse tehlikeli yaklaşma (sn)
  minOran: 1.05,           // gürültüye karşı: alan en az %5 büyümüş olmalı
  yaklasmaPenceresi: 1.0,  // sn
  minPencere: 0.5,         // TTC hesabı için en az bu kadar süre geçmiş olmalı (sn)
  minGecmis: 3,            // yaklaşma kararı için en az kare
  // Fren lambası: gerçek trafikte lambalar kutunun ~%1'i kadardır; eşikler buna göre (Aşama 6)
  kirmiziMinArtis: 0.004,  // lamba pikseli oranı tabana göre en az bu kadar artmalı (mutlak)
  kirmiziOranArtis: 0.3,   // ... ve tabanın en az %30'u kadar artmalı (göreli; kırmızı gövde/arka lamba için)
  kirmiziTaban: 1.5,       // taban için geriye dönük süre (sn)
  frenKareSayisi: 2,       // fren sinyalinin ardışık kaç karede görülmesi gerekir
  birlesmePenceresi: 1.5,  // yaklaşma ile fren bu süre içinde birlikte görülürse uyarı (sn)
  bekleme: 3.0,            // iki uyarı arası en az süre (sn)
  kayipTolerans: 0.5,      // araç bu süreden kısa kaybolursa geçmiş korunur (sn)
  // Şerit kuralı (Aşama 10): araç merkezinin şerit ortasına uzaklığı, aracın KENDİ kutu genişliğiyle ölçülür.
  // Öndeki araç ~1 araç genişliğinden yakındır; yan şeritteki araç ~1,5–2 araç genişliği uzaktadır.
  // Bu ölçüt mesafeden ve telefonun dikey/yatay takılmasından etkilenmez.
  seritKutu: 1.2,          // uzaklık / kutu genişliği bundan büyükse aday değil, ağırlık 0
  seritMerkez: 0.5,        // kendi şeridimizin görüntüdeki yatay konumu (telefon yana dönükse 0,5 değildir; elle ya da otomatik ayarlanır)
  ogrenmeGenislik: 0.12,   // bu genişlikten büyük (yakın) takip edilen araç şerit ortasını öğretir
  ogrenmeUzaklik: 0.4,     // ... ve yalnızca şerit ortasına bu kadar (araç genişliği cinsinden) yakınsa (yan şerit aracı öğretmesin)
  ogrenmeHizi: 0.005,      // şerit ortası öğrenme hızı (her uygun karede), çok yavaş
  ogrenmeSapma: 0.1,       // otomatik öğrenme, başlangıç/elle ayarlanan değerden en fazla bu kadar uzaklaşabilir
  gecisOrani: 2.0,         // başka aday, takip edilenden bu kat daha "öndeki araç" gibiyse hedef ona geçer
  minTabanKare: 4,
  minGenislik: 0.08,
  yanalKayma: 0.08,        // kutu merkezi saniyede görüntü genişliğinin bu oranından hızlı yana kayıyorsa şerit değişimi       // kutu görüntü genişliğinin bu oranından darsa (uzak araç) yaklaşma sayılmaz: TTC çok gürültülü         // fren lambası için aynı araçta en az bu kadar taban karesi (0,3–1,5 sn önce) gerekir
  minIoU: 0.2,             // ardışık kutular bu kadar örtüşmüyorsa başka araç sayılır
  bantUst: 0.05,           // lamba bandı: kutu yüksekliğinin %5'i ile %75'i arası (üçüncü stop lambası dahil)
  bantAlt: 0.75,
  kaputUst: 0.70,          // kutunun üstü görüntünün alt %30'undaysa kendi aracımızın kaputu sayılır
};

/** Kendi aracımızın kaputu/ön camın alt kenarı: görüntünün en altında, üstü aşağıda kalan kutu. */
function kaputMu(kutu, kareYuk, ayar = VARSAYILAN) {
  return kutu[1] > kareYuk * ayar.kaputUst;
}

/** Ana şeritteki aday araçlar (yan şerit ve kendi kaputumuz hariç). */
function adaylar(tespitler, kareGen, kareYuk, ayar = VARSAYILAN, merkez = ayar.seritMerkez) {
  return tespitler.filter(t => {
    if (!ARAC_SINIFLARI.includes(t.sinif) || t.skor < ayar.skorEsigi) return false;
    const [x, , w] = t.kutu;
    const uzaklik = Math.abs(x + w / 2 - merkez * kareGen) / w;   // araç genişliği cinsinden
    if (uzaklik > ayar.seritKutu) return false;                   // yan şerit aracı
    return !kaputMu(t.kutu, kareYuk, ayar);                     // kendi kaputumuzu araç sanma
  });
}

/**
 * "Öndeki araç" puanı: kutu alanı × merkez ağırlığının karesi. Tam ortadaki araç tam puan alır,
 * merkezden uzaklaştıkça puan hızla düşer; böylece yan şeritteki büyük ya da uzaktaki küçük araç seçilmez.
 */
function onPuani(kutu, kareGen, ayar = VARSAYILAN, merkez = ayar.seritMerkez) {
  const uzaklik = Math.abs(kutu[0] + kutu[2] / 2 - merkez * kareGen) / kutu[2];
  const w = Math.max(0, 1 - uzaklik / ayar.seritKutu);
  return kutu[2] * kutu[3] * w * w;
}

/** Tespit listesinden en yüksek "öndeki araç" puanlı aracı seç. */
function anaAracSec(tespitler, kareGen, kareYuk, ayar = VARSAYILAN, merkez = ayar.seritMerkez) {
  let en = null, enP = 0;
  for (const t of adaylar(tespitler, kareGen, kareYuk, ayar, merkez)) {
    const p = onPuani(t.kutu, kareGen, ayar, merkez);
    if (p > enP) { en = t; enP = p; }
  }
  return en;
}

/** İki kutunun kesişim/birleşim oranı (IoU). */
function iou(a, b) {
  const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]);
  const x2 = Math.min(a[0] + a[2], b[0] + b[2]), y2 = Math.min(a[1] + a[3], b[1] + b[3]);
  const kes = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const bir = a[2] * a[3] + b[2] * b[3] - kes;
  return bir > 0 ? kes / bir : 0;
}

function medyan(dizi) {
  const s = [...dizi].sort((p, q) => p - q);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Kutu ölçeğinden çarpışmaya kalan süre (TTC) tahmini.
 * Kutu boyu s ~ 1/mesafe olduğundan TTC = s / (ds/dt) = dt * sqrt(r) / (sqrt(r) - 1), r = alan oranı.
 */
function ttcHesapla(alanOrani, dt) {
  if (!(alanOrani > 1) || !(dt > 0)) return Infinity;
  const k = Math.sqrt(alanOrani);
  return dt * k / (k - 1);
}

class FrenIzleyici {
  constructor(ayar = {}) {
    this.ayar = { ...VARSAYILAN, ...ayar };
    this.merkez = this.ayar.seritMerkez;   // şerit ortası (öğrenilir / elle ayarlanır)
    this.cipa = this.merkez;               // otomatik öğrenmenin bağlı olduğu değer (elle ayar)
    this.sifirla();
    this.sonUyari = -Infinity;
    this.olaylar = [];
  }

  /** Şerit ortasını elle ayarla (0–1, görüntü genişliğine oran). */
  seritAyarla(m) { this.merkez = this.cipa = Math.min(0.8, Math.max(0.2, m)); }

  sifirla() {
    this.gecmis = [];        // {t, alan, alanY, kirmizi, kutu}
    this.frenSayaci = 0;
    this.sonFren = -Infinity;
    this.sonYaklasma = -Infinity;
    this.sonGorulme = -Infinity;
    this.sonTtc = Infinity;
    this.sonOran = null;
  }

  /**
   * Takip edilen aracı seç (Aşama 8). Önceki kutuyla örtüşen aday varsa o seçilir; model öndeki aracı
   * birkaç kare kaçırırsa (gerçek trafikte sık) başka bir araca hemen GEÇİLMEZ, kare "araç yok" sayılır.
   * Ancak kayıp toleransı aşılınca en büyük adaya geçilir.
   */
  sec(tespitler, kareGen, kareYuk, t) {
    const a = this.ayar;
    this.kareGen = kareGen;
    const m = this.merkez;
    const enIyi = anaAracSec(tespitler, kareGen, kareYuk, a, m);
    const son = this.gecmis[this.gecmis.length - 1];
    if (son && t - this.sonGorulme <= a.kayipTolerans) {
      let eslesen = null, enIou = a.minIoU;
      for (const d of adaylar(tespitler, kareGen, kareYuk, a, m)) {
        const v = iou(son.kutu, d.kutu); if (v >= enIou) { eslesen = d; enIou = v; }
      }
      // Hedef korunur; ama açıkça daha "öndeki araç" gibi duran biri varsa (yanlış hedefe kilitlenmeyi önlemek için) ona geçilir
      const ref = onPuani((eslesen || son).kutu, kareGen, a, m);
      if (enIyi && enIyi !== eslesen && onPuani(enIyi.kutu, kareGen, a, m) > a.gecisOrani * ref) return enIyi;
      return eslesen;   // eşleşme yoksa null: kısa kayıp, hedef korunur
    }
    return enIyi;
  }

  /** Bir kareyi işle. Uyarı üretilirse olay nesnesi döner, yoksa null. */
  kare(t, arac, kirmizi) {
    const a = this.ayar;
    if (!arac) {
      this.durum = null;
      // Kısa kayıplarda (modelin bir iki kareyi kaçırması) geçmişi koru
      if (t - this.sonGorulme > a.kayipTolerans) this.sifirla();
      return null;
    }
    // Başka bir araca geçildiyse (kutular örtüşmüyor) ölçüme baştan başla
    const son = this.gecmis[this.gecmis.length - 1];
    if (son && iou(son.kutu, arac.kutu) < a.minIoU) this.sifirla();
    this.sonGorulme = t;

    const alan = arac.kutu[2] * arac.kutu[3];
    const sonAlanlar = this.gecmis.slice(-2).map(g => g.alan).concat(alan);
    const alanY = medyan(sonAlanlar); // tespit titreşimini bastırmak için son 3 karenin medyanı
    const mx = this.kareGen ? (arac.kutu[0] + arac.kutu[2] / 2) / this.kareGen : null;
    // Şerit ortasını öğren: yakındaki (büyük) takip edilen araç neredeyse her zaman kendi şeridimizdedir
    if (mx !== null && arac.kutu[2] >= this.kareGen * a.ogrenmeGenislik &&
        Math.abs(mx - this.merkez) * this.kareGen / arac.kutu[2] <= a.ogrenmeUzaklik) {
      const yeni = this.merkez + a.ogrenmeHizi * (mx - this.merkez);
      this.merkez = Math.min(this.cipa + a.ogrenmeSapma, Math.max(this.cipa - a.ogrenmeSapma, yeni));
    }
    this.gecmis.push({ t, alan, alanY, kirmizi, kutu: arac.kutu, mx });
    this.gecmis = this.gecmis.filter(g => t - g.t <= 3.0);

    // 1) Yaklaşma: pencere içindeki en eski kareye göre yumuşatılmış alan oranı
    const eski = this.gecmis.find(g => t - g.t <= a.yaklasmaPenceresi) || this.gecmis[0];
    const oran = eski.alanY > 0 ? alanY / eski.alanY : 1;
    const dt = t - eski.t;
    const ttc = ttcHesapla(oran, dt);
    // Tehlikeli yaklaşma: mesafe, sürücüye az zaman bırakacak hızda kapanıyor (TTC eşiğin altında)
    const yeterliBuyuk = !this.kareGen || arac.kutu[2] >= this.kareGen * a.minGenislik;
    if (yeterliBuyuk && this.gecmis.length >= a.minGecmis && dt >= a.minPencere && oran >= a.minOran && ttc <= a.ttcEsigi) {
      this.sonYaklasma = t; this.sonTtc = ttc; this.sonOran = oran;
    }

    // 2) Fren lambası: kırmızı oranı yakın geçmişteki tabandan belirgin şekilde yüksek mi?
    const taban = this.gecmis.filter(g => t - g.t > 0.3 && t - g.t <= a.kirmiziTaban);
    const tabanOrt = taban.length ? taban.reduce((s, g) => s + g.kirmizi, 0) / taban.length : kirmizi;
    const artis = kirmizi - tabanOrt;
    const frenEsik = Math.max(a.kirmiziMinArtis, tabanOrt * a.kirmiziOranArtis);
    // Yeni seçilen araçta taban henüz oluşmadıysa fren sayılmaz (kadraja giren kırmızı gövde fren sanılmasın)
    const tabanHazir = taban.length >= a.minTabanKare;
    // Önümüze giren (yana kayan) araçta görünen gövde artar; bu fren sayılmaz
    // Yana kayma hızı: penceredeki ilk 3 ve son 3 karenin merkez ortalaması (kutu titremesine karşı), saniye başına
    const pen = this.gecmis.filter(g => t - g.t <= 1.0 && g.mx !== null);
    let seritDegisimi = false;
    if (pen.length >= 4) {
      const ort = l => l.reduce((x, g) => x + g.mx, 0) / l.length;
      const bas = pen.slice(0, 3), son3 = pen.slice(-3);
      const sure = Math.max(0.3, son3[son3.length - 1].t - bas[0].t);
      seritDegisimi = Math.abs(ort(son3) - ort(bas)) / sure > a.yanalKayma;
    }
    this.frenSayaci = tabanHazir && !seritDegisimi && artis >= frenEsik ? this.frenSayaci + 1 : 0;
    if (this.frenSayaci >= a.frenKareSayisi) { this.sonFren = t; this.sonFrenArtis = artis; }

    // Canlı gösterge ve ham kayıt için bu karenin ölçümleri
    this.durum = { t, alan: Math.round(alan), oran: +oran.toFixed(3), ttc: Number.isFinite(ttc) ? +ttc.toFixed(2) : null,
      kirmizi: +kirmizi.toFixed(4), taban: +tabanOrt.toFixed(4), artis: +artis.toFixed(4), frenEsik: +frenEsik.toFixed(4),
      fren: t - this.sonFren <= a.birlesmePenceresi, yaklasma: t - this.sonYaklasma <= a.birlesmePenceresi };

    // 3) İkisi birleşme penceresi içinde görüldüyse uyar
    const birlikte = t - this.sonFren <= a.birlesmePenceresi && t - this.sonYaklasma <= a.birlesmePenceresi;
    if (birlikte && t - this.sonUyari >= a.bekleme) {
      this.sonUyari = t;
      const olay = {
        t, alan: Math.round(alan), oran: +(this.sonOran ?? oran).toFixed(2),
        kirmizi: +kirmizi.toFixed(3), kirmiziArtis: +(this.sonFrenArtis ?? artis).toFixed(3),
        ttc: Number.isFinite(this.sonTtc) ? +this.sonTtc.toFixed(1) : null,
        frenOnce: this.sonFren <= this.sonYaklasma, // fren lambası yaklaşmadan önce/aynı anda mı görüldü
      };
      this.olaylar.push(olay);
      return olay;
    }
    return null;
  }
}

/**
 * Kutunun lamba bandındaki (varsayılan: yüksekliğin %15–%75'i) parlak kırmızı piksel oranı.
 * data: RGBA Uint8ClampedArray, genislik/yukseklik: görüntü boyutu.
 * Not: Binek araçların arkadan görüntüsünde fren lambaları kutunun üst-orta kısmındadır;
 * alt kısım tampon, plaka ve tekerleklere denk gelir.
 */
function kirmiziOrani(data, genislik, kutu, yukseklik, ayar = VARSAYILAN) {
  const [x, y, w, h] = kutu;
  const y0 = Math.max(0, Math.floor(y + h * ayar.bantUst));
  const y1 = Math.min(yukseklik, Math.floor(y + h * ayar.bantAlt));
  const x0 = Math.max(0, Math.floor(x));
  const x1 = Math.min(genislik, Math.floor(x + w));
  let say = 0, kirmizi = 0;
  for (let j = y0; j < y1; j++) {
    for (let i = x0; i < x1; i++) {
      const p = (j * genislik + i) * 4;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      say++;
      // Yanan lamba: (a) doygun kırmızı ya da (b) kameranın beyaza/pembeye kaçırdığı parlak lamba merkezi.
      // (b)'de yeşil ve mavi birbirine yakın olmalı; böylece turuncu sinyal ve sarı renkler sayılmaz.
      if ((r > 150 && r > g * 1.6 && r > b * 1.6) ||
          (r > 200 && r - g > 45 && r - b > 45 && Math.abs(g - b) < 35)) kirmizi++;
    }
  }
  return say ? kirmizi / say : 0;
}

if (typeof module !== 'undefined') {
  module.exports = { FrenIzleyici, anaAracSec, adaylar, onPuani, kaputMu, kirmiziOrani, iou, ttcHesapla, VARSAYILAN, ARAC_SINIFLARI };
}
