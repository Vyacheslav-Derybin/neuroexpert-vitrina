/* Дерябин · общие помощники инструментов и демо (ТЗ 07).
   Формат сумм и чисел, выгрузка CSV, сообщения, прогресс, потеря сети. */
(function () {
  "use strict";

  var nf0 = null;
  var nf2 = null;
  try {
    nf0 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
    nf2 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  } catch (e) {
    nf0 = nf2 = null;
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function number(value, digits) {
    var n = Number(value);
    if (!isFinite(n)) return "—";
    if (nf2 && nf0) return (digits === 2 ? nf2 : nf0).format(n);
    return String(digits === 2 ? Math.round(n * 100) / 100 : Math.round(n));
  }

  function money(value, digits) {
    var n = Number(value);
    if (!isFinite(n)) return "—";
    return number(n, digits === 2 ? 2 : 0) + "\u00A0₽";
  }

  function csvCell(value) {
    var s = value == null ? "" : String(value);
    if (/[;"\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function downloadCsv(name, rows) {
    var lines = rows.map(function (row) {
      return row.map(csvCell).join(";");
    });
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return rows.length > 0 ? rows.length - 1 : 0;
  }

  var ICONS = {
    info: "dy-i-info",
    ok: "dy-i-check",
    error: "dy-i-alert"
  };

  function notify(host, kind, title, text) {
    if (!host) return;
    var tone = kind === "ok" || kind === "error" ? kind : "info";
    host.className = "ds-message ds-message--" + tone;
    host.setAttribute("role", tone === "error" ? "alert" : "status");
    host.innerHTML = '<svg class="dy-icon ds-message__icon" aria-hidden="true"><use href="#' + (ICONS[tone] || ICONS.info) + '"></use></svg>' +
      '<div class="ds-message__body">' +
      (title ? '<div class="ds-message__title">' + esc(title) + '</div>' : "") +
      (text ? '<span>' + esc(text) + '</span>' : "") +
      "</div>";
    host.hidden = false;
  }

  function clearNotify(host) {
    if (!host) return;
    host.hidden = true;
    host.innerHTML = "";
  }

  function progress(host, value, label) {
    if (!host) return;
    if (value == null) {
      host.hidden = true;
      host.setAttribute("data-value", "0");
      var bar = host.querySelector(".ds-progress__bar");
      if (bar) bar.style.width = "0%";
      return;
    }
    host.hidden = false;
    var pct = Math.max(0, Math.min(100, Math.round(value)));
    host.setAttribute("data-value", String(pct));
    var fill = host.querySelector(".ds-progress__bar");
    if (fill) fill.style.width = pct + "%";
    var text = host.querySelector(".ds-progress__label");
    if (text && label) text.textContent = label;
  }

  function burstProgress(host, label, done) {
    if (!host) { if (done) done(); return; }
    progress(host, 15, label || "Готовим файл…");
    window.setTimeout(function () { progress(host, 70, label || "Готовим файл…"); }, 120);
    window.setTimeout(function () {
      progress(host, 100, "Готово");
      if (done) done();
      window.setTimeout(function () { progress(host, null); }, 1200);
    }, 320);
  }

  function offlineWatcher(host) {
    if (!host) return;
    function showOffline() {
      if (navigator.onLine === false) {
        notify(host, "info", "Соединение потеряно", "Данные уже загружены в браузере: поиск, расчёт и выгрузка продолжают работать.");
      }
    }
    window.addEventListener("offline", showOffline);
    window.addEventListener("online", function () {
      if (host.getAttribute("role") === "status" && /Соединение потеряно/.test(host.textContent || "")) {
        notify(host, "ok", "Соединение восстановлено", "Можно продолжать работу.");
        window.setTimeout(function () { clearNotify(host); }, 3500);
      }
    });
    showOffline();
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var self = this;
      var args = arguments;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { fn.apply(self, args); }, wait || 120);
    };
  }

  window.DSTools = {
    esc: esc,
    number: number,
    money: money,
    csvCell: csvCell,
    downloadCsv: downloadCsv,
    notify: notify,
    clearNotify: clearNotify,
    progress: progress,
    burstProgress: burstProgress,
    offlineWatcher: offlineWatcher,
    debounce: debounce
  };
})();
