const CACHE_NAME = 'internalsign-static-v1.0.0';
const ASSETS = [
  './',
  './index.html',
  './css/style.css?v=1.0.0',
  './js/config.js?v=1.0.0',
  './js/ikon.js?v=1.0.0',
  './js/demo.js?v=1.0.0',
  './js/api.js?v=1.0.0',
  './js/charts.js?v=1.0.0',
  './js/crypto-pdf.js?v=1.0.0',
  './js/app.js?v=1.0.0'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  // ATURAN WAJIB: Jangan pernah meng-cache panggilan API GAS atau POST
  if (e.request.method !== 'GET' || url.includes('script.google.com') || url.includes('script.googleusercontent.com')) {
    return;
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const net = fetch(e.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
