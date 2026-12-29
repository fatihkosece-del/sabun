// Cache only this app; leave recipe data in localStorage untouched.
const CACHE = 'ltsoapclc-sabun-v2';
const OLD_CACHES = ['sabun-v1'];
const scope = new URL(self.registration.scope);
const files = ['index.html', 'index%20.html', 'index%202.html', 'index%203.html', 'Sabunindex1.html',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const urls = files.map(path => new URL(path, scope).href);
const index = new URL('index.html', scope).href;
const pageKeys = new Set(urls.filter(url => url.endsWith('.html')));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all(OLD_CACHES.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  url.search = '';
  url.hash = '';
  const key = url.href === scope.href ? index : url.href;
  if (!urls.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (pageKeys.has(key)) {
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(key, response.clone());
          return response;
        }
        return (await cache.match(key)) || response;
      } catch (error) {
        return (await cache.match(key)) || Response.error();
      }
    }
    const cached = await cache.match(key);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  })());
});
