/*
 * Öndeki araç fren tespiti — saf mantık (tarayıcıda ve Node.js'te çalışır).
 *
 * Girdi: her kare için
 *   - tespit: nesne tespit modelinin çıktısı [{sinif, skor, kutu:[x, y, w, h]}]
 *   - kirmizi: kutunun alt kısmındaki kırmızı piksel oranı (0–1)
 *   - zaman: saniye cinsinden zaman
 * Çıktı: "uyari" olayları (yaklaşma + fren lambası birlikte).
 */

const ARAC_SINIFLARI = ['car', 'truck', 'bus', 'motorcycle'];

const VARSAYILAN = {
  skorEsigi: 0.5,          // model güven eşiği
  yaklasmaOrani: 1.20,     // kutu alanı son 1 sn'de bu kadar büyüdüyse yaklaşıyor
  yaklasmaPenceresi: 1.0,  // sn
  kirmiziArtis: 0.08,      // kırmızı oranı taban değerinin bu kadar üstüne çıkarsa fren lambası
  kirmiziTaban: 1.5,       // taban için geriye dönük süre (sn)
  frenKareSayisi: 2,       // fren sinyalinin ardışık kaç karede görülmesi gerekir
  birlesmePenceresi: 1.0,  // yaklaşma ile fren aynı anda sayılması için pencere (sn)
  bekleme: 3.0,            // iki uyarı arası en az süre (sn)
  merkezAlt: 0.2,          // kutunun merkezi görüntünün bu oranından soldaysa/sağdaysa sayma (şerit)
  merkezUst: 0.8,
};

/** Tespit listesinden ana şeritteki en büyük aracı seç. */
function anaAracSec(tespitler, kareGen, kareYuk, ayar = VARSAYILAN) {
  let en = null;
  for (const t of tespitler) {
    if (!ARAC_SINIFLARI.includes(t.sinif) || t.skor < ayar.skorEsigi) continue;
    const [x, y, w, h] = t.kutu;
    const mx = (x + w / 2) / kareGen;
    if (mx < ayar.merkezAlt || mx > ayar.merkezUst) continue; // yan şeritteki araçları alma
    if (!en || w * h > en.kutu[2] * en.kutu[3]) en = t;
  }
  return en;
}

class FrenIzleyici {
  constructor(ayar = {}) {
    this.ayar = { ...VARSAYILAN, ...ayar };
    this.gecmis = [];       // {t, alan, kirmizi}
    this.frenSayaci = 0;
    this.sonUyari = -Infinity;
    this.olaylar = [];
  }

  /** Bir kareyi işle. Uyarı üretilirse olay nesnesi döner, yoksa null. */
  kare(t, arac, kirmizi) {
    const a = this.ayar;
    if (!arac) {
      this.gecmis = [];
      this.frenSayaci = 0;
      return null;
    }
    const alan = arac.kutu[2] * arac.kutu[3];
    this.gecmis.push({ t, alan, kirmizi });
    // En fazla 3 sn geçmiş tut
    this.gecmis = this.gecmis.filter(g => t - g.t <= 3.0);

    // 1) Yaklaşma: son yaklasmaPenceresi içindeki en eski kare ile karşılaştır
    const eski = this.gecmis.find(g => t - g.t <= a.yaklasmaPenceresi) || this.gecmis[0];
    const yaklasma = eski.alan > 0 && alan / eski.alan >= a.yaklasmaOrani && this.gecmis.length >= 3;

    // 2) Fren lambası: kırmızı oranı taban değerden belirgin şekilde yüksek mi?
    const taban = this.gecmis.filter(g => t - g.t > 0.3 && t - g.t <= a.kirmiziTaban);
    const tabanOrt = taban.length ? taban.reduce((s, g) => s + g.kirmizi, 0) / taban.length : kirmizi;
    const kirmiziYuksek = kirmizi - tabanOrt >= a.kirmiziArtis;
    this.frenSayaci = kirmiziYuksek ? this.frenSayaci + 1 : 0;
    const fren = this.frenSayaci >= a.frenKareSayisi;

    if (yaklasma && fren && t - this.sonUyari >= a.bekleme) {
      this.sonUyari = t;
      const olay = { t, alan: Math.round(alan), oran: +(alan / eski.alan).toFixed(2),
                     kirmizi: +kirmizi.toFixed(3), kirmiziArtis: +(kirmizi - tabanOrt).toFixed(3) };
      this.olaylar.push(olay);
      return olay;
    }
    return null;
  }
}

/** Kutunun alt %40'ındaki kırmızı piksel oranı. data: RGBA Uint8ClampedArray, genislik: görüntü genişliği. */
function kirmiziOrani(data, genislik, kutu, yukseklik) {
  const [x, y, w, h] = kutu;
  const y0 = Math.max(0, Math.floor(y + h * 0.6));
  const y1 = Math.min(yukseklik, Math.floor(y + h));
  const x0 = Math.max(0, Math.floor(x));
  const x1 = Math.min(genislik, Math.floor(x + w));
  let say = 0, kirmizi = 0;
  for (let j = y0; j < y1; j++) {
    for (let i = x0; i < x1; i++) {
      const p = (j * genislik + i) * 4;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      say++;
      // Parlak kırmızı (fren lambası): kırmızı baskın ve yeterince parlak
      if (r > 150 && r > g * 1.8 && r > b * 1.8) kirmizi++;
    }
  }
  return say ? kirmizi / say : 0;
}

if (typeof module !== 'undefined') {
  module.exports = { FrenIzleyici, anaAracSec, kirmiziOrani, VARSAYILAN, ARAC_SINIFLARI };
}
