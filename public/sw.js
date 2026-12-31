const CACHE_NAME = 'raees-player-shell-v4';
const FONT_CACHE = 'raees-player-fonts-v1';
const APP_SHELL = '/index.html';
const FONT_ORIGINS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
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

// The built index.html references every hashed bundle and stylesheet, so
// precaching what it links makes the app open offline right after install,
// not only after each file happened to be requested once.
async function precacheBuildAssets(cache) {
  const response = await fetch(APP_SHELL, { cache: 'no-store' });
  if (!response.ok) return;
  await cache.put(APP_SHELL, response.clone());
  const html = await response.text();
  const assetUrls = new Set();
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    assetUrls.add(match[1]);
  }
  await Promise.all(
    [...assetUrls].map((url) => cache.add(url).catch(() => {}))
  );
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(PRECACHE_ASSETS.map((url) => cache.add(url).catch(() => {})));
      await precacheBuildAssets(cache).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== FONT_CACHE)
            .map((key) => caches.delete(key))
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

// Google Fonts responses are cross-origin (opaque for font files), so they are
// cached separately and served cache-first to keep typography offline.
function handleFont(request) {
  return caches.open(FONT_CACHE).then((cache) =>
    cache.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && (response.ok || response.type === 'opaque')) {
          cache.put(request, response.clone());
        }
        return response;
      });
    })
  );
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
  if (FONT_ORIGINS.includes(url.origin)) {
    event.respondWith(handleFont(request));
    return;
  }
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
