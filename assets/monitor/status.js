/**
 * Статус-дашборд витрины — status.js
 * Загружает /api/status, отрисовывает данные, автообновляет каждые 60 с.
 * Безопасность: textContent для данных API, никаких innerHTML.
 */
(function () {
  "use strict";

  const API_URL = "/api/status";
  const REFRESH_INTERVAL = 60000;
  const STALE_THRESHOLD = 45 * 60 * 1000; // 45 минут

  // DOM-элементы
  const $refresh = document.getElementById("st-refresh");
  const $ago = document.getElementById("st-ago");
  const $overall = document.getElementById("st-overall");
  const $overallText = document.getElementById("st-overall-text");
  const $generated = document.getElementById("st-generated");
  const $summary = document.getElementById("st-summary");
  const $routesTotal = document.getElementById("st-routes-total");
  const $routesOk = document.getElementById("st-routes-ok");
  const $routesFailed = document.getElementById("st-routes-failed");
  const $avgMs = document.getElementById("st-avg-ms");
  const $maxMs = document.getElementById("st-max-ms");
  const $checksBody = document.getElementById("st-checks-body");
  const $worker = document.getElementById("st-worker");
  const $workerVersion = document.getElementById("st-worker-version");
  const $workerModel = document.getElementById("st-worker-model");
  const $workerFlags = document.getElementById("st-worker-flags");
  const $traffic = document.getElementById("st-traffic");
  const $cfRequests = document.getElementById("st-cf-requests");
  const $cfPageviews = document.getElementById("st-cf-pageviews");
  const $cfCache = document.getElementById("st-cf-cache");
  const $cf5xx = document.getElementById("st-cf-5xx");
  const $spark = document.getElementById("st-spark");
  const $cfCountries = document.getElementById("st-cf-countries");
  const $visits = document.getElementById("st-visits");
  const $visTodayUv = document.getElementById("st-vis-today-uv");
  const $visTodayPv = document.getElementById("st-vis-today-pv");
  const $vis7dUv = document.getElementById("st-vis-7d-uv");
  const $vis7dPv = document.getElementById("st-vis-7d-pv");
  const $visBars = document.getElementById("st-vis-bars");
  const $visPages = document.getElementById("st-vis-pages");
  const $visRefs = document.getElementById("st-vis-refs");
  const $visCountries = document.getElementById("st-vis-countries");
  const $visNote = document.getElementById("st-vis-note");
  const $seo = document.getElementById("st-seo");
  const $gscIndexed = document.getElementById("st-gsc-indexed");
  const $gscNotIndexed = document.getElementById("st-gsc-not-indexed");
  const $gscImpressions = document.getElementById("st-gsc-impressions");
  const $gscClicks = document.getElementById("st-gsc-clicks");
  const $gscReasons = document.getElementById("st-gsc-reasons");
  const $yandex = document.getElementById("st-yandex");
  const $leads = document.getElementById("st-leads");
  const $leadsToday = document.getElementById("st-leads-today");
  const $leads7d = document.getElementById("st-leads-7d");
  const $leadsLast = document.getElementById("st-leads-last");
  const $errors = document.getElementById("st-errors");
  const $errors24h = document.getElementById("st-errors-24h");
  const $errorsList = document.getElementById("st-errors-list");
  const $incidents = document.getElementById("st-incidents");
  const $errorBanner = document.getElementById("st-error-banner");
  const $errorMsg = document.getElementById("st-error-msg");
  const $retry = document.getElementById("st-retry");
  const $staleBanner = document.getElementById("st-stale-banner");

  let lastFetch = null;
  let refreshTimer = null;
  let agoTimer = null;

  // Утилиты
  function safe(val, fallback) {
    return val != null ? String(val) : fallback;
  }

  function formatNum(val) {
    if (val == null) return "—";
    return Number(val).toLocaleString("ru-RU");
  }

  function formatPct(val) {
    if (val == null) return "—";
    return Number(val).toFixed(1) + "%";
  }

  function formatDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      return d.toLocaleString("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  }

  function formatRelative(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      const now = Date.now();
      const diff = now - d.getTime();
      if (diff < 60000) return "только что";
      if (diff < 3600000) return Math.floor(diff / 60000) + " мин назад";
      if (diff < 86400000) return Math.floor(diff / 3600000) + " ч назад";
      return formatDate(iso);
    } catch {
      return "—";
    }
  }

  function isStale(iso) {
    if (!iso) return false;
    try {
      const d = new Date(iso);
      return Date.now() - d.getTime() > STALE_THRESHOLD;
    } catch {
      return false;
    }
  }

  function removeSkeleton(el) {
    if (el) {
      el.classList.remove("st-skeleton");
      el.removeAttribute("aria-busy");
    }
  }

  function showError(msg) {
    $errorMsg.textContent = msg || "Не удалось загрузить данные";
    $errorBanner.hidden = false;
  }

  function hideError() {
    $errorBanner.hidden = true;
  }

  function showStale(show) {
    $staleBanner.hidden = !show;
  }

  // Спарклайн SVG
  function drawSparkline(daily) {
    $spark.innerHTML = "";
    if (!daily || !daily.length) return;

    const values = daily.map((d) => d.requests ?? 0);
    const max = Math.max(...values, 1);
    const len = values.length;
    const width = 200;
    const height = 40;
    const padding = 2;

    const points = values.map((v, i) => {
      const x = (i / (len - 1 || 1)) * (width - padding * 2) + padding;
      const y = height - padding - (v / max) * (height - padding * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    // Область под линией
    const areaPoints = [
      `${padding},${height - padding}`,
      ...points,
      `${width - padding},${height - padding}`,
    ].join(" ");

    const area = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    area.setAttribute("points", areaPoints);
    area.setAttribute("class", "st-spark-area");
    $spark.appendChild(area);

    // Линия
    const line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    line.setAttribute("points", points.join(" "));
    line.setAttribute("class", "st-spark-line");
    $spark.appendChild(line);
  }

  // Посещаемость: реальные данные собственного счётчика (D1 /api/hit)
  function fillVisList(el, items, keyField, emptyText) {
    el.innerHTML = "";
    if (!items || !items.length) {
      const li = document.createElement("li");
      li.textContent = emptyText;
      el.appendChild(li);
      return;
    }
    for (const it of items.slice(0, 5)) {
      const li = document.createElement("li");
      const k = document.createElement("span");
      k.className = "st-vis-k";
      k.textContent = safe(it[keyField], "—");
      k.title = k.textContent;
      const v = document.createElement("span");
      v.className = "st-vis-v";
      v.textContent = formatNum(it.pv);
      li.appendChild(k);
      li.appendChild(v);
      el.appendChild(li);
    }
  }

  function renderVisits(v) {
    $visBars.innerHTML = "";
    if (!v) {
      $visTodayUv.textContent = "—";
      $visTodayPv.textContent = "—";
      $vis7dUv.textContent = "—";
      $vis7dPv.textContent = "—";
      fillVisList($visPages, [], "path", "нет данных");
      fillVisList($visRefs, [], "host", "нет данных");
      fillVisList($visCountries, [], "code", "нет данных");
      $visNote.textContent = "Счётчик ещё не накопил данные: цифры появятся после первых просмотров страниц витрины.";
      removeSkeleton($visits);
      return;
    }
    const today = v.today || {};
    const last7 = v.last7d || {};
    $visTodayUv.textContent = formatNum(today.uv);
    $visTodayPv.textContent = formatNum(today.pv);
    $vis7dUv.textContent = formatNum(last7.uv);
    $vis7dPv.textContent = formatNum(last7.pv);

    const daily = Array.isArray(v.daily) ? v.daily : [];
    if (daily.length) {
      const max = Math.max(1, ...daily.map((d) => Math.max(Number(d.pv) || 0, Number(d.uv) || 0)));
      for (const d of daily) {
        const pv = Number(d.pv) || 0;
        const uv = Number(d.uv) || 0;
        const dateStr = String(d.date || "");
        const col = document.createElement("div");
        col.className = "st-vis-col";

        const pair = document.createElement("div");
        pair.className = "st-vis-pair";

        const bPv = document.createElement("span");
        bPv.className = "st-vis-bar st-vis-bar-pv";
        bPv.style.height = Math.max(2, Math.round((pv / max) * 100)) + "%";
        bPv.title = `${dateStr}: просмотры ${pv}`;
        pair.appendChild(bPv);

        const bUv = document.createElement("span");
        bUv.className = "st-vis-bar st-vis-bar-uv";
        bUv.style.height = Math.max(2, Math.round((uv / max) * 100)) + "%";
        bUv.title = `${dateStr}: посетители ${uv}`;
        pair.appendChild(bUv);

        col.appendChild(pair);

        const day = document.createElement("span");
        day.className = "st-vis-day";
        day.textContent = dateStr.length >= 10 ? dateStr.slice(8, 10) + "." + dateStr.slice(5, 7) : dateStr || "—";
        col.appendChild(day);
        $visBars.appendChild(col);
      }
    }

    fillVisList($visPages, v.top_pages, "path", "Пока нет данных");
    fillVisList($visRefs, v.top_referrers, "host", "Прямые заходы");
    fillVisList($visCountries, v.top_countries, "code", "Пока нет данных");

    const notes = [];
    if (v.last_visit_at) notes.push("Последний визит: " + formatRelative(v.last_visit_at));
    notes.push("Собственный счётчик витрины: посетитель = уникальный cookie на устройстве, без персональных данных.");
    $visNote.textContent = notes.join(" · ");
    removeSkeleton($visits);
  }

  // Рендер данных
  function render(data) {
    hideError();

    // Общий статус
    const badge = $overall.querySelector(".st-overall-badge");
    const status = data.overall ?? "loading";
    badge.setAttribute("data-status", status);
    badge.setAttribute("aria-label", "Статус: " + status);

    const statusMap = { ok: "Всё работает", warn: "Есть проблемы", down: "Недоступен" };
    $overallText.textContent = statusMap[status] ?? "Неизвестно";
    $generated.textContent = formatDate(data.generated_at);
    removeSkeleton($overall);

    // Устаревание
    showStale(data.stale || isStale(data.generated_at));

    // Сводка
    const s = data.summary || {};
    $routesTotal.textContent = formatNum(s.routes_total);
    $routesOk.textContent = formatNum(s.routes_ok);
    $routesFailed.textContent = formatNum(s.failed);
    $avgMs.textContent = formatNum(s.avg_ms);
    $maxMs.textContent = formatNum(s.max_ms);
    removeSkeleton($summary);

    // Маршруты
    $checksBody.innerHTML = "";
    const checks = data.checks || [];
    if (checks.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.setAttribute("colspan", "4");
      td.textContent = "Нет данных";
      tr.appendChild(td);
      $checksBody.appendChild(tr);
    } else {
      for (const c of checks) {
        const tr = document.createElement("tr");

        const tdName = document.createElement("td");
        tdName.textContent = safe(c.name, "—");
        tr.appendChild(tdName);

        const tdStatus = document.createElement("td");
        tdStatus.textContent = safe(c.status, "—");
        tr.appendChild(tdStatus);

        const tdMs = document.createElement("td");
        tdMs.textContent = formatNum(c.ms);
        tr.appendChild(tdMs);

        const tdOk = document.createElement("td");
        tdOk.textContent = c.ok ? "✓" : "✗";
        tdOk.setAttribute("data-ok", String(!!c.ok));
        tr.appendChild(tdOk);

        $checksBody.appendChild(tr);
      }
    }
    $checksBody.parentElement.classList.remove("st-skeleton");

    // Воркер
    const w = data.worker || {};
    $workerVersion.textContent = safe(w.version, "—");
    $workerModel.textContent = safe(w.model, "—");
    if (w.flags) {
      const flagList = Object.entries(w.flags)
        .filter(([, v]) => v === true)
        .map(([k]) => k)
        .join(", ");
      $workerFlags.textContent = flagList || "—";
    } else {
      $workerFlags.textContent = "—";
    }
    removeSkeleton($worker);

    // Трафик
    const t = data.traffic || {};
    $cfRequests.textContent = formatNum(t.requests);
    $cfPageviews.textContent = formatNum(t.page_views);
    $cfCache.textContent = formatPct(t.cache_share_pct);
    $cf5xx.textContent = formatNum(t.status_5xx);
    drawSparkline(t.daily);

    if (t.top_countries && t.top_countries.length) {
      $cfCountries.textContent = t.top_countries
        .slice(0, 5)
        .map((c) => `${c.code} (${formatNum(c.requests)})`)
        .join(", ");
    } else {
      $cfCountries.textContent = "—";
    }
    removeSkeleton($traffic);

    // Посещаемость
    renderVisits(data.visits || null);

    // SEO
    const seo = data.seo || {};
    const gsc = seo.gsc || {};
    $gscIndexed.textContent = formatNum(gsc.indexed);
    $gscNotIndexed.textContent = formatNum(gsc.not_indexed);
    $gscImpressions.textContent = formatNum(gsc.impressions);
    $gscClicks.textContent = formatNum(gsc.clicks);

    $gscReasons.innerHTML = "";
    if (gsc.reasons && gsc.reasons.length) {
      const ul = document.createElement("ul");
      ul.style.margin = "0";
      ul.style.paddingLeft = "1.25rem";
      for (const r of gsc.reasons.slice(0, 5)) {
        const li = document.createElement("li");
        li.textContent = `${r.reason}: ${r.count}`;
        ul.appendChild(li);
      }
      $gscReasons.appendChild(ul);
    }

    const yx = seo.yandex || {};
    if (yx.note) {
      $yandex.textContent = yx.note;
    } else if (yx.indexed != null) {
      $yandex.textContent = `Проиндексировано: ${yx.indexed}, ИКС: ${safe(yx.iks, "—")}`;
    } else {
      $yandex.textContent = "Нет данных";
    }
    removeSkeleton($seo);

    // Заявки
    const leads = data.leads || {};
    $leadsToday.textContent = formatNum(leads.today);
    $leads7d.textContent = formatNum(leads.last7d);
    $leadsLast.textContent = formatRelative(leads.last_lead_at);
    removeSkeleton($leads);

    // Ошибки
    const errs = data.errors || {};
    $errors24h.textContent = formatNum(errs.client_24h);
    $errorsList.innerHTML = "";
    if (errs.client_last && errs.client_last.length) {
      for (const e of errs.client_last.slice(0, 5)) {
        const li = document.createElement("li");
        li.textContent = `${formatDate(e.at)} · ${e.page || "—"} · ${e.message || "—"}`;
        $errorsList.appendChild(li);
      }
    }
    removeSkeleton($errors);

    // Инциденты
    $incidents.innerHTML = "";
    const incidents = data.incidents || [];
    if (incidents.length === 0) {
      const li = document.createElement("li");
      li.className = "st-incident-empty";
      li.textContent = "Нет инцидентов";
      $incidents.appendChild(li);
    } else {
      for (const inc of incidents.slice(0, 10)) {
        const li = document.createElement("li");
        li.className = "st-incident";

        const dot = document.createElement("span");
        dot.className = "st-incident-dot";
        dot.setAttribute("data-resolved", String(!!inc.resolved));
        li.appendChild(dot);

        const body = document.createElement("div");
        body.className = "st-incident-body";

        const msg = document.createElement("p");
        msg.className = "st-incident-msg";
        msg.textContent = inc.message || "—";
        body.appendChild(msg);

        const meta = document.createElement("div");
        meta.className = "st-incident-meta";
        meta.textContent = `${inc.service || "—"} · ${formatDate(inc.at)}${inc.resolved ? " · Решено" : ""}`;
        body.appendChild(meta);

        li.appendChild(body);
        $incidents.appendChild(li);
      }
    }
    removeSkeleton($incidents);

    lastFetch = Date.now();
    updateAgo();
  }

  function updateAgo() {
    if (!lastFetch) {
      $ago.textContent = "";
      return;
    }
    const diff = Math.floor((Date.now() - lastFetch) / 1000);
    if (diff < 5) {
      $ago.textContent = "обновлено только что";
    } else if (diff < 60) {
      $ago.textContent = `обновлено ${diff} сек назад`;
    } else {
      $ago.textContent = `обновлено ${Math.floor(diff / 60)} мин назад`;
    }
  }

  async function fetchStatus() {
    $refresh.disabled = true;
    $refresh.setAttribute("aria-busy", "true");

    try {
      const res = await fetch(API_URL, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      render(data);
    } catch (err) {
      console.error("[status.js]", err);
      showError(`Ошибка: ${err.message || "Сеть недоступна"}`);
    } finally {
      $refresh.disabled = false;
      $refresh.removeAttribute("aria-busy");
    }
  }

  function scheduleRefresh() {
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(fetchStatus, REFRESH_INTERVAL);
  }

  function scheduleAgo() {
    if (agoTimer) clearInterval(agoTimer);
    agoTimer = setInterval(updateAgo, 5000);
  }

  // Инициализация
  function init() {
    $refresh.addEventListener("click", () => {
      fetchStatus();
    });
    $retry.addEventListener("click", () => {
      hideError();
      fetchStatus();
    });

    fetchStatus();
    scheduleRefresh();
    scheduleAgo();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
