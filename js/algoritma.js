// Ani fren / sert yavaşlama tespit algoritması
// Saf fonksiyonlar: hem tarayıcıda hem Node.js'te (testler için) çalışır.

(function (kok) {

  // --- Alçak geçiren süzgeç: yerçekimi bileşenini ayırmak için ---
  // alfa: 0 ile 1 arası; büyük alfa = daha yavaş tepki (daha düzgün)
  function alcakGeciren(dizi, alfa) {
    const c = [];
    let s = dizi.length ? dizi[0] : 0;
    for (const v of dizi) { s = alfa * s + (1 - alfa) * v; c.push(s); }
    return c;
  }

  // --- Hareketli ortalama (gürültü azaltma) ---
  function hareketliOrtalama(dizi, pencere) {
    const c = [];
    let t = 0;
    for (let i = 0; i < dizi.length; i++) {
      t += dizi[i];
      if (i >= pencere) t -= dizi[i - pencere];
      c.push(t / Math.min(i + 1, pencere));
    }
    return c;
  }

  // --- Boyuna (ileri-geri) ivmenin kestirimi ---
  // Telefon araçta herhangi bir açıyla durabilir. Yerçekimi yönü alçak geçiren
  // süzgeçle bulunur; ivme vektörünün yerçekimine dik bileşeni yatay ivmedir.
  // Yatay ivmenin işareti, hız yönü bilinmediğinde hareketli ortalamaya göre belirlenir.
  // Önemli ayrıntı: yerçekimi kestirimi uyarlamalıdır. Sabit katsayılı bir süzgeç,
  // bir saniyeden uzun süren frenlemeyi yavaş yavaş "yerçekimi" sanıp olayı kısaltır.
  // Bu nedenle, ölçülen ivme kestirilen yerçekiminden belirgin biçimde ayrıldığında
  // (yani araç hızlanıyor ya da yavaşlıyorken) kestirim neredeyse dondurulur.
  function yatayIvme(ornekler, alfa = 0.99, dondurmaEsigi = 1.0, donmusAlfa = 0.9995) {
    const c = [];
    let gx = ornekler[0].x, gy = ornekler[0].y, gz = ornekler[0].z;
    for (let i = 0; i < ornekler.length; i++) {
      const o = ornekler[i];
      const fark = Math.hypot(o.x - gx, o.y - gy, o.z - gz);
      const a = fark > dondurmaEsigi ? donmusAlfa : alfa;
      gx = a * gx + (1 - a) * o.x;
      gy = a * gy + (1 - a) * o.y;
      gz = a * gz + (1 - a) * o.z;
      const gb = Math.hypot(gx, gy, gz) || 1;
      const ux = gx / gb, uy = gy / gb, uz = gz / gb;               // yerçekimi birim vektörü
      const dik = o.x * ux + o.y * uy + o.z * uz;                   // yerçekimi yönündeki bileşen
      const hx = o.x - dik * ux, hy = o.y - dik * uy, hz = o.z - dik * uz;
      c.push({ t: o.t, buyukluk: Math.hypot(hx, hy, hz), hx, hy, hz });
    }
    return c;
  }

  // --- Varsayılan ayarlar ---
  const VARSAYILAN = {
    sertEsik: 3.0,        // m/s^2 — sert yavaşlama eşiği
    aniEsik: 5.0,         // m/s^2 — ani duruş / acil fren eşiği
    enAzSure: 0.30,       // s — eşiğin üzerinde kalması gereken en az süre
    birlestirme: 1.0,     // s — bu süre içindeki olaylar tek olay sayılır
    duzlemePenceresi: 5,  // örnek — hareketli ortalama penceresi
    yercekimiAlfa: 0.99     // yerçekimi süzgecinin katsayısı (uyarlamalı; bk. yatayIvme)
  };

  // --- Olay bulma ---
  // ornekler: [{t (saniye), x, y, z (m/s^2, yerçekimi dahil)}, ...]
  // hizlar (isteğe bağlı): [{t, hiz (m/s)}] — varsa olayın hız düşüşü de hesaplanır
  function olaylariBul(ornekler, ayar = {}, hizlar = null) {
    const a = Object.assign({}, VARSAYILAN, ayar);
    if (ornekler.length < 3) return [];
    const yatay = yatayIvme(ornekler, a.yercekimiAlfa);
    const duz = hareketliOrtalama(yatay.map(v => v.buyukluk), a.duzlemePenceresi);

    const olaylar = [];
    let i = 0;
    while (i < duz.length) {
      if (duz[i] >= a.sertEsik) {
        let j = i, tepe = 0;
        while (j < duz.length && duz[j] >= a.sertEsik) { tepe = Math.max(tepe, duz[j]); j++; }
        const sure = yatay[j - 1].t - yatay[i].t;
        if (sure >= a.enAzSure) {
          const olay = {
            baslangic: yatay[i].t,
            bitis: yatay[j - 1].t,
            sure: +sure.toFixed(3),
            tepeIvme: +tepe.toFixed(2),
            tur: tepe >= a.aniEsik ? 'ani durus' : 'sert yavaslama'
          };
          if (hizlar) {
            const h1 = hizAra(hizlar, olay.baslangic), h2 = hizAra(hizlar, olay.bitis);
            if (h1 !== null && h2 !== null) {
              olay.hizOnce = +(h1 * 3.6).toFixed(1);
              olay.hizSonra = +(h2 * 3.6).toFixed(1);
              olay.hizDususu = +((h1 - h2) * 3.6).toFixed(1);
            }
          }
          olaylar.push(olay);
        }
        i = j;
      } else i++;
    }

    // Yakın olayları birleştir
    const birlesik = [];
    for (const o of olaylar) {
      const son = birlesik[birlesik.length - 1];
      if (son && o.baslangic - son.bitis <= a.birlestirme) {
        son.bitis = o.bitis;
        son.sure = +(son.bitis - son.baslangic).toFixed(3);
        son.tepeIvme = Math.max(son.tepeIvme, o.tepeIvme);
        son.tur = son.tepeIvme >= a.aniEsik ? 'ani durus' : 'sert yavaslama';
      } else birlesik.push(o);
    }
    return birlesik;
  }

  function hizAra(hizlar, t) {
    let en = null, enFark = Infinity;
    for (const h of hizlar) {
      const f = Math.abs(h.t - t);
      if (f < enFark) { enFark = f; en = h.hiz; }
    }
    return enFark <= 2 ? en : null;
  }

  // --- Başarım ölçütleri: bulunan olaylar ile gerçek (etiketli) olayların karşılaştırılması ---
  // gercek: [{t}] — sürücünün/gözlemcinin işaretlediği gerçek fren anları
  // tolerans: saniye
  function basarim(bulunan, gercek, tolerans = 2.0) {
    const eslesen = new Set();
    let dogru = 0;
    for (const b of bulunan) {
      const orta = (b.baslangic + b.bitis) / 2;
      let bulunduMu = -1;
      for (let i = 0; i < gercek.length; i++) {
        if (!eslesen.has(i) && Math.abs(gercek[i].t - orta) <= tolerans) { bulunduMu = i; break; }
      }
      if (bulunduMu >= 0) { eslesen.add(bulunduMu); dogru++; }
    }
    const yanlisAlarm = bulunan.length - dogru;
    const kacirilan = gercek.length - dogru;
    const kesinlik = bulunan.length ? dogru / bulunan.length : 0;
    const duyarlilik = gercek.length ? dogru / gercek.length : 0;
    const f1 = (kesinlik + duyarlilik) ? 2 * kesinlik * duyarlilik / (kesinlik + duyarlilik) : 0;
    return {
      dogru, yanlisAlarm, kacirilan,
      kesinlik: +kesinlik.toFixed(3),
      duyarlilik: +duyarlilik.toFixed(3),
      f1: +f1.toFixed(3)
    };
  }

  const dis = { alcakGeciren, hareketliOrtalama, yatayIvme, olaylariBul, basarim, VARSAYILAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = dis;
  else kok.Algoritma = dis;

})(typeof window !== 'undefined' ? window : globalThis);
