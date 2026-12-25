/* Витрина: реальный счётчик просмотров/посетителей и журнал клиентских ошибок.
 * Работает только на боевом домене ai-deryabin.ru, данные шлёт в свой Worker:
 *   POST /api/hit           — просмотр страницы (уникальный посетитель по cookie vuid)
 *   POST /api/client-error  — ошибка JS на странице (не чаще 3 за загрузку)
 * Ничего не блокирует, не читает персональные данные, молча падает при сбое сети. */
(function () {
  "use strict";
  try {
    var host = location.hostname;
    if (!/(^|\.)ai-deryabin\.ru$/.test(host)) return;
    if (!window.fetch) return;
    var base = "https://ai-deryabin.ru";

    function post(path, payload) {
      try {
        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          var blob = new Blob([body], { type: "application/json" });
          if (navigator.sendBeacon(base + path, blob)) return;
        }
        fetch(base + path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: body,
          credentials: "include",
          keepalive: true,
          mode: "cors"
        }).catch(function () {});
      } catch (e) {}
    }

    // 1. Просмотр страницы
    post("/api/hit", {
      p: location.pathname || "/",
      r: document.referrer || ""
    });

    // 2. Клиентские ошибки (реальные отказы интерфейса)
    var sent = 0;
    var seen = {};
    function report(message, source, line) {
      try {
        if (sent >= 3) return;
        var text = String(message || "").slice(0, 280);
        if (!text) return;
        var key = text + "|" + String(source || "") + "|" + String(line || "");
        if (seen[key]) return;
        seen[key] = 1;
        sent += 1;
        post("/api/client-error", {
          message: text,
          page: location.pathname || "/",
          source: String(source || ""),
          line: Number(line) || 0
        });
      } catch (e) {}
    }
    window.addEventListener("error", function (ev) {
      if (ev && ev.target && ev.target !== window && ev.target.tagName) {
        var tag = String(ev.target.tagName).toLowerCase();
        if (tag === "script" || tag === "link" || tag === "img") {
          report("resource failed: " + tag + " " + String(ev.target.src || ev.target.href || "").split("?")[0].slice(-80), location.href, 0);
        }
        return;
      }
      report((ev && ev.message) || "unknown error", (ev && ev.filename) || "", (ev && ev.lineno) || 0);
    }, true);
    window.addEventListener("unhandledrejection", function (ev) {
      var r = ev && ev.reason;
      report("unhandledrejection: " + ((r && r.message) || String(r || "")), location.href, 0);
    });
  } catch (e) {}
})();
