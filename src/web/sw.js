// Keeps the game on the device so it opens with no connection. __VERSION__ and __FILES__ are filled in by tools/build.mjs.
const CACHE = 'fluff-stop-__VERSION__',
  FILES = __FILES__;
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(keys.filter(k => k.startsWith('fluff-stop-') && k !== CACHE).map(k => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
);
// The saved copy opens at once. A new version is fetched behind it and is used the next time the game opens.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches
      .open(CACHE)
      .then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }))
      .then(hit => hit || fetch(e.request)),
  );
});
