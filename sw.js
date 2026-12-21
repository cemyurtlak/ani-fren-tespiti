// Servis çalışanı: uygulama dosyalarını önbelleğe alır, her açılışta önce ağdan (yeni sürüm) dener.
// Ağ yoksa önbellekteki sürüm açılır. Sürüm değişince eski önbellek silinir.
const SURUM = 'ani-fren-v3';
const DOSYALAR = ['./', './index.html', './js/algoritma.js', './js/uygulama.js',
                  './manifest.webmanifest', './ikon-192.png', './ikon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(anahtarlar => Promise.all(anahtarlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(yanit => {
        const kopya = yanit.clone();
        caches.open(SURUM).then(c => c.put(e.request, kopya));
        return yanit;
      })
      .catch(() => caches.match(e.request))
  );
});
