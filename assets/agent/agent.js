/* ИИ-помощник Вячеслава — виджет витрины (V01–V04). Без зависимостей.
 * Мозг: Cloudflare Worker /api/chat. Модель только подсказывает текст; выборы,
 * цены, сроки, квота и состояние аудита приходят из проверенных модулей:
 * DyCatalog / DyLead (S03), DyAuditBridge -> audit-api (S04).
 * Данные не отправляются без действия клиента: контакты, черновик и адреса
 * в модель не уходят. */
(function () {
  "use strict";

  var PHOTO = "/assets/agent/agent-avatar-20261219-160.webp";
  var TG_OWNER = "https://t.me/Deryabin_ai";
  var API_CHAT = "/api/chat";
  var CONTACTS = "/contacts/#lead";
  var WELCOME = "Я ИИ-помощник Вячеслава. Что хотите упростить?";
  var LABEL = "ИИ-помощник Вячеслава";
  var ROLE = "Отвечает ИИ-помощник, не человек";
  var DEMOS = {
    barber: { title: "Секретарь барбершопа", role: "Демо ИИ-секретаря · барбершоп «Бритва»", hello: "Здравствуйте! Это демо ИИ-секретаря барбершопа «Бритва»: отвечу по услугам и свободным окнам, а заявку передам Вячеславу. Названия и цены — демонстрационные." },
    auto: { title: "Секретарь автосервиса", role: "Демо ИИ-секретаря · автосервис «Ось»", hello: "Здравствуйте! Это демо ИИ-секретаря автосервиса «Ось»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные." },
    photo: { title: "Секретарь фотостудии", role: "Демо ИИ-секретаря · фотостудия «Кадр»", hello: "Здравствуйте! Это демо ИИ-секретаря фотостудии «Кадр»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные." },
    dental: { title: "Секретарь стоматологии", role: "Демо ИИ-секретаря · стоматология «Дента»", hello: "Здравствуйте! Это демо ИИ-секретаря стоматологии «Дента»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные." },
    tutor: { title: "Секретарь учебного центра", role: "Демо ИИ-секретаря · учебный центр «Фокус»", hello: "Здравствуйте! Это демо ИИ-секретаря учебного центра «Фокус»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные." },
  };

  var state = {
    agent: "main",
    open: false,
    view: "home",
    messages: [],
    loading: false,
    lastFocus: null,
    initialized: false,
    compact: false,
    sector: null,
    lastRequest: "",
    simple: false,
    seq: 0,
    controller: null,
    stage: "ask",
    flow: "",
  };

  var ui = {};
  var compactObserver = null;
  var compactTargets = [];
  var compactHits = [];
  var compactMedia = [];
  var compactFallbackQueued = false;
  var scrolledCompact = false;
  var scheduleAvoid = null;
  var viewportBound = false;

  /* ── Проверенные источники ─────────────────────────────────────────────── */

  function catalog() {
    return window.DyCatalog || null;
  }

  function leadApi() {
    return window.DyLead || null;
  }

  function auditBridge() {
    return window.DyAuditBridge || null;
  }

  function pairFor(sector, service) {
    var c = catalog();
    if (!c || !c.pairs) return null;
    return c.pairs[sector + "|" + service] || c.pairs["general|" + service] || null;
  }

  function taskFor(slug) {
    var c = catalog();
    return c && c.tasks && c.tasks[slug] ? c.tasks[slug] : null;
  }

  function packagesFor() {
    var c = catalog();
    return c && c.prices && Array.isArray(c.prices.packages) ? c.prices.packages : [];
  }

  function formatRub(n) {
    var v = Number(n);
    if (!isFinite(v) || v <= 0) return "";
    return "от " + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function leadSnapshot() {
    var L = leadApi();
    if (!L) return { state: null, draft: "", text: "" };
    var st = null;
    var comp = null;
    try {
      st = L.get();
      comp = L.compose();
    } catch (e) {
      /* пустой черновик */
    }
    return { state: st, draft: comp && comp.draft ? String(comp.draft) : "", text: comp && comp.text ? String(comp.text) : "" };
  }

  function leadCalc() {
    var snap = leadSnapshot();
    return snap.state && snap.state.calc ? snap.state.calc : null;
  }

  function selectedSector() {
    var sel = document.querySelector("[data-sector]");
    return sel && sel.value ? String(sel.value) : "";
  }

  function inView(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  }

  function detectContext() {
    var p = location.pathname || "/";
    var h = location.hash || "";
    var sector = selectedSector();
    if (/^\/blog(\/|$)/.test(p)) return { kind: "blog" };
    if (/^\/contacts(\/|$)/.test(p)) return { kind: "contacts" };
    if (/^\/showcase\/02-/.test(p)) return { kind: "calc" };
    if (/^\/showcase\/03-/.test(p) || /^\/tools\/ks23/.test(p)) return { kind: "construction" };
    if (/^\/demo\/ny-record/.test(p)) return { kind: "booking" };
    if (sector === "logistics") return { kind: "logistics" };
    if (sector === "construction") return { kind: "construction" };
    var audit = document.getElementById("quick-audit");
    if (audit && (h === "#quick-audit" || inView(audit))) return { kind: "audit" };
    return { kind: "first" };
  }

  /* ── Компактный режим и перекрытия ─────────────────────────────────────── */

  var COMPACT_ZONES =
    "main > section:not(.fin-hero):not(.contacts-hero), #tasks, #contacts, .fin-tasks-grid, .fin-brief, form[data-sn-form], #lead, .panel, #channels, #contract, #faq";

  function isCompactForced() {
    if (!compactMedia.length) {
      return window.innerWidth <= 640 || (window.innerWidth >= 641 && window.innerHeight <= 720);
    }
    for (var i = 0; i < compactMedia.length; i++) {
      if (compactMedia[i].matches) return true;
    }
    return false;
  }

  function syncCompact() {
    if (!ui.root) return;
    var compact = isCompactForced() || compactHits.length > 0 || scrolledCompact;
    if (compact === state.compact) return;
    state.compact = compact;
    if (compact) ui.root.classList.add("is-compact");
    else ui.root.classList.remove("is-compact");
  }

  function onCompactEntries(entries) {
    entries.forEach(function (entry) {
      var i = compactHits.indexOf(entry.target);
      if (entry.isIntersecting && i === -1) compactHits.push(entry.target);
      else if (!entry.isIntersecting && i !== -1) compactHits.splice(i, 1);
    });
    syncCompact();
  }

  function zoneInView(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  }

  function compactFallback() {
    if (compactFallbackQueued) return;
    compactFallbackQueued = true;
    var run = function () {
      compactFallbackQueued = false;
      compactHits = compactTargets.filter(zoneInView);
      syncCompact();
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else window.setTimeout(run, 80);
  }

  function setupCompact() {
    compactTargets = [].slice.call(document.querySelectorAll(COMPACT_ZONES));
    if (!isCompactForced()) compactHits = compactTargets.filter(zoneInView);
    if (window.matchMedia) {
      ["(max-width: 640px)", "(max-height: 720px) and (min-width: 641px)"].forEach(function (q) {
        var mq = window.matchMedia(q);
        compactMedia.push(mq);
        var onChange = function () {
          syncCompact();
        };
        if (mq.addEventListener) mq.addEventListener("change", onChange);
        else if (mq.addListener) mq.addListener(onChange);
      });
    }
    if ("IntersectionObserver" in window) {
      compactObserver = new IntersectionObserver(onCompactEntries, { root: null, rootMargin: "0px", threshold: 0 });
      compactTargets.forEach(function (node) {
        compactObserver.observe(node);
      });
    } else {
      window.addEventListener("scroll", compactFallback, { passive: true });
      window.addEventListener("resize", compactFallback);
      compactFallback();
    }
    var onScroll = function () {
      var scrolled = (window.scrollY || document.documentElement.scrollTop || 0) > 120;
      if (scrolled === scrolledCompact) return;
      scrolledCompact = scrolled;
      syncCompact();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    syncCompact();
  }

  /* Кнопка помощника не должна закрывать поле, кнопку и действия отчёта. */
  function setupAvoid() {
    if (!ui.root || !ui.launch) return;
    var frame = 0;
    var SELECTORS = [
      "[data-pause]",
      "[data-prev]",
      "[data-next]",
      ".fin-tick",
      ".fin-ctrl button",
      ".fin-ctrl a",
      "#quick-audit input",
      "#quick-audit button",
      "#quick-audit a",
      "#quick-audit [type=submit]",
      "#about .fin-avatar-btn",
      "#about video",
      ".dy-report a",
      ".dy-report button",
    ].join(",");
    var update = function () {
      frame = 0;
      if (!ui.root.isConnected) return;
      if (state.open) {
        ui.root.classList.remove("is-avoid");
        return;
      }
      var rect = ui.launch.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var controls = document.querySelectorAll(SELECTORS);
      var avoid = false;
      for (var i = 0; i < controls.length; i++) {
        var r = controls[i].getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.right > rect.left - 4 && r.left < rect.right + 4 && r.bottom > rect.top - 4 && r.top < rect.bottom + 4) {
          avoid = true;
          break;
        }
      }
      ui.root.classList.toggle("is-avoid", avoid);
    };
    scheduleAvoid = function () {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", scheduleAvoid, { passive: true });
    window.addEventListener("resize", scheduleAvoid);
    window.addEventListener("orientationchange", scheduleAvoid);
    document.addEventListener("visibilitychange", scheduleAvoid);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleAvoid).catch(function () {});
    if (window.ResizeObserver) new ResizeObserver(scheduleAvoid).observe(document.body);
    if (window.MutationObserver) new MutationObserver(scheduleAvoid).observe(document.body, { childList: true, subtree: true });
    scheduleAvoid();
    setTimeout(scheduleAvoid, 300);
    setTimeout(scheduleAvoid, 1200);
  }

  function syncViewport() {
    if (!ui.panel) return;
    var vv = window.visualViewport;
    var mobile = window.matchMedia && window.matchMedia("(max-width: 640px)").matches;
    if (state.open && mobile && vv) {
      var keyboard = window.innerHeight - vv.height;
      if (keyboard > 80) {
        ui.panel.style.top = Math.round(vv.offsetTop) + "px";
        ui.panel.style.bottom = "auto";
        ui.panel.style.height = Math.round(vv.height) + "px";
        return;
      }
    }
    ui.panel.style.top = "";
    ui.panel.style.bottom = "";
    ui.panel.style.height = "";
  }

  function setupViewport() {
    if (viewportBound) return;
    viewportBound = true;
    var onChange = function () {
      syncViewport();
      if (state.open) scrollBottom(false);
    };
    window.addEventListener("resize", onChange);
    window.addEventListener("orientationchange", onChange);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onChange);
      window.visualViewport.addEventListener("scroll", onChange);
    }
  }

  /* ── Сборка DOM ────────────────────────────────────────────────────────── */

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function iconArrow() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "agw-task-ic");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M5 12h14M13 6l6 6-6 6");
    svg.appendChild(path);
    return svg;
  }

  function build() {
    if (state.initialized) return;
    state.initialized = true;

    var root = make("div", "agw");
    root.id = "agw";
    root.dataset.state = "closed";
    root.innerHTML =
      '<button class="agw-launch" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="agw-panel" aria-label="Спросить ИИ: открыть помощника Вячеслава">' +
      '<img class="agw-launch-face" src="' + PHOTO + '" alt="" width="42" height="42" decoding="async">' +
      '<span class="agw-launch-txt"><span class="agw-launch-name">Спросить ИИ</span><span class="agw-launch-sub">ИИ-помощник Вячеслава</span></span>' +
      '<span class="agw-launch-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
      "</button>" +
      '<section class="agw-panel" id="agw-panel" role="dialog" aria-modal="false" aria-labelledby="agw-title" tabindex="-1" data-view="home" hidden>' +
      '<header class="agw-head">' +
      '<img class="agw-face" src="' + PHOTO + '" alt="" width="46" height="46" decoding="async">' +
      '<div class="agw-head-txt"><h2 class="agw-title" id="agw-title">' + LABEL + "</h2><p class=\"agw-role\">" + ROLE + "</p></div>" +
      '<button class="agw-close" type="button" aria-label="Закрыть помощника"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      "</header>" +
      '<div class="agw-route" aria-label="Этапы разговора">' +
      '<span data-agw-step="1" class="is-on">01 Вопрос</span>' +
      '<span data-agw-step="2">02 Решение</span>' +
      '<span data-agw-step="3">03 Заявка</span>' +
      "</div>" +
      '<div class="agw-body" data-agw-body>' +
      '<div class="agw-view" data-agw-view="home">' +
      '<p class="agw-hello" data-agw-hello>' + WELCOME + "</p>" +
      '<div class="agw-tasks" data-agw-routes role="group" aria-label="Быстрые маршруты"></div>' +
      '<div class="agw-context" data-agw-context hidden></div>' +
      '<p class="agw-hint">Можно написать своими словами. Цены, сроки и состояние проверки беру из каталога и формы, ничего не обещаю от имени Вячеслава.</p>' +
      "</div>" +
      '<div class="agw-view" data-agw-view="chat" hidden>' +
      '<div class="agw-log" data-agw-log role="log" aria-live="polite" aria-relevant="additions text"></div>' +
      "</div>" +
      '<div class="agw-view" data-agw-view="draft" hidden>' +
      '<div class="agw-lead-head">' +
      '<button class="agw-back" type="button" data-agw-draft-back><svg class="agw-back-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Назад</button>' +
      '<h3 class="agw-lead-title">Проверьте, правильно ли я понял задачу</h3>' +
      '<p class="agw-lead-sub" data-agw-draft-sub>Проверьте сообщение. Комментарий ниже попадёт в заявку дословно. Отправка — только по вашей команде в форме заявки; контакты сюда не попадают.</p>' +
      "</div>" +
      '<div class="agw-draft-preview-wrap"><span class="agw-draft-label">Сообщение заявки</span><pre class="agw-draft-preview" data-agw-draft-preview></pre></div>' +
      '<label class="agw-field"><span class="sr-only">Комментарий к заявке</span><textarea class="agw-draft-input" data-agw-draft rows="3" maxlength="1500" placeholder="Комментарий к заявке — необязательно"></textarea></label>' +
      '<p class="agw-draft-note" data-agw-draft-note role="status" aria-live="polite"></p>' +
      '<div class="agw-draft-actions">' +
      '<button class="agw-submit" type="button" data-agw-draft-send>Перенести в форму заявки</button>' +
      '<a class="agw-btn agw-btn--ghost" href="' + TG_OWNER + '" target="_blank" rel="noopener">Написать Вячеславу в Telegram</a>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<form class="agw-compose" data-agw-compose novalidate>' +
      '<label class="sr-only" for="agw-input">Ваш вопрос</label>' +
      '<textarea class="agw-input" id="agw-input" rows="1" maxlength="1000" placeholder="Ваш вопрос" autocomplete="off" enterkeyhint="send"></textarea>' +
      '<button class="agw-send" type="submit" aria-label="Отправить сообщение"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>' +
      "</form>" +
      '<div class="agw-foot" data-agw-foot>' +
      '<span class="agw-note">ИИ-помощник. <a href="/privacy.html" target="_blank" rel="noopener">Политика</a></span>' +
      '<a class="agw-lead-link" href="' + CONTACTS + '">Оставить заявку без чата</a>' +
      '<button class="agw-mode" type="button" data-agw-mode aria-pressed="false" aria-label="Переключить ответы по каталогу без ИИ-модели">Ответы по каталогу</button>' +
      "</div>" +
      "</section>";

    document.body.appendChild(root);

    ui.root = root;
    ui.launch = root.querySelector(".agw-launch");
    ui.panel = root.querySelector(".agw-panel");
    ui.close = root.querySelector(".agw-close");
    ui.body = root.querySelector("[data-agw-body]");
    ui.routes = root.querySelector("[data-agw-routes]");
    ui.context = root.querySelector("[data-agw-context]");
    ui.log = root.querySelector("[data-agw-log]");
    ui.compose = root.querySelector("[data-agw-compose]");
    ui.input = root.querySelector("#agw-input");
    ui.send = root.querySelector(".agw-send");
    ui.foot = root.querySelector("[data-agw-foot]");
    ui.mode = root.querySelector("[data-agw-mode]");
    ui.draft = root.querySelector("[data-agw-draft]");
    ui.draftPreview = root.querySelector("[data-agw-draft-preview]");
    ui.draftSub = root.querySelector("[data-agw-draft-sub]");
    ui.draftNote = root.querySelector("[data-agw-draft-note]");
    ui.draftSend = root.querySelector("[data-agw-draft-send]");
    ui.draftBack = root.querySelector("[data-agw-draft-back]");
    ui.steps = [].slice.call(root.querySelectorAll("[data-agw-step]"));
    ui.views = {};
    [].slice.call(root.querySelectorAll("[data-agw-view]")).forEach(function (v) {
      ui.views[v.getAttribute("data-agw-view")] = v;
    });
    ui.hello = root.querySelector("[data-agw-hello]");
    ui.title = root.querySelector("#agw-title");
    ui.role = root.querySelector(".agw-role");

    ui.launch.addEventListener("click", function () {
      open({});
    });
    ui.close.addEventListener("click", close);
    ui.panel.addEventListener("keydown", onPanelKeydown);
    document.addEventListener("keydown", function (e) {
      if (state.open && e.key === "Escape") {
        e.preventDefault();
        close();
      }
    });
    ui.compose.addEventListener("submit", function (e) {
      e.preventDefault();
      submitInput();
    });
    ui.input.addEventListener("input", autoGrow);
    ui.input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submitInput();
      }
    });
    ui.draftSend.addEventListener("click", transferDraft);
    ui.draft.addEventListener("input", updateDraftPreview);
    ui.draftBack.addEventListener("click", function () {
      showView(state.messages.length ? "chat" : "home");
    });
    ui.mode.addEventListener("click", function () {
      setSimple(!state.simple);
    });

    document.addEventListener("click", function (e) {
      var trigger = e.target && e.target.closest ? e.target.closest("[data-agw-open]") : null;
      if (!trigger) return;
      e.preventDefault();
      var val = trigger.getAttribute("data-agw-open") || "";
      if (val === "main" || DEMOS[val]) open({ agent: val });
      else open({ intent: val });
    });

    var forced = /[?&](?:agw|assistant)=simple\b/.test(location.search || "");
    state.simple = forced;
    syncMode();
    syncSectorFromPage();
    renderHome();
    showView("home");
    setupCompact();
    setupAvoid();
    setupViewport();
  }

  function syncMode() {
    if (!ui.mode) return;
    ui.mode.setAttribute("aria-pressed", state.simple ? "true" : "false");
    ui.mode.textContent = state.simple ? "Ответы по каталогу: вкл" : "Ответы по каталогу";
    if (ui.root) ui.root.dataset.mode = state.simple ? "simple" : "model";
  }

  function cancelPending() {
    state.seq++;
    abortPending();
    if (state.loading) finishLoading();
  }

  function setSimple(value) {
    state.simple = !!value;
    syncMode();
    cancelPending();
  }

  /* ── Сфера ─────────────────────────────────────────────────────────────── */

  function syncSectorFromPage() {
    var sel = document.querySelector("[data-sector]");
    if (!sel || !sel.value || sel.value === "general") {
      state.sector = null;
      return;
    }
    state.sector = { key: sel.value, label: String(sel.options[sel.selectedIndex] && sel.options[sel.selectedIndex].textContent || sel.value).trim() };
  }

  /* ── Виды и этапы ──────────────────────────────────────────────────────── */

  function showView(name) {
    if (!ui.views[name]) name = "home";
    state.view = name;
    ui.panel.dataset.view = name;
    Object.keys(ui.views).forEach(function (key) {
      ui.views[key].hidden = key !== name;
    });
    var chatMode = name === "home" || name === "chat";
    ui.compose.hidden = !chatMode;
    ui.foot.hidden = name === "draft";
    updateRoute();
    scrollBottom(true);
    if (state.open && document.activeElement && ui.panel.contains(document.activeElement) && document.activeElement.offsetParent === null) {
      try {
        ui.panel.focus({ preventScroll: true });
      } catch (_) {
        ui.panel.focus();
      }
    }
  }

  function updateRoute() {
    var stage = state.view === "draft" ? "draft" : state.view === "chat" ? state.stage : "ask";
    ui.steps.forEach(function (step) {
      var n = Number(step.getAttribute("data-agw-step"));
      step.classList.remove("is-on", "is-done");
      if (stage === "ask") {
        if (n === 1) step.classList.add("is-on");
      } else if (stage === "choose") {
        if (n === 1) step.classList.add("is-done");
        if (n === 2) step.classList.add("is-on");
      } else {
        if (n === 1 || n === 2) step.classList.add("is-done");
        if (n === 3) step.classList.add("is-on");
      }
    });
  }

  function autoGrow() {
    ui.input.style.height = "auto";
    ui.input.style.height = Math.min(ui.input.scrollHeight, 116) + "px";
  }

  /* ── Домашний экран: приветствие, три маршрута, контекст ───────────────── */

  function renderHome() {
    ui.routes.innerHTML = "";
    [
      { key: "solution", title: "Подобрать решение", sub: "предложу услугу и пример из каталога" },
      { key: "audit", title: "Проверить сайт", sub: "бесплатная проверка ссылки" },
      { key: "project", title: "Обсудить проект", sub: "соберу черновик для Вячеслава" },
    ].forEach(function (route) {
      var btn = make("button", "agw-task");
      btn.type = "button";
      btn.setAttribute("data-agw-route", route.key);
      var main = make("span", "agw-task-main");
      main.appendChild(make("span", "agw-task-title", route.title));
      main.appendChild(make("span", "agw-task-sub", route.sub));
      var side = make("span", "agw-task-side");
      side.appendChild(iconArrow());
      btn.appendChild(main);
      btn.appendChild(side);
      btn.addEventListener("click", function () {
        startRoute(route.key);
      });
      ui.routes.appendChild(btn);
    });
    renderContext();
  }

  function renderContext() {
    var box = ui.context;
    if (!box) return;
    box.innerHTML = "";
    var ctx = detectContext();
    if (ctx.kind === "first" || ctx.kind === "calc") {
      box.hidden = true;
      return;
    }
    var text = "";
    var actions = [];
    if (ctx.kind === "audit") {
      var q = auditSiteState();
      if (q.exhausted) {
        text = "Сегодня проверка уже использована.";
        if (q.last) actions.push({ label: "Открыть последний результат", primary: true, run: openLastResult });
      } else if (q.status === "waiting") {
        text = q.phase || "Идёт проверка.";
        actions.push({ label: "Показать ход проверки", run: openAuditField });
      } else if (q.status === "done") {
        text = q.finding ? "Сначала стоит исправить: " + q.finding : "Проверка готова — отчёт ниже.";
        actions.push({ label: "Обсудить исправления", primary: true, run: function () { discussAudit(); } });
      } else {
        text = "Вставьте ссылку и нажмите «Старт».";
        actions.push({ label: "Перейти к полю", primary: true, run: openAuditField });
      }
    } else if (ctx.kind === "logistics") {
      text = "Кому сообщать о смене статуса рейса?";
      actions.push({ label: "Клиенту", run: function () { startRoute("solution", "logistics-client"); } });
      actions.push({ label: "Диспетчеру", run: function () { startRoute("solution", "logistics-dispatcher"); } });
    } else if (ctx.kind === "construction") {
      text = "Хотите сверить объёмы или собрать документы?";
      actions.push({ label: "Сверить объёмы", run: function () { startRoute("solution", "construction-volume"); } });
      actions.push({ label: "Собрать документы", run: function () { startRoute("solution", "construction-docs"); } });
    } else if (ctx.kind === "booking") {
      text = "Показать выбор времени или работу администратора?";
      actions.push({ label: "Выбор времени", run: function () { startRoute("solution", "booking-time"); } });
      actions.push({ label: "Работа администратора", run: function () { startRoute("solution", "booking-admin"); } });
    } else if (ctx.kind === "blog") {
      text = "Показать пример по этой теме?";
      actions.push({ label: "Показать пример", run: function () { showBlogDemo(); } });
    } else if (ctx.kind === "contacts") {
      text = "Проверьте, правильно ли я понял задачу.";
      actions.push({ label: "Открыть черновик", primary: true, run: function () { openDraft(); } });
      actions.push({ label: "Сравнить комплекты", run: showPackages });
    } else if (ctx.kind === "calc") {
      text = "Показать состав расчёта?";
      actions.push({ label: "Показать состав", primary: true, run: showCalcCurrent });
    }
    if (!actions.length) {
      box.hidden = true;
      return;
    }
    var tip = make("p", "agw-context-text", text);
    var row = make("div", "agw-chips");
    actions.forEach(function (a) {
      var b = make("button", "agw-chip" + (a.primary ? " agw-chip--primary" : ""), a.label);
      b.type = "button";
      b.addEventListener("click", a.run);
      row.appendChild(b);
    });
    box.appendChild(tip);
    box.appendChild(row);
    box.hidden = false;
  }

  /* ── Открытие и закрытие ───────────────────────────────────────────────── */

  function pauseAvatar() {
    var av = window.DyAvatar;
    if (av && typeof av.pauseForChat === "function") av.pauseForChat();
    else if (av && typeof av.pause === "function") av.pause();
  }

  function applyProfile() {
    var demo = DEMOS[state.agent];
    ui.title.textContent = demo ? demo.title : LABEL;
    ui.role.textContent = demo ? demo.role : ROLE;
    ui.hello.textContent = demo ? demo.hello : WELCOME;
  }

  function open(opts) {
    if (!state.initialized) build();
    opts = opts || {};
    if (opts.agent && (opts.agent === "main" || DEMOS[opts.agent]) && opts.agent !== state.agent) {
      state.agent = opts.agent;
      state.messages = [];
      clearLog();
      goHome();
      applyProfile();
    }
    if (state.open) {
      if (opts.intent) startRoute(opts.intent);
      return;
    }
    state.lastFocus = document.activeElement;
    state.open = true;
    pauseAvatar();
    ui.root.dataset.state = "open";
    ui.root.classList.remove("is-avoid");
    ui.launch.hidden = true;
    ui.launch.setAttribute("aria-expanded", "true");
    ui.panel.hidden = false;
    ui.panel.scrollTop = 0;
    syncSectorFromPage();
    renderContext();
    syncViewport();
    try {
      ui.panel.focus({ preventScroll: true });
    } catch (_) {
      ui.panel.focus();
    }
    if (opts.intent) startRoute(opts.intent);
    else if (state.view === "chat" && state.flow === "audit") refreshAuditState();
  }

  function refreshAuditState() {
    var q = auditSiteState();
    var key = [q.status, q.phase, q.finding, q.exhausted ? "1" : "0", q.last ? "1" : "0"].join("|");
    if (key === state.lastAuditKey) return;
    state.lastAuditKey = key;
    if (!q.status && !q.exhausted) return;
    state.stage = "choose";
    flowAudit();
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    cancelPending();
    ui.root.dataset.state = "closed";
    ui.panel.hidden = true;
    ui.launch.hidden = false;
    ui.launch.setAttribute("aria-expanded", "false");
    syncViewport();
    if (scheduleAvoid) scheduleAvoid();
    var target = state.lastFocus;
    var usable = function (el) {
      return !!(el && el !== document.body && document.contains(el) && el.offsetParent !== null && !(ui.panel && ui.panel.contains(el)) && !el.hidden);
    };
    if (!usable(target)) {
      var headerTriggers = [".sn-toggle", ".fin-burger", ".dy-nav-toggle"];
      for (var hi = 0; hi < headerTriggers.length && !usable(target); hi++) {
        var cand = document.querySelector(headerTriggers[hi]);
        if (usable(cand)) target = cand;
      }
    }
    if (!usable(target)) target = ui.launch;
    state.lastFocus = null;
    try {
      target.focus({ preventScroll: true });
    } catch (_) {
      try { target.focus(); } catch (_e) {}
    }
  }

  function focusables() {
    var nodes = ui.panel.querySelectorAll(
      'button:not([disabled]):not([hidden]), a[href], input:not([disabled]):not([type="hidden"]), textarea:not([disabled])'
    );
    return [].slice.call(nodes).filter(function (el) {
      return el.offsetParent !== null && !el.closest("[hidden]");
    });
  }

  function onPanelKeydown(e) {
    if (e.key !== "Tab") return;
    var list = focusables();
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ui.panel)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ── Журнал сообщений ──────────────────────────────────────────────────── */

  function scrollBottom(force) {
    if (!ui.body) return;
    if (force || state.view === "chat") ui.body.scrollTop = ui.body.scrollHeight;
  }

  function clearLog() {
    ui.log.innerHTML = "";
  }

  function scrollToNodeTop(node) {
    if (!ui.body || !node) return;
    var bodyRect = ui.body.getBoundingClientRect();
    var nodeRect = node.getBoundingClientRect();
    var routeH = ui.route ? ui.route.offsetHeight : 0;
    var top = nodeRect.top - bodyRect.top + ui.body.scrollTop;
    var overlap = bodyRect.top < (ui.route ? ui.route.getBoundingClientRect().bottom : 0) ? routeH : 0;
    ui.body.scrollTop = Math.max(0, Math.round(top - overlap - 8));
  }

  /* Безопасные ссылки каталога в ответе: только внутренние адреса вида /path. */
  function appendRichText(node, text) {
    var value = String(text || "");
    var re = /\[([^\]]+)\]\((\/[^)\s]+)\)/g;
    var last = 0;
    var match;
    while ((match = re.exec(value))) {
      if (match.index > last) node.appendChild(document.createTextNode(value.slice(last, match.index)));
      var a = make("a", "agw-msg-link", match[1]);
      a.href = match[2];
      node.appendChild(a);
      last = match.index + match[0].length;
    }
    if (last < value.length) node.appendChild(document.createTextNode(value.slice(last)));
  }

  function appendUser(text) {
    var node = make("div", "agw-msg agw-msg--user", text);
    ui.log.appendChild(node);
    scrollToNodeTop(node);
  }

  function appendBot(opts) {
    opts = opts || {};
    var row = make("div", "agw-msg agw-msg--agent");
    var face = make("img", "agw-msg-face");
    face.src = PHOTO;
    face.alt = "";
    face.width = 24;
    face.height = 24;
    var body = make("div", "agw-msg-body");
    body.appendChild(make("p", "agw-msg-who", LABEL));
    if (opts.text) {
      var p = make("p", "agw-msg-text");
      appendRichText(p, opts.text);
      body.appendChild(p);
    }
    if (opts.card) {
      var card = opts.card;
      var slip = make("div", "agw-slip");
      var head = make("div", "agw-slip-head");
      if (card.tag) head.appendChild(make("span", "agw-slip-tag", card.tag));
      if (card.title) head.appendChild(make("span", "agw-slip-title", card.title));
      slip.appendChild(head);
      if (card.price) slip.appendChild(make("div", "agw-slip-price", card.price));
      if (Array.isArray(card.lines) && card.lines.length) {
        var list = make("ul", "agw-slip-list");
        card.lines.forEach(function (item) {
          if (item) list.appendChild(make("li", "", item));
        });
        slip.appendChild(list);
      }
      if (card.note) slip.appendChild(make("p", "agw-slip-note", card.note));
      body.appendChild(slip);
    }
    if (Array.isArray(opts.actions) && opts.actions.length) {
      var chips = make("div", "agw-chips");
      opts.actions.forEach(function (a) {
        var node;
        if (a.href) {
          node = make("a", "agw-chip" + (a.primary ? " agw-chip--primary" : ""), a.label);
          node.href = a.href;
          if (/^https?:/.test(a.href)) {
            node.target = "_blank";
            node.rel = "noopener";
          } else if (a.close) {
            node.addEventListener("click", function () {
              close();
            });
          }
        } else {
          node = make("button", "agw-chip" + (a.primary ? " agw-chip--primary" : ""), a.label);
          node.type = "button";
          node.addEventListener("click", function () {
            if (state.loading) return;
            if (typeof a.run === "function") a.run();
          });
        }
        chips.appendChild(node);
      });
      body.appendChild(chips);
    }
    row.appendChild(face);
    row.appendChild(body);
    ui.log.appendChild(row);
    scrollToNodeTop(row);
    return row;
  }

  function appendNotice(text, opts) {
    opts = opts || {};
    var row = make("div", "agw-msg agw-msg--agent agw-msg--noface agw-msg--notice");
    var body = make("div", "agw-msg-body");
    var notice = make("div", "agw-notice");
    notice.appendChild(make("p", "agw-notice-text", text));
    var actions = make("div", "agw-notice-actions");
    if (opts.retry !== false) {
      var retry = make("button", "agw-btn agw-notice-btn", "Повторить");
      retry.type = "button";
      retry.setAttribute("data-agw-retry", "");
      retry.addEventListener("click", function () {
        if (state.loading || !state.lastRequest) return;
        if (row.parentNode) row.parentNode.removeChild(row);
        sendMessage(state.lastRequest, { retry: true });
      });
      actions.appendChild(retry);
    }
    var routes = make("button", "agw-btn agw-btn--ghost agw-notice-btn", "Маршруты");
    routes.type = "button";
    routes.addEventListener("click", function () {
      if (row.parentNode) row.parentNode.removeChild(row);
      goHome();
    });
    actions.appendChild(routes);
    var last = make("button", "agw-btn agw-btn--ghost agw-notice-btn", "Последний вопрос");
    last.type = "button";
    last.addEventListener("click", function () {
      showPackages();
    });
    actions.appendChild(last);
    var link = make("a", "agw-btn agw-btn--ghost agw-notice-btn", "Написать Вячеславу");
    link.href = TG_OWNER;
    link.target = "_blank";
    link.rel = "noopener";
    actions.appendChild(link);
    notice.appendChild(actions);
    body.appendChild(notice);
    row.appendChild(body);
    ui.log.appendChild(row);
    scrollBottom(true);
    return row;
  }

  function showThinking() {
    var row = make("div", "agw-msg agw-msg--agent");
    row.setAttribute("data-agw-thinking", "");
    var face = make("img", "agw-msg-face");
    face.src = PHOTO;
    face.alt = "";
    face.width = 24;
    face.height = 24;
    var body = make("div", "agw-msg-body");
    var bar = make("div", "agw-thinking");
    var bars = make("span", "agw-bars");
    bars.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 3; i++) bars.appendChild(make("i", ""));
    bar.appendChild(bars);
    bar.appendChild(make("span", "", "ИИ-помощник отвечает"));
    body.appendChild(bar);
    row.appendChild(face);
    row.appendChild(body);
    ui.log.appendChild(row);
    scrollBottom(true);
  }

  function removeThinking() {
    [].slice.call(ui.log.querySelectorAll("[data-agw-thinking]")).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
  }

  function goHome() {
    state.stage = "ask";
    state.flow = "";
    showView("home");
    renderContext();
  }

  function startRoute(key, option) {
    clearLog();
    state.flow = key;
    state.messages = [];
    state.stage = "choose";
    showView("chat");
    syncSectorFromPage();
    if (key === "audit") return flowAudit();
    if (key === "project") return flowProject();
    if (key === "solution") return flowSolution(option);
    goHome();
  }

  /* ── Маршрут 1: Подобрать решение ──────────────────────────────────────── */

  function flowSolution(option) {
    var ctx = detectContext();
    if (option === "logistics-client" || option === "logistics-dispatcher") {
      return logisticsAnswer(option === "logistics-client" ? "клиенту" : "диспетчеру");
    }
    if (option === "construction-volume" || option === "construction-docs") {
      return constructionAnswer(option === "construction-volume" ? "volume" : "docs");
    }
    if (option === "booking-time" || option === "booking-admin") {
      return bookingAnswer(option === "booking-time" ? "time" : "admin");
    }
    if (ctx.kind === "logistics") return askLogistics();
    if (ctx.kind === "construction") return askConstruction();
    if (ctx.kind === "booking") return askBooking();
    var calc = leadCalc();
    if (calc) return askCalc(calc);
    askManualWork();
  }

  function optionButton(label, run, primary) {
    return { label: label, run: run, primary: !!primary };
  }

  function askManualWork() {
    appendBot({
      text: "Где сейчас больше ручной работы?",
      actions: [
        optionButton("Заявки", function () { recommend("orders"); }, true),
        optionButton("Запись", function () { recommend("booking"); }),
        optionButton("Документы", function () { recommend("docs"); }),
        optionButton("Другое", function () { askOther(); }),
      ],
    });
  }

  function askOther() {
    appendBot({
      text: "Опишите задачу своими словами — отвечу по каталогу или соберу черновик для Вячеслава.",
      actions: [optionButton("Обсудить проект", function () { flowProject(); }, true)],
    });
  }

  function askLogistics() {
    appendBot({
      text: "Кому сообщать о смене статуса рейса?",
      actions: [
        optionButton("Клиенту", function () { logisticsAnswer("клиенту"); }, true),
        optionButton("Диспетчеру", function () { logisticsAnswer("диспетчеру"); }),
      ],
    });
  }

  function logisticsAnswer(to) {
    var L = leadApi();
    var c = catalog();
    var crm = pairFor("logistics", "automation") || pairFor("general", "automation");
    var taskText = "Уведомлять " + to + " о смене статуса рейса";
    var hasDemo = Boolean(c && c.pairs && c.pairs["logistics|crm"] && c.pairs["logistics|crm"].address2);
    if (hasDemo) {
      var p = c.pairs["logistics|crm"];
      appendBot({
        text: "Подойдёт автоматизация уведомлений о статусе рейса.",
        card: { tag: "решение", title: p.serviceTitle || "Автоматизация", lines: [p.card || "", p.hint || ""].filter(Boolean) },
        actions: [
          { label: "Открыть пример", href: p.address2 || "/showcase/" },
          optionButton("Добавить в заявку", function () { addCardToDraft("logistics", "crm", taskText); }, true),
        ],
      });
      return;
    }
    appendBot({
      text: "Отдельного демо для логистики пока нет — не буду показывать выдуманный результат. Запишу задачу без обещаний и передам Вячеславу.",
      card: { tag: "черновик", title: "Уведомления о статусе рейса", lines: ["Кому: " + to, "Без выбранного демо"] },
      actions: [
        optionButton("Добавить в заявку", function () { addCardToDraft("logistics", "automation", taskText); }, true),
        { label: "Написать Вячеславу", href: TG_OWNER },
      ],
    });
  }

  function askConstruction() {
    appendBot({
      text: "Хотите сверить объёмы или собрать документы?",
      actions: [
        optionButton("Сверить объёмы", function () { constructionAnswer("volume"); }, true),
        optionButton("Собрать документы", function () { constructionAnswer("docs"); }),
      ],
    });
  }

  function askDocs() {
    appendBot({
      text: "Что нужно сделать с документами?",
      actions: [
        optionButton("Собрать таблицу", function () { docsAnswer("smeta"); }, true),
        optionButton("Сверить акт", function () { docsAnswer("03-stroyka-ks-panel"); }),
        optionButton("Подготовить комплект КС", function () { docsAnswer("ks23"); }),
        optionButton("Другое", function () { askManualWork(); }),
      ],
    });
  }

  /* Заголовок, пример, ссылка и задание берутся из одной записи каталога. */
  function docsAnswer(slug) {
    var t = taskFor(slug);
    if (!t) {
      askManualWork();
      return;
    }
    appendBot({
      text: "Подойдёт решение «" + t.title + "». Покажу пример и передам задачу — без обещаний по срокам и цене.",
      card: { tag: "решение", title: t.title },
      actions: [
        { label: "Открыть пример", href: t.demo },
        optionButton("Добавить в заявку", function () { addTaskToDraft(t.slug); }, true),
        optionButton("Другой вариант", function () { askDocs(); }),
      ],
    });
  }

  function constructionAnswer(kind) {
    if (kind === "docs") {
      askDocs();
      return;
    }
    var slug = "03-stroyka-ks-panel";
    var t = taskFor(slug);
    var p = pairFor("construction", "automation");
    appendBot({
      text: "Для сверки объёмов откройте панель 03: там смета, КС-2 и КС-3.",
      card: {
        tag: "решение",
        title: t ? t.title : "Сверка объёмов и документы",
        lines: [p && p.card ? p.card : "", p && p.hint ? p.hint : ""].filter(Boolean),
      },
      actions: [
        { label: "Открыть пример", href: t ? t.demo : "/showcase/03-stroyka-ks-panel/" },
        optionButton("Добавить в заявку", function () { addTaskToDraft(t ? t.slug : slug); }, true),
        optionButton("Назад", function () { askConstruction(); }),
      ],
    });
  }

  function askBooking() {
    appendBot({
      text: "Показать выбор времени или работу администратора?",
      actions: [
        optionButton("Выбор времени", function () { bookingAnswer("time"); }, true),
        optionButton("Работа администратора", function () { bookingAnswer("admin"); }),
      ],
    });
  }

  function bookingAnswer(kind) {
    var slug = "04-service-booking-ai";
    var t = taskFor(slug);
    var p = pairFor("general", "interfaces");
    appendBot({
      text: kind === "time" ? "Выбор времени показываю на онлайн-записи." : "Работу администратора с записями и напоминаниями — на демо 04.",
      card: {
        tag: "решение",
        title: p ? p.serviceTitle : "Интерфейсы",
        lines: [p && p.card ? p.card : "", t ? t.title : ""].filter(Boolean),
      },
      actions: [
        { label: kind === "time" ? "Открыть онлайн-запись" : "Открыть демо 04", href: kind === "time" ? "/demo/ny-record/" : (t ? t.demo : "/showcase/04-service-booking-ai/") },
        optionButton("Добавить в заявку", function () { addTaskToDraft(slug); }, true),
        optionButton("Назад", function () { askBooking(); }),
      ],
    });
  }

  function recommend(key) {
    var map = {
      orders: { sector: "general", service: "crm", slug: "01-orders-hub", demo: "/showcase/01-orders-hub/" },
      booking: { sector: "general", service: "interfaces", slug: "04-service-booking-ai", demo: "/demo/ny-record/" },
      docs: { sector: "general", service: "automation", slug: "ks23", demo: "/showcase/03-stroyka-ks-panel/" },
    };
    if (key === "docs") {
      askDocs();
      return;
    }
    var item = map[key] || map.orders;
    var p = pairFor(item.sector, item.service);
    var t = taskFor(item.slug);
    var lines = [];
    if (p && p.hint) lines.push(p.hint);
    appendBot({
      text: key === "orders" ? "Рекомендую собрать заявки из всех каналов в одном окне." : "Рекомендую онлайн-запись: клиент выбирает время сам.",
      card: {
        tag: "рекомендация",
        title: p ? p.serviceTitle : "Решение",
        lines: [p && p.card ? p.card : ""].filter(Boolean).concat(lines),
        note: "Цена и срок — из каталога на странице заявки; без скидок и обещаний.",
      },
      actions: [
        { label: "Открыть пример", href: item.demo },
        optionButton("Добавить в заявку", function () { addTaskToDraft(item.slug); }, true),
        optionButton("Другой вариант", function () { askManualWork(); }),
      ],
    });
  }

  function addTaskToDraft(slug) {
    var L = leadApi();
    if (L) L.applyTask(slug, { force: true });
    state.stage = "draft";
    openDraft();
  }

  function addCardToDraft(sector, service, taskText) {
    var L = leadApi();
    if (L) {
      var card = { sector: sector, service: service, task: taskText };
      if (sector === "logistics") card.niche = "Логистика";
      L.applyCard(card, { force: true });
    }
    state.stage = "draft";
    openDraft();
  }

  /* ── Расчёт из 02 через DyLead ─────────────────────────────────────────── */

  function pluralModules(n) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return "модуль";
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return "модуля";
    return "модулей";
  }

  function askCalc(calc) {
    var mods = Array.isArray(calc.modules) ? calc.modules : [];
    var count = mods.length;
    if (!count) return askManualWork();
    appendBot({
      text: "В брифе " + count + " " + pluralModules(count) + ". Показать состав?",
      actions: [
        optionButton("Показать состав", showCalcCurrent, true),
        optionButton("Изменить", function () {
          var base = location.pathname && location.pathname !== "/" ? "/showcase/02-engineering-vitrine/" : "/showcase/02-engineering-vitrine/";
          location.href = base;
        }),
        optionButton("Добавить в заявку", addCalcToDraft),
      ],
    });
  }

  function showCalcCurrent() {
    var calc = leadCalc();
    if (!calc) {
      appendBot({
        text: "Актуального расчёта в черновике пока нет. Его можно собрать на странице 02 — тогда покажу состав и срок здесь.",
        actions: [
          { label: "Открыть конструктор 02", href: "/showcase/02-engineering-vitrine/", primary: true },
          optionButton("Обсудить проект", function () { flowProject(); }),
        ],
      });
      return;
    }
    var mods = Array.isArray(calc.modules) ? calc.modules : [];
    var names = mods.map(function (m) {
      return (m && m.name ? m.name : "") + (m && m.days ? " · " + m.days + " дн." : "");
    }).filter(Boolean);
    var lines = names.slice(0, 8);
    if (calc.nicheTitle || calc.niche) lines.push("Ниша: " + (calc.nicheTitle || calc.niche));
    if (calc.days) lines.push("Срок: " + calc.days + " дн.");
    if (calc.revision) lines.push("Редакция: " + calc.revision);
    appendBot({
      text: "Расчёт из конструктора 02. Сумма и срок — как в актуальной смете.",
      card: { tag: "демонстрационный расчёт", title: calc.nicheTitle || calc.niche || "Пилот", price: formatRub(calc.price) || "", lines: lines },
      actions: [
        optionButton("Добавить в заявку", addCalcToDraft, true),
        { label: "Изменить", href: "/showcase/02-engineering-vitrine/" },
      ],
    });
  }

  function addCalcToDraft() {
    var L = leadApi();
    var calc = leadCalc();
    if (L && calc) {
      var res = L.applyCalc(calc, { force: true });
      if (res && res.conflict) {
        appendBot({
          text: "В черновике уже есть ваш текст. Заменить его расчётом или оставить?",
          actions: [
            optionButton("Заменить", function () {
              L.applyCalc(calc, { force: true });
              openDraft();
            }),
            optionButton("Оставить прежний текст", function () { openDraft(); }),
          ],
        });
        return;
      }
    }
    openDraft();
  }

  function showPackages() {
    var pkgs = packagesFor();
    if (!pkgs.length) {
      appendBot({ text: "Каталог цен сейчас недоступен. Откройте раздел стоимости на странице контактов." });
      return;
    }
    var lines = pkgs.map(function (p) {
      return p.title + ": " + p.fromText + ", " + p.term + ". " + (p.includes || "");
    });
    appendBot({
      text: "Сравнить состав и сроки комплектов:",
      card: { tag: "каталог", title: "Комплекты", lines: lines, note: "Значения — из общего прайса, редакция " + (catalog().prices.revision || "") },
      actions: [
        { label: "Открыть прайс", href: "/contacts/#prices" },
        optionButton("Обсудить проект", function () { flowProject(); }, true),
      ],
    });
  }

  /* ── Маршрут 2: Проверить сайт (только подтверждённое состояние S04) ──── */

  function auditSiteState() {
    var out = { present: false, status: "", phase: "", finding: "", verdict: "", reportId: "", exhausted: false, last: null };
    var root = document.getElementById("quick-audit");
    var bridge = auditBridge();
    if (bridge) {
      try {
        out.exhausted = !!bridge.exhausted();
        out.last = bridge.lastResult();
      } catch (e) {
        /* мост недоступен */
      }
    }
    if (!root) return out;
    out.present = true;
    var box = root.querySelector("[data-state]");
    if (box) out.status = box.getAttribute("data-status") || "";
    var phase = root.querySelector("[data-phase]");
    if (phase) out.phase = String(phase.textContent || "").trim();
    var result = root.querySelector("[data-result]");
    if (result) {
      var finding = result.querySelector(".dy-report-finding-head strong");
      if (finding) out.finding = String(finding.textContent || "").trim();
      var verdict = result.querySelector(".dy-report-verdict");
      if (verdict) out.verdict = String(verdict.textContent || "").trim();
      var rep = result.querySelector(".dy-report");
      if (rep && rep.getAttribute("data-report-id")) out.reportId = rep.getAttribute("data-report-id");
    }
    return out;
  }

  function flowAudit() {
    var q = auditSiteState();
    if (q.status === "waiting") {
      appendBot({
        text: (q.phase || "Идёт проверка") + ". Статус обновляется в форме проверки; здесь не дублирую таймер.",
        actions: [optionButton("Показать ход проверки", openAuditField, true)],
      });
      return;
    }
    if (q.status === "done") return auditReport();
    if (q.exhausted) return auditExhausted(q);
    if (!q.present) {
      appendBot({
        text: "Проверка ссылки открыта на главной, в блоке автора. Вставьте ссылку и нажмите «Старт».",
        actions: [{ label: "Перейти к проверке", href: "/#quick-audit", primary: true, close: true }],
      });
      return;
    }
    appendBot({
      text: "Вставьте ссылку и нажмите «Старт». Бесплатно · 1 проверка в сутки.",
      actions: [
        optionButton("Перейти к полю", openAuditField, true),
        optionButton("Обсудить проект", function () { flowProject(); }),
      ],
    });
  }

  function auditExhausted(q) {
    var hasLast = !!(q && q.last && q.last.report);
    appendBot({
      text: "Сегодня проверка уже использована. Новую попытку не запускаю.",
      actions: hasLast
        ? [optionButton("Открыть последний результат", openLastResult, true), { label: "Написать Вячеславу", href: TG_OWNER }]
        : [{ label: "Написать Вячеславу", href: TG_OWNER }],
    });
  }

  function auditReport() {
    var q = auditSiteState();
    var lines = [];
    if (q.verdict) lines.push(q.verdict);
    appendBot({
      text: q.finding ? "Сначала стоит исправить: " + q.finding : "Отчёт готов.",
      card: lines.length ? { tag: "отчёт", title: "Что показала проверка", lines: lines } : null,
      actions: [
        optionButton("Обсудить исправления", discussAudit, true),
        { label: "Открыть отчёт", href: "#quick-audit", close: true, run: openAuditField },
      ],
    });
  }

  function discussAudit() {
    var L = leadApi();
    var q = auditSiteState();
    if (L) {
      var res = L.applyAudit(q.reportId ? { ref: q.reportId } : {}, { force: true });
      if (res && res.conflict) {
        state.stage = "draft";
        openDraft({ audit: true });
        return;
      }
    }
    state.stage = "draft";
    openDraft();
  }

  function openAuditField() {
    var field = document.getElementById("audit-url");
    var box = document.getElementById("quick-audit");
    close();
    if (!field || !box) {
      location.href = "/#quick-audit";
      return;
    }
    if (box.scrollIntoView) box.scrollIntoView({ block: "start", behavior: "auto" });
    else box.scrollIntoView();
    try {
      field.focus({ preventScroll: true });
    } catch (e) {
      field.focus();
    }
  }

  function openLastResult() {
    var btn = document.querySelector("#quick-audit [data-open-last]");
    close();
    if (btn) {
      btn.click();
      var box = document.getElementById("quick-audit");
      if (box && box.scrollIntoView) box.scrollIntoView({ block: "start", behavior: "auto" });
    } else {
      location.href = "/#quick-audit";
    }
  }

  /* ── Маршрут 3: Обсудить проект — редактируемый черновик ──────────────── */

  function flowProject() {
    state.stage = "draft";
    openDraft();
  }

  function hasLeadSelection(st) {
    return !!(st && (st.card || st.task || st.pkg || st.calc || st.audit || st.brief));
  }

  function draftCommentValue(snap) {
    var st = snap && snap.state;
    if (st && st.text && st.text.manual) return String(st.text.value || "");
    if (hasLeadSelection(st)) return "";
    return "";
  }

  function updateDraftPreview() {
    if (!ui.draftPreview) return;
    var L = leadApi();
    if (!L) return;
    var comment = String(ui.draft.value || "").trim();
    var snap = leadSnapshot();
    var hasSel = hasLeadSelection(snap.state);
    if (!comment && !hasSel) {
      ui.draftPreview.textContent = "Заявка с сайта ai-deryabin.ru\nЗадача: " + (String(ui.draft.value || "").trim() || "…");
      return;
    }
    try {
      ui.draftPreview.textContent = L.composeDraft(comment);
    } catch (_) {
      ui.draftPreview.textContent = snap.draft || "";
    }
  }

  function openDraft(opts) {
    opts = opts || {};
    var snap = leadSnapshot();
    var st = snap.state;
    var value = draftCommentValue(snap);
    if (!value && !hasLeadSelection(st)) {
      value = state.messages.filter(function (m) { return m.role === "user"; }).slice(-3).map(function (m) { return m.content; }).join("\n");
    }
    if (opts.audit && !value && !hasLeadSelection(st)) {
      value = "Разобрать результаты проверки ссылки и обсудить, что исправить первым.";
    }
    ui.draft.value = value;
    updateDraftPreview();
    ui.draftNote.textContent = st && st.calc
      ? "В сообщении есть актуальный демонстрационный расчёт. Контакты заполняются только в форме заявки."
      : "Отправка — только по вашей команде в форме заявки. Контакты сюда не попадают.";
    showView("draft");
    try {
      ui.draft.focus({ preventScroll: true });
    } catch (e) {
      ui.draft.focus();
    }
  }

  function transferDraft() {
    var value = String(ui.draft.value || "").trim();
    var L = leadApi();
    var snap = leadSnapshot();
    var hasSel = hasLeadSelection(snap.state);
    var wasManual = !!(snap.state && snap.state.text && snap.state.text.manual);
    if (!value && !hasSel) {
      ui.draftNote.textContent = "Добавьте описание задачи — хотя бы одну строку.";
      ui.draft.focus();
      return;
    }
    if (L) {
      if (value && (!wasManual || snap.text.trim() !== value)) {
        L.setText(value.slice(0, 1500), true);
      } else if (!value && wasManual) {
        L.setText("", false);
      }
    }
    var onContacts = /^\/contacts(\/|$)/.test(location.pathname || "");
    if (onContacts) {
      close();
      var form = document.getElementById("lead");
      if (form && form.scrollIntoView) form.scrollIntoView({ block: "start", behavior: "auto" });
      if (location.hash !== "#lead") {
        try {
          history.replaceState(null, "", "#lead");
        } catch (e) {
          location.hash = "#lead";
        }
      }
      return;
    }
    location.href = CONTACTS;
  }

  /* ── Свободный ввод: модель с мгновенным запасным режимом ─────────────── */

  function submitInput() {
    var text = ui.input.value.trim();
    if (!text || state.loading) return;
    ui.input.value = "";
    autoGrow();
    sendMessage(text);
  }

  function abortPending() {
    if (state.controller) {
      try {
        state.controller.abort();
      } catch (e) {
        /* ignore */
      }
      state.controller = null;
    }
  }

  function finishLoading() {
    state.loading = false;
    removeThinking();
    ui.send.disabled = false;
    ui.input.disabled = false;
    ui.log.removeAttribute("aria-busy");
    [].slice.call(ui.log.querySelectorAll(".agw-chip")).forEach(function (b) {
      if (b.tagName === "BUTTON") b.disabled = false;
    });
    updateRoute();
    if (state.open && state.view === "chat") {
      try {
        ui.input.focus({ preventScroll: true });
      } catch (e) {
        /* ignore */
      }
    }
  }

  function sendMessage(rawText, opts) {
    opts = opts || {};
    var text = String(rawText || "").trim();
    if (!text || state.loading) return;
    if (text.length > 1000) text = text.slice(0, 1000);
    state.lastRequest = text;
    if (state.view !== "chat") {
      state.stage = "choose";
      showView("chat");
    }
    if (!opts.retry) {
      appendUser(text);
      state.messages.push({ role: "user", content: text });
    }

    if (state.simple) {
      localAnswer(text);
      return;
    }

    state.loading = true;
    state.seq++;
    var seq = state.seq;
    abortPending();
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    state.controller = ctl;
    ui.send.disabled = true;
    ui.input.disabled = true;
    [].slice.call(ui.log.querySelectorAll(".agw-chip")).forEach(function (b) {
      if (b.tagName === "BUTTON") b.disabled = true;
    });
    ui.log.setAttribute("aria-busy", "true");
    showThinking();
    updateRoute();

    var sectorSelect = document.querySelector("[data-sector]");
    var sectorKey = state.sector ? state.sector.key : sectorSelect && sectorSelect.value ? sectorSelect.value : "";
    var ctx = detectContext();
    var payload = {
      agent: state.agent || "main",
      page: location.pathname || "/",
      messages: state.messages.slice(-8).map(function (m) { return { role: m.role, content: m.content }; }),
      context: { kind: ctx.kind, sector: sectorKey || "", step: state.stage },
    };

    var init = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) };
    if (ctl) init.signal = ctl.signal;

    fetch(API_CHAT, init)
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return { ok: false, error: "bad_response" };
          })
          .then(function (data) {
            return { status: res.status, data: data };
          });
      })
      .then(function (result) {
        if (seq !== state.seq) return;
        finishLoading();
        var data = result.data || {};
        if (result.status === 200 && data.ok && data.reply) {
          var reply = String(data.reply).slice(0, 4000);
          state.messages.push({ role: "assistant", content: reply });
          appendBot({
            text: reply,
            actions: [
              optionButton("Подобрать решение", function () { startRoute("solution"); }),
              optionButton("Обсудить проект", function () { flowProject(); }, true),
              { label: "Написать Вячеславу", href: TG_OWNER },
            ],
          });
        } else if (result.status === 429) {
          appendNotice("На сегодня лимит сообщений исчерпан. Выберите маршрут ниже или напишите Вячеславу.", { retry: false });
        } else {
          fallbackNotice("Модель временно не ответила. Маршруты, каталог и черновик доступны без неё.");
        }
      })
      .catch(function (err) {
        if (seq !== state.seq) return;
        if (err && err.name === "AbortError") return;
        finishLoading();
        fallbackNotice("Нет связи с моделью. Отвечу по каталогу без неё.");
      });
  }

  function fallbackNotice(text) {
    appendNotice(text, { retry: true });
    localAnswer(state.lastRequest, { quiet: true });
  }

  /* Простой режим: локальные ответы по каталогу, без сети и модели. */
  function localAnswer(rawText, opts) {
    opts = opts || {};
    var t = String(rawText || "").toLowerCase().replace(/ё/g, "е");
    if (!opts.quiet) {
      appendBot({
        text: "Режим «Ответы по каталогу»: отвечаю без ИИ-модели.",
        actions: [
          optionButton("Подобрать решение", function () { startRoute("solution"); }, true),
          optionButton("Проверить сайт", function () { startRoute("audit"); }),
          optionButton("Обсудить проект", function () { flowProject(); }),
        ],
      });
    }
    if (/аудит|провер|ссылк|сайт|канал/.test(t)) {
      startRoute("audit");
      return;
    }
    if (/кс\s*-?\s*[23]|сверк[а-я]*.*смет|смет.*сверк/.test(t)) {
      var ksTask = taskFor("03-stroyka-ks-panel");
      var pkgs = packagesFor();
      var startPkg = pkgs.find(function (x) { return x.id === "start"; });
      var priceText = startPkg
        ? "В строительном комплекте «Старт» такой интерфейс с уведомлениями стоит " + startPkg.fromText + ", ориентир " + startPkg.term + "."
        : "В строительном комплекте «Старт» такой интерфейс с уведомлениями стоит от 55 000 ₽, ориентир 7–10 дней.";
      appendBot({
        text: "Открыть сверку КС-2 со сметой: /showcase/03-stroyka-ks-panel/. " + priceText + " Стоимость отдельной сверки уточню по объёму документов.",
        card: { tag: "каталог", title: ksTask ? ksTask.title : "Сверять смету, КС-2 и КС-3" },
        actions: [
          { label: "Открыть сверку КС-2 со сметой", href: "/showcase/03-stroyka-ks-panel/", primary: true },
          optionButton("Добавить в заявку", function () { addTaskToDraft("03-stroyka-ks-panel"); }),
          optionButton("Обсудить мою задачу", function () { flowProject(); }),
        ],
      });
      return;
    }
    if (/кс|смет|строй|объем|документ/.test(t)) {
      recommend("docs");
      return;
    }
    if (/запис|окн|врем|бронир|календар/.test(t)) {
      recommend("booking");
      return;
    }
    if (/цен|стоим|сколько|прайс|тариф|комплект|пакет/.test(t)) {
      showPackages();
      return;
    }
    if (/заявк|бот|telegram|телеграм|сообщ|уведомл|рейс|логист/.test(t)) {
      recommend("orders");
      return;
    }
    if (/парс|таблиц|excel|данн|выгруз/.test(t)) {
      recommend("docs");
      return;
    }
    if (/ии|секретар|ассистент|помощник/.test(t)) {
      recommend("booking");
      return;
    }
    appendBot({
      text: "Уточните, пожалуйста, что упростить: заявки, запись или документы?",
      actions: [
        optionButton("Заявки", function () { recommend("orders"); }, true),
        optionButton("Запись", function () { recommend("booking"); }),
        optionButton("Документы", function () { recommend("docs"); }),
        optionButton("Обсудить проект", function () { flowProject(); }),
      ],
    });
  }

  function showBlogDemo() {
    appendBot({
      text: "По этой теме подойдёт демо онлайн-записи и каталог прототипов.",
      actions: [
        { label: "Демо онлайн-записи", href: "/demo/ny-record/", primary: true },
        { label: "Каталог прототипов", href: "/showcase/" },
      ],
    });
  }

  /* ── Запуск ────────────────────────────────────────────────────────────── */

  function init() {
    build();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.AgentWidget = {
    open: function (opts) {
      open(opts || {});
    },
    close: close,
    ask: function (text, opts) {
      init();
      open(opts || {});
      sendMessage(text);
    },
    setSimple: setSimple,
    getAgentId: function () {
      return state.agent || "main";
    },
  };
})();
