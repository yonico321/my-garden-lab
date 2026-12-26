const APP_VERSION = '2.0.0';
const CACHE_NAME = `garden-lab-pwa-v${APP_VERSION}`;
const CORE_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './favicon.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      let urlsToCache = [...CORE_SHELL];
      try {
        const res = await fetch('./sw-assets.json', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.assets)) {
            urlsToCache = Array.from(new Set([...urlsToCache, ...data.assets]));
          }
        }
      } catch {
        // Dev mode without sw-assets.json
      }
      await Promise.allSettled(
        urlsToCache.map((url) =>
          cache.add(new Request(url, { cache: 'reload' }))
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Navigation & manifest requests: Network-first (bypassing stale HTTP disk cache) with offline fallback
  if (
    request.mode === 'navigate' ||
    url.pathname.endsWith('/manifest.json') ||
    url.pathname.endsWith('/sw-assets.json')
  ) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request, { cache: 'no-cache' });
          if (networkResponse && networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            if (request.mode === 'navigate') {
              cache.put('./index.html', networkResponse.clone());
            } else {
              cache.put(request, networkResponse.clone());
            }
          }
          return networkResponse;
        } catch {
          const cached =
            (await caches.match(request)) ||
            (await caches.match('./index.html')) ||
            (await caches.match('./'));
          return cached || Response.error();
        }
      })()
    );
    return;
  }

  // Static hashed assets & icons: Stale-While-Revalidate for instant offline loading
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      const fetchPromise = fetch(request)
        .then(async (networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })()
  );
});
