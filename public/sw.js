const CACHE_NAME = 'ah-images-v1';
const PRECACHE = [
  '/images/tapone/card-cover.svg',
  '/images/tapone/gf1.webp',
  '/images/tapone/gf2.webp',
  '/images/tapone/gf3.webp',
  '/images/tapone/gf4.webp',
  '/images/tapone/gf5.webp',
  '/images/tapone/gf6.webp',
  '/images/tapone/gf7.webp',
  '/images/tapone/gf8.webp',
  '/images/tapone/gf9.webp',
  '/images/tapone/gf10.webp',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => null)
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => (k === CACHE_NAME ? null : caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only cache local image assets
  const isLocal = url.origin === self.location.origin;
  const isImage = req.destination === 'image' || url.pathname.startsWith('/images/');
  if (!isLocal || !isImage) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone)).catch(() => {});
          return res;
        })
        .catch(() => cached || Response.error());
    })
  );
});
