// The build script generates a content-specific cache name and the exact app file list.
const cacheName = 'raahi-shell-__VERSION__';
const paths = __ASSETS__;
const appUrl = path => new URL(path, self.registration.scope).href;
const assets = new Set(paths.map(appUrl));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...assets])));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('raahi-shell-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const root = appUrl('./');
  const path = request.mode === 'navigate' && url.href.split(/[?#]/)[0] === root ? appUrl('./index.html') : url.href;
  if (!assets.has(path)) return;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(path)) || fetch(request)));
});
