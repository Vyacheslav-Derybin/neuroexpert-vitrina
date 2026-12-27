/* Единый черновик заявки (L01–L04). Контракт для S03 / S05 / S07.
   window.DyLead — состояние выбора: карточка, демо, комплект, расчёт 02, аудит, ручной текст.
   Хранится в sessionStorage вкладки; контакты и URL в хранилище не пишутся. */
(() => {
  "use strict";
  const KEY = "dy_lead_draft_v2";
  const TTL = 90 * 60 * 1000;
  const listeners = new Set();

  const catalog = () => window.DyCatalog || { prices: { packages: [], services: [], separately: [] }, pairs: {}, tasks: {}, sectors: {}, services: {} };

  function formatRub(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function emptyState() {
    return {
      v: 2,
      id: "",
      entry: "",
      card: null,
      task: null,
      pkg: null,
      calc: null,
      audit: null,
      brief: null,
      text: { value: "", manual: false },
      createdAt: 0,
      updatedAt: 0,
      leadKey: "",
      sent: false,
      sentAt: 0,
      receipt: null,
    };
  }

  let expiredOnLoad = false;
  let state = read();

  function read() {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return emptyState();
      const data = JSON.parse(raw);
      if (!data || data.v !== 2) return emptyState();
      const base = emptyState();
      const merged = Object.assign(base, data);
      if (!merged.text || typeof merged.text.value !== "string") merged.text = { value: "", manual: false };
      merged.text.value = merged.text.value.slice(0, 1500);
      if (merged.updatedAt && Date.now() - merged.updatedAt > TTL) {
        expiredOnLoad = true;
        return emptyState();
      }
      return merged;
    } catch (_) {
      return emptyState();
    }
  }

  function write() {
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }

  function emit(reason) {
    write();
    const snapshot = api.get();
    listeners.forEach((fn) => { try { fn(snapshot, reason || "change"); } catch (_) {} });
  }

  function touch() {
    if (!state.id) state.id = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    if (!state.createdAt) state.createdAt = Date.now();
    state.updatedAt = Date.now();
  }

  function hasManual() {
    return !!(state.text && state.text.manual && state.text.value.trim().length > 0);
  }

  function conflict(newEntry) {
    return !!(state.entry && state.entry !== newEntry && hasManual());
  }

  // Новая логическая заявка: другой продукт/комплект/услуга или ручная правка после отправки.
  function beginNewRequest(newEntry) {
    if (state.entry !== newEntry) {
      state.leadKey = "";
      state.sent = false;
      state.sentAt = 0;
      state.receipt = null;
    }
  }

  function setAutoText(value, force) {
    if (hasManual() && !force) return false;
    state.text = { value: String(value || "").slice(0, 1500), manual: false };
    return true;
  }

  function findPair(sector, service) {
    const c = catalog();
    const key = `${sector}|${service}`;
    if (c.pairs && c.pairs[key]) return c.pairs[key];
    if (c.sectors && c.services && c.sectors[sector] && c.services[service]) {
      return { sector, service, sectorTitle: c.sectors[sector], serviceTitle: c.services[service], task: "", draft: "" };
    }
    return null;
  }

  function findPackage(id) {
    const c = catalog();
    return (c.prices.packages || []).find((p) => p.id === id) || null;
  }

  function setPackage(id, opts = {}) {
    const c = catalog();
    const pkg = findPackage(id);
    if (!pkg) return { ok: false, error: "unknown-package" };
    const sector = opts.sector || (opts.keepCard ? state.card?.sector : "");
    const service = opts.service || (opts.keepCard ? state.card?.service : "");
    const pair = findPair(sector, service);
    const niche = sector === "other" ? String(opts.niche || (opts.keepCard && state.card?.niche) || "").trim().slice(0,80) : "";
    const includes = (pair && window.DySectorPlans?.description(sector, id)) || pkg.includes;
    const task = pair ? (niche ? niche + ". " : "") + includes : "";
    const entry = ["pkg", id, sector, service, niche].join(":");
    if (!opts.force && conflict(entry)) return {ok:false, conflict:true};
    beginNewRequest(entry);
    state.pkg = { id: pkg.id, title: pkg.title, from: pkg.from, fromText: pkg.fromText, term: pkg.term, includes: pkg.includes, limits: pkg.limits, revision: c.version };
    state.pkg.includes = includes;
    state.card = pair ? {sector, service, sectorTitle: pair.sectorTitle, serviceTitle: pair.serviceTitle, task, niche} : null;
    state.task = null;
    state.calc = null;
    state.audit = null;
    state.brief = null;
    state.entry = entry;
    setAutoText(task || `Комплект «${pkg.title}» — ${pkg.fromText}, срок ${pkg.term}. ${pkg.includes}`, !!opts.force);
    touch();
    emit("package");
    return { ok: true };
  }

  function setCard(q, opts) {
    const force = !!(opts && opts.force);
    const pair = findPair(q.sector, q.service);
    const c = catalog();
    const sector = pair ? pair.sector : (q.sector || "general");
    const service = pair ? pair.service : (q.service || "");
    const sectorTitle = pair ? pair.sectorTitle : ((c.sectors || {})[sector] || sector);
    const serviceTitle = pair ? pair.serviceTitle : ((c.services || {})[service] || service);
    const entry = "card:" + sector + "|" + service;
    if (!force && conflict(entry)) return { ok: false, conflict: true };
    beginNewRequest(entry);
    let task = (q.task || (pair && pair.task) || "").trim().slice(0, 1500);
    if (sector === "other" && q.niche) {
      const niche = String(q.niche).trim().slice(0, 80);
      if (niche) task = niche + ". " + task;
    }
    state.card = { sector, service, sectorTitle, serviceTitle, task, niche: sector === "other" ? String(q.niche || "").slice(0,80) : "" };
    state.pkg = null;
    state.task = null;
    state.calc = null;
    state.audit = null;
    state.brief = null;
    state.entry = entry;
    setAutoText(task, force);
    touch();
    emit("card");
    return { ok: true };
  }

  function setTask(slug, opts) {
    const force = !!(opts && opts.force);
    const c = catalog();
    const item = (c.tasks || {})[slug];
    if (!item) return { ok: false, error: "unknown-task" };
    const sector = opts?.sector;
    const pair = sector && findPair(sector, window.DySectorPlans?.profile(sector)[1]);
    const entry = "task:" + slug + (pair ? ":" + sector : "");
    if (!force && conflict(entry)) return { ok: false, conflict: true };
    beginNewRequest(entry);
    state.task = { slug: item.slug, title: item.title, extra: item.extra || "" };
    state.pkg = null;
    state.card = pair ? {sector, service:pair.service, sectorTitle:pair.sectorTitle, serviceTitle:pair.serviceTitle, task:item.title} : null;
    state.calc = null;
    state.audit = null;
    state.brief = null;
    state.entry = entry;
    setAutoText(item.title, force);
    touch();
    emit("task");
    return { ok: true };
  }

  function setAudit(q, opts) {
    const force = !!(opts && opts.force);
    const entry = "audit";
    if (!force && conflict(entry)) return { ok: false, conflict: true };
    beginNewRequest(entry);
    const ref = String((q && q.ref) || "").replace(/[^\w.-]/g, "").slice(0, 64);
    state.audit = { ref };
    state.pkg = null;
    state.card = null;
    state.task = null;
    state.calc = null;
    state.brief = null;
    state.entry = entry;
    setAutoText("Разобрать результаты проверки ссылки и обсудить, что исправить первым.", force);
    touch();
    emit("audit");
    return { ok: true };
  }

  function normalizeCalc(input) {
    const raw = input || {};
    const modules = Array.isArray(raw.modules)
      ? raw.modules.map((m) => ({
          id: String((m && m.id) || ""),
          name: String((m && m.name) || "").slice(0, 160),
          days: Number((m && m.days) || 0),
        })).filter((m) => m.name)
      : [];
    const days = Number(raw.days);
    const price = Number(raw.price);
    if (!modules.length || !isFinite(days) || days <= 0 || !isFinite(price) || price <= 0) return null;
    const seen = new Set();
    const unique = modules.filter((m) => {
      const key = m.id || m.name;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return {
      niche: String(raw.niche || "").slice(0, 40),
      nicheTitle: String(raw.nicheTitle || "").slice(0, 120),
      modules: unique,
      days: Math.round(days),
      price: Math.round(price),
      revision: String(raw.revision || raw.edition || raw.version || "").slice(0, 60),
      demo: true,
      at: Date.now(),
    };
  }

  function calcText(calc) {
    const names = calc.modules.map((m) => m.name).join("; ");
    const parts = [
      calc.nicheTitle ? `Ниша: ${calc.nicheTitle}.` : "",
      `Модулей: ${calc.modules.length} — ${names}.`,
      `Срок: ${calc.days} дн.`,
      `Ориентир стоимости: ${formatRub(calc.price)}.`,
    ].filter(Boolean);
    return parts.join(" ");
  }

  function setCalc(input, opts) {
    const force = !!(opts && opts.force);
    const calc = normalizeCalc(input);
    if (!calc) return { ok: false, error: "bad-calc" };
    const entry = "calc:" + (calc.niche || "calc");
    if (!force && conflict(entry)) return { ok: false, conflict: true };
    beginNewRequest(entry);
    state.calc = calc;
    state.pkg = null;
    state.card = null;
    state.task = null;
    state.audit = null;
    state.brief = null;
    state.entry = entry;
    setAutoText(calcText(calc), force);
    touch();
    emit("calc");
    return { ok: true };
  }

  function setBrief(input, opts) {
    const force = !!(opts && opts.force);
    const raw = input || {};
    const mods = Array.isArray(raw.modules) ? raw.modules.map((m) => String(m).slice(0, 120)).filter(Boolean) : [];
    const pkg = raw.packageId ? findPackage(raw.packageId) : null;
    const niche = String(raw.niche || "").trim().slice(0, 80);
    const entry = pkg ? "pkg:" + pkg.id : "brief";
    if (!force && conflict(entry)) return { ok: false, conflict: true };
    beginNewRequest(entry);
    state.brief = { packageId: pkg ? pkg.id : "", modules: mods, niche };
    if (pkg) {
      state.pkg = { id: pkg.id, title: pkg.title, from: pkg.from, fromText: pkg.fromText, term: pkg.term, includes: pkg.includes, limits: pkg.limits, revision: catalog().version };
    } else {
      state.pkg = null;
    }
    state.card = null;
    state.task = null;
    state.calc = null;
    state.audit = null;
    state.entry = entry;
    const bits = [];
    if (pkg) bits.push(`Комплект «${pkg.title}» — ${pkg.fromText}, срок ${pkg.term}.`);
    if (mods.length) bits.push(`Модули: ${mods.join(", ")}.`);
    if (niche) bits.push(`Ниша или задача: ${niche}.`);
    if (!bits.length) bits.push("Хочу обсудить задачу и подобрать решение.");
    setAutoText(bits.join(" "), force);
    touch();
    emit("brief");
    return { ok: true };
  }

  function setText(value, manual) {
    if (state.sent) beginNewRequest("__new-draft__");
    state.text = { value: String(value || "").slice(0, 1500), manual: !!manual };
    touch();
    emit("text");
  }

  function removePackage() {
    if (!state.pkg || !state.card) return;
    const c = state.card;
    const pair = findPair(c.sector, c.service);
    const task = (c.niche ? c.niche + ". " : "") + (pair?.task || "");
    state.card = {...c, task}; state.pkg = null;
    state.entry = "card:" + c.sector + "|" + c.service;
    setAutoText(task, false); touch(); emit("remove-package");
  }
  function clearSelection() {
    state.card = null;
    state.task = null;
    state.pkg = null;
    state.calc = null;
    state.audit = null;
    state.brief = null;
    state.entry = "";
    if (!hasManual()) state.text = { value: "", manual: false };
    state.leadKey = "";
    state.sent = false;
    state.sentAt = 0;
    touch();
    emit("clear");
  }

  function clearManualText() {
    state.text = { value: "", manual: false };
    touch();
    emit("clear-text");
  }

  function ensureLeadKey() {
    if (!state.leadKey) {
      state.leadKey = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "lead-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      touch();
      write();
    }
    return state.leadKey;
  }

  function markSent(meta) {
    state.sent = true;
    state.sentAt = Date.now();
    state.receipt = {
      id: String((meta && meta.id) || "").slice(0, 40),
      text: String((meta && meta.text) || "").slice(0, 4000),
      at: state.sentAt,
    };
    touch();
    emit("sent");
  }

  function resetLeadKey() {
    state.leadKey = "";
    state.sent = false;
    state.sentAt = 0;
    state.receipt = null;
    touch();
    emit("new-lead");
  }

  function hasSelection() {
    return !!(state.card || state.task || state.pkg || state.calc || state.audit || state.brief);
  }

  function compose(st) {
    const s = st || state;
    const lines = [];
    const meta = {};
    if (s.card) {
      meta.sector = { code: s.card.sector, title: s.card.sectorTitle };
      meta.service = { code: s.card.service, title: s.card.serviceTitle };
      lines.push("Сфера: " + s.card.sectorTitle);
      if (s.card.niche) lines.push("Ниша: " + s.card.niche);
      lines.push("Услуга: " + s.card.serviceTitle);
    }
    if (s.task) {
      meta.taskCode = s.task.slug;
      lines.push("Демо: " + s.task.slug);
    }
    if (s.pkg) {
      meta.package = { id: s.pkg.id, title: s.pkg.title, from: s.pkg.from, term: s.pkg.term, revision: s.pkg.revision };
      lines.push(`Комплект: ${s.pkg.title} — ${s.pkg.fromText}, срок ${s.pkg.term}. ${s.pkg.includes}`);
    }
    if (s.calc) {
      meta.calc = {
        niche: s.calc.niche,
        nicheTitle: s.calc.nicheTitle,
        moduleIds: s.calc.modules.map((m) => m.id).filter(Boolean),
        modules: s.calc.modules.map((m) => m.name),
        days: s.calc.days,
        price: s.calc.price,
        revision: s.calc.revision,
        demo: true,
      };
      lines.push("Расчёт (демонстрационный): " + calcText(s.calc));
    }
    if (s.audit) {
      lines.push("Аудит: проверка ссылки, результаты и замечания.");
    }
    const text = s.text && s.text.value ? s.text.value.trim() : "";
    const manual = !!(s.text && s.text.manual);
    // Автотекст для расчёта, комплекта и аудита уже выражен отдельными строками выше —
    // не дублируем его как комментарий. Заголовок задания из карточки/примера/брифа добавляем один раз.
    const autoCovered = !manual && (!!s.calc || !!s.pkg || !!s.audit);
    if (text && (!autoCovered || manual)) lines.push("Задача: " + text);
    const draft = ["Заявка с сайта ai-deryabin.ru", ...lines].join("\n");
    return { draft, text, lines, meta };
  }

  function composeDraft(comment) {
    const clone = JSON.parse(JSON.stringify(state));
    const value = String(comment || "").trim();
    const orig = clone.text || { value: "", manual: false };
    if (value) clone.text = { value, manual: true };
    else if (orig.manual) clone.text = { value: "", manual: false };
    return compose(clone).draft;
  }

  const api = {
    get() { return JSON.parse(JSON.stringify(state)); },
    expiredOnLoad() { return expiredOnLoad; },
    clearExpiredFlag() { const was = expiredOnLoad; expiredOnLoad = false; return was; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    applyCard: (q, opts) => setCard(q || {}, opts),
    applyTask: (slug, opts) => setTask(slug, opts),
    applyPackage: (id, opts) => setPackage(id, opts),
    applyCalc: (calc, opts) => setCalc(calc, opts),
    applyAudit: (q, opts) => setAudit(q, opts),
    applyBrief: (b, opts) => setBrief(b, opts),
    setText,
    removePackage,
    clearSelection,
    clearManualText,
    ensureLeadKey,
    markSent,
    resetLeadKey,
    hasSelection,
    hasManual,
    compose: () => compose(state),
    composeDraft,
    findPair,
    findPackage,
    formatRub,
    catalog,
    TTL,
  };

  window.DyLead = api;
})();
