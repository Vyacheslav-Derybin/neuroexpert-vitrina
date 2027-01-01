/* Контактная форма и единый черновик (S03 · L01–L04).
   Работает поверх window.DyLead и window.DyCatalog на странице /contacts/. */
(() => {
  "use strict";
  const form = document.querySelector("form[data-lead-form]");
  if (!form || !window.DyLead) return;
  const Lead = window.DyLead;
  const cat = Lead.catalog();
  const query = new URLSearchParams(location.search);

  const field = (name) => form.elements.namedItem(name);
  const nameInput = field("name");
  const contactInput = field("contact");
  const descInput = field("description");
  const urlInput = field("url");
  const consentInput = field("consent");
  const hpInput = field("hp");
  const pkgSelect = field("package");
  const nicheInput = field("niche");
  const sourceInput = field("source");
  const submitBtn = form.querySelector('button[type="submit"]');
  const resultEl = document.getElementById("lead-result");
  const draftEl = document.getElementById("lead-draft");
  const botLink = document.getElementById("lead-tg-bot");
  const personalLink = document.getElementById("lead-tg-personal");
  const copyBtn = document.getElementById("lead-copy");
  const summaryEl = document.querySelector("[data-lead-summary]");
  const conflictEl = document.querySelector("[data-lead-conflict]");
  const handoffEl = document.querySelector("[data-lead-handoff]");
  const newLeadBtn = document.querySelector("[data-lead-new]");
  const nicheField = document.querySelector("[data-lead-niche-field]");
  const more = document.getElementById("lead-more");
  const moreSum = document.getElementById("lead-more-sum");
  const pricesEl = document.querySelector("[data-lead-prices]");

  const errors = {
    name: document.getElementById("lead-name-err"),
    contact: document.getElementById("lead-contact-err"),
    description: document.getElementById("lead-desc-err"),
    url: document.getElementById("lead-url-err"),
    consent: document.getElementById("lead-consent-err"),
  };
  const controls = { name: nameInput, contact: contactInput, description: descInput, url: urlInput, consent: consentInput };
  const messages = {
    name: "Введите имя: как к вам обращаться.",
    contact: "Укажите Telegram, телефон или почту.",
    contactBad: "Не похоже на Telegram, телефон или почту. Примеры: @username, +7 900 000-00-00, name@site.ru.",
    description: "Коротко опишите задачу — хотя бы несколько слов.",
    consent: "Нужно согласие на обработку данных: отметьте пункт выше.",
    url: "Укажите адрес вида site.ru или https://site.ru.",
  };

  const campaign = { ...window.DyAttribution?.campaign };
  for (const [key, value] of query) {
    if (/^utm_[a-z0-9_]{1,48}$/i.test(key) && value) campaign[key] = value.slice(0, 250);
  }

  let applyingRemote = false;
  let pendingConflict = null;
  let busy = false;
  let copyTimer = 0;

  function setError(key, message) {
    const err = errors[key];
    const ctrl = controls[key];
    if (!err || !ctrl) return;
    err.textContent = message || "";
    err.hidden = !message;
    if (message) ctrl.setAttribute("aria-invalid", "true");
    else ctrl.removeAttribute("aria-invalid");
  }

  function normalizeUrl() {
    if (!urlInput) return;
    const value = urlInput.value.trim();
    if (/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(\/[^\s]*)?$/i.test(value)) urlInput.value = "https://" + value;
  }

  function contactValid() {
    const contact = contactInput.value.trim();
    const digits = contact.replace(/[\s()-]/g, "");
    return /^@[a-zA-Z][a-zA-Z0-9_]{3,31}$/.test(contact) ||
      /^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(contact) ||
      /^https?:\/\/t\.me\/[a-zA-Z][a-zA-Z0-9_]{3,31}$/i.test(contact) ||
      /^(\+?\d{10,15})$/.test(digits) ||
      /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(contact);
  }

  function validateField(key) {
    if (key === "name") {
      const ok = nameInput.value.trim().length >= 2;
      setError("name", ok ? "" : messages.name);
      return ok;
    }
    if (key === "contact") {
      const value = contactInput.value.trim();
      if (!value) { setError("contact", messages.contact); return false; }
      const ok = contactValid();
      setError("contact", ok ? "" : messages.contactBad);
      return ok;
    }
    if (key === "description") {
      const value = descInput.value.trim();
      const st = Lead.get();
      const hasSel = !!(st.card || st.task || st.pkg || st.calc || st.audit || st.brief);
      const ok = value.length >= 3 || (hasSel && value.length === 0);
      setError("description", ok ? "" : (hasSel ? "Комментарий к выбранному расчёту — хотя бы несколько слов или оставьте поле пустым." : messages.description));
      return ok;
    }
    if (key === "consent") {
      const ok = !!consentInput.checked;
      setError("consent", ok ? "" : messages.consent);
      return ok;
    }
    if (key === "url") {
      normalizeUrl();
      const site = urlInput.value.trim();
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
  function revalidate(key) {
    if (touched.has(key) || (controls[key] && controls[key].getAttribute("aria-invalid") === "true")) validateField(key);
  }

  function composeDraftText() {
    const c = Lead.compose();
    const site = urlInput ? urlInput.value.trim() : "";
    let draft = c.draft;
    if (site) draft += "\nСайт: " + site;
    return draft;
  }

  function renderHandoff() {
    const s = Lead.get();
    const site = urlInput ? urlInput.value.trim() : "";
    const hasContent = !!(s.text && s.text.value.trim()) || s.card || s.task || s.pkg || s.calc || s.audit || s.brief || site;
    const draft = hasContent ? composeDraftText() : "";
    if (draftEl) draftEl.textContent = draft;
    if (botLink) {
      const text = draft.length > 1500 ? draft.slice(0, 1500) + "…" : draft;
      botLink.href = "https://t.me/ai_deryabin_bot?text=" + encodeURIComponent(text);
    }
    if (personalLink) personalLink.href = "https://t.me/Deryabin_ai";
    if (handoffEl) handoffEl.hidden = !hasContent;
  }

  function badgeHTML(kind) {
    if (kind === "calc") return '<span class="lead-badge">Демонстрационный расчёт</span>';
    if (kind === "pkg") return '<span class="lead-badge">Комплект</span>';
    return "";
  }

  function renderSummary(state) {
    if (!summaryEl) return;
    const s = state || Lead.get();
    const rows = [];
    let badge = "";
    if (s.card) {
      rows.push(["Сфера", s.card.sectorTitle]);
      rows.push(["Услуга", s.card.serviceTitle]);
    }
    if (s.task) rows.push(["Пример", s.task.title]);
    if (s.pkg) {
      badge = badgeHTML("pkg");
      rows.push(["Комплект", `«${s.pkg.title}» — ${s.pkg.fromText}, срок ${s.pkg.term}`]);
      if (s.pkg.includes) rows.push(["Входит", s.pkg.includes]);
      if (s.pkg.limits) rows.push(["Границы", s.pkg.limits]);
      rows.push(["Ежемесячно", "Отдельно: обслуживание системы — от 3 000 ₽/мес, сопровождение ИИ — от 15 000 ₽/мес."]);
    }
    if (s.calc) {
      badge = badgeHTML("calc");
      rows.push(["Ниша", s.calc.nicheTitle || s.calc.niche || "—"]);
      rows.push(["Модули", `${s.calc.modules.length}: ${s.calc.modules.map((m) => m.name).join("; ")}`]);
      rows.push(["Срок", s.calc.days + " дн."]);
      rows.push(["Ориентир стоимости", Lead.formatRub(s.calc.price) + " (демонстрационный расчёт, уточняется после проверки задачи)"]);
      if (s.calc.revision) rows.push(["Редакция расчёта", s.calc.revision]);
    }
    if (s.audit) rows.push(["Аудит", "Проверка ссылки: результаты и список замечаний"]);
    if (s.brief && !s.pkg && s.brief.modules.length) rows.push(["Модули", s.brief.modules.join(", ")]);

    const has = rows.length > 0;
    summaryEl.hidden = !has;
    if (!has) return;
    const head = summaryEl.querySelector("[data-lead-summary-head]");
    if (head) head.innerHTML = '<h3 class="lead-draft-title">Ваш выбор</h3>' + badge;
    const list = summaryEl.querySelector("[data-lead-summary-list]");
    if (list) {
      list.innerHTML = "";
      for (const [k, v] of rows) {
        const dt = document.createElement("dt");
        dt.textContent = k;
        const dd = document.createElement("dd");
        dd.textContent = v;
        list.append(dt, dd);
      }
    }
    const note = summaryEl.querySelector("[data-lead-summary-note]");
    if (note) note.hidden = !(s.calc || s.pkg);
  }

  const PKG_OPTION = (p) => `${p.title} — ${p.fromText}, ${p.term}`;

  function renderPrices() {
    if (!pricesEl || !cat.prices) return;
    const state = Lead.get();
    const chosen = state.pkg ? state.pkg.id : "";
    const cards = (cat.prices.packages || []).map((p) => `
      <article class="lead-price-card${p.id === chosen ? " is-selected" : ""}" data-lead-price="${p.id}">
        <h3 class="lead-price-name"><span>${p.title}</span><b class="lead-price-sum">${p.fromText}</b></h3>
        <p class="lead-price-term">Срок: ${p.term}</p>
        <p class="lead-price-text">${(state.card && window.DySectorPlans?.description(state.card.sector, p.id)) || p.includes}</p>
        <p class="lead-price-text">Границы: ${p.limits}</p>
        <div><button type="button" class="lead-btn" data-lead-pick-pkg="${p.id}">Выбрать комплект</button></div>
      </article>`).join("");
    const services = (cat.prices.services || []).map((s) =>
      `<li><span>${s.title} — ${s.term}</span><b>${s.fromText}</b></li>`).join("");
    const sep = (cat.prices.separately || []).map((t) => `<li>${t}</li>`).join("");
    pricesEl.innerHTML = `
      <div class="lead-price-grid">${cards}</div>
      <ul class="lead-price-list">${services}</ul>
      <ul class="lead-price-sep">${sep}</ul>
      <p class="lead-price-text">Цены ориентировочные: точную смету фиксируем в договоре до старта. Отмеченный комплект уже выбран в черновике заявки.</p>`;
  }

  function showConflict(action, label) {
    pendingConflict = action;
    if (!conflictEl) return;
    const text = conflictEl.querySelector("[data-lead-conflict-text]");
    if (text) text.textContent = `В черновике уже есть описание задачи. Заменить черновик на новый выбор «${label}» или оставить прежний текст?`;
    conflictEl.hidden = false;
    const keep = conflictEl.querySelector("[data-lead-conflict-keep]");
    if (keep) keep.focus({ preventScroll: false });
  }

  function hideConflict() {
    pendingConflict = null;
    if (conflictEl) conflictEl.hidden = true;
  }

  function runPendingConflict() {
    const pending = pendingConflict;
    hideConflict();
    if (!pending) return;
    if (typeof pending === "function") pending();
    else if (pending.kind === "pkg") Lead.applyPackage(pending.id, { force: true });
  }

  function applySelection(apply, forceApply, label) {
    const res = apply();
    if (res && res.conflict) {
      showConflict(forceApply, label);
      return false;
    }
    return true;
  }

  /* Перенос выбора из URL в форму. */
  function applyQuery() {
    const slug = (query.get("task") || "").trim();
    const svService = (query.get("service") || "").trim();
    const svSector = (query.get("sector") || "").trim();
    const pkgSlug = (query.get("package") || "").trim().toLowerCase();
    const current = Lead.get();

    if (pkgSlug && Lead.findPackage(pkgSlug)) {
      const ctx = { sector: svSector, service: svService };
      if (svSector === 'other') {
        try { const x = JSON.parse(sessionStorage.getItem('sv_carousel_v1')); if (x?.sector === 'other') ctx.niche = x.niche; } catch (_) {}
      }
      applySelection(
        () => Lead.applyPackage(pkgSlug, ctx),
        () => Lead.applyPackage(pkgSlug, {...ctx, force: true}),
        "комплект"
      );
      return;
    }
    // Страницы /uslugi/ передают свой slug без пары sector/service из карусели.
    const servicePage = new Map([
      ['online-zapis', { service: 'interfaces', task: 'Настроить онлайн-запись клиентов.' }],
      ['crm-admin-panel', { service: 'crm', task: 'Обсудить CRM и админ-панель для работы с клиентами.' }],
      ['telegram-bot', { service: 'automation', task: 'Настроить Telegram-бота для приёма заявок.' }],
      ['sverka-smet', { service: 'automation', sector: 'construction', task: 'Обсудить сверку сметы и акта КС-2 / КС-3 на пилоте.' }]
    ]).get(svService);
    if (servicePage && !svSector && !slug) {
      const card = { sector: 'general', ...servicePage };
      applySelection(
        () => Lead.applyCard(card),
        () => Lead.applyCard(card, { force: true }),
        'услуга'
      );
    } else if (svService && svSector && Lead.findPair(svSector, svService)) {
      let niche = "";
      if (svSector === "other") {
        try {
          const saved = JSON.parse(sessionStorage.getItem("sv_carousel_v1") || "null");
          if (saved && saved.sector === "other" && saved.niche) niche = String(saved.niche).trim().slice(0, 80);
        } catch (_) {}
        if (nicheInput && !nicheInput.value) nicheInput.value = niche;
      }
      const cardInput = { sector: svSector, service: svService, niche };
      applySelection(
        () => Lead.applyCard(cardInput),
        () => Lead.applyCard(cardInput, { force: true }),
        `услуга «${(cat.services || {})[svService] || svService}»`
      );
    } else if (slug && (cat.tasks || {})[slug]) {
      if (slug === "audit") {
        const auditInput = { ref: query.get("ref") || "" };
        applySelection(
          () => Lead.applyAudit(auditInput),
          () => Lead.applyAudit(auditInput, { force: true }),
          "аудит"
        );
      } else if (current.calc && slug === "02-engineering-vitrine") {
        // полный бриф конструктора 02 уже сохранён интерфейсом S07 — не заменяем общим текстом
      } else {
        applySelection(
          () => Lead.applyTask(slug, {sector: svSector}),
          () => Lead.applyTask(slug, {sector: svSector, force: true}),
          (cat.tasks[slug] && cat.tasks[slug].title) || slug
        );
      }
    }
  }

  function renderAll(state, reason) {
    const s = state || Lead.get();
    if (pkgSelect) pkgSelect.value = s.pkg ? s.pkg.id : "";
    if (nicheField) nicheField.hidden = !(s.card && s.card.sector === "other");
    if (nicheInput && s.card && s.card.sector === "other" && document.activeElement !== nicheInput) {
      const m = /^([^.]{1,80})\.\s/.exec(s.card.task || "");
      if (m && !nicheInput.value) nicheInput.value = m[1];
    }
    if (reason !== "text") {
      const text = s.text ? s.text.value : "";
      if (descInput && descInput.value !== text) {
        applyingRemote = true;
        descInput.value = text;
        applyingRemote = false;
      }
    }
    renderSummary(s);
    renderHandoff();
    renderPrices();
    if (moreSum) {
      moreSum.textContent = s.pkg
        ? `Дополнительно: комплект «${s.pkg.title}», ссылка`
        : "Дополнительно: комплект, ниша, ссылка";
    }
    if (more && (s.pkg || (s.card && s.card.sector === "other"))) more.open = true;
  }

  /* Инициализация цены/селекта из каталога */
  if (pkgSelect) {
    pkgSelect.innerHTML = '<option value="">Не выбран</option>' +
      (cat.prices.packages || []).map((p) => `<option value="${p.id}">${PKG_OPTION(p)}</option>`).join("");
  }

  /* События */
  form.addEventListener("input", (event) => {
    const t = event.target;
    if (!t) return;
    if (t.name in controls) revalidate(t.name);
    if (t === descInput && !applyingRemote) Lead.setText(descInput.value, true);
    if (t === urlInput) renderHandoff();
  });
  form.addEventListener("change", (event) => {
    const t = event.target;
    if (!t) return;
    if (t.name in controls) revalidate(t.name);
    if (t === pkgSelect) {
      if (t.value) {
        const id = t.value;
        applySelection(
          () => Lead.applyPackage(id, {keepCard:true}),
          () => Lead.applyPackage(id, {keepCard:true, force:true}),
          "комплект"
        );
      } else {
        const card = Lead.get().card;
        if (card) Lead.removePackage(); else Lead.clearSelection();
      }
    }
    if (t === nicheInput && Lead.get().card && Lead.get().card.sector === "other") {
      const s = Lead.get(), niche = nicheInput.value.trim();
      if (s.pkg) { const opt = {sector:'other', service:s.card.service, niche};
        applySelection(() => Lead.applyPackage(s.pkg.id,opt), () => Lead.applyPackage(s.pkg.id,{...opt,force:true}), "ниша");
      } else {
        const opt = {sector:'other',service:s.card.service,niche};
        applySelection(() => Lead.applyCard(opt), () => Lead.applyCard(opt,{force:true}), "ниша");
      }
    }
  });
  form.addEventListener("focusout", (event) => {
    const t = event.target;
    if (t && t.name in controls) { touched.add(t.name); validateField(t.name); }
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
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
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.append(area);
          area.select();
          ok = document.execCommand("copy");
          area.remove();
        } catch (_) { ok = false; }
      }
      copyBtn.textContent = ok ? "Скопировано" : "Выделите текст и скопируйте вручную";
      copyBtn.setAttribute("data-copied", ok ? "true" : "false");
      clearTimeout(copyTimer);
      if (ok) copyTimer = setTimeout(() => {
        copyBtn.textContent = "Скопировать задачу";
        copyBtn.removeAttribute("data-copied");
      }, 2200);
    });
  }

  document.addEventListener("click", (event) => {
    const pick = event.target.closest("[data-lead-pick-pkg]");
    if (pick) {
      const id = pick.getAttribute("data-lead-pick-pkg");
      applySelection(
        () => Lead.applyPackage(id, {keepCard:true}),
        () => Lead.applyPackage(id, {keepCard:true, force:true}),
        "комплект"
      );
      if (more) more.open = true;
      return;
    }
    const clearSel = event.target.closest("[data-lead-clear-selection]");
    if (clearSel) {
      Lead.clearSelection();
      hideConflict();
      return;
    }
    if (event.target.closest("[data-lead-conflict-replace]")) {
      runPendingConflict();
      return;
    }
    if (event.target.closest("[data-lead-conflict-keep]")) {
      hideConflict();
      renderAll(Lead.get(), "keep");
      return;
    }
  });

  Lead.subscribe((state, reason) => {
    if (!state.sent && submitBtn && submitBtn.hidden && reason !== "sent") {
      submitBtn.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Отправить заявку";
      setResult("", "");
    }
    if (reason === "text") {
      renderSummary(state);
      renderHandoff();
      return;
    }
    renderAll(state, reason);
  });

  if (newLeadBtn) {
    newLeadBtn.addEventListener("click", () => {
      Lead.clearSelection();
      Lead.clearManualText();
      if (descInput) descInput.value = "";
      if (urlInput) urlInput.value = "";
      if (nicheInput) nicheInput.value = "";
      if (consentInput) { consentInput.checked = false; setError("consent", ""); }
      Lead.resetLeadKey();
      form.hidden = false;
      if (submitBtn) { submitBtn.hidden = false; submitBtn.disabled = false; submitBtn.textContent = "Отправить заявку"; }
      if (resultEl) { resultEl.textContent = ""; resultEl.removeAttribute("data-state"); }
      if (nameInput) nameInput.focus();
    });
  }

  function setResult(state, text) {
    if (!resultEl) return;
    resultEl.textContent = text;
    if (state) resultEl.setAttribute("data-state", state);
    else resultEl.removeAttribute("data-state");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    if (hpInput && hpInput.value) return;
    const firstBad = validateAll();
    if (firstBad) { firstBad.focus(); return; }
    const current = Lead.get();
    if (current.sent) {
      setResult("ok", "Эта заявка уже отправлена. Измените текст или нажмите «Создать новую заявку».");
      return;
    }
    busy = true;
    const leadKey = Lead.ensureLeadKey();
    const draft = composeDraftText();
    const c = Lead.compose();
    const payload = {
      agent: "main",
      clientId: leadKey,
      idempotencyKey: leadKey,
      name: nameInput.value.trim(),
      contact: contactInput.value.trim(),
      task: draft,
      description: descInput.value.trim(),
      url: urlInput ? urlInput.value.trim() : "",
      source: (sourceInput && sourceInput.value) || "/contacts/",
      page: location.pathname + location.hash,
      sector: c.meta.sector ? c.meta.sector.title : undefined,
      sectorCode: c.meta.sector?.code,
      service: c.meta.service ? c.meta.service.title : undefined,
      package: c.meta.package ? c.meta.package.title : undefined,
      packageId: c.meta.package ? c.meta.package.id : undefined,
      packageFrom: c.meta.package ? c.meta.package.from : undefined,
      packageTerm: c.meta.package ? c.meta.package.term : undefined,
      taskCode: c.meta.taskCode || undefined,
      calc: c.meta.calc || undefined,
      pricingRevision: cat.version,
      utm: Object.keys(campaign).length ? campaign : undefined,
      consent: true,
      hp: hpInput ? hpInput.value : "",
    };
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Отправляю…"; }
    form.setAttribute("aria-busy", "true");
    setResult("busy", "Отправляю заявку…");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let confirmed = false;
    try {
      const response = await fetch(form.getAttribute("action") || "/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json", "Idempotency-Key": leadKey },
        body: JSON.stringify(payload),
        signal: controller.signal,
        redirect: "error",
      });
      let data = null;
      try { data = await response.json(); } catch (_) {}
      if (!response.ok || !data || data.ok !== true) {
        const err = new Error("unconfirmed");
        err.status = response.status;
        err.code = data && data.error;
        throw err;
      }
      confirmed = true;
      Lead.markSent({ id: data.id || leadKey, text: draft });
      const ticket = data.id ? String(data.id) : "";
      setResult("ok", ticket
        ? `Заявка принята. Номер обращения: ${ticket}. Отвечу в течение рабочего дня.`
        : "Заявка отправлена. Отвечу в течение рабочего дня.");
      if (submitBtn) { submitBtn.hidden = true; }
      document.dispatchEvent(new CustomEvent("dy:lead-sent", { detail: { id: ticket || leadKey } }));
    } catch (err) {
      const code = err && err.code;
      const status = err && err.status;
      if (status === 429 || code === "limit") {
        setResult("error", "Слишком много заявок подряд. Подождите около часа и нажмите «Повторить» или напишите в Telegram — текст сохранён.");
      } else if (status >= 500) {
        setResult("error", "Сервер не подтвердил приём заявки. Текст сохранён: нажмите «Повторить» или скопируйте задачу и напишите Вячеславу в Telegram.");
      } else if (status === 400 || status === 403) {
        setResult("error", "Заявка не принята: проверьте поля формы и согласие. Текст сохранён.");
      } else {
        setResult("error", "Не удалось подтвердить отправку. Проверьте соединение и нажмите «Повторить», либо скопируйте задачу и напишите Вячеславу в Telegram.");
      }
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Повторить"; }
      document.dispatchEvent(new CustomEvent("dy:lead-error"));
    } finally {
      clearTimeout(timer);
      busy = false;
      if (submitBtn) {
        if (confirmed) { submitBtn.disabled = true; }
        else { submitBtn.disabled = false; if (submitBtn.textContent !== "Повторить") submitBtn.textContent = "Отправить заявку"; }
      }
      form.removeAttribute("aria-busy");
      if (resultEl) resultEl.focus({ preventScroll: false });
    }
  });

  /* Старт */
  const nav = performance.getEntriesByType("navigation")[0];
  // Plain contact entry starts neutral; Back/reload and handwritten drafts retain their state.
  if (!["package","task","service"].some(k => query.has(k)) && nav?.type === "navigate" &&
      !Lead.hasManual() && !Lead.get().sent && (Lead.get().card || Lead.get().pkg || Lead.get().task)) Lead.clearSelection();
  applyQuery();
  const initial = Lead.get();
  if (initial.expiredOnLoad && initial.expiredOnLoad()) {
    Lead.clearExpiredFlag();
    setResult("", "Черновик истёк. Выберите услугу заново или заполните форму вручную — прежние данные не отправлены.");
  }
  renderAll(Lead.get(), "init");
  if (initial.hasSelection && initial.hasSelection()) renderSummary(initial);
  if (Lead.get().sent) {
    const rec = Lead.get().receipt;
    setResult("ok", rec && rec.id
      ? `Заявка уже отправлена. Номер обращения: ${rec.id}. Чтобы отправить новую, измените текст или нажмите «Создать новую заявку».`
      : "Заявка уже отправлена. Чтобы отправить новую, измените текст или нажмите «Создать новую заявку».");
    if (submitBtn) submitBtn.hidden = true;
  }
})();
