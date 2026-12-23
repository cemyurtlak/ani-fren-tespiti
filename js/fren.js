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
  minIoU: 0.2,             // ardışık kutular bu kadar örtüşmüyorsa başka araç sayılır
  merkezAlt: 0.2,          // kutu merkezi görüntünün bu aralığı dışındaysa yan şerit sayılır
  merkezUst: 0.8,
  bantUst: 0.05,           // lamba bandı: kutu yüksekliğinin %5'i ile %75'i arası (üçüncü stop lambası dahil)
  bantAlt: 0.75,
  kaputUst: 0.70,          // kutunun üstü görüntünün alt %30'undaysa kendi aracımızın kaputu sayılır
};

/** Kendi aracımızın kaputu/ön camın alt kenarı: görüntünün en altında, üstü aşağıda kalan kutu. */
function kaputMu(kutu, kareYuk, ayar = VARSAYILAN) {
  return kutu[1] > kareYuk * ayar.kaputUst;
}

/** Ana şeritteki aday araçlar (yan şerit ve kendi kaputumuz hariç). */
function adaylar(tespitler, kareGen, kareYuk, ayar = VARSAYILAN) {
  return tespitler.filter(t => {
    if (!ARAC_SINIFLARI.includes(t.sinif) || t.skor < ayar.skorEsigi) return false;
    const [x, , w] = t.kutu;
    const mx = (x + w / 2) / kareGen;
    if (mx < ayar.merkezAlt || mx > ayar.merkezUst) return false; // yan şeritteki araçları alma
    return !kaputMu(t.kutu, kareYuk, ayar);                     // kendi kaputumuzu araç sanma
  });
}

/** Tespit listesinden ana şeritteki en büyük aracı seç. */
function anaAracSec(tespitler, kareGen, kareYuk, ayar = VARSAYILAN) {
  let en = null;
  for (const t of adaylar(tespitler, kareGen, kareYuk, ayar)) {
    if (!en || t.kutu[2] * t.kutu[3] > en.kutu[2] * en.kutu[3]) en = t;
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
    this.sifirla();
    this.sonUyari = -Infinity;
    this.olaylar = [];
  }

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
    const liste = adaylar(tespitler, kareGen, kareYuk, a);
    const son = this.gecmis[this.gecmis.length - 1];
    if (son && t - this.sonGorulme <= a.kayipTolerans) {
      let en = null, enIou = a.minIoU;
      for (const d of liste) { const v = iou(son.kutu, d.kutu); if (v >= enIou) { en = d; enIou = v; } }
      return en;   // eşleşme yoksa null: kısa kayıp, hedef korunur
    }
    let en = null;
    for (const d of liste) if (!en || d.kutu[2] * d.kutu[3] > en.kutu[2] * en.kutu[3]) en = d;
    return en;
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
    this.gecmis.push({ t, alan, alanY, kirmizi, kutu: arac.kutu });
    this.gecmis = this.gecmis.filter(g => t - g.t <= 3.0);

    // 1) Yaklaşma: pencere içindeki en eski kareye göre yumuşatılmış alan oranı
    const eski = this.gecmis.find(g => t - g.t <= a.yaklasmaPenceresi) || this.gecmis[0];
    const oran = eski.alanY > 0 ? alanY / eski.alanY : 1;
    const dt = t - eski.t;
    const ttc = ttcHesapla(oran, dt);
    // Tehlikeli yaklaşma: mesafe, sürücüye az zaman bırakacak hızda kapanıyor (TTC eşiğin altında)
    if (this.gecmis.length >= a.minGecmis && dt >= a.minPencere && oran >= a.minOran && ttc <= a.ttcEsigi) {
      this.sonYaklasma = t; this.sonTtc = ttc; this.sonOran = oran;
    }

    // 2) Fren lambası: kırmızı oranı yakın geçmişteki tabandan belirgin şekilde yüksek mi?
    const taban = this.gecmis.filter(g => t - g.t > 0.3 && t - g.t <= a.kirmiziTaban);
    const tabanOrt = taban.length ? taban.reduce((s, g) => s + g.kirmizi, 0) / taban.length : kirmizi;
    const artis = kirmizi - tabanOrt;
    const frenEsik = Math.max(a.kirmiziMinArtis, tabanOrt * a.kirmiziOranArtis);
    this.frenSayaci = artis >= frenEsik ? this.frenSayaci + 1 : 0;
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
  module.exports = { FrenIzleyici, anaAracSec, adaylar, kaputMu, kirmiziOrani, iou, ttcHesapla, VARSAYILAN, ARAC_SINIFLARI };
}
