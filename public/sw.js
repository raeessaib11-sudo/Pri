const CACHE_NAME = 'raees-player-shell-v3';
const APP_SHELL = '/index.html';
const PRECACHE_ASSETS = [
  '/',
  APP_SHELL,
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function putInCache(request, response) {
  if (response && response.status === 200 && response.type === 'basic') {
    const copy = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
  }
  return response;
}

// Network-first for page loads so a new deploy is picked up immediately;
// a stale cached index.html would reference hashed bundles that no longer exist.
function handleNavigation(request) {
  return fetch(request)
    .then((response) => {
      if (response && response.status === 200) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(APP_SHELL, copy));
      }
      return response;
    })
    .catch(() =>
      caches.match(APP_SHELL).then((cached) => cached || caches.match('/'))
    );
}

// Vite's hashed bundles never change, so the cache can always win.
function handleImmutableAsset(request) {
  return caches
    .match(request)
    .then((cached) => cached || fetch(request).then((res) => putInCache(request, res)));
}

function handleStaleWhileRevalidate(request) {
  return caches.match(request).then((cached) => {
    const network = fetch(request)
      .then((res) => putInCache(request, res))
      .catch(() => cached);
    return cached || network;
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // Let the browser handle audio/video byte-range streaming natively.
  if (request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(handleImmutableAsset(request));
    return;
  }

  event.respondWith(handleStaleWhileRevalidate(request));
});
