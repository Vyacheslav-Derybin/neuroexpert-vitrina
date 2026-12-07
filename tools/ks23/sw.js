/* KS-2/КС-3: офлайн-кэш.HTML — network-first (свежая версия), vendor — cache-first (тяжёлый и неизменный) */
var CACHE = "ks23-v2";
var VENDORS = [
  "/tools/ks23/vendor/tesseract.min.js",
  "/tools/ks23/vendor/worker.min.js",
  "/tools/ks23/vendor/core/tesseract-core-lstm.wasm.js",
  "/tools/ks23/vendor/core/tesseract-core-lstm.wasm",
  "/tools/ks23/vendor/lang/rus.traineddata.gz",
  "/tools/ks23/vendor/xlsx.full.min.js",
  "/tools/ks23/kb.js",
  "/tools/ks23/manifest.webmanifest",
  "/assets/fonts/fonts.css",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/assets/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(
        VENDORS.map(function (u) { return c.add(u).catch(function () {}); })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var path = url.pathname;
  var isVendor = path.indexOf("/tools/ks23/vendor/") === 0;
  var isDoc = req.mode === "navigate" || (req.headers.get("accept") || "").indexOf("text/html") >= 0;

  if (isVendor) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
          return res;
        });
      })
    );
    return;
  }

  if (isDoc || path.indexOf("/tools/ks23/") === 0 || path.indexOf("/assets/") === 0) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match("/tools/ks23/", { ignoreSearch: true });
        });
      })
    );
  }
});
