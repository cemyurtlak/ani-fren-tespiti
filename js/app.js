// Arayüz: kamera, model, çizim, uyarı, kayıt. Mantık js/fren.js içinde.
(function () {
  const video = document.getElementById('video');
  const tuval = document.getElementById('tuval');
  const baglam = tuval.getContext('2d', { willReadFrequently: true });
  const kucuk = document.createElement('canvas');
  const kucukB = kucuk.getContext('2d', { willReadFrequently: true });
  const durumEl = document.getElementById('durum');
  const baslatBtn = document.getElementById('baslat');
  const durdurBtn = document.getElementById('durdur');
  const indirBtn = document.getElementById('indir');
  const uyariEkrani = document.getElementById('uyariEkrani');
  const olayTablosu = document.getElementById('olaylar');
  const grupEl = document.getElementById('grup');
  grupEl.value = localStorage.getItem('fren-grup') || '';
  grupEl.addEventListener('change', () => localStorage.setItem('fren-grup', grupEl.value.trim()));

  const KUCUK_GEN = 320;     // analiz için küçük kare genişliği
  let model = null, akis = null, calisiyor = false, izleyici = null;
  let t0 = 0, kareSayisi = 0, sonFps = 0, fpsZaman = 0;
  let kilit = null;
  let olaylar = [];

  function durum(m, renk) { durumEl.textContent = m; durumEl.style.borderLeft = `6px solid ${renk || '#2f6fed'}`; }

  function sesCal() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.4, ac.currentTime);
      o.start(); o.stop(ac.currentTime + 0.8);
    } catch (e) {}
    try {
      if ('speechSynthesis' in window) {
        const s = new SpeechSynthesisUtterance('Dikkat, öndeki araç fren yapıyor');
        s.lang = 'tr-TR'; speechSynthesis.speak(s);
      }
    } catch (e) {}
  }

  function uyariGoster() {
    uyariEkrani.classList.add('acik');
    sesCal();
    setTimeout(() => uyariEkrani.classList.remove('acik'), 2500);
    if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
  }

  function olayEkle(o) {
    olaylar.push(o);
    if (window.FrenKayit) window.FrenKayit.olayKaydet(o, grupEl.value.trim(), video);
    if (olaylar.length === 1) olayTablosu.innerHTML = '';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${o.t.toFixed(1)}</td><td>x${o.oran}</td><td>${o.kirmiziArtis}</td>`;
    olayTablosu.prepend(tr);
    indirBtn.disabled = false;
    uyariGoster();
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
  document.addEventListener('visibilitychange', () => { if (calisiyor && document.visibilityState === 'visible') kilitAl(); });

  async function kameraAc() {
    akis = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
    });
    video.srcObject = akis;
    await video.play();
    tuval.width = video.videoWidth; tuval.height = video.videoHeight;
    kucuk.width = KUCUK_GEN; kucuk.height = Math.round(KUCUK_GEN * video.videoHeight / video.videoWidth);
  }

  async function dongu() {
    if (!calisiyor) return;
    const t = (performance.now() - t0) / 1000;
    if (video.readyState >= 2) {
      // Modele küçük kareyi ver; kutuları tam çözünürlüğe ölçekle
      kucukB.drawImage(video, 0, 0, kucuk.width, kucuk.height);
      const tespit = await model.detect(kucuk, 10, 0.3);
      const oranX = video.videoWidth / kucuk.width, oranY = video.videoHeight / kucuk.height;
      const tam = tespit.map(d => ({ sinif: d.class, skor: d.score,
        kutu: [d.bbox[0] * oranX, d.bbox[1] * oranY, d.bbox[2] * oranX, d.bbox[3] * oranY] }));
      const arac = anaAracSec(tam, video.videoWidth, video.videoHeight);
      let kirmizi = 0;
      if (arac) {
        const veri = kucukB.getImageData(0, 0, kucuk.width, kucuk.height).data;
        const kutuK = [arac.kutu[0] / oranX, arac.kutu[1] / oranY, arac.kutu[2] / oranX, arac.kutu[3] / oranY];
        kirmizi = kirmiziOrani(veri, kucuk.width, kutuK, kucuk.height);
      }
      const olay = izleyici.kare(t, arac, kirmizi);
      if (olay) olayEkle(olay);

      // Çizim
      baglam.clearRect(0, 0, tuval.width, tuval.height);
      for (const d of tam) {
        const [x, y, w, h] = d.kutu;
        baglam.lineWidth = d === arac ? 6 : 2;
        baglam.strokeStyle = d === arac ? '#ffcc00' : '#5fd0ff';
        baglam.strokeRect(x, y, w, h);
      }
      kareSayisi++;
      if (t - fpsZaman > 1) { sonFps = kareSayisi / (t - fpsZaman); kareSayisi = 0; fpsZaman = t; }
      durum(`Takip ediliyor · ${arac ? 'öndeki araç görüldü' : 'araç aranıyor'} · ${sonFps.toFixed(1)} kare/sn`,
            arac ? '#2ecc71' : '#f39c12');
    }
    requestAnimationFrame(dongu);
  }

  baslatBtn.addEventListener('click', async () => {
    baslatBtn.disabled = true;
    try {
      await kameraAc();
      await modeliYukle();
      izleyici = new FrenIzleyici();
      olaylar = []; olayTablosu.innerHTML = '<tr><td colspan="3">Henüz olay yok</td></tr>';
      calisiyor = true; t0 = performance.now(); fpsZaman = 0; kareSayisi = 0;
      await kilitAl();
      durdurBtn.disabled = false;
      durum('Başladı, öndeki aracı arıyor...');
      requestAnimationFrame(dongu);
    } catch (e) {
      durum('Hata: ' + (e && e.message ? e.message : e), '#e74c3c');
      baslatBtn.disabled = false;
    }
  });

  durdurBtn.addEventListener('click', () => {
    calisiyor = false;
    if (akis) akis.getTracks().forEach(t => t.stop());
    kilitBirak();
    durdurBtn.disabled = true; baslatBtn.disabled = false;
    durum(`Durduruldu. ${olaylar.length} olay kaydedildi.`);
  });

  indirBtn.addEventListener('click', () => {
    const satirlar = ['saat_sn;yaklasma_orani;kirmizi_artis;alan_px;kirmizi_orani'];
    for (const o of olaylar) satirlar.push(`${o.t.toFixed(2)};${o.oran};${o.kirmiziArtis};${o.alan};${o.kirmizi}`);
    const blob = new Blob([satirlar.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `olaylar_${Date.now()}.csv`; a.click();
  });
})();
