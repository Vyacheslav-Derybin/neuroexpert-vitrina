/* Агент Вячеслава — виджет витрины. Без зависимостей.
 * Мозг: Cloudflare Worker /api/chat (DeepSeek V4.1 Flash 1214, model deepseek-flash).
 * Заявка: POST /api/lead -> Telegram Вячеслава. Ноль секретов в браузере. */
(function () {
  "use strict";

  var PHOTO = "/assets/agent/agent-avatar-20261219-160.webp";
  var TG_OWNER = "https://t.me/Deryabin_ai";
  var API_CHAT = "/api/chat";
  var API_LEAD = "/api/lead";
  var COMPACT_ZONES =
    "main > section:not(.fin-hero):not(.contacts-hero), #tasks, #contacts, .fin-tasks-grid, .fin-brief, form[data-sn-form], #lead, .panel, #channels, #contract, #faq";

  var PROFILES = {
    main: {
      title: "Агент Вячеслава",
      role: "Автоматизация бизнеса и внедрение ИИ",
      launchName: "Агент Вячеслава",
      launchSub: "на связи, спросите о задаче",
      agentLabel: "Агент Вячеслава",
      hello:
        "Здравствуйте. Я агент Вячеслава по автоматизации бизнеса и внедрению ИИ: аудит → демо → внедрение → обслуживание. С чего начнём?",
      label: "С чего начнём",
      placeholder: "Опишите задачу или вопрос",
      defaultTask: "",
      leadTitle: "Передать заявку Вячеславу",
      leadSub:
        "Вячеслав получит её в Telegram и свяжется с вами. Обычно отвечает в течение рабочего дня.",
      doneText:
        "Вячеслав получил заявку и свяжется с вами по указанному контакту. Можно продолжить разговор или написать ему в Telegram.",
      tasks: [
        {
          title: "Бесплатный аудит и демо",
          sub: "разберём процесс и покажем результат",
          price: "бесплатно",
          ask: "Хочу бесплатный аудит процесса и демо: как это проходит и что нужно от меня?",
        },
        {
          title: "Интерфейс онлайн-записи",
          sub: "клиент записывается сам",
          price: "от 35 000 ₽",
          ask: "Что входит в интерфейс онлайн-записи, сколько стоит и как проходит внедрение?",
        },
        {
          title: "ИИ-ассистент в Telegram",
          sub: "заявки, запись, уведомления",
          price: "от 15 000 ₽",
          ask: "Как ИИ-ассистент в Telegram принимает заявки и записи? Что входит и сколько стоит?",
        },
        {
          title: "ИИ-секретарь и агент поддержки",
          sub: "отвечают клиентам по прайсу",
          price: "от 35 000 ₽",
          ask: "Как работают ИИ-секретарь и агент поддержки клиентов? Что входит и сколько стоит?",
        },
        {
          title: "Парсеры и КС-2/КС-3",
          sub: "документ — от 5 000 ₽ · парсер — от 8 000 ₽",
          price: "",
          ask: "Нужно собрать данные в таблицу или автоматизировать сметы и КС-2/КС-3. Что предложите и сколько стоит?",
        },
      ],
    },
    barber: {
      title: "Секретарь барбершопа",
      role: "Демо ИИ-секретаря · барбершоп «Бритва»",
      launchName: "Демо: секретарь барбершопа",
      launchSub: "пример агента для ниши",
      agentLabel: "Демо-секретарь",
      hello:
        "Здравствуйте! Это демо ИИ-секретаря барбершопа «Бритва»: отвечу по услугам и свободным окнам, а заявку передам Вячеславу. Названия и цены — демонстрационные.",
      label: "Попробуйте спросить",
      placeholder: "Спросите про услугу, цену или запись",
      defaultTask: "Интересует ИИ-секретарь для моего бизнеса",
      leadTitle: "Заявка Вячеславу",
      leadSub:
        "Это демо. Заявка уйдёт Вячеславу: он покажет, как такой секретарь будет работать в вашем барбершопе.",
      doneText:
        "Вячеслав получил заявку и свяжется с вами. Можно продолжить пробовать демо или написать ему в Telegram.",
      tasks: [
        {
          title: "Записаться на стрижку с бородой",
          sub: "75 мин · комплекс",
          price: "3 900 ₽",
          ask: "Хочу записаться на стрижку с бородой. Какие есть свободные окна?",
        },
        {
          title: "Сколько стоит мужская стрижка?",
          sub: "45 мин · мастер",
          price: "2 500 ₽",
          ask: "Сколько стоит мужская стрижка и что входит?",
        },
        {
          title: "Хочу такого секретаря для бизнеса",
          sub: "внедрение под вашу нишу",
          price: "от 35 000 ₽",
          ask: "Хочу такого ИИ-секретаря для своего бизнеса. Как это устроено и сколько стоит?",
        },
      ],
    },
    auto: {
      title: "Секретарь автосервиса",
      role: "Демо ИИ-секретаря · автосервис «Ось»",
      launchName: "Демо: секретарь автосервиса",
      launchSub: "пример агента для ниши",
      agentLabel: "Демо-секретарь",
      hello:
        "Здравствуйте! Это демо ИИ-секретаря автосервиса «Ось»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные.",
      label: "Попробуйте спросить",
      placeholder: "Спросите про услугу, цену или запись",
      defaultTask: "Интересует ИИ-секретарь для автосервиса",
      leadTitle: "Заявка Вячеславу",
      leadSub:
        "Это демо. Заявка уйдёт Вячеславу: он покажет, как такой секретарь будет работать в вашем автосервисе.",
      doneText:
        "Вячеслав получил заявку и свяжется с вами. Можно продолжить пробовать демо или написать ему в Telegram.",
      tasks: [
        {
          title: "Записаться на ТО-2",
          sub: "3 часа · масло и фильтры",
          price: "9 500 ₽",
          ask: "Хочу записаться на ТО-2. Какие есть свободные окна?",
        },
        {
          title: "Сколько стоит шиномонтаж R16?",
          sub: "60 мин · 4 колеса",
          price: "2 800 ₽",
          ask: "Сколько стоит шиномонтаж R16 и когда можно приехать?",
        },
        {
          title: "Хочу такого секретаря для бизнеса",
          sub: "внедрение под вашу нишу",
          price: "от 35 000 ₽",
          ask: "Хочу такого ИИ-секретаря для своего автосервиса. Как это устроено и сколько стоит?",
        },
      ],
    },
    photo: {
      title: "Секретарь фотостудии",
      role: "Демо ИИ-секретаря · фотостудия «Кадр»",
      launchName: "Демо: секретарь фотостудии",
      launchSub: "пример агента для ниши",
      agentLabel: "Демо-секретарь",
      hello:
        "Здравствуйте! Это демо ИИ-секретаря фотостудии «Кадр»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные.",
      label: "Попробуйте спросить",
      placeholder: "Спросите про услугу, цену или запись",
      defaultTask: "Интересует ИИ-секретарь для фотостудии",
      leadTitle: "Заявка Вячеславу",
      leadSub:
        "Это демо. Заявка уйдёт Вячеславу: он покажет, как такой секретарь будет работать в вашей фотостудии.",
      doneText:
        "Вячеслав получил заявку и свяжется с вами. Можно продолжить пробовать демо или написать ему в Telegram.",
      tasks: [
        {
          title: "Забронировать семейную фотосессию",
          sub: "90 мин · студия",
          price: "6 000 ₽",
          ask: "Хочу забронировать семейную фотосессию. Какие есть свободные окна?",
        },
        {
          title: "Сколько стоит портретная съёмка?",
          sub: "60 мин · 2 образа",
          price: "4 500 ₽",
          ask: "Сколько стоит портретная съёмка и что входит?",
        },
        {
          title: "Хочу такого секретаря для бизнеса",
          sub: "внедрение под вашу нишу",
          price: "от 35 000 ₽",
          ask: "Хочу такого ИИ-секретаря для своей фотостудии. Как это устроено и сколько стоит?",
        },
      ],
    },
    dental: {
      title: "Секретарь стоматологии",
      role: "Демо ИИ-секретаря · стоматология «Дента»",
      launchName: "Демо: секретарь стоматологии",
      launchSub: "пример агента для ниши",
      agentLabel: "Демо-секретарь",
      hello:
        "Здравствуйте! Это демо ИИ-секретаря стоматологии «Дента»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные.",
      label: "Попробуйте спросить",
      placeholder: "Спросите про услугу, цену или запись",
      defaultTask: "Интересует ИИ-секретарь для стоматологии",
      leadTitle: "Заявка Вячеславу",
      leadSub:
        "Это демо. Заявка уйдёт Вячеславу: он покажет, как такой секретарь будет работать в вашей клинике.",
      doneText:
        "Вячеслав получил заявку и свяжется с вами. Можно продолжить пробовать демо или написать ему в Telegram.",
      tasks: [
        {
          title: "Записаться на профгигиену",
          sub: "60 мин · ультразвук",
          price: "5 500 ₽",
          ask: "Хочу записаться на профессиональную гигиену. Какие есть свободные окна?",
        },
        {
          title: "Сколько стоит консультация?",
          sub: "30 мин · врач",
          price: "1 200 ₽",
          ask: "Сколько стоит консультация и план лечения?",
        },
        {
          title: "Хочу такого секретаря для бизнеса",
          sub: "внедрение под вашу нишу",
          price: "от 35 000 ₽",
          ask: "Хочу такого ИИ-секретаря для своей клиники. Как это устроено и сколько стоит?",
        },
      ],
    },
    tutor: {
      title: "Секретарь учебного центра",
      role: "Демо ИИ-секретаря · учебный центр «Фокус»",
      launchName: "Демо: секретарь учебного центра",
      launchSub: "пример агента для ниши",
      agentLabel: "Демо-секретарь",
      hello:
        "Здравствуйте! Это демо ИИ-секретаря учебного центра «Фокус»: подскажу цены и свободные окна, а заявку передам Вячеславу. Названия и цены — демонстрационные.",
      label: "Попробуйте спросить",
      placeholder: "Спросите про услугу, цену или запись",
      defaultTask: "Интересует ИИ-секретарь для учебного центра",
      leadTitle: "Заявка Вячеславу",
      leadSub:
        "Это демо. Заявка уйдёт Вячеславу: он покажет, как такой секретарь будет работать в вашем учебном центре.",
      doneText:
        "Вячеслав получил заявку и свяжется с вами. Можно продолжить пробовать демо или написать ему в Telegram.",
      tasks: [
        {
          title: "Записаться на диагностику уровня",
          sub: "40 мин · преподаватель",
          price: "бесплатно",
          ask: "Хочу записаться на диагностику уровня. Какие есть свободные окна?",
        },
        {
          title: "Сколько стоит подготовка к ЕГЭ?",
          sub: "60 мин · индивидуально",
          price: "2 800 ₽",
          ask: "Сколько стоит подготовка к ЕГЭ и как проходят занятия?",
        },
        {
          title: "Хочу такого секретаря для бизнеса",
          sub: "внедрение под вашу нишу",
          price: "от 35 000 ₽",
          ask: "Хочу такого ИИ-секретаря для учебного центра. Как это устроено и сколько стоит?",
        },
      ],
    },
  };

  var state = {
    agent: "main",
    open: false,
    view: "home",
    messages: [],
    loading: false,
    leadReturnView: "home",
    lastFocus: null,
    initialized: false,
    compact: false,
    sector: null,
    sectorOpen: false,
    lastRequest: "",
  };

  var ui = {};
  var compactObserver = null;
  var compactTargets = [];
  var compactHits = [];
  var compactMedia = [];
  var compactFallbackQueued = false;
  var scheduleAvoid = null;
  var viewportBound = false;

  function launchLabel(p) {
    return state.agent === "main" ? "Открыть чат с агентом Вячеслава" : "Открыть чат: " + p.launchName;
  }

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
    var compact = isCompactForced() || compactHits.length > 0;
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
    if (!isCompactForced()) {
      compactHits = compactTargets.filter(zoneInView);
    }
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
      compactObserver = new IntersectionObserver(onCompactEntries, {
        root: null,
        rootMargin: "0px",
        threshold: 0,
      });
      compactTargets.forEach(function (node) {
        compactObserver.observe(node);
      });
    } else {
      window.addEventListener("scroll", compactFallback, { passive: true });
      window.addEventListener("resize", compactFallback);
      compactFallback();
    }
    syncCompact();
  }

  function setupAvoid() {
    if (!ui.root || !ui.launch) return;
    var frame = 0;
    var update = function () {
      frame = 0;
      if (!ui.root.isConnected) return;
      if (state.open) {
        ui.root.classList.remove("is-avoid");
        return;
      }
      var rect = ui.launch.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var controls = document.querySelectorAll("[data-pause],[data-prev],[data-next],.fin-tick,.fin-ctrl button,.fin-ctrl a");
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

  function profile() {
    return PROFILES[state.agent] || PROFILES.main;
  }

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
      '<button class="agw-launch" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="agw-panel" aria-label="Открыть чат с агентом Вячеслава">' +
      '<img class="agw-launch-face" src="' + PHOTO + '" alt="" width="42" height="42" decoding="async">' +
      '<span class="agw-launch-txt"><span class="agw-launch-name" data-agw-launch-name></span><span class="agw-launch-sub" data-agw-launch-sub></span></span>' +
      '<span class="agw-launch-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
      "</button>" +
      '<section class="agw-panel" id="agw-panel" role="dialog" aria-modal="false" aria-labelledby="agw-title" tabindex="-1" data-view="home" hidden>' +
      '<header class="agw-head">' +
      '<img class="agw-face" src="' + PHOTO + '" alt="Вячеслав Дерябин" width="46" height="46" decoding="async">' +
      '<div class="agw-head-txt"><h2 class="agw-title" id="agw-title" data-agw-title></h2><p class="agw-role" data-agw-role></p></div>' +
      '<button class="agw-close" type="button" aria-label="Закрыть чат с агентом"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      "</header>" +
      '<div class="agw-route" aria-label="Этапы разговора">' +
      '<span data-agw-step="1" class="is-on">01 Задача</span>' +
      '<span data-agw-step="2">02 Ориентир</span>' +
      '<span data-agw-step="3">03 Заявка</span>' +
      "</div>" +
      '<div class="agw-sector" data-agw-sector hidden>' +
      '<button class="agw-sector-chip" type="button" data-agw-sector-toggle aria-expanded="false" aria-controls="agw-sector-list">' +
      '<span class="agw-sector-tag">Мой бизнес</span>' +
      '<span class="agw-sector-dash" aria-hidden="true">—</span>' +
      '<span class="agw-sector-val" data-agw-sector-val></span>' +
      '<span class="agw-sector-edit">Сменить</span>' +
      "</button>" +
      '<div class="agw-sector-list" id="agw-sector-list" data-agw-sector-list role="group" aria-label="Выберите сферу" hidden></div>' +
      "</div>" +
      '<div class="agw-body" data-agw-body>' +
      '<div class="agw-view" data-agw-view="home">' +
      '<p class="agw-hello" data-agw-hello></p>' +
      '<p class="agw-label" data-agw-label></p>' +
      '<div class="agw-tasks" data-agw-tasks role="group" aria-label="Быстрый старт"></div>' +
      '<p class="agw-proto"><a href="/showcase/">Выбрать задачу и открыть живой прототип</a></p>' +
      '<p class="agw-hint">Или напишите своими словами: разберу процесс и предложу следующий шаг.</p>' +
      '<ul class="agw-facts" data-agw-facts aria-label="Условия работы"></ul>' +
      "</div>" +
      '<div class="agw-view" data-agw-view="chat" hidden>' +
      '<div class="agw-log" data-agw-log role="log" aria-live="polite" aria-relevant="additions text"></div>' +
      "</div>" +
      '<div class="agw-view" data-agw-view="lead" hidden>' +
      '<div class="agw-lead-head">' +
      '<button class="agw-back" type="button" data-agw-lead-back><svg class="agw-back-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Назад</button>' +
      '<h3 class="agw-lead-title" data-agw-lead-title></h3>' +
      '<p class="agw-lead-sub" data-agw-lead-sub></p>' +
      "</div>" +
      '<form class="agw-lead-form" data-agw-lead-form novalidate>' +
      '<label class="agw-field">Имя<input name="name" type="text" maxlength="80" autocomplete="name" placeholder="Как к вам обращаться" required></label>' +
      '<label class="agw-field">Контакт<input name="contact" type="text" maxlength="120" autocomplete="tel" placeholder="Telegram, телефон или почта" required></label>' +
      '<label class="agw-field">Задача<textarea name="task" rows="3" maxlength="1000" placeholder="Что нужно сделать или какая услуга интересует"></textarea></label>' +
      '<label class="agw-consent"><input type="checkbox" name="consent" required><span>Согласен на обработку данных по <a href="/privacy.html" target="_blank" rel="noopener">политике</a></span></label>' +
      '<div class="agw-hp" aria-hidden="true"><label>Не заполняйте<input type="text" name="hp" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="agw-error" data-agw-lead-error role="alert" hidden></p>' +
      '<button class="agw-submit" type="submit">Отправить заявку</button>' +
      "</form>" +
      "</div>" +
      '<div class="agw-view agw-done" data-agw-view="done" hidden>' +
      '<div class="agw-done-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<h3 class="agw-done-title">Заявка передана</h3>' +
      '<p class="agw-done-text" data-agw-done-text></p>' +
      '<p class="agw-done-id" data-agw-done-id></p>' +
      '<div class="agw-done-actions">' +
      '<button class="agw-btn" type="button" data-agw-continue>Продолжить разговор</button>' +
      '<a class="agw-btn agw-btn--ghost" href="' + TG_OWNER + '" target="_blank" rel="noopener">Написать Вячеславу в Telegram</a>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<form class="agw-compose" data-agw-compose novalidate>' +
      '<label class="sr-only" for="agw-input">Ваш вопрос агенту</label>' +
      '<textarea class="agw-input" id="agw-input" rows="1" maxlength="1000" placeholder="Опишите задачу или задайте вопрос" autocomplete="off" enterkeyhint="send"></textarea>' +
      '<button class="agw-send" type="submit" aria-label="Отправить сообщение"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>' +
      "</form>" +
      '<div class="agw-foot" data-agw-foot>' +
      '<span class="agw-note">ИИ-помощник. <a href="/privacy.html" target="_blank" rel="noopener">Политика</a></span>' +
      '<button class="agw-lead-link" type="button" data-agw-lead-open>Оставить заявку</button>' +
      "</div>" +
      "</section>";

    document.body.appendChild(root);

    ui.root = root;
    ui.launch = root.querySelector(".agw-launch");
    ui.launchName = root.querySelector("[data-agw-launch-name]");
    ui.launchSub = root.querySelector("[data-agw-launch-sub]");
    ui.panel = root.querySelector(".agw-panel");
    ui.title = root.querySelector("[data-agw-title]");
    ui.role = root.querySelector("[data-agw-role]");
    ui.close = root.querySelector(".agw-close");
    ui.body = root.querySelector("[data-agw-body]");
    ui.hello = root.querySelector("[data-agw-hello]");
    ui.label = root.querySelector("[data-agw-label]");
    ui.tasks = root.querySelector("[data-agw-tasks]");
    ui.facts = root.querySelector("[data-agw-facts]");
    ui.log = root.querySelector("[data-agw-log]");
    ui.compose = root.querySelector("[data-agw-compose]");
    ui.input = root.querySelector("#agw-input");
    ui.send = root.querySelector(".agw-send");
    ui.foot = root.querySelector("[data-agw-foot]");
    ui.leadOpen = root.querySelector("[data-agw-lead-open]");
    ui.leadBack = root.querySelector("[data-agw-lead-back]");
    ui.leadTitle = root.querySelector("[data-agw-lead-title]");
    ui.leadSub = root.querySelector("[data-agw-lead-sub]");
    ui.leadForm = root.querySelector("[data-agw-lead-form]");
    ui.leadError = root.querySelector("[data-agw-lead-error]");
    ui.leadSubmit = ui.leadForm.querySelector(".agw-submit");
    ui.doneText = root.querySelector("[data-agw-done-text]");
    ui.doneId = root.querySelector("[data-agw-done-id]");
    ui.continueBtn = root.querySelector("[data-agw-continue]");
    ui.sector = root.querySelector("[data-agw-sector]");
    ui.sectorChip = root.querySelector("[data-agw-sector-toggle]");
    ui.sectorVal = root.querySelector("[data-agw-sector-val]");
    ui.sectorList = root.querySelector("[data-agw-sector-list]");
    ui.steps = [].slice.call(root.querySelectorAll("[data-agw-step]"));
    ui.views = {};
    [].slice.call(root.querySelectorAll("[data-agw-view]")).forEach(function (v) {
      ui.views[v.getAttribute("data-agw-view")] = v;
    });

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
    ui.leadOpen.addEventListener("click", openLead);
    ui.sectorChip.addEventListener("click", function () {
      state.sectorOpen = !state.sectorOpen;
      renderSector();
    });
    ui.sectorList.addEventListener("click", function (e) {
      var opt = e.target && e.target.closest ? e.target.closest("[data-agw-sector-opt]") : null;
      if (!opt) return;
      chooseSector(opt.getAttribute("data-agw-sector-opt"), opt.getAttribute("data-agw-sector-label"));
    });
    document.addEventListener("sv:sector-change", function (e) {
      var d = (e && e.detail) || {};
      var key = d.key ? String(d.key) : "";
      if (!key) return;
      chooseSector(key, d.label ? String(d.label) : "", { silent: true });
    });
    document.addEventListener("change", function (e) {
      if (e.target && e.target.matches && e.target.matches("[data-sector]")) syncSectorFromPage();
    });
    ui.leadBack.addEventListener("click", function () {
      showView(state.leadReturnView === "chat" && state.messages.length ? "chat" : state.messages.length ? "chat" : "home");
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
    ui.leadForm.addEventListener("submit", submitLead);
    ui.continueBtn.addEventListener("click", function () {
      showView(state.messages.length ? "chat" : "home");
      if (state.messages.length) ui.input.focus();
    });

    document.addEventListener("click", function (e) {
      var trigger = e.target && e.target.closest ? e.target.closest("[data-agw-open]") : null;
      if (!trigger) return;
      e.preventDefault();
      var id = trigger.getAttribute("data-agw-open") || "main";
      open({ agent: id });
    });

    applyProfile();
    syncSectorFromPage();
    showView("home");
    setupCompact();
    setupAvoid();
    setupViewport();
  }

  function applyProfile() {
    var p = profile();
    var isMain = state.agent === "main";
    ui.root.dataset.agent = state.agent;
    ui.title.textContent = p.title;
    ui.role.textContent = p.role;
    ui.launchName.textContent = p.launchName;
    ui.launchSub.textContent = p.launchSub;
    ui.launch.setAttribute("aria-label", launchLabel(p));
    ui.hello.textContent = p.hello;
    ui.label.textContent = p.label;
    ui.input.placeholder = p.placeholder;
    ui.leadTitle.textContent = p.leadTitle;
    ui.leadSub.textContent = p.leadSub;
    ui.doneText.textContent = p.doneText;
    ui.leadOpen.textContent = isMain ? "Оставить заявку" : "Хочу такого агента";
    ui.foot.querySelector(".agw-note").firstChild.nodeValue = isMain ? "ИИ-помощник. " : "Демо. ";
    ui.facts.innerHTML = "";
    var facts = isMain
      ? ["Аудит и демо до оплаты", "Договор и предоплата 50%", "Обслуживание по договору с SLA"]
      : ["Это демо ИИ-секретаря", "Названия и цены демонстрационные", "Заявка уходит Вячеславу в Telegram"];
    facts.forEach(function (f) {
      ui.facts.appendChild(make("li", "", f));
    });
    ui.tasks.innerHTML = "";
    p.tasks.forEach(function (t) {
      var btn = make("button", "agw-task");
      btn.type = "button";
      var main = make("span", "agw-task-main");
      main.appendChild(make("span", "agw-task-title", t.title));
      main.appendChild(make("span", "agw-task-sub", t.sub));
      var side = make("span", "agw-task-side");
      if (t.price) side.appendChild(make("span", "agw-task-price", t.price));
      side.appendChild(iconArrow());
      btn.appendChild(main);
      btn.appendChild(side);
      btn.addEventListener("click", function () {
        sendMessage(t.ask);
      });
      ui.tasks.appendChild(btn);
    });
  }

  var SECTOR_FALLBACK = [
    { key: "general", label: "Все сферы" },
    { key: "services", label: "Услуги" },
    { key: "retail", label: "Торговля" },
    { key: "construction", label: "Строительство" },
    { key: "production", label: "Производство" },
    { key: "logistics", label: "Логистика" },
    { key: "other", label: "Другое" },
  ];

  function sectorOptions() {
    var sel = document.querySelector("[data-sector]");
    var list = [];
    if (sel && sel.options) {
      for (var i = 0; i < sel.options.length; i++) {
        var o = sel.options[i];
        if (!o.value) continue;
        list.push({ key: o.value, label: String(o.textContent || o.value).trim() || o.value });
      }
    }
    return list.length ? list : SECTOR_FALLBACK;
  }

  function sectorLabelFor(key) {
    var opts = sectorOptions();
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].key === key) return opts[i].label;
    }
    return key;
  }

  function syncSectorFromPage() {
    var sel = document.querySelector("[data-sector]");
    if (!sel || !sel.value || sel.value === "general") {
      state.sector = null;
      state.sectorOpen = false;
      renderSector();
      return;
    }
    var label = sectorLabelFor(sel.value);
    if (sel.value === "other") {
      var niche = document.querySelector("[data-niche-input]");
      var v = niche && niche.value ? String(niche.value).trim().slice(0, 80) : "";
      if (v) label = v;
    }
    state.sector = { key: sel.value, label: label };
    renderSector();
  }

  function chooseSector(key, label, opts) {
    opts = opts || {};
    key = String(key || "");
    var sel = document.querySelector("[data-sector]");
    if (!key || key === "general") {
      state.sector = null;
      state.sectorOpen = false;
      if (!opts.silent && sel) {
        sel.value = "general";
        try {
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        } catch (_) {
          /* ignore */
        }
      }
      renderSector();
      return;
    }
    state.sector = { key: key, label: label ? String(label) : sectorLabelFor(key) };
    state.sectorOpen = false;
    if (!opts.silent && sel && sel.value !== key) {
      sel.value = key;
      try {
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      } catch (_) {
        /* ignore */
      }
    }
    renderSector();
  }

  function renderSector() {
    if (!ui.sector) return;
    var s = state.sector;
    if (!s) {
      ui.sector.hidden = true;
      ui.sectorList.hidden = true;
      ui.sectorChip.setAttribute("aria-expanded", "false");
      return;
    }
    ui.sector.hidden = false;
    ui.sectorVal.textContent = s.label || s.key;
    ui.sectorChip.setAttribute("aria-expanded", state.sectorOpen ? "true" : "false");
    ui.sectorList.hidden = !state.sectorOpen;
    if (!state.sectorOpen) return;
    ui.sectorList.innerHTML = "";
    sectorOptions().forEach(function (o) {
      var btn = make("button", "agw-sector-opt" + (o.key === s.key ? " is-active" : ""), o.label);
      btn.type = "button";
      btn.setAttribute("data-agw-sector-opt", o.key);
      btn.setAttribute("data-agw-sector-label", o.label);
      if (o.key === s.key) btn.setAttribute("aria-pressed", "true");
      ui.sectorList.appendChild(btn);
    });
  }

  function sectorLine() {
    return state.sector && state.sector.label ? "Сфера: " + state.sector.label : "";
  }

  function setAgent(id) {
    if (!PROFILES[id]) id = "main";
    if (state.agent === id) return;
    state.agent = id;
    state.messages = [];
    state.loading = false;
    clearLog();
    resetLeadForm();
    applyProfile();
    showView("home");
  }

  function open(opts) {
    if (!state.initialized) build();
    opts = opts || {};
    if (opts.agent) setAgent(opts.agent);
    if (state.open) return;
    state.lastFocus = document.activeElement;
    state.open = true;
    ui.root.dataset.state = "open";
    ui.root.classList.remove("is-avoid");
    ui.launch.hidden = true;
    ui.launch.setAttribute("aria-expanded", "true");
    ui.panel.hidden = false;
    ui.panel.scrollTop = 0;
    syncSectorFromPage();
    syncViewport();
    try {
      ui.panel.focus({ preventScroll: true });
    } catch (_) {
      ui.panel.focus();
    }
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    ui.root.dataset.state = "closed";
    ui.panel.hidden = true;
    ui.launch.hidden = false;
    ui.launch.setAttribute("aria-expanded", "false");
    syncViewport();
    if (scheduleAvoid) scheduleAvoid();
    try {
      ui.launch.focus({ preventScroll: true });
    } catch (_) {
      ui.launch.focus();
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

  function showView(name) {
    if (!ui.views[name]) name = "home";
    state.view = name;
    ui.panel.dataset.view = name;
    Object.keys(ui.views).forEach(function (key) {
      ui.views[key].hidden = key !== name;
    });
    var chatMode = name === "home" || name === "chat";
    ui.compose.hidden = !chatMode;
    ui.foot.hidden = !chatMode;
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
    var view = state.view;
    var hasAssistant = state.messages.some(function (m) {
      return m.role === "assistant";
    });
    ui.steps.forEach(function (step) {
      var n = Number(step.getAttribute("data-agw-step"));
      step.classList.remove("is-on", "is-done");
      if (view === "home") {
        if (n === 1) step.classList.add("is-on");
      } else if (view === "chat") {
        if (n === 1) step.classList.add(hasAssistant || state.loading ? "is-done" : "is-on");
        if (n === 2 && (hasAssistant || state.loading)) step.classList.add("is-on");
      } else if (view === "lead") {
        if (n === 1 || n === 2) step.classList.add("is-done");
        if (n === 3) step.classList.add("is-on");
      } else if (view === "done") {
        step.classList.add("is-done");
      }
    });
  }

  function autoGrow() {
    ui.input.style.height = "auto";
    ui.input.style.height = Math.min(ui.input.scrollHeight, 116) + "px";
  }

  function submitInput() {
    var text = ui.input.value.trim();
    if (!text || state.loading) return;
    ui.input.value = "";
    autoGrow();
    sendMessage(text);
  }

  function scrollBottom(force) {
    if (!ui.body) return;
    if (force || state.view === "chat") {
      ui.body.scrollTop = ui.body.scrollHeight;
    }
  }

  function clearLog() {
    ui.log.innerHTML = "";
  }

  function appendUser(text) {
    var node = make("div", "agw-msg agw-msg--user", text);
    ui.log.appendChild(node);
    scrollBottom(true);
  }

  function appendAssistant(data) {
    var p = profile();
    var row = make("div", "agw-msg agw-msg--agent");
    var face = make("img", "agw-msg-face");
    face.src = PHOTO;
    face.alt = "";
    face.width = 24;
    face.height = 24;
    var body = make("div", "agw-msg-body");
    body.appendChild(make("p", "agw-msg-who", p.agentLabel));
    body.appendChild(make("p", "agw-msg-text", data.reply));
    if (data.fallback === true) {
      body.appendChild(make("p", "agw-fallback", "Ответ из прайса"));
    }
    if (data.offer && data.offer.title && data.offer.price) {
      var slip = make("div", "agw-slip");
      var head = make("div", "agw-slip-head");
      head.appendChild(make("span", "agw-slip-tag", "ориентир"));
      head.appendChild(make("span", "agw-slip-title", data.offer.title));
      slip.appendChild(head);
      slip.appendChild(make("div", "agw-slip-price", data.offer.price));
      if (Array.isArray(data.offer.includes) && data.offer.includes.length) {
        var list = make("ul", "agw-slip-list");
        data.offer.includes.forEach(function (item) {
          if (item) list.appendChild(make("li", "", item));
        });
        slip.appendChild(list);
      }
      if (data.offer.note) slip.appendChild(make("p", "agw-slip-note", data.offer.note));
      body.appendChild(slip);
    }
    if (Array.isArray(data.chips) && data.chips.length) {
      var chips = make("div", "agw-chips");
      data.chips.forEach(function (chip) {
        var btn = make("button", "agw-chip", chip);
        btn.type = "button";
        btn.addEventListener("click", function () {
          sendMessage(chip);
        });
        chips.appendChild(btn);
      });
      body.appendChild(chips);
    }
    if (data.lead === true) {
      var leadWrap = make("div", "agw-chips");
      var leadBtn = make("button", "agw-chip agw-chip--lead", "Оставить заявку");
      leadBtn.type = "button";
      leadBtn.addEventListener("click", openLead);
      leadWrap.appendChild(leadBtn);
      body.appendChild(leadWrap);
    }
    row.appendChild(face);
    row.appendChild(body);
    ui.log.appendChild(row);
    scrollBottom(true);
  }

  function appendErrorNotice(text, opts) {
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
    var leadBtn = make("button", "agw-btn agw-btn--ghost agw-notice-btn", "Оставить заявку");
    leadBtn.type = "button";
    leadBtn.addEventListener("click", openLead);
    actions.appendChild(leadBtn);
    var link = make("a", "agw-btn agw-btn--ghost agw-notice-btn", "Написать Вячеславу в Telegram");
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

  function disableNoticeActions() {
    [].slice.call(ui.log.querySelectorAll(".agw-notice-btn")).forEach(function (b) {
      if (b.tagName === "A") {
        b.setAttribute("aria-disabled", "true");
        b.setAttribute("tabindex", "-1");
      } else {
        b.disabled = true;
      }
    });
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
    bar.appendChild(make("span", "", "Агент отвечает"));
    body.appendChild(bar);
    row.appendChild(face);
    row.appendChild(body);
    ui.log.appendChild(row);
    scrollBottom(true);
  }

  function removeThinking() {
    var nodes = ui.log.querySelectorAll("[data-agw-thinking]");
    [].slice.call(nodes).forEach(function (n) {
      n.parentNode.removeChild(n);
    });
  }

  function disableChips(disabled) {
    [].slice.call(ui.log.querySelectorAll(".agw-chip")).forEach(function (b) {
      b.disabled = disabled;
    });
  }

  function sendMessage(rawText, opts) {
    opts = opts || {};
    var text = String(rawText || "").trim();
    if (!text || state.loading) return;
    if (text.length > 1000) text = text.slice(0, 1000);
    state.lastRequest = text;
    if (state.view !== "chat") showView("chat");
    if (!opts.retry) {
      appendUser(text);
      state.messages.push({ role: "user", content: text });
    }
    state.loading = true;
    ui.send.disabled = true;
    ui.input.disabled = true;
    disableChips(true);
    disableNoticeActions();
    ui.log.setAttribute("aria-busy", "true");
    showThinking();
    updateRoute();

    var sectorSelect = document.querySelector("[data-sector]");
    var sectorKey = state.sector ? state.sector.key : sectorSelect && sectorSelect.value ? sectorSelect.value : "";
    var payload = {
      agent: state.agent,
      page: location.pathname || "/",
      messages: state.messages.slice(-8),
    };
    if (sectorKey) payload.sector = sectorKey;

    fetch(API_CHAT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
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
        removeThinking();
        var data = result.data || {};
        if (result.status === 200 && data.ok && data.reply) {
          var reply = {
            reply: String(data.reply),
            chips: Array.isArray(data.chips) ? data.chips : [],
            offer: data.offer || null,
            lead: data.lead === true,
            fallback: data.fallback === true,
          };
          state.messages.push({ role: "assistant", content: reply.reply });
          appendAssistant(reply);
        } else if (result.status === 429) {
          appendErrorNotice(
            "На сегодня лимит сообщений исчерпан. Напишите Вячеславу в Telegram — он ответит лично.",
            { retry: false }
          );
        } else {
          appendErrorNotice(
            "Агент временно не ответил. Попробуйте ещё раз через минуту или напишите Вячеславу в Telegram."
          );
        }
      })
      .catch(function () {
        removeThinking();
        appendErrorNotice("Нет связи с агентом. Проверьте интернет или напишите Вячеславу в Telegram.");
      })
      .then(function () {
        state.loading = false;
        ui.send.disabled = false;
        ui.input.disabled = false;
        disableChips(false);
        ui.log.removeAttribute("aria-busy");
        updateRoute();
        if (state.open && state.view === "chat") {
          try {
            ui.input.focus({ preventScroll: true });
          } catch (_) {
            /* ignore */
          }
        }
      });
  }

  function resetLeadForm() {
    ui.leadForm.reset();
    hideLeadError();
    ui.leadSubmit.disabled = false;
    ui.leadSubmit.textContent = "Отправить заявку";
  }

  function hideLeadError() {
    ui.leadError.hidden = true;
    ui.leadError.textContent = "";
  }

  function showLeadError(text) {
    ui.leadError.textContent = text;
    ui.leadError.hidden = false;
  }

  function openLead() {
    var p = profile();
    state.leadReturnView = state.messages.length ? "chat" : "home";
    var form = ui.leadForm.elements;
    var task = String(form.task.value || "").trim();
    if (!task) {
      var fromDialog = state.messages
        .filter(function (m) {
          return m.role === "user";
        })
        .slice(-2)
        .map(function (m) {
          return m.content;
        })
        .join("\n");
      task = fromDialog || p.defaultTask || "";
    }
    var line = sectorLine();
    if (line && task.indexOf(line) === -1) {
      task = (task ? task + "\n" : "") + line;
    }
    form.task.value = task.slice(0, 1000);
    hideLeadError();
    showView("lead");
    var first = form.name;
    if (first && !first.value && window.matchMedia && window.matchMedia("(min-width: 641px)").matches) {
      try {
        first.focus({ preventScroll: true });
      } catch (_) {
        /* ignore */
      }
    }
  }

  function submitLead(e) {
    e.preventDefault();
    hideLeadError();
    var form = ui.leadForm.elements;
    var name = String(form.name.value || "").trim();
    var contact = String(form.contact.value || "").trim();
    var task = String(form.task.value || "").trim();
    var consent = Boolean(form.consent.checked);
    var hp = String(form.hp.value || "");
    if (name.length < 2) {
      showLeadError("Напишите имя — как к вам обращаться.");
      form.name.focus();
      return;
    }
    if (contact.length < 3) {
      showLeadError("Укажите контакт: Telegram, телефон или почту.");
      form.contact.focus();
      return;
    }
    if (!consent) {
      showLeadError("Нужно согласие на обработку данных — отметьте галочку.");
      form.consent.focus();
      return;
    }
    ui.leadSubmit.disabled = true;
    ui.leadSubmit.textContent = "Отправляю…";
    fetch(API_LEAD, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        agent: state.agent,
        name: name,
        contact: contact,
        task: task,
        consent: true,
        page: location.pathname || "/",
        hp: hp,
      }),
    })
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
        if (result.status === 200 && result.data && result.data.ok) {
          var id = result.data.id && result.data.id !== "ok" ? "Номер заявки: " + result.data.id : "";
          ui.doneId.textContent = id;
          ui.doneId.hidden = !id;
          showView("done");
          var heading = ui.views.done.querySelector(".agw-done-title");
          if (heading) {
            heading.setAttribute("tabindex", "-1");
            try {
              heading.focus({ preventScroll: true });
            } catch (_) {
              /* ignore */
            }
          }
          return;
        }
        ui.leadSubmit.disabled = false;
        ui.leadSubmit.textContent = "Отправить заявку";
        if (result.status === 429) {
          showLeadError("Слишком много заявок подряд. Напишите Вячеславу напрямую в Telegram: @Deryabin_ai.");
        } else if (result.status === 400) {
          var err = result.data && result.data.error;
          showLeadError(
            err === "consent"
              ? "Нужно согласие на обработку данных."
              : err === "contact"
              ? "Проверьте контакт: слишком короткий."
              : "Проверьте имя: слишком короткое."
          );
        } else {
          showLeadError("Не получилось отправить заявку. Попробуйте ещё раз или напишите Вячеславу в Telegram: @Deryabin_ai.");
        }
      })
      .catch(function () {
        ui.leadSubmit.disabled = false;
        ui.leadSubmit.textContent = "Отправить заявку";
        showLeadError("Нет связи. Попробуйте ещё раз или напишите Вячеславу в Telegram: @Deryabin_ai.");
      });
  }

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
    getAgentId: function () {
      return state.agent;
    },
  };
})();
