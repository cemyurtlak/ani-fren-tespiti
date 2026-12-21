// Arayüz: ölçüm, çizim, olay listesi, CSV dışa aktarma, benzetim kipi
(function () {
  const A = window.Algoritma;
  let kayit = [];          // {t,x,y,z}
  let hizKayit = [];       // {t,hiz}
  let olaylar = [];
  let calisiyor = false;
  let baslangicZamani = 0;
  let sonCizim = [];

  const ivmeYazi = document.getElementById('ivme');
  const durum = document.getElementById('durum');
  const tablo = document.querySelector('#tablo tbody');
  const sayac = document.getElementById('sayac');
  const tuval = document.getElementById('grafik');
  const ctx = tuval.getContext('2d');

  function ayarlar() {
    return {
      sertEsik: +document.getElementById('sertEsik').value || 3.0,
      aniEsik: +document.getElementById('aniEsik').value || 5.0,
      enAzSure: +document.getElementById('enAzSure').value || 0.3
    };
  }

  // ---- Grafik ----
  function ciz() {
    const g = tuval.getContext('2d');
    const w = tuval.width, h = tuval.height;
    g.clearRect(0, 0, w, h);
    const enCok = 10;
    // eşik çizgileri
    const a = ayarlar();
    [[a.sertEsik, '#ffcf6b'], [a.aniEsik, '#ff8585']].forEach(([v, renk]) => {
      const y = h - (v / enCok) * h;
      g.strokeStyle = renk; g.setLineDash([4, 4]); g.beginPath();
      g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.setLineDash([]);
      g.fillStyle = renk; g.font = '11px Segoe UI';
      g.fillText(v.toFixed(1), 4, y - 3);
    });
    g.strokeStyle = '#6ea8ff'; g.lineWidth = 2; g.beginPath();
    sonCizim.forEach((v, i) => {
      const x = (i / Math.max(1, sonCizim.length - 1)) * w;
      const y = h - Math.min(v, enCok) / enCok * h;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.stroke();
  }

  // ---- Olay listesi ----
  function listeYenile() {
    tablo.innerHTML = olaylar.map((o, i) =>
      `<tr><td>${i + 1}</td><td>${o.baslangic.toFixed(1)}</td><td>${o.sure.toFixed(2)}</td>
       <td>${o.tepeIvme.toFixed(2)}</td>
       <td class="${o.tur === 'ani durus' ? 'ani' : 'sert'}">${o.tur === 'ani durus' ? 'ANİ DURUŞ' : 'Sert yavaşlama'}</td>
       <td>${o.hizDususu !== undefined ? o.hizDususu + ' km/sa' : '—'}</td></tr>`).join('');
    sayac.textContent = olaylar.length;
  }

  function uyar(o) {
    if (!document.getElementById('sesliUyari').checked) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const s = ac.createOscillator(), k = ac.createGain();
      s.frequency.value = o.tur === 'ani durus' ? 880 : 520;
      k.gain.value = 0.15; s.connect(k); k.connect(ac.destination);
      s.start(); s.stop(ac.currentTime + 0.25);
    } catch (e) { /* ses yoksa sorun değil */ }
  }

  // ---- Ölçüm ----
  function ivmeGeldi(ev) {
    if (!calisiyor) return;
    const a = ev.accelerationIncludingGravity;
    if (!a || a.x === null) return;
    const t = (performance.now() - baslangicZamani) / 1000;
    kayit.push({ t, x: a.x, y: a.y, z: a.z });
    if (kayit.length > 3) {
      const son = A.yatayIvme(kayit.slice(-60), 0.99);
      const v = son[son.length - 1].buyukluk;
      ivmeYazi.textContent = v.toFixed(2).replace('.', ',');
      sonCizim.push(v); if (sonCizim.length > 300) sonCizim.shift();
      ciz();
    }
    // her saniyede bir olay taraması
    if (kayit.length % 50 === 0) {
      const yeni = A.olaylariBul(kayit, ayarlar(), hizKayit.length ? hizKayit : null);
      if (yeni.length > olaylar.length) { uyar(yeni[yeni.length - 1]); }
      olaylar = yeni; listeYenile();
    }
  }

  function konumGeldi(p) {
    if (!calisiyor || p.coords.speed === null) return;
    hizKayit.push({ t: (performance.now() - baslangicZamani) / 1000, hiz: p.coords.speed });
  }

  let konumIzle = null;

  // ---- Ekran kilidi: ölçüm sürerken ekranın kapanmasını engeller ----
  // Ekran kapanınca tarayıcılar ivmeölçeri durdurur; bu yüzden ölçüm boyunca ekran açık kalmalı.
  let ekranKilidi = null;
  async function kilitAl() {
    if (!('wakeLock' in navigator)) return;
    try { ekranKilidi = await navigator.wakeLock.request('screen'); } catch (e) { ekranKilidi = null; }
  }
  function kilitBirak() { if (ekranKilidi) { ekranKilidi.release().catch(() => {}); ekranKilidi = null; } }
  // Sekme geri gelince kilit düşmüş olabilir; yeniden al
  document.addEventListener('visibilitychange', () => {
    if (calisiyor && document.visibilityState === 'visible') kilitAl();
  });

  // ---- Otomatik kayıt: sayfa kapansa da veri IndexedDB'de kalır ----
  const VT_ADI = 'ani-fren', MAGAZA = 'olcum';
  function vt() {
    return new Promise((coz, reddet) => {
      const r = indexedDB.open(VT_ADI, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(MAGAZA);
      r.onsuccess = () => coz(r.result);
      r.onerror = () => reddet(r.error);
    });
  }
  async function otomatikKaydet() {
    if (!calisiyor) return;
    try {
      const db = await vt();
      db.transaction(MAGAZA, 'readwrite').objectStore(MAGAZA)
        .put({ kayit, hizKayit, zaman: new Date().toISOString() }, 'son');
    } catch (e) { /* depolama yoksa ölçüm yine sürer */ }
  }
  async function yarimKaliyiYukle() {
    try {
      const db = await vt();
      const sonuc = await new Promise(coz => {
        const istek = db.transaction(MAGAZA).objectStore(MAGAZA).get('son');
        istek.onsuccess = () => coz(istek.result); istek.onerror = () => coz(null);
      });
      if (sonuc && sonuc.kayit && sonuc.kayit.length) {
        kayit = sonuc.kayit; hizKayit = sonuc.hizKayit || [];
        durum.textContent = `Yarım kalan bir ölçüm bulundu (${kayit.length} örnek, ${sonuc.zaman.slice(0, 16).replace('T', ' ')}). ` +
          `Kaydı indirmek için "Ham kaydı indir" düğmesine basın. Yeni ölçüm başlatırsanız bu kayıt silinir.`;
      }
    } catch (e) { /* ilk açılış */ }
  }
  setInterval(otomatikKaydet, 10000);
  window.addEventListener('pagehide', otomatikKaydet);
  document.getElementById('basla').onclick = async () => {
    // iOS 13+ izin ister
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) {
      try {
        const izin = await DeviceMotionEvent.requestPermission();
        if (izin !== 'granted') { durum.textContent = 'İvmeölçer izni verilmedi.'; return; }
      } catch (e) { durum.textContent = 'İzin isteği başarısız: ' + e.message; return; }
    }
    if (!window.DeviceMotionEvent) {
      durum.textContent = 'Bu cihazda ivmeölçer yok. Benzetim kipini kullanın (CSV dosyası seçin).';
      return;
    }
    kayit = []; hizKayit = []; olaylar = []; sonCizim = [];
    listeYenile();
    baslangicZamani = performance.now();
    calisiyor = true;
    kilitAl();
    otomatikKaydet();
    window.addEventListener('devicemotion', ivmeGeldi);
    if (navigator.geolocation) {
      konumIzle = navigator.geolocation.watchPosition(konumGeldi, () => {}, { enableHighAccuracy: true });
    }
    durum.textContent = 'Ölçüm sürüyor…';
  };

  document.getElementById('bitir').onclick = () => {
    calisiyor = false;
    kilitBirak();
    otomatikKaydet();
    window.removeEventListener('devicemotion', ivmeGeldi);
    if (konumIzle !== null) navigator.geolocation.clearWatch(konumIzle);
    olaylar = A.olaylariBul(kayit, ayarlar(), hizKayit.length ? hizKayit : null);
    listeYenile();
    const sure = kayit.length ? kayit[kayit.length - 1].t : 0;
    const hz = sure ? (kayit.length / sure).toFixed(1) : 0;
    durum.textContent = `Ölçüm bitti. Süre ${sure.toFixed(1)} s · ${kayit.length} örnek · ${hz} Hz · ${olaylar.length} olay`;
  };

  function indir(ad, metin) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + metin], { type: 'text/csv;charset=utf-8' }));
    a.download = ad; a.click();
  }

  document.getElementById('indirKayit').onclick = () => {
    if (!kayit.length) { durum.textContent = 'Kayıt yok.'; return; }
    const s = ['t;x;y;z'];
    kayit.forEach(o => s.push(`${o.t.toFixed(3)};${o.x.toFixed(3)};${o.y.toFixed(3)};${o.z.toFixed(3)}`));
    indir('ham_kayit.csv', s.join('\n') + '\n');
  };

  document.getElementById('indirOlay').onclick = () => {
    const s = ['no;baslangic_s;bitis_s;sure_s;tepe_ivme_m_s2;tur;hiz_dususu_km_sa'];
    olaylar.forEach((o, i) => s.push(
      `${i + 1};${o.baslangic.toFixed(2)};${o.bitis.toFixed(2)};${o.sure};${o.tepeIvme};${o.tur};${o.hizDususu ?? ''}`));
    indir('olaylar.csv', s.join('\n') + '\n');
  };

  // ---- Benzetim kipi: kaydedilmiş CSV dosyasını çözümle ----
  // Durum satırı: ayar değişince de güncellenir (önceden yalnızca dosya yüklenince yazılıyordu
  // ve eşik değişse bile eski olay sayısını göstermeye devam ediyordu).
  let benzetimDosyasi = null;
  function durumYaz() {
    if (benzetimDosyasi) durum.textContent = `Benzetim: ${benzetimDosyasi} · ${kayit.length} örnek · ${olaylar.length} olay bulundu`;
  }
  document.getElementById('dosya').onchange = ev => {
    const f = ev.target.files[0]; if (!f) return;
    const okuyucu = new FileReader();
    okuyucu.onload = () => {
      const satirlar = okuyucu.result.replace(/^\ufeff/, '').trim().split(/\r?\n/);
      const basliklar = satirlar[0].toLowerCase().split(';');
      const dz = { t: basliklar.indexOf('t'), x: basliklar.indexOf('x'), y: basliklar.indexOf('y'), z: basliklar.indexOf('z') };
      const hz = basliklar.findIndex(b => b.startsWith('hiz'));
      kayit = []; hizKayit = [];
      for (let i = 1; i < satirlar.length; i++) {
        const p = satirlar[i].split(';');
        if (p.length < 4) continue;
        kayit.push({ t: +p[dz.t], x: +p[dz.x], y: +p[dz.y], z: +p[dz.z] });
        if (hz >= 0) hizKayit.push({ t: +p[dz.t], hiz: +p[hz] });
      }
      olaylar = A.olaylariBul(kayit, ayarlar(), hizKayit.length ? hizKayit : null);
      listeYenile();
      sonCizim = A.hareketliOrtalama(A.yatayIvme(kayit, 0.99).map(v => v.buyukluk), 5)
        .filter((_, i) => i % Math.max(1, Math.floor(kayit.length / 300)) === 0);
      ciz();
      benzetimDosyasi = f.name;
      durumYaz();
    };
    okuyucu.readAsText(f, 'utf-8');
  };

  ['sertEsik', 'aniEsik', 'enAzSure'].forEach(id =>
    document.getElementById(id).addEventListener('change', () => {
      if (kayit.length) { olaylar = A.olaylariBul(kayit, ayarlar(), hizKayit.length ? hizKayit : null); listeYenile(); durumYaz(); }
      ciz();
    }));

  ciz();
  yarimKaliyiYukle();
  window.UYG = { get kayit() { return kayit; }, get olaylar() { return olaylar; },
                 yukle(metin) { const b = new Blob([metin]); const f = new File([b], 'test.csv');
                   const dt = new DataTransfer(); dt.items.add(f);
                   const g = document.getElementById('dosya'); g.files = dt.files;
                   g.dispatchEvent(new Event('change')); } };
})();
