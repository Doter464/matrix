// Offline support for both pages.
// Own files: network first, so an edit shows on the next reload; the cache answers
// when the network does not. Google Fonts: served from the cache, refreshed behind.
// precache.json lists every file the pages load (tests/offline.test.js checks it).

// On <user>.github.io every Pages site of the account shares one origin, so the
// worker only ever touches caches whose names carry its own prefix.
const PREFIX = 'matrix-';
const CACHE = `${PREFIX}v1`;
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const files = await (await fetch('precache.json', { cache: 'no-cache' })).json();
    const cache = await caches.open(CACHE);
    await cache.addAll(files);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const stale = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);
    await Promise.all(stale.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (FONT_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(event, request));
});

/** @param {Request} request */
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

/** @param {FetchEvent} event @param {Request} request */
async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => (response.ok || response.type === 'opaque' ? cache.put(request, response.clone()).then(() => response) : response))
    .catch(() => cached);
  if (!cached) return refresh;
  event.waitUntil(refresh);
  return cached;
}
