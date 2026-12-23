// Olayları ve alarm anındaki kare görüntüsünü Apps Script'e gönderir.
// Gönderilemeyen kayıtlar telefonda (localStorage) sıraya alınır; internet gelince,
// uygulama yeniden açılınca ya da yeni olay olunca tekrar gönderilir.
(function () {
  const KUYRUK_ANAHTAR = 'fren-kuyruk';
  const AZAMI_KAYIT = 300;       // kuyrukta en fazla bu kadar kayıt tutulur
  let gonderiliyor = false;      // aynı anda iki gönderim döngüsü çalışmasın (çift kayıt olmasın)

  function kuyruk() {
    try { return JSON.parse(localStorage.getItem(KUYRUK_ANAHTAR) || '[]'); } catch (e) { return []; }
  }

  // Telefon hafızası dolarsa önce en eski kayıtların görüntülerini at; ölçüm verisi korunur
  function kuyrukYaz(liste) {
    while (liste.length > AZAMI_KAYIT) liste.shift();
    for (let deneme = 0; deneme <= liste.length; deneme++) {
      try { localStorage.setItem(KUYRUK_ANAHTAR, JSON.stringify(liste)); return true; }
      catch (e) {
        const resimli = liste.find(k => k.goruntu);
        if (resimli) resimli.goruntu = '';
        else if (liste.length > 1) liste.shift();
        else return false;
      }
    }
    return false;
  }

  // Video karesini küçük JPEG olarak al (veri boyutunu düşük tutmak için)
  function kareAl(video) {
    try {
      if (!video || video.readyState < 2 || !video.videoWidth) return '';
      const c = document.createElement('canvas');
      const oran = Math.min(1, 640 / video.videoWidth);
      c.width = Math.round(video.videoWidth * oran); c.height = Math.round(video.videoHeight * oran);
      c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.7);
    } catch (e) { return ''; }
  }

  async function gonder(kayit) {
    const r = await fetch(window.KAYIT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // CORS ön kontrolünü (preflight) önler
      body: JSON.stringify(kayit),
    });
    const v = await r.json();
    if (!v.ok) throw new Error(v.hata || 'kayıt reddedildi');
    return v;
  }

  // Kuyruktaki kayıtları sırayla göndermeyi dener (aynı anda tek döngü)
  async function kuyrugaGonder() {
    if (!window.KAYIT_URL || gonderiliyor) return;
    if (navigator.onLine === false) return;
    gonderiliyor = true;
    try {
      while (true) {
        const liste = kuyruk();
        if (!liste.length) break;
        const ilk = liste[0];
        try { await gonder(ilk); }
        catch (e) { break; }                // ağ yok ya da sunucu hatası; sonra tekrar denenecek
        const guncel = kuyruk();            // gönderim sırasında yeni kayıt eklenmiş olabilir
        if (guncel.length && guncel[0].id === ilk.id) { guncel.shift(); kuyrukYaz(guncel); }
      }
    } finally { gonderiliyor = false; }
  }

  // Bir olayı kaydet: önce kuyruğa koy, sonra göndermeyi dene
  function olayKaydet(olay, grup, video) {
    if (!window.KAYIT_URL) return;
    const kayit = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      token: window.KAYIT_TOKEN || '',
      grup: grup || '',
      zaman: olay.zaman || new Date().toISOString(),   // olayın gerçek zamanı (geç gönderilse de)
      saat_sn: olay.t.toFixed(2),
      oran: olay.oran,
      kirmiziArtis: olay.kirmiziArtis,
      alan: olay.alan,
      kirmizi: olay.kirmizi,
      ttc: olay.ttc,
      frenOnce: olay.frenOnce,
      goruntu: kareAl(video),
    };
    const liste = kuyruk(); liste.push(kayit); kuyrukYaz(liste);
    kuyrugaGonder();
  }

  // Oturumun ham ölçüm verisini (her kare) gönder. Aynı oturum kuyrukta varsa yenisiyle değiştirilir;
  // Drive'da da aynı dosyanın üzerine yazılır. Böylece periyodik gönderimler çoğalmaz.
  function hamGonder(oturum, grup, csv, ozet) {
    if (!window.KAYIT_URL) return;
    const id = 'ham_' + oturum;
    const liste = kuyruk().filter(k => k.id !== id);
    liste.push({ id, tur: 'ham', token: window.KAYIT_TOKEN || '', oturum, grup: grup || '', csv, ozet });
    kuyrukYaz(liste);
    kuyrugaGonder();
  }

  window.FrenKayit = { olayKaydet, hamGonder, kuyrugaGonder, bekleyen: () => kuyruk().length };
  window.addEventListener('online', kuyrugaGonder);
  window.addEventListener('load', () => setTimeout(kuyrugaGonder, 2000)); // önceki oturumdan kalanlar
})();
