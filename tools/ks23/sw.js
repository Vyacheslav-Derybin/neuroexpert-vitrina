/* KS-2/КС-3: офлайн-кэш оболочки и движков (vendor) */
var CACHE = "ks23-v1";
var SHELL = [
  "/tools/ks23/",
  "/tools/ks23/kb.js?v=20261207",
  "/assets/fonts/fonts.css?v=20261208"
];
var VENDORS = [
  "/tools/ks23/vendor/tesseract.min.js",
  "/tools/ks23/vendor/worker.min.js",
  "/tools/ks23/vendor/core/tesseract-core-lstm.wasm.js",
  "/tools/ks23/vendor/core/tesseract-core-lstm.wasm",
  "/tools/ks23/vendor/lang/rus.traineddata.gz",
  "/tools/ks23/vendor/xlsx.full.min.js"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(
        SHELL.concat(VENDORS).map(function (u) {
          return c.add(u).catch(function () {});
        })
      );
    })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var path = url.pathname;
  var isAsset = path.indexOf("/tools/ks23/vendor/") === 0 ||
    path.indexOf("/tools/ks23/") === 0 ||
    path.indexOf("/assets/fonts/") === 0;
  if (!isAsset) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      }).catch(function () { return caches.match("/tools/ks23/", { ignoreSearch: true }); });
    })
  );
});
