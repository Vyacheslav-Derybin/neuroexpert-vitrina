(() => {
  "use strict";
  const config = document.currentScript;
  const query = new URLSearchParams(location.search);
  const packages = new Map([
    ["start", "Старт"],
    ["business", "Бизнес"],
    ["turnkey", "Под ключ"]
  ]);
  const products = new Map([
    ["01-orders-hub", "Собрать заявки из разных каналов в одном окне"],
    ["02-engineering-vitrine", "Подобрать состав и срок пилота для компании"],
    ["03-stroyka-ks-panel", "Сверять смету, КС-2 и КС-3"],
    ["04-service-booking-ai", "Настроить онлайн-запись с ИИ-секретарём"],
    ["05-executive-kpi-dashboard", "Собрать отчёт по выручке и каналам продаж"],
    ["06-procurement-panel", "Сравнивать предложения поставщиков по заявке"],
    ["ks23", "Подготовить комплект КС-2 и КС-3"],
    ["parser", "Собирать данные из открытых источников в таблицу"],
    ["smeta", "Перенести смету в таблицу и проверить суммы"],
    ["ny-record", "Подключить онлайн-запись для клиентов"],
    ["audit", "Разобрать результаты проверки ссылки"],
    ["ks", "Обсудить приложение для КС-2 и КС-3"],
    ["ai", "Обсудить внедрение ИИ в рабочий процесс"],
    ["opt-kabinet-v2", "Обсудить кабинет оптового покупателя"],
    ["portfolio", "Обсудить похожий проект"]
  ]);
  const campaign = new Map(Object.entries(window.DyAttribution?.campaign || {}));
  for (const [key, value] of query) {
    if (/^utm_[a-z0-9_]{1,48}$/i.test(key) && value && campaign.size < 18) campaign.set(key, value.slice(0,250));
  }
  function track(event, label) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, label });
  }
  function menu() {
    const button = document.querySelector(".sn-toggle");
    const panel = document.getElementById("sn-menu");
    if (!button || !panel) return;
    const narrow = matchMedia("(max-width:1220px)");
    const opened = () => panel.hasAttribute("data-open");
    const getLinks = () => Array.from(panel.querySelectorAll('a[href],button:not([disabled]):not([hidden])')).filter(el => el.offsetParent !== null);
    const change = (open, restore = false) => {
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      panel.toggleAttribute("data-open", open);
      if (open) { const first = getLinks()[0]; if (first) first.focus(); }
      else if (restore) button.focus();
    };
    button.addEventListener("click", () => change(!opened(), opened()));
    document.addEventListener("keydown", event => {
      if (!opened()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        change(false, true);
      } else if (event.key === "Tab") {
        const choices = [button].concat(getLinks());
        const index = choices.indexOf(document.activeElement);
        event.preventDefault();
        choices[(index + (event.shiftKey ? -1 : 1) + choices.length) % choices.length].focus();
      }
    });
    document.addEventListener("click", event => {
      if (opened() && !button.contains(event.target) && (!panel.contains(event.target) || event.target.closest("a"))) change(false);
    });
    narrow.addEventListener("change", () => change(false));
  }
  function searchPages() {
    const search = document.querySelector("#sn-search");
    if (!search) return;
    const list = Array.from(document.querySelectorAll("[data-directory] li"));
    const count = document.querySelector("#sn-count");
    const normalize = value => value.toLocaleLowerCase("ru").replaceAll("ё","е").trim();
    function filter() {
      const phrase = normalize(search.value);
      let shown = 0;
      for (const item of list) {
        const target = normalize(item.textContent + " " + item.querySelector("a").pathname);
        item.hidden = !target.includes(phrase);
        if (!item.hidden) shown++;
      }
      count.textContent = shown ? "Найдено страниц: " + shown : "Совпадений нет. Измените запрос или выберите популярную страницу.";
    }
    search.value = (query.get("q") || "").slice(0,100);
    search.addEventListener("input", filter);
    filter();
  }
  function prepareLinks() {
    const task = query.get("task");
    for (const a of document.querySelectorAll("a[href]")) {
      const url = new URL(a.href, location.href);
      if (a.classList.contains("support-btn")) {
        a.dataset.event = "cta_click";
        a.dataset.label = "Техподдержка";
      }
      if (url.origin !== location.origin) continue;
      if (url.pathname === "/contacts/" && location.pathname === "/try/" && products.has(task) && !url.searchParams.has("task")) url.searchParams.set("task", task);
      if (/^\/(contacts|try|tools|showcase|demo|portfolio|ai)\//.test(url.pathname) && url.pathname !== location.pathname) {
        for (const [key,value] of campaign) if (!url.searchParams.has(key)) url.searchParams.set(key,value);
        if (campaign.size || url.searchParams.has("task")) a.href = url.pathname + url.search + url.hash;
      }
    }
    document.addEventListener("click", event => {
      const control = event.target.closest("[data-event]");
      if (!control || control.disabled) return;
      const label = control.dataset.label || "Переход";
      track("cta_click",label);
      if (["audit_start","demo_open"].includes(control.dataset.event)) track(control.dataset.event,label);
    },true);
  }
  function lead() {
    const form = document.querySelector("form[data-sn-form]");
    if (!form || form.dataset.leadEngine === "v2") return;
    const field = name => form.elements.namedItem(name);
    const description = field("description");
    const pkgField = field("package");
    const urlField = field("url");
    const draftEl = document.getElementById("sn-draft");
    const botLink = document.getElementById("sn-tg-bot");
    const personalLink = document.getElementById("sn-tg-personal");
    const copyBtn = document.getElementById("sn-copy");
    const more = document.getElementById("sn-more");
    const moreSum = document.getElementById("sn-more-sum");
    const moduleInputs = Array.from(form.querySelectorAll('input[name="modules"]'));
    const sectorLabels = {
      general: "Все сферы", services: "Услуги", retail: "Торговля",
      construction: "Строительство", production: "Производство",
      logistics: "Логистика", other: "Другое"
    };
    const slug = query.get("task") || "";
    const product = products.has(slug) ? slug : field("task").value;
    field("task").value = product;
    if (products.has(product)) description.value = products.get(product);
    else if (slug) description.value = slug.replace(/[\u0000-\u001f]/g," ").slice(0,180);
    const source = field("source").value;
    if (products.has(slug)) field("source").value = source + "?task=" + slug;
    const pkgSlug = (query.get("package") || "").toLowerCase();
    if (pkgField && packages.has(pkgSlug)) {
      pkgField.value = pkgSlug;
      if (!products.has(slug)) field("source").value = source + "?package=" + pkgSlug;
    }
    const svService = (query.get("service") || "").trim();
    const svSector = (query.get("sector") || "").trim();
    let serviceTitle = svService;
    let sectorTitle = sectorLabels[svSector] || svSector;
    function updateHandoff() {
      const lines = ["Заявка с сайта ai-deryabin.ru"];
      if (sectorTitle) lines.push("Сфера: " + sectorTitle);
      if (serviceTitle) lines.push("Услуга: " + serviceTitle);
      const pkg = pkgField ? pkgField.value : "";
      if (packages.has(pkg)) lines.push("Комплект: " + packages.get(pkg));
      const chosen = moduleInputs.filter(item => item.checked).map(item => item.value);
      if (chosen.length) lines.push("Модули: " + chosen.join("; "));
      const text = description.value.trim();
      if (text) lines.push("Задача: " + text);
      const draft = lines.join("\n");
      if (draftEl) draftEl.textContent = draft;
      if (botLink) botLink.href = "https://t.me/ai_deryabin_bot?text=" + encodeURIComponent(draft.length > 1500 ? draft.slice(0, 1500) + "…" : draft);
      if (personalLink) personalLink.href = "https://t.me/Deryabin_ai";
      if (moreSum) moreSum.textContent = packages.has(pkg)
        ? "Комплект «" + packages.get(pkg) + "»: модули и ссылка"
        : "Дополнительно: комплект, модули, ссылка";
    }
    if (svService || svSector) {
      fetch("/assets/design/cards.ru.json")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!data) return;
          const card = Array.isArray(data.cards) ? data.cards.find((item) => item.id === svService) : null;
          if (card && card.title) serviceTitle = card.title;
          if (data.sectors && Object.prototype.hasOwnProperty.call(data.sectors, svSector)) sectorTitle = data.sectors[svSector];
          if (card && card.variants && !products.has(slug) && description.value.trim() === "") {
            const variant = card.variants[svSector] || card.variants.general;
            if (variant && variant.draft) {
              let draft = variant.draft;
              if (svSector === "other") {
                let niche = "";
                try {
                  const saved = JSON.parse(sessionStorage.getItem("sv_carousel_v1") || "null");
                  if (saved && saved.sector === "other" && saved.niche) niche = String(saved.niche).trim().slice(0, 80);
                } catch (_) {}
                if (niche) draft = niche + ". " + draft;
              }
              description.value = draft;
            }
          }
          updateHandoff();
        })
        .catch(() => {});
    }
    campaign.forEach((value,key) => {
      const input = document.createElement("input");
      input.type = "hidden"; input.name = key; input.value = value;
      form.append(input);
    });
    const output = document.getElementById("sn-result");
    const submit = form.querySelector("button[type=submit]");
    const controls = { name: field("name"), contact: field("contact"), description, url: urlField, consent: field("consent") };
    const errIds = { name: "sn-name-err", contact: "sn-contact-err", description: "sn-desc-err", url: "sn-url-err", consent: "sn-consent-err" };
    const messages = {
      name: "Введите имя.",
      contact: "Укажите Telegram, телефон или почту.",
      contactBad: "Не похоже на Telegram, телефон или почту. Примеры: @username, +7 900 000-00-00, name@site.ru.",
      description: "Коротко опишите задачу.",
      consent: "Нужно согласие на обработку данных.",
      url: "Укажите адрес сайта: например, site.ru или https://site.ru."
    };
    function setError(key, message) {
      const err = document.getElementById(errIds[key]);
      const control = controls[key];
      if (!err || !control) return;
      err.textContent = message || "";
      err.hidden = !message;
      if (message) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    }
    function normalizeUrl() {
      if (!urlField) return;
      const value = urlField.value.trim();
      if (/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(\/[^\s]*)?$/i.test(value)) urlField.value = "https://" + value;
    }
    function contactValid() {
      const contact = field("contact").value.trim();
      const digits = contact.replace(/[\s()-]/g,"");
      return /^@?[a-zA-Z][a-zA-Z0-9_]{3,31}$/.test(contact) ||
        /^https?:\/\/t\.me\/[a-zA-Z][a-zA-Z0-9_]{3,31}$/i.test(contact) ||
        /^\+?\d{7,15}$/.test(digits) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    }
    function validateField(key) {
      if (key === "name") {
        const ok = field("name").value.trim().length >= 2;
        setError("name", ok ? "" : messages.name);
        return ok;
      }
      if (key === "contact") {
        const value = field("contact").value.trim();
        if (!value) { setError("contact", messages.contact); return false; }
        const ok = contactValid();
        setError("contact", ok ? "" : messages.contactBad);
        return ok;
      }
      if (key === "description") {
        const ok = description.value.trim().length >= 3;
        setError("description", ok ? "" : messages.description);
        return ok;
      }
      if (key === "consent") {
        const ok = !!field("consent").checked;
        setError("consent", ok ? "" : messages.consent);
        return ok;
      }
      if (key === "url") {
        normalizeUrl();
        const site = urlField ? urlField.value.trim() : "";
        let ok = !site;
        if (site) {
          try {
            const parsed = new URL(site);
            ok = (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.includes(".");
          } catch (_) { ok = false; }
        }
        setError("url", ok ? "" : messages.url);
        return ok;
      }
      return true;
    }
    const fieldKeys = ["name", "contact", "description", "consent", "url"];
    function validateAll() {
      let firstBad = null;
      for (const key of fieldKeys) {
        if (!validateField(key) && !firstBad) firstBad = controls[key];
      }
      return firstBad;
    }
    const touched = new Set();
    const revalidate = key => {
      if (touched.has(key) || controls[key]?.getAttribute("aria-invalid") === "true") validateField(key);
    };
    form.addEventListener("input", event => {
      const name = event.target?.name;
      if (name in controls) revalidate(name);
      updateHandoff();
    });
    form.addEventListener("change", event => {
      const name = event.target?.name;
      if (name in controls) revalidate(name);
      updateHandoff();
    });
    form.addEventListener("focusout", event => {
      const name = event.target?.name;
      if (name in controls) { touched.add(name); validateField(name); }
    });
    let copyTimer = 0;
    if (copyBtn) copyBtn.addEventListener("click", async () => {
      const text = draftEl ? draftEl.textContent : "";
      if (!text) return;
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (_) {
        try {
          const area = document.createElement("textarea");
          area.value = text;
          area.setAttribute("readonly","");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.append(area);
          area.select();
          ok = document.execCommand("copy");
          area.remove();
        } catch (_) { ok = false; }
      }
      copyBtn.textContent = ok ? "Скопировано" : "Выделите текст и скопируйте вручную";
      if (ok) copyBtn.setAttribute("data-copied","true");
      else copyBtn.removeAttribute("data-copied");
      clearTimeout(copyTimer);
      if (ok) copyTimer = setTimeout(() => {
        copyBtn.textContent = "Скопировать задачу";
        copyBtn.removeAttribute("data-copied");
      }, 2000);
    });
    if (more && (svService || svSector || packages.has(pkgSlug))) more.open = true;
    updateHandoff();
    let busy = false;
    let sent = false;
    let requestId;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (busy || sent || field("hp").value) return;
      updateHandoff();
      const firstBad = validateAll();
      if (firstBad) { firstBad.focus(); return; }
      busy = true;
      const label = form.dataset.label;
      const currentPkg = pkgField ? pkgField.value : "";
      const pkgLabel = packages.get(currentPkg) || "";
      const descriptionText = description.value.trim();
      const taskText = pkgLabel ? "Комплект «" + pkgLabel + "». " + descriptionText : descriptionText;
      const chosenModules = moduleInputs.filter(item => item.checked).map(item => item.value);
      const payload = {
        agent:"main",
        idempotencyKey: requestId ||= crypto.randomUUID(),
        name:field("name").value.trim(), contact:field("contact").value.trim(),
        task:taskText, url:urlField ? urlField.value.trim() : "",
        source:field("source").value, page:location.pathname + location.hash,
        package:pkgLabel || undefined,
        modules:chosenModules.length ? chosenModules.join(", ") : undefined,
        utm:Object.fromEntries(campaign), consent:true,
        hp:field("hp") ? field("hp").value : ""
      };
      submit.disabled = true;
      form.setAttribute("aria-busy","true");
      output.removeAttribute("data-error");
      output.textContent = "Отправляю заявку…";
      track("lead_submit",label);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch("/api/lead",{
          method:"POST", headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify(payload), signal:controller.signal, redirect:"error"
        });
        const result = await response.json();
        if (!response.ok || result.ok !== true) throw new Error("unconfirmed");
        sent = true;
        form.hidden = true;
        form.reset();
        output.textContent = "Заявка отправлена. Отвечу в Telegram в течение рабочего дня.";
        track("lead_success",label);
        document.dispatchEvent(new CustomEvent("dy:lead-sent", { detail: { id: result.id || requestId } }));
      } catch {
        output.setAttribute("data-error","");
        output.textContent = "Не удалось подтвердить отправку. Проверьте соединение, скопируйте черновик ниже или напишите Вячеславу в Telegram.";
        track("lead_error",label);
      } finally {
        clearTimeout(timer);
        busy = false;
        submit.disabled = sent;
        form.removeAttribute("aria-busy");
        output.focus();
      }
    });
  }
  function lazyAgent() {
    const placeholder = document.querySelector(".sn-deferred");
    if (!placeholder) return;
    let loading = false;
    const opener = placeholder.querySelector("button");
    const note = placeholder.querySelector("[role=status]");
    const onRequest = async event => {
      const trigger = event.target.closest("[data-agw-open]");
      if (!trigger || window.AgentWidget) return;
      event.preventDefault();
      if (loading) return;
      loading = true;
      const agent = trigger.dataset.agwOpen || "main";
      opener.setAttribute("aria-busy","true");
      note.textContent = "Открываю чат…";
      try {
        await new Promise((resolve,reject) => {
          const css = document.createElement("link");
          css.rel = "stylesheet";
          css.href = "/assets/agent/agent.css?v=20261225b";
          css.onload = resolve;
          css.onerror = reject;
          document.head.append(css);
        });
        await new Promise((resolve,reject) => {
          const script = document.createElement("script");
          script.src = "/assets/agent/agent.js?v=20261225b";
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
        const root = document.getElementById("agw");
        if (!root || !window.AgentWidget?.open) throw new Error("widget");
        const nativeButton = root.querySelector(".agw-launch");
        document.removeEventListener("click",onRequest);
        placeholder.remove();
        if (trigger === opener) nativeButton.focus({preventScroll:true});
        protectControls(root);
        window.AgentWidget.open({agent});
      } catch {
        opener.hidden = true;
        note.textContent = "Чат недоступен.";
        const fallback = placeholder.querySelector("a");
        fallback.hidden = false;
        placeholder.classList.remove("sn-clear");
        fallback.focus();
        document.removeEventListener("click",onRequest);
        document.addEventListener("click",event => {
          if (event.target.closest("[data-agw-open]")) fallback.focus();
        });
      }
    };
    document.addEventListener("click",onRequest);
  }
  function protectControls(root = document.querySelector(".agw")) {
    const button = root?.querySelector(".agw-launch");
    if (!button || root.dataset.snBound || !window.IntersectionObserver || !window.ResizeObserver) return;
    root.dataset.snBound = "true";
    button.setAttribute("aria-label","Открыть чат с агентом Вячеслава");
    const visibleControls = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleControls.add(entry.target);
        else visibleControls.delete(entry.target);
      }
      schedule();
    });
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!root.isConnected) {
        observer.disconnect();
        refresh.disconnect();
        resize.disconnect();
        toggle.disconnect();
        removeEventListener("scroll", schedule);
        removeEventListener("resize", schedule);
        return;
      }
      if (button.hidden) {root.classList.remove("sn-clear");return;}
      const rect = button.getBoundingClientRect();
      const near = Array.from(visibleControls);
      const blocking = near.some(el => {
        if (root.contains(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width && r.height && r.right > rect.left - 4 && r.left < rect.right + 4 && r.bottom > rect.top - 4 && r.top < rect.bottom + 4;
      });
      root.classList.toggle("sn-clear",blocking);
    };
    const schedule = () => {if (!frame) frame = requestAnimationFrame(update);};
    const targets = "main a,main button,main input,main textarea,main select,main summary,.sn-foot a,.sn-lead label,.sn-lead button,.sn-lead input,.sn-lead textarea,.sn-lead select,.sn-lead a,#sn-result,#sn-fallback";
    for (const control of document.querySelectorAll(targets)) observer.observe(control);
    const refresh = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1 || root.contains(node)) continue;
          if (node.matches(targets)) observer.observe(node);
          for (const control of node.querySelectorAll(targets)) observer.observe(control);
        }
      }
      schedule();
    });
    refresh.observe(document.body,{childList:true,subtree:true,characterData:true});
    addEventListener("scroll",schedule,{passive:true});
    addEventListener("resize",schedule,{passive:true});
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    const toggle = new MutationObserver(schedule);
    toggle.observe(button,{attributes:true,attributeFilter:["hidden"]});
    schedule();
  }
  function start() {
    if (config?.dataset.shell && !document.querySelector(".sn-head")) {
      const html = JSON.parse(config.dataset.shell);
      document.body.insertAdjacentHTML("afterbegin",html.top);
      document.body.insertAdjacentHTML("beforeend",html.bottom);
    }
    menu();
    searchPages();
    lead();
    prepareLinks();
    lazyAgent();
    protectControls(document.querySelector(".agw.sn-deferred"));
    if (document.readyState === "complete") protectControls();
    else window.addEventListener("load",() => protectControls(),{once:true});
  }
  if (config?.dataset.shell && document.readyState !== "complete") window.addEventListener("load",start,{once:true});
  else start();
})();
