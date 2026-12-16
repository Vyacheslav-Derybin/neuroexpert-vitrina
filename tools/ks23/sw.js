/* Старый service worker страницы /tools/ks23/ выведен из работы:
   чистит кэши и снимает регистрацию, чтобы вернувшиеся посетители
   получили редирект на новый интерфейс /demo/ks/. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.registration.unregister();
      const list = await self.clients.matchAll({ type: "window" });
      list.forEach((client) => client.navigate(client.url));
    } catch (e) {}
  })());
});
