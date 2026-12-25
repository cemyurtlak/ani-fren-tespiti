const CACHE = 'onfren-v11';
const DOSYALAR = ['./', './index.html', './js/fren.js', './js/app.js', './js/config.js', './js/kayit.js',
  './manifest.webmanifest', './ikon-192.png', './ikon-512.png'];
// Önbelleğe alınabilecek dış kaynaklar: kütüphaneler (jsDelivr) ve model dosyaları (Google depolama)
const DIS_KAYNAK = ['https://cdn.jsdelivr.net/', 'https://storage.googleapis.com/', 'https://tfhub.dev/', 'https://www.kaggle.com/'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const istek = e.request;
  // Yalnızca GET isteklerini ele al; kayıt gönderimi (POST, Apps Script) doğrudan ağa gider
  if (istek.method !== 'GET') return;
  const ayniKaynak = istek.url.startsWith(self.location.origin);
  if (!ayniKaynak && !DIS_KAYNAK.some(o => istek.url.startsWith(o))) return;
  // Ağ öncelikli: güncel sürüm gelsin; çevrimdışıysa önbellek
  e.respondWith(
    fetch(istek).then(r => {
      if (r && (r.ok || r.type === 'opaque')) { const k = r.clone(); caches.open(CACHE).then(c => c.put(istek, k)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(istek))
  );
});
