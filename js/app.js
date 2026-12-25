// Arayüz: kamera, model, çizim, uyarı, kayıt. Mantık js/fren.js içinde.
(function () {
  const video = document.getElementById('video');
  const tuval = document.getElementById('tuval');
  const baglam = tuval.getContext('2d');
  const kucuk = document.createElement('canvas');
  const kucukB = kucuk.getContext('2d', { willReadFrequently: true });
  const durumEl = document.getElementById('durum');
  const baslatBtn = document.getElementById('baslat');
  const durdurBtn = document.getElementById('durdur');
  const indirBtn = document.getElementById('indir');
  const kurBtn = document.getElementById('kur');
  const uyariEkrani = document.getElementById('uyariEkrani');
  const olayTablosu = document.getElementById('olaylar');
  const grupEl = document.getElementById('grup');
  const hamBtn = document.getElementById('hamIndir');
  const gFren = document.getElementById('gFren'), gFrenD = document.getElementById('gFrenDeger');
  const gYak = document.getElementById('gYak'), gYakD = document.getElementById('gYakDeger');
  let ham = [];               // her karenin ölçümü (eşik ayarı için)
  let oturum = '', oturumBas = '', hamZamanlayici = null;
  const HAM_AZAMI = 30000;    // ~40 dk (12 kare/sn)
  grupEl.value = localStorage.getItem('fren-grup') || '';
  grupEl.addEventListener('input', () => localStorage.setItem('fren-grup', grupEl.value.trim()));

  const KUCUK_GEN = 320;     // analiz için küçük kare genişliği
  let model = null, akis = null, calisiyor = false, izleyici = null;
  let donguNo = 0;           // her Başlat'ta artar; eski döngünün devam etmesini engeller
  let t0 = 0, kareSayisi = 0, sonFps = 0, fpsZaman = 0;
  let kilit = null, sesBaglami = null, uyariZamanlayici = null;
  let olaylar = [];

  function durum(m, renk) { durumEl.textContent = m; durumEl.style.borderLeft = `6px solid ${renk || '#2f6fed'}`; }

  // iPhone (Safari) sesi ancak kullanıcı dokunuşuyla açılan ses bağlamında çalar.
  // Bu yüzden ses bağlamı "Başlat" dokunuşunda bir kez açılır ve tüm uyarılarda kullanılır.
  function sesHazirla() {
    try {
      if (!sesBaglami) sesBaglami = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      if (sesBaglami.state === 'suspended') sesBaglami.resume();
      // Sessiz "canlı tutma" sesi: Android ses çıkışı bir süre sessiz kalınca kapanır ve ilk bip
      // yarım saniyeye kadar gecikir. Duyulmayacak kadar kısık sürekli bir ses çıkışı açık tutar.
      if (!sesBaglami._canli) {
        const o = sesBaglami.createOscillator(), g = sesBaglami.createGain();
        o.frequency.value = 30; g.gain.value = 0.0001; o.connect(g); g.connect(sesBaglami.destination); o.start();
        sesBaglami._canli = o;
      }
    } catch (e) { sesBaglami = null; }
  }

  // Bipleri hemen çalar; sesin hoparlörden çıkmasına kalan süreyi (sn) döndürür.
  function sesCal() {
    try {
      if (!sesBaglami) return 0;
      const o = sesBaglami.createOscillator(), g = sesBaglami.createGain(), s = sesBaglami.currentTime;
      o.type = 'square'; o.frequency.value = 880; o.connect(g); g.connect(sesBaglami.destination);
      g.gain.setValueAtTime(0, s);
      for (let i = 0; i < 4; i++) {                     // dört kısa, güçlü bip: bip bip bip bip
        g.gain.setValueAtTime(0.9, s + i * 0.3); g.gain.setValueAtTime(0, s + i * 0.3 + 0.18);
      }
      o.start(s); o.stop(s + 1.2);
      const gecikme = (sesBaglami.outputLatency || 0) + (sesBaglami.baseLatency || 0);
      return Math.min(Math.max(gecikme, 0), 0.3);
    } catch (e) { return 0; }
  }

  function ekraniAc() {
    uyariEkrani.classList.add('acik');
    clearTimeout(uyariZamanlayici);
    uyariZamanlayici = setTimeout(() => uyariEkrani.classList.remove('acik'), 3000);
  }

  // Ses öncelikli: önce bip başlatılır, kırmızı ekran sesin hoparlörden çıktığı ana denk getirilir.
  function uyariGoster() {
    const baslat = () => {
      const gecikme = sesCal();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 200, 100, 200]);
      if (gecikme > 0.01) setTimeout(ekraniAc, gecikme * 1000); else ekraniAc();
    };
    if (sesBaglami && sesBaglami.state !== 'running') {
      // Askıya alınmış ses bağlamı: açılmasını bekle (en çok 0,3 sn), ses ve ekran birlikte gelsin
      let oldu = false; const bir = () => { if (!oldu) { oldu = true; baslat(); } };
      sesBaglami.resume().then(bir, bir); setTimeout(bir, 300);
    } else baslat();
  }

  function olayEkle(o) {
    o.zaman = new Date().toISOString();
    o.grup = grupEl.value.trim();
    olaylar.push(o);
    uyariGoster();                       // önce uyarı: ses ve kırmızı ekran beklemeden
    if (olaylar.length === 1) olayTablosu.innerHTML = '';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${o.t.toFixed(1)}</td><td>x${o.oran}</td><td>${o.kirmiziArtis}</td><td>${o.ttc ?? '-'}</td>`;
    olayTablosu.prepend(tr);
    indirBtn.disabled = false;
    // Kayıt (fotoğraf + gönderim) uyarıdan sonra yapılır; uyarıyı geciktirmesin
    if (window.FrenKayit) setTimeout(() => window.FrenKayit.olayKaydet(o, o.grup, video), 50);
  }

  async function modeliYukle() {
    if (!model) {
      durum('Model yükleniyor (ilk açılışta internet gerekir)...');
      await tf.ready();
      model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
    }
  }

  async function kilitAl() {
    try { if ('wakeLock' in navigator) kilit = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  function kilitBirak() { try { if (kilit) kilit.release(); } catch (e) {} kilit = null; }
  document.addEventListener('visibilitychange', () => {
    if (calisiyor && document.visibilityState === 'visible') { kilitAl(); sesHazirla(); }
  });

  async function kameraAc() {
    akis = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
    });
    video.srcObject = akis;
    await video.play();
    if (!video.videoWidth) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));
    tuval.width = video.videoWidth; tuval.height = video.videoHeight;
    kucuk.width = KUCUK_GEN; kucuk.height = Math.round(KUCUK_GEN * video.videoHeight / video.videoWidth);
  }

  function kameraKapat() {
    if (akis) akis.getTracks().forEach(t => t.stop());
    akis = null; video.srcObject = null;
    baglam.clearRect(0, 0, tuval.width, tuval.height);
  }

  async function dongu(no) {
    if (!calisiyor || no !== donguNo) return;
    const t = (performance.now() - t0) / 1000;
    if (video.readyState >= 2 && video.videoWidth) {
      // Kamera döndürülürse (dikey/yatay) boyutları güncelle
      if (tuval.width !== video.videoWidth || tuval.height !== video.videoHeight) {
        tuval.width = video.videoWidth; tuval.height = video.videoHeight;
        kucuk.height = Math.round(KUCUK_GEN * video.videoHeight / video.videoWidth);
      }
      // Modele küçük kareyi ver; kutuları tam çözünürlüğe ölçekle
      kucukB.drawImage(video, 0, 0, kucuk.width, kucuk.height);
      const veri = kucukB.getImageData(0, 0, kucuk.width, kucuk.height).data; // modelle aynı kare
      const tespit = await model.detect(kucuk, 10, 0.3);
      if (!calisiyor || no !== donguNo) return;
      const oranX = video.videoWidth / kucuk.width, oranY = video.videoHeight / kucuk.height;
      const tam = tespit.map(d => ({ sinif: d.class, skor: d.score,
        kutu: [d.bbox[0] * oranX, d.bbox[1] * oranY, d.bbox[2] * oranX, d.bbox[3] * oranY] }));
      const arac = izleyici.sec(tam, video.videoWidth, video.videoHeight, t);
      let kirmizi = 0;
      if (arac) {
        const kutuK = [arac.kutu[0] / oranX, arac.kutu[1] / oranY, arac.kutu[2] / oranX, arac.kutu[3] / oranY];
        kirmizi = kirmiziOrani(veri, kucuk.width, kutuK, kucuk.height);
      }
      const olay = izleyici.kare(t, arac, kirmizi);
      const d = izleyici.durum;
      if (ham.length < HAM_AZAMI) ham.push(d ? { ...d, arac: 1, uyari: olay ? 1 : 0, kutu: arac.kutu.map(Math.round), aday: tam.filter(x => ARAC_SINIFLARI.includes(x.sinif)).length } : { t, arac: 0, uyari: 0, aday: tam.filter(x => ARAC_SINIFLARI.includes(x.sinif)).length });
      const f = n => n === null || n === undefined ? '–' : String(n).replace('.', ',');
      gFren.classList.toggle('aktif', !!(d && d.fren));
      gYak.classList.toggle('aktif', !!(d && d.yaklasma));
      gFrenD.textContent = d ? `artış ${f((d.artis * 100).toFixed(2))}% / eşik ${f((d.frenEsik * 100).toFixed(2))}%` : '–';
      gYakD.textContent = d ? (d.ttc === null ? 'yaklaşmıyor' : `${f(d.ttc.toFixed(1))} sn / eşik 4`) : '–';
      if (olay) olayEkle(olay);

      // Çizim: tüm araçlar ince mavi, takip edilen araç kalın sarı, lamba bandı kırmızı çizgi
      baglam.clearRect(0, 0, tuval.width, tuval.height);
      for (const d of tam) {
        if (!ARAC_SINIFLARI.includes(d.sinif) || kaputMu(d.kutu, video.videoHeight)) continue;
        const [x, y, w, h] = d.kutu;
        baglam.lineWidth = d === arac ? 6 : 2;
        baglam.strokeStyle = d === arac ? '#ffcc00' : '#5fd0ff';
        baglam.strokeRect(x, y, w, h);
      }
      // Şerit ortası (kesikli camgöbeği çizgi): telefon yana dönükse ekrana dokunup düzeltilebilir
      const sx = izleyici.merkez * tuval.width;
      baglam.save(); baglam.setLineDash([16, 12]); baglam.lineWidth = 3; baglam.strokeStyle = 'rgba(0,229,255,0.8)';
      baglam.beginPath(); baglam.moveTo(sx, tuval.height * 0.25); baglam.lineTo(sx, tuval.height); baglam.stroke(); baglam.restore();
      if (arac) {
        const [x, y, w, h] = arac.kutu, A = izleyici.ayar;
        baglam.lineWidth = 2; baglam.strokeStyle = '#ff4d4d';
        baglam.strokeRect(x, y + h * A.bantUst, w, h * (A.bantAlt - A.bantUst));
      }
      kareSayisi++;
      if (t - fpsZaman > 1) { sonFps = kareSayisi / (t - fpsZaman); kareSayisi = 0; fpsZaman = t; }
      const bekleyen = window.FrenKayit ? window.FrenKayit.bekleyen() : 0;
      durum(`Takip ediliyor · ${arac ? 'öndeki araç görüldü' : 'araç aranıyor'} · ${sonFps.toFixed(1)} kare/sn`
            + (bekleyen ? ` · gönderilmeyi bekleyen kayıt: ${bekleyen}` : ''),
            arac ? '#2ecc71' : '#f39c12');
    }
    requestAnimationFrame(() => dongu(no));
  }

  baslatBtn.addEventListener('click', async () => {
    baslatBtn.disabled = true;
    sesHazirla();                      // dokunuş anında: iPhone ses kilidini aç
    try {
      await kameraAc();
      await modeliYukle();
      izleyici = new FrenIzleyici();
      if (!localStorage.getItem('fren-serit-elle')) localStorage.removeItem('fren-serit');   // eski sürümün kaydettiği öğrenilmiş değer
      const kayitliSerit = parseFloat(localStorage.getItem('fren-serit'));
      if (kayitliSerit > 0) izleyici.seritAyarla(kayitliSerit);   // önceki sürüşte ayarlanan/öğrenilen şerit ortası
      ham = []; hamBtn.disabled = true;
      oturumBas = new Date().toISOString();
      oturum = oturumBas.replace(/[-:T]/g, '').slice(0, 14) + '_' + Math.random().toString(36).slice(2, 6);
      clearInterval(hamZamanlayici);
      hamZamanlayici = setInterval(hamYukle, 60000);   // her dakika o ana kadarki veriyi yükle
      olaylar = []; olayTablosu.innerHTML = '<tr><td colspan="4">Henüz olay yok</td></tr>';
      indirBtn.disabled = true;
      calisiyor = true; t0 = performance.now(); fpsZaman = 0; kareSayisi = 0;
      await kilitAl();
      durdurBtn.disabled = false;
      durum('Başladı, öndeki aracı arıyor...');
      const no = ++donguNo;
      requestAnimationFrame(() => dongu(no));
    } catch (e) {
      kameraKapat();
      const ad = e && e.name;
      const mesaj = ad === 'NotAllowedError' ? 'Kamera izni verilmedi. Tarayıcı ayarlarından kameraya izin verin.'
                  : ad === 'NotFoundError' ? 'Kamera bulunamadı.'
                  : 'Hata: ' + (e && e.message ? e.message : e);
      durum(mesaj, '#e74c3c');
      baslatBtn.disabled = false;
    }
  });

  // Ekrana dokunma: dokunulan yer kendi şeridimizin ortası olur (öndeki araca dokunmak yeterli)
  video.parentElement.addEventListener('click', e => {
    if (!izleyici || !video.videoWidth) return;
    const r = video.getBoundingClientRect();
    const olcek = Math.max(r.width / video.videoWidth, r.height / video.videoHeight);   // object-fit: cover
    const bosluk = (r.width - video.videoWidth * olcek) / 2;
    const m = (e.clientX - r.left - bosluk) / olcek / video.videoWidth;
    izleyici.seritAyarla(m);
    localStorage.setItem('fren-serit', izleyici.merkez.toFixed(3));
    localStorage.setItem('fren-serit-elle', '1');
    durum(`Şerit ortası ayarlandı (%${Math.round(izleyici.merkez * 100)})`, '#00b8d4');
  });

  durdurBtn.addEventListener('click', () => {
    calisiyor = false; donguNo++;
    kameraKapat();
    kilitBirak();
    durdurBtn.disabled = true; baslatBtn.disabled = false;
    if (window.FrenKayit) window.FrenKayit.kuyrugaGonder();
    hamBtn.disabled = ham.length === 0;
    clearInterval(hamZamanlayici);
    hamYukle();
    durum(`Durduruldu. ${olaylar.length} olay kaydedildi.`);
  });

  // CSV: Türkçe Excel için ; ayırıcı, ondalık virgül ve UTF-8 BOM
  indirBtn.addEventListener('click', () => {
    const v = x => (x === null || x === undefined) ? '' : String(x).replace('.', ',');
    const satirlar = ['zaman;grup;saat_sn;yaklasma_orani;kirmizi_artis;alan_px;kirmizi_orani;ttc_sn;fren_once'];
    for (const o of olaylar) satirlar.push([o.zaman, o.grup, v(o.t.toFixed(2)), v(o.oran), v(o.kirmiziArtis),
      o.alan, v(o.kirmizi), v(o.ttc), o.frenOnce ? 'evet' : 'hayır'].join(';'));
    const blob = new Blob(['\ufeff' + satirlar.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `olaylar_${Date.now()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  // Ham ölçüm verisi: her kare (eşikleri gerçek veriye göre ayarlamak için)
  function hamCsv() {
    const v = x => (x === null || x === undefined) ? '' : String(x).replace('.', ',');
    const satirlar = ['saat_sn;arac;alan_px;alan_orani;ttc_sn;kirmizi;taban;artis;fren_esik;fren;yaklasma;uyari;kutu_x;kutu_y;kutu_w;kutu_h;aday_sayisi'];
    for (const h of ham) satirlar.push([v(h.t.toFixed(3)), h.arac, v(h.alan), v(h.oran), v(h.ttc), v(h.kirmizi), v(h.taban),
      v(h.artis), v(h.frenEsik), h.fren ? 1 : (h.arac ? 0 : ''), h.yaklasma ? 1 : (h.arac ? 0 : ''), h.uyari,
      ...(h.kutu || ['', '', '', '']), h.aday ?? ''].join(';'));
    return satirlar.join('\r\n');
  }
  function hamOzet() {
    const ttcler = ham.filter(h => h.ttc !== null && h.ttc !== undefined).map(h => h.ttc);
    const artislar = ham.filter(h => h.arac).map(h => h.artis);
    return {
      baslangic: oturumBas, sure_sn: ham.length ? +ham[ham.length - 1].t.toFixed(1) : 0, kare: ham.length,
      arac_kare: ham.filter(h => h.arac).length, fren_kare: ham.filter(h => h.fren).length,
      yaklasma_kare: ham.filter(h => h.yaklasma).length, uyari: ham.filter(h => h.uyari).length,
      en_kucuk_ttc: ttcler.length ? +Math.min(...ttcler).toFixed(2) : null,
      en_buyuk_artis: artislar.length ? +Math.max(...artislar).toFixed(4) : null,
      kare_hizi: sonFps ? +sonFps.toFixed(1) : null, cihaz: navigator.userAgent.slice(0, 120),
    };
  }
  function hamYukle() {
    if (!ham.length || !oturum || !window.FrenKayit) return;
    window.FrenKayit.hamGonder(oturum, grupEl.value.trim(), hamCsv(), hamOzet());
  }
  // Uygulama arka plana atılır/kapatılırsa o ana kadarki veri kaybolmasın
  document.addEventListener('visibilitychange', () => { if (calisiyor && document.visibilityState === 'hidden') hamYukle(); });

  hamBtn.addEventListener('click', () => {
    const grup = (grupEl.value.trim() || 'grup').replace(/[^\w\-]/g, '_');
    const blob = new Blob(['\ufeff' + hamCsv()], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `ham_${grup}_${Date.now()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });

  // Ses testi: uyarı sesinin ve konuşmanın telefonda duyulduğunu kontrol etmek için
  document.getElementById('sesTest').addEventListener('click', () => {
    sesHazirla(); setTimeout(() => uyariGoster(), 300);
  });

  // Ana ekrana ekleme (Android Chrome): tarayıcı önerisini yakala ve düğmeyle sun
  let kurulumIstegi = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurulumIstegi = e; kurBtn.hidden = false; });
  kurBtn.addEventListener('click', async () => {
    if (!kurulumIstegi) return;
    kurulumIstegi.prompt();
    await kurulumIstegi.userChoice;
    kurulumIstegi = null; kurBtn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { kurBtn.hidden = true; });
})();
