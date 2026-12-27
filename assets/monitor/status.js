/**
 * Пульт витрины — status.js
 * Загружает /api/status и показывает метрики простыми словами.
 * Безопасность: только textContent / createElement, без innerHTML.
 */
(function () {
  "use strict";

  const API_URL = "/api/status";
  const REFRESH_INTERVAL = 60000;
  const STALE_THRESHOLD = 45 * 60 * 1000;
  const NS = "http://www.w3.org/2000/svg";

  // Человеческие названия страниц (ключ — name из /api/status)
  const ROUTE_LABELS = {
    "home": "Главная",
    "portfolio": "Портфолио",
    "tools": "Инструменты",
    "ai": "ИИ-решения",
    "contacts": "Контакты",
    "dogovor": "Договор",
    "tools-ks23": "КС-2 / КС-3 — заполнение",
    "demo-ks": "Демо: КС-2 / КС-3",
    "demo-ny-record": "Демо: онлайн-запись клиентов",
    "tools-parser": "Парсер",
    "tools-smeta": "Смета",
    "showcase": "Прототипы",
    "showcase-01-orders-hub": "Прототип: заказы и заявки",
    "showcase-02-engineering-vitrine": "Прототип: инженерная витрина",
    "showcase-03-stroyka-ks-panel": "Прототип: панель стройки",
    "showcase-04-service-booking-ai": "Прототип: запись и ИИ-секретарь",
    "showcase-05-executive-kpi-dashboard": "Прототип: пульт директора",
    "showcase-06-procurement-panel": "Прототип: панель снабженца",
    "demo-ks-demo": "Демо: личный кабинет КС",
    "privacy.html": "Политика конфиденциальности",
    "terms.html": "Условия работы",
    "try": "Все демо",
    "blog": "Блог",
    "blog-online-zapis": "Статья: онлайн-запись клиентов",
    "blog-telegram-bot-zapis": "Статья: Telegram-бот для записи",
    "blog-audit-saita": "Статья: аудит сайта",
    "blog-excel-dokumenty": "Статья: документы в Excel",
    "status": "Пульт витрины",
    "app-audit": "Ассистент (/app/?start=audit)",
    "api-health": "Сервер (/api/health)",
    "blog-news-openai-enterprise-ai-2027": "Новость: OpenAI и бизнес",
    "blog-news-openai-skydive": "Новость: OpenAI Skydive",
    "blog-news-github-kimi-k3-1-pro": "Новость: GitHub и Kimi K3.1 Pro",
    "blog-news-github-copilot-computer-use": "Новость: GitHub Copilot Computer Use",
    "blog-news-google-gemini-4-science": "Новость: Google Gemini 4 Science",
    "blog-news-google-atlas-60m": "Новость: Google Atlas",
    "blog-news-hf-diffusers-js": "Новость: Hugging Face Diffusers.js",
    "blog-news-cloudflare-pfp-ga": "Новость: Cloudflare PFP",
  };

  const COUNTRY_LABELS = {
    RU: "Россия", NL: "Нидерланды", US: "США", DE: "Германия", SG: "Сингапур",
    CN: "Китай", FR: "Франция", GB: "Великобритания", KZ: "Казахстан", UA: "Украина",
    BY: "Беларусь", TR: "Турция", IN: "Индия", JP: "Япония", BR: "Бразилия",
    CA: "Канада", PL: "Польша", FI: "Финляндия", SE: "Швеция", EE: "Эстония",
  };

  const FLAG_LABELS = {
    deepseek: "Чат-ИИ",
    telegram: "Telegram",
    kv: "Хранилище",
    stats: "Счётчик посещений",
    webhook: "Вебхуки",
    digest: "Сводка",
    audit_proxy: "Аудит ссылок",
  };

  const STATUS_TEXT = {
    ok: "Всё работает",
    warn: "Есть замечания",
    fail: "Есть сбой",
    loading: "Проверяем…",
  };

  let lastFetch = null;
  let refreshTimer = null;
  let agoTimer = null;

  // Короткие помощники
  function el(id) {
    return document.getElementById(id);
  }
  function set(id, text) {
    const node = el(id);
    if (node) node.textContent = text;
  }
  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Форматирование
  function realNumber(val) {
    return typeof val === "number" && Number.isFinite(val) && val >= 0;
  }
  function countValue(val) {
    return realNumber(val) && Number.isInteger(val) ? val : null;
  }
  function formatNum(val) {
    return realNumber(val) ? val.toLocaleString("ru-RU") : "нет данных";
  }
  function measuredCounter(value, coverageVerified) {
    const n = countValue(value);
    return n === 0 && coverageVerified !== true ? null : n;
  }
  function conversionRate(visits, goalVisits) {
    const v = countValue(visits), g = countValue(goalVisits);
    return v !== null && v > 0 && g !== null && g <= v ? g / v * 100 : null;
  }
  function formatPercent(val) {
    return realNumber(val) && val <= 100 ? val.toLocaleString("ru-RU", {maximumFractionDigits: 2}) + "%" : "нет данных";
  }
  function plural(n, one, few, many) {
    const abs = Math.abs(Number(n) || 0) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }

  function formatSec(ms) {
    if (ms == null) return "—";
    const s = Number(ms) / 1000;
    if (s < 0.05) return "меньше 0,1 с";
    return (s < 10 ? s.toFixed(1).replace(".", ",") : Math.round(s).toString()) + " с";
  }
  function formatDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      return d.toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return "—";
    }
  }
  function formatRelative(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      const diff = Date.now() - d.getTime();
      if (diff < 60000) return "только что";
      if (diff < 3600000) return Math.floor(diff / 60000) + " мин назад";
      if (diff < 86400000) return Math.floor(diff / 3600000) + " ч назад";
      return formatDate(iso);
    } catch (e) {
      return "—";
    }
  }
  function routeLabel(check) {
    if (check.name && ROUTE_LABELS[check.name]) return ROUTE_LABELS[check.name];
    try {
      const u = new URL(check.url);
      return u.pathname === "/" ? "Главная" : u.pathname;
    } catch (e) {
      return check.name || "—";
    }
  }
  function routePath(check) {
    try {
      const u = new URL(check.url);
      return u.pathname + u.search;
    } catch (e) {
      return check.url || "";
    }
  }

  // Состояние загрузки / ошибок
  function showError(msg) {
    const banner = el("st-error-banner");
    if (!banner) return;
    set("st-error-msg", msg || "Не удалось загрузить данные");
    banner.hidden = false;
    const chip = el("st-overall");
    if (chip) chip.setAttribute("data-status", "fail");
    set("st-overall-text", "Нет связи с сервером");
    set("st-overall-sub", "Попробуйте обновить страницу");
  }
  function hideError() {
    const banner = el("st-error-banner");
    if (banner) banner.hidden = true;
  }
  function showStale(flag) {
    const banner = el("st-stale-banner");
    if (banner) banner.hidden = !flag;
  }

  // Спарклайн
  function drawSpark(svgId, values) {
    const svg = el(svgId);
    if (!svg) return;
    clear(svg);
    if (!values || !values.length || !values.every(realNumber)) return;
    const total = values.reduce(function (a, b) { return a + b; }, 0);
    if (total <= 0) return;

    const W = Number(svg.getAttribute("viewBox").split(" ")[2]) || 120;
    const H = Number(svg.getAttribute("viewBox").split(" ")[3]) || 28;
    const P = 3;
    const max = Math.max.apply(null, values.concat([1]));
    const len = values.length;
    const pts = values.map(function (v, i) {
      const x = P + (i / Math.max(1, len - 1)) * (W - P * 2);
      const y = H - P - (v / max) * (H - P * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    });

    const area = document.createElementNS(NS, "polygon");
    area.setAttribute("points", P + "," + (H - P) + " " + pts.join(" ") + " " + (W - P) + "," + (H - P));
    area.setAttribute("class", "st-spark-area");
    svg.appendChild(area);

    const line = document.createElementNS(NS, "polyline");
    line.setAttribute("points", pts.join(" "));
    line.setAttribute("class", "st-spark-line");
    svg.appendChild(line);

    const last = pts[pts.length - 1].split(",");
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", last[0]);
    dot.setAttribute("cy", last[1]);
    dot.setAttribute("r", "2");
    dot.setAttribute("class", "st-spark-dot");
    svg.appendChild(dot);
  }

  // Список «ключ — значение»
  function fillList(id, items, keyField, emptyText, labelFn) {
    const ul = el(id);
    if (!ul) return;
    clear(ul);
    if (!items || !items.length) {
      ul.appendChild(make("li", "st-list-empty", emptyText));
      return;
    }
    items.slice(0, 6).forEach(function (it) {
      const li = make("li");
      const key = make("span", "st-list-k", labelFn ? labelFn(it[keyField]) : String(it[keyField] == null ? "—" : it[keyField]));
      const val = make("span", "st-list-v", formatNum(it.pv != null ? it.pv : it.requests));
      li.appendChild(key);
      li.appendChild(val);
      ul.appendChild(li);
    });
  }

  // ---------- Отрисовка разделов ----------

  function renderOverall(data) {
    const chip = el("st-overall");
    const status = data.overall && STATUS_TEXT[data.overall] ? data.overall : "warn";
    if (chip) chip.setAttribute("data-status", status);
    set("st-overall-text", STATUS_TEXT[status] || "Состояние неизвестно");

    const sum = data.summary || {};
    const checks = Array.isArray(data.checks) ? data.checks : [];
    const totals = checks.length
      ? { total: checks.length, ok: checks.filter(function (c) { return c.ok; }).length }
      : { total: sum.routes_total, ok: sum.routes_ok };
    const parts = [];
    if (data.generated_at) parts.push("замер " + formatDate(data.generated_at));
    if (totals.total != null) parts.push("проверки: " + totals.ok + " из " + totals.total);
    set("st-overall-sub", parts.join(" · ") || "—");

    const stale = data.stale === true || isStale(data.generated_at);
    showStale(stale);
  }

  function renderVisits(v) {
    const has = v && v.source === "own-counter" && v.today;
    if (!has) {
      ["st-vis-today-uv","st-vis-7d-uv","st-vis-today-pv","st-vis-7d-pv"].forEach(function (id) { set(id, "нет данных"); });
      const bars = el("st-vis-bars");
      if (bars) clear(bars);
      set("st-visits-hint", "Собственный счётчик · нет данных");
      drawSpark("st-spark-visitors", []);
      drawSpark("st-spark-views", []);
      fillList("st-vis-pages", [], "path", "Данных пока нет");
      fillList("st-vis-refs", [], "host", "Нет зарегистрированных внешних источников");
      fillList("st-vis-countries", [], "code", "Данных пока нет", function (c) { return COUNTRY_LABELS[c] || c; });
      set("st-vis-note", "Источник недоступен или данные ещё не получены. Ноль не подставляется.");
      return;
    }
    set("st-vis-today-uv", formatNum(v.today.uv));
    set("st-vis-today-pv", formatNum(v.today.pv));
    set("st-vis-7d-uv", formatNum(v.last7d ? v.last7d.uv : null));
    set("st-vis-7d-pv", formatNum(v.last7d ? v.last7d.pv : null));

    const daily = Array.isArray(v.daily) && v.daily.every(d => countValue(d.pv) !== null && countValue(d.uv) !== null) ? v.daily : [];
    drawSpark("st-spark-visitors", daily.map(function (d) { return d.uv; }));
    drawSpark("st-spark-views", daily.map(function (d) { return d.pv; }));

    // Столбцы по дням
    const bars = el("st-vis-bars");
    if (bars) {
      clear(bars);
      if (daily.length) {
        const max = Math.max(1, Math.max.apply(null, daily.map(function (d) { return Math.max(d.pv, d.uv); })));
        daily.forEach(function (d) {
          const pv = d.pv;
          const uv = d.uv;
          const dateStr = String(d.date || "");
          const col = make("div", "st-vis-col");
          col.title = dateStr + ": просмотров " + pv + ", посетителей " + uv;
          const pair = make("div", "st-vis-pair");
          const bPv = make("span", "st-vis-bar st-vis-bar-pv");
          bPv.style.height = Math.round((pv / max) * 100) + "%";
          const bUv = make("span", "st-vis-bar st-vis-bar-uv");
          bUv.style.height = Math.round((uv / max) * 100) + "%";
          pair.appendChild(bPv);
          pair.appendChild(bUv);
          col.appendChild(pair);
          const day = make("span", "st-vis-day", dateStr.length >= 10 ? dateStr.slice(8, 10) + "." + dateStr.slice(5, 7) : (dateStr || "—"));
          col.appendChild(day);
          bars.appendChild(col);
        });
      }
    }

    fillList("st-vis-pages", v.top_pages, "path", "Данных пока нет");
    fillList("st-vis-refs", v.top_referrers, "host", "Нет зарегистрированных внешних источников");
    fillList("st-vis-countries", v.top_countries, "code", "Данных пока нет", function (c) { return COUNTRY_LABELS[c] || c; });

    const notes = [];
    if (v.last_visit_at) notes.push("Последний визит: " + formatRelative(v.last_visit_at));
    notes.push("Собственный D1: уникальные cookie (не люди), просмотры страниц; календарные дни по Москве. Это не визиты Яндекс Метрики.");
    set("st-visits-hint", "Собственный счётчик · " + (countValue(v.period_days) !== null ? v.period_days + " дней" : "период неизвестен"));
    set("st-vis-note", notes.join(" · "));
  }

  function renderLeads(leads) {
    const l = leads || {};
    const today = measuredCounter(l.today, l.coverage_verified);
    const seven = measuredCounter(l.last7d, l.coverage_verified);
    set("st-leads-today", formatNum(today));
    set("st-leads-7d", formatNum(seven));
    const details = ["Источник: серверный счётчик KV; дни по Москве. Это не уникальные заявки и не цель Метрики."];
    if (l.last_lead_at) details.push("Последняя зарегистрированная: " + formatDate(l.last_lead_at));
    if (today === null || seven === null) details.push("Полнота учёта не подтверждена, ноль не подставляется.");
    set("st-leads-note", details.join(" "));
  }
  function renderMetrika(data) {
    const m = data.metrika;
    const valid = m && m.source === "yandex-metrika-reporting-api" && m.counter_id === 115762309 &&
      m.goal_event === "lead_confirmed" && Number.isSafeInteger(m.goal_id) && m.goal_id > 0 &&
      m.sampled === false && m.period && /^\d{4}-\d{2}-\d{2}$/.test(m.period.date1) &&
      /^\d{4}-\d{2}-\d{2}$/.test(m.period.date2) && m.period.date1 <= m.period.date2 &&
      typeof m.fetched_at === "string" && Number.isFinite(Date.parse(m.fetched_at));
    const t = valid && m.total ? m.total : {};
    const rate = valid ? conversionRate(t.visits, t.goal_visits) : null;
    set("st-metrika-visits", formatNum(countValue(t.visits)));
    set("st-metrika-goals", formatNum(countValue(t.goal_reaches)));
    set("st-metrika-goal-visits", formatNum(countValue(t.goal_visits)));
    set("st-metrika-conversion", formatPercent(rate));
    set("st-metrika-meta", valid ?
      "Яндекс Метрика 115762309 · lead_confirmed · " + m.period.date1 + " — " + m.period.date2 +
      " · получено " + formatDate(m.fetched_at) + " · часовой пояс отчёта: " + (m.timezone || "не подтверждён") :
      "Нет данных: Reporting API не подключён или отчёт не подтверждён. Данные собственной статистики и Cloudflare не подставляются.");
    set("st-metrika-hint", valid ? "отчёт Яндекс Метрики" : "нет данных");
    set("st-metrika-miniapp", "нет данных");
    set("st-metrika-unique", "нет данных");
    const unique = data.lead_unique;
    if (unique && unique.source === "server-confirmed-lead-id" && unique.coverage_verified === true &&
        unique.period && valid && unique.period.date1 === m.period.date1 && unique.period.date2 === m.period.date2) {
      set("st-metrika-unique", formatNum(countValue(unique.count)));
    }
    const body = el("st-metrika-utm");
    if (body) {
      clear(body);
      const rows = valid && m.utm && m.utm.public_safe === true && Array.isArray(m.utm.rows) ? m.utm.rows.filter(row =>
        row && row.approved === true && typeof row.source === "string" && typeof row.campaign === "string" &&
        /^[A-Za-z0-9._ -]{1,80}$/.test(row.source) && /^[A-Za-z0-9._ -]{1,80}$/.test(row.campaign) &&
        countValue(row.visits) !== null && countValue(row.goal_visits) !== null &&
        countValue(row.goal_reaches) !== null && row.goal_visits <= row.visits) : [];
      if (rows.length) rows.slice(0, 20).forEach(function (row) {
        const tr = make("tr");
        [row.source,row.campaign,formatNum(row.visits),formatNum(row.goal_reaches),formatPercent(conversionRate(row.visits,row.goal_visits))]
          .forEach(value => tr.appendChild(make("td", null, value)));
        body.appendChild(tr);
      });
      else {
        const tr = make("tr"), td = make("td", null, "Нет подтверждённых публичных агрегатов UTM. Сырые метки не публикуются.");
        td.colSpan = 5; tr.appendChild(td); body.appendChild(tr);
      }
    }
  }

  function renderRoutes(data) {
    const checks = Array.isArray(data.checks) ? data.checks.slice() : [];
    const sum = data.summary || {};
    const total = checks.length || countValue(sum.routes_total);
    const ok = checks.length ? checks.filter(function (c) { return c.ok === true; }).length : countValue(sum.routes_ok);
    const failed = countValue(sum.failed) !== null ? sum.failed : (total !== null && ok !== null && total >= ok ? total - ok : null);
    const known = total !== null && total > 0 && ok !== null && failed !== null && ok + failed === total;
    const allOk = known && failed === 0;

    set("st-routes-value", known ? ok + " из " + total : "нет данных");
    set("st-routes-sub", allOk ? "Все проверенные страницы открылись" : (known ? failed + " " + plural(failed, "не отвечает", "не отвечают", "не отвечают") : "Нет подтверждённых проверок"));
    set("st-routes-note", "В среднем отвечают за " + formatSec(sum.avg_ms != null ? sum.avg_ms : null) + " · проверка каждые 30 минут");

    const card = el("st-card-routes");
    if (card) card.setAttribute("data-status", !known ? "warn" : failed === 0 ? "ok" : (ok > 0 ? "warn" : "fail"));

    set("st-routes-summary", known ? "Успешных проверок: " + ok + " из " + total : "нет данных");

    const tbody = el("st-checks-body");
    if (tbody) {
      clear(tbody);
      const rows = checks.slice().sort(function (a, b) {
        if (a.ok === b.ok) return 0;
        return a.ok ? 1 : -1;
      });
      if (!rows.length) {
        const tr = make("tr");
        const td = make("td", null, "Данных проверки пока нет");
        td.colSpan = 3;
        tr.appendChild(td);
        tbody.appendChild(tr);
      }
      rows.forEach(function (c) {
        const tr = make("tr");
        const tdName = make("td");
        tdName.appendChild(make("span", "st-route-name", routeLabel(c)));
        tdName.appendChild(make("span", "st-route-path", routePath(c)));
        tr.appendChild(tdName);

        const tdState = make("td");
        const pill = make("span", "st-pill", c.ok ? "Работает" : "Не отвечает");
        if (!c.ok) pill.setAttribute("data-status", "fail");
        tdState.appendChild(pill);
        tr.appendChild(tdState);

        const tdMs = make("td");
        let answer;
        if (c.ok) answer = formatSec(c.ms);
        else if (c.status) answer = "код " + c.status;
        else answer = "не ответила";
        const ms = make("span", "st-ms", answer);
        if (c.ok && Number(c.ms) > 3000) ms.setAttribute("data-slow", "true");
        tdMs.appendChild(ms);
        tr.appendChild(tdMs);
        tbody.appendChild(tr);
      });
    }
  }

  function renderErrors(errors) {
    const e = errors || {};
    const count = measuredCounter(e.client_24h, e.coverage_verified);
    set("st-errors-24h", formatNum(count));
    const card = el("st-card-errors");
    if (card) card.setAttribute("data-status", count === null || count > 0 ? "warn" : "ok");
    if (count > 0 && Array.isArray(e.client_last) && e.client_last.length) {
      set("st-errors-note", "Источник: зарегистрированные /api/client-error, текущий день по Москве.");
    } else {
      set("st-errors-note", count === null ? "Нет данных о полноте сбора." : "Зарегистрировано наблюдаемых ошибок: " + formatNum(count));
    }
  }

  function renderSeo(seo) {
    if (!seo || !seo.gsc) {
      set("st-seo-value", "—");
      set("st-seo-sub", "Данные поиска ещё не собраны");
      set("st-seo-note", "Ежедневная проверка Google Search Console");
      set("st-seo-hint", "данные ещё не собраны");
      const tq = el("st-gsc-queries");
      if (tq) { clear(tq); const tr = make("tr"); const td = make("td", null, "Данных пока нет"); td.colSpan = 3; tr.appendChild(td); tq.appendChild(tr); }
      fillList("st-gsc-reasons", [], "reason", "Данных пока нет");
      set("st-yandex", "Данных пока нет.");
      return;
    }
    const g = seo.gsc;
    set("st-seo-value", formatNum(g.indexed));
    set("st-seo-sub", formatNum(g.clicks) + " кликов · " + formatNum(g.impressions) + " показов");
    set("st-seo-note", formatNum(g.not_indexed) + " страниц пока не в поиске");
    set("st-seo-hint", "Google: " + formatNum(g.indexed) + " в поиске · " + formatNum(g.not_indexed) + " нет");

    set("st-gsc-indexed", formatNum(g.indexed));
    set("st-gsc-not-indexed", formatNum(g.not_indexed));
    set("st-gsc-impressions", formatNum(g.impressions));
    set("st-gsc-clicks", formatNum(g.clicks));
    set("st-gsc-ctr", g.ctr_pct != null ? String(g.ctr_pct).replace(".", ",") + "%" : "—");
    set("st-gsc-position", g.position != null ? String(g.position).replace(".", ",") : "—");
    set("st-gsc-period", g.period ? "период: " + g.period : "период неизвестен");

    // В причинах показываем «причина — N стр.»
    const reasonsUl = el("st-gsc-reasons");
    if (reasonsUl) {
      clear(reasonsUl);
      if (!Array.isArray(g.reasons) || !g.reasons.length) {
        reasonsUl.appendChild(make("li", "st-list-empty", g.not_indexed === 0 && Array.isArray(g.reasons) ? "Исключённых страниц: 0" : "Нет данных о причинах"));
      } else {
        g.reasons.forEach(function (r) {
          const li = make("li");
          li.appendChild(make("span", "st-list-k", String(r.reason || "Причина не указана")));
          li.appendChild(make("span", "st-list-v", formatNum(r.count) + " стр."));
          reasonsUl.appendChild(li);
        });
      }
    }

    const tq = el("st-gsc-queries");
    if (tq) {
      clear(tq);
      const queries = Array.isArray(g.top_queries) ? g.top_queries : [];
      if (!queries.length) {
        const tr = make("tr");
        const td = make("td", null, "Нет данных о запросах");
        td.colSpan = 3;
        tr.appendChild(td);
        tq.appendChild(tr);
      } else {
        queries.slice(0, 10).forEach(function (q) {
          const tr = make("tr");
          tr.appendChild(make("td", null, String(q.q || "—")));
          tr.appendChild(make("td", null, formatNum(q.impressions)));
          tr.appendChild(make("td", null, formatNum(q.clicks)));
          tq.appendChild(tr);
        });
      }
    }

    const y = seo.yandex || {};
    if (y.indexed != null || y.iks != null) {
      const bits = [];
      if (y.indexed != null) bits.push("страниц в поиске: " + formatNum(y.indexed));
      if (y.iks != null) bits.push("ИКС: " + formatNum(y.iks));
      set("st-yandex", bits.join(" · "));
    } else {
      set("st-yandex", y.note || "Данных Яндекса пока нет: нужен вход в Яндекс.Вебмастер.");
    }
  }

  function renderTraffic(traffic) {
    const t = traffic || {};
    if (t.requests == null) {
      set("st-cf-requests", "—");
      set("st-cf-success", "—");
      set("st-cf-cache", "—");
      set("st-cf-5xx", "—");
      set("st-cf-4xx", "—");
      set("st-cf-countries", "данных пока нет");
      drawSpark("st-spark-requests", []);
      return;
    }
    const cls = t.status_classes || {};
    const total = countValue(t.requests);
    const c2 = countValue(cls["2xx"]), c3 = countValue(cls["3xx"]);
    const ok = c2 !== null && c3 !== null ? c2 + c3 : null;
    const successPct = total > 0 && ok !== null && ok <= total ? Math.round((ok / total) * 100) : null;

    set("st-cf-requests", formatNum(t.requests));
    set("st-cf-success", successPct != null ? successPct + "%" : "—");
    set("st-cf-cache", t.cache_share_pct != null ? String(t.cache_share_pct).replace(".", ",") + "%" : "—");
    set("st-cf-5xx", formatNum(t.status_5xx));
    set("st-cf-4xx", formatNum(t.status_4xx));
    set("st-traffic-hint", "Cloudflare · " + (countValue(t.period_days) !== null ? t.period_days + " дней" : "период неизвестен") + " · " + formatNum(t.requests) + " обращений");

    // Полоса состава ответов
    const bar = el("st-cf-bar");
    const legend = el("st-cf-legend");
    const parts = [
      { kind: "ok", label: "Успешно", value: countValue(cls["2xx"]) },
      { kind: "redirect", label: "Перенаправления", value: countValue(cls["3xx"]) },
      { kind: "client", label: "Ненайденные адреса", value: countValue(cls["4xx"]) },
      { kind: "server", label: "Ошибки сервера", value: countValue(cls["5xx"]) },
    ];
    if (bar) clear(bar);
    if (legend) clear(legend);
    parts.forEach(function (p) {
      const share = total > 0 && p.value !== null && p.value <= total ? (p.value / total) * 100 : null;
      if (bar && share > 0) {
        const seg = make("span", "st-stack-seg");
        seg.setAttribute("data-kind", p.kind);
        seg.style.width = share + "%";
        seg.title = p.label + ": " + formatNum(p.value) + " (" + (share === null ? "нет данных" : Math.round(share) + "%") + ")";
        bar.appendChild(seg);
      }
      if (legend) {
        const li = make("li");
        const dot = make("i", "st-legend-dot");
        dot.setAttribute("data-kind", p.kind);
        li.appendChild(dot);
        li.appendChild(document.createTextNode(p.label + ": " + formatNum(p.value) + " (" + (share === null ? "нет данных" : Math.round(share) + "%") + ")"));
        legend.appendChild(li);
      }
    });

    const daily = Array.isArray(t.daily) ? t.daily : [];
    drawSpark("st-spark-requests", daily.map(function (d) { return d.requests; }));

    const countries = Array.isArray(t.top_countries) ? t.top_countries : [];
    set("st-cf-countries", countries.length
      ? countries.slice(0, 4).map(function (c) { return (COUNTRY_LABELS[c.code] || c.code || "?") + " (" + formatNum(c.requests) + ")"; }).join(", ")
      : "данных пока нет");
  }

  function renderTech(data) {
    const w = data.worker || {};
    set("st-worker-version", w.version != null ? "v" + w.version : "—");
    set("st-worker-model", w.model || "—");
    const flags = w.flags || {};
    const enabled = Object.keys(flags).filter(function (k) { return flags[k] === true && FLAG_LABELS[k]; }).map(function (k) { return FLAG_LABELS[k]; });
    const disabled = Object.keys(flags).filter(function (k) { return flags[k] === false && FLAG_LABELS[k]; }).map(function (k) { return FLAG_LABELS[k]; });
    set("st-worker-flags", enabled.length ? enabled.join(" · ") + (disabled.length ? " · выкл.: " + disabled.join(", ") : "") : "—");

    const u = data.uptime || {};
    function pct(v) { return v == null ? "—" : String(v).replace(".", ",") + "%"; }
    set("st-uptime", pct(u.d1) + " / " + pct(u.d7) + " / " + pct(u.d30) + (u.samples != null ? " (замеров: " + u.samples + ")" : ""));
    set("st-tls", data.tls_days_left != null ? "действует ещё " + data.tls_days_left + " дн." : "—");
    set("st-sitemap", data.sitemap === "sitemap_ok" ? "на месте" : (data.sitemap || "—"));
    set("st-tech-generated", formatDate(data.generated_at));
  }

  function renderIncidents(list) {
    const ul = el("st-incidents");
    const arr = Array.isArray(list) ? list : [];
    set("st-incidents-hint", arr.length ? arr.length + " записей за последние проверки" : (Array.isArray(list) ? "сбоев не зафиксировано" : "нет данных"));
    if (!ul) return;
    clear(ul);
    if (!arr.length) {
      ul.appendChild(make("li", "st-list-empty", Array.isArray(list) ? "Сбоев не зафиксировано в журнале." : "Нет данных о журнале."));
      return;
    }
    arr.slice(0, 12).forEach(function (inc) {
      const li = make("li");
      const label = ROUTE_LABELS[inc.service] || inc.service || "Страница";
      let what;
      if (inc.resolved) what = label + ": снова работает";
      else if (String(inc.message || "").toLowerCase().indexOf("сбой") === 0) what = label + ": не ответила вовремя";
      else what = label + ": " + (inc.message || "сбой");
      const w = make("span", "st-incident-what", what);
      w.setAttribute("data-resolved", String(!!inc.resolved));
      li.appendChild(w);
      li.appendChild(make("span", "st-incident-when", formatDate(inc.at)));
      ul.appendChild(li);
    });
  }

  function isStale(iso) {
    if (!iso) return false;
    try {
      return Date.now() - new Date(iso).getTime() > STALE_THRESHOLD;
    } catch (e) {
      return false;
    }
  }

  function render(data) {
    hideError();
    renderOverall(data);
    renderVisits(data.visits || null);
    renderLeads(data.leads);
    renderMetrika(data);
    set("st-data-times", "Снимок мониторинга: " + formatDate(data.generated_at) + " · ответ API: " + formatDate(data.served_at) + " · источники: D1, KV, Cloudflare, SEO");
    renderRoutes(data);
    renderErrors(data.errors);
    renderSeo(data.seo);
    renderTraffic(data.traffic);
    renderTech(data);
    renderIncidents(data.incidents);

    const cards = el("st-cards");
    if (cards) {
      cards.classList.remove("st-skeleton");
      cards.removeAttribute("aria-busy");
    }

    lastFetch = Date.now();
    updateAgo();
  }

  function updateAgo() {
    const ago = el("st-ago");
    if (!ago) return;
    if (!lastFetch) {
      ago.textContent = "";
      return;
    }
    const diff = Math.floor((Date.now() - lastFetch) / 1000);
    if (diff < 5) ago.textContent = "обновлено только что";
    else if (diff < 60) ago.textContent = "обновлено " + diff + " сек назад";
    else ago.textContent = "обновлено " + Math.floor(diff / 60) + " мин назад";
  }

  async function fetchStatus() {
    const btn = el("st-refresh");
    if (btn) {
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
    }
    try {
      const res = await fetch(API_URL, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      render(data);
    } catch (err) {
      console.error("[status.js]", err);
      showStale(true);
      showError("Не удалось загрузить метрики (" + (err && err.message ? err.message : "сеть недоступна") + ")");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
      }
    }
  }

  function openPanel(id) {
    const panel = el(id);
    if (!panel) return;
    panel.open = true;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    const summary = panel.querySelector("summary");
    if (summary) summary.focus({ preventScroll: true });
  }

  function init() {
    const refresh = el("st-refresh");
    if (refresh) refresh.addEventListener("click", fetchStatus);
    const retry = el("st-retry");
    if (retry) retry.addEventListener("click", function () { hideError(); fetchStatus(); });

    document.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () { openPanel(btn.getAttribute("data-open")); });
    });

    if (location.hash) {
      const panel = document.getElementById(location.hash.slice(1));
      if (panel && panel.tagName === "DETAILS") panel.open = true;
    }

    fetchStatus();
    refreshTimer = setInterval(fetchStatus, REFRESH_INTERVAL);
    agoTimer = setInterval(updateAgo, 5000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
