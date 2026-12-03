/* The build embeds the same version in this worker and its offline manifest. */
const VERSION = '__MOVEMOVE_BUILD_VERSION__';
const PREFIX = 'movemove-coach-';
const CACHE_NAME = PREFIX + VERSION;
const PACK_CACHE = CACHE_NAME + '-packs';

self.addEventListener('install', event => event.waitUntil((async () => {
  const response = await fetch('/offline-manifest.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Offline manifest unavailable');
  const manifest = await response.clone().json();
  if (manifest.version !== VERSION || !Array.isArray(manifest.files)) throw new Error('Offline build version mismatch');
  const urls = manifest.files.map(file => {
    const url = new URL(file, self.location.origin);
    if (url.origin !== self.location.origin) throw new Error('Invalid offline asset origin');
    return new Request(url, { cache: 'reload' });
  });
  const cache = await caches.open(CACHE_NAME);
  try {
    await cache.addAll(urls);
    await cache.put('/offline-manifest.json', response);
  } catch (error) {
    await caches.delete(CACHE_NAME);
    throw error;
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE_NAME && key !== PACK_CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const pack = await caches.match(request, { cacheName: PACK_CACHE });
    if (pack) return pack;
    try {
      return await fetch(request);
    } catch {
      if (request.mode === 'navigate' && (url.pathname === '/app' || url.pathname.startsWith('/app/'))) {
        const app = await cache.match('/app/');
        if (app) return app;
      }
      return new Response('Recurso não disponível offline', { status: 503 });
    }
  })());
});
