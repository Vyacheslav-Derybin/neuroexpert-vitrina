/* КС Автоматизация: service worker (офлайн-оболочка).
   Стратегия: навигации — сеть, офлайн — кэш оболочки; статика с хэшами
   (_next/static) — кэш-первым. Данные приложения на сервере не хранятся,
   в SW только статические файлы сборки. Версию поднимать при смене стратегии. */
const CACHE = 'ks-pwa-v7';
// SW может лежать под basePath (/demo/ks/sw.js на витрине): префикс из своего URL.
const BP = self.location.pathname.replace(/\/sw\.js$/, '');
const SHELL = [`${BP}/`, `${BP}/cabinet/`, `${BP}/demo/`, `${BP}/manifest.webmanifest`, `${BP}/icon-192.png`, `${BP}/icon-512.png`, `${BP}/maskable-512.png`];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match(`${BP}/`))),
    );
    return;
  }

  if (
    url.pathname.startsWith(`${BP}/_next/static/`) ||
    url.pathname.startsWith(`${BP}/hero/`) ||
    url.pathname.startsWith(`${BP}/ocr/`)
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          // cache: 'reload' — обойти старый HTTP-кэш браузера (у чанков max-age 30 дней):
          // после смены CSP старые копии с прежним заголовком ломали SQLite WASM.
          fetch(new Request(request, { cache: 'reload' })).then((response) => {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
  }
});
