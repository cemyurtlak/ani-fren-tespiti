// Olayları ve alarm anındaki kare görüntüsünü Apps Script'e gönderir.
// Gönderilemeyen kayıtlar telefonda (localStorage) sıraya alınır ve sonraki denemede tekrar gönderilir.
(function () {
  const KUYRUK_ANAHTAR = 'fren-kuyruk';

  function kuyruk() {
    try { return JSON.parse(localStorage.getItem(KUYRUK_ANAHTAR) || '[]'); } catch (e) { return []; }
  }
  function kuyrukYaz(liste) {
    try { localStorage.setItem(KUYRUK_ANAHTAR, JSON.stringify(liste)); } catch (e) {}
  }

  // Video karesini küçük JPEG olarak al (veri boyutunu düşük tutmak için)
  function kareAl(video) {
    if (!video || video.readyState < 2) return null;
    const c = document.createElement('canvas');
    const oran = Math.min(1, 640 / video.videoWidth);
    c.width = Math.round(video.videoWidth * oran); c.height = Math.round(video.videoHeight * oran);
    c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.7);
  }

  async function gonder(kayit) {
    const r = await fetch(window.KAYIT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // önbellek ön kontrolünü (preflight) önler
      body: JSON.stringify(kayit),
    });
    const v = await r.json();
    if (!v.ok) throw new Error(v.hata || 'kayıt reddedildi');
    return v;
  }

  // Kuyruktaki tüm kayıtları sırayla göndermeyi dener
  async function kuyrugaGonder() {
    if (!window.KAYIT_URL) return;
    let liste = kuyruk();
    while (liste.length) {
      try { await gonder(liste[0]); liste.shift(); kuyrukYaz(liste); }
      catch (e) { break; } // ağ yok; sonra tekrar denenecek
    }
  }

  // Bir olayı kaydet: önce kuyruğa koy, sonra göndermeyi dene
  function olayKaydet(olay, grup, video) {
    if (!window.KAYIT_URL) return;
    const kayit = {
      token: window.KAYIT_TOKEN || '',
      grup: grup || '',
      zaman: new Date().toISOString(),
      saat_sn: olay.t.toFixed(2),
      oran: olay.oran,
      kirmiziArtis: olay.kirmiziArtis,
      alan: olay.alan,
      kirmizi: olay.kirmizi,
      goruntu: kareAl(video),
    };
    const liste = kuyruk(); liste.push(kayit); kuyrukYaz(liste);
    kuyrugaGonder();
  }

  window.FrenKayit = { olayKaydet, kuyrugaGonder, bekleyen: () => kuyruk().length };
  window.addEventListener('online', kuyrugaGonder);
})();
