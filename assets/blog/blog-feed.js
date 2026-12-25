/* Лента блога: поиск, фильтры формата и рубрик, страницы в URL, возврат с позицией. Без зависимостей. */
(function () {
  "use strict";

  var grid = document.getElementById("bl-grid");
  if (!grid) return;

  var PAGE_SIZE = 6;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".bl-card"));
  var featuredCard = grid.querySelector('.bl-card[data-featured]');
  var featuredBlock = document.querySelector(".bl-featured");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".bl-chip"));
  var form = document.getElementById("bl-controls");
  var search = document.getElementById("bl-q");
  var result = document.getElementById("bl-result");
  var empty = document.getElementById("bl-empty");
  var emptyReason = document.getElementById("bl-empty-reason");
  var reset = document.getElementById("bl-reset");
  var pager = document.getElementById("bl-pager");
  var feedSection = document.getElementById("feed");
  var robots = document.querySelector('meta[name="robots"]');
  var TYPE_LABEL = { news: "Новости", articles: "Разборы" };

  function normalize(value) {
    return String(value || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  }
  function themeLabel(id) {
    for (var i = 0; i < chips.length; i += 1) {
      if (chips[i].getAttribute("data-filter") === "theme" && chips[i].getAttribute("data-value") === id) {
        return chips[i].getAttribute("data-label") || id;
      }
    }
    return id;
  }

  cards.forEach(function (card) {
    card._blText = normalize((card.getAttribute("data-search") || "") + " " + (card.textContent || ""));
  });

  function stateFromUrl() {
    var p = new URLSearchParams(location.search);
    var type = p.get("type") || "all";
    return {
      q: (p.get("q") || "").slice(0, 100),
      type: /^(news|articles|cases)$/.test(type) ? type : "all",
      theme: p.get("theme") || "all",
      page: Math.max(1, parseInt(p.get("page") || "1", 10) || 1)
    };
  }
  var state = stateFromUrl();

  function buildHref(s) {
    var p = new URLSearchParams();
    if (s.q) p.set("q", s.q);
    if (s.type && s.type !== "all") p.set("type", s.type);
    if (s.theme && s.theme !== "all") p.set("theme", s.theme);
    if (s.page && s.page > 1) p.set("page", String(s.page));
    var qs = p.toString();
    return "/blog/" + (qs ? "?" + qs : "");
  }

  function isFiltered(s) {
    return Boolean(s.q) || s.type !== "all" || s.theme !== "all" || s.page > 1;
  }
  function isSearching(s) {
    return Boolean(s.q) || s.type !== "all" || s.theme !== "all";
  }

  function updateRobots() {
    if (!robots) return;
    if (location.search && location.search.length > 1) {
      robots.setAttribute("content", "noindex, follow");
    } else {
      robots.setAttribute("content", "index, follow, max-snippet:-1");
    }
  }

  function syncUrl(mode) {
    var href = buildHref(state);
    try {
      if (mode === "push") history.pushState(state, "", href);
      else if (mode === "replace") history.replaceState(state, "", href);
    } catch (e) {}
    updateRobots();
  }

  function renderPager(pages) {
    if (!pager) return;
    if (pages <= 1) { pager.innerHTML = ""; return; }
    var html = "";
    if (state.page > 1) {
      var prev = Object.assign({}, state, { page: state.page - 1 });
      html += '<a class="bl-page-link" data-page="' + prev.page + '" href="' + buildHref(prev) + '">Назад</a>';
    } else {
      html += '<span class="bl-page-link" aria-disabled="true">Назад</span>';
    }
    for (var i = 1; i <= pages; i += 1) {
      var s = Object.assign({}, state, { page: i });
      html += '<a class="bl-page-num" data-page="' + i + '" href="' + buildHref(s) + '"' + (i === state.page ? ' aria-current="page"' : "") + ">" + i + "</a>";
    }
    if (state.page < pages) {
      var next = Object.assign({}, state, { page: state.page + 1 });
      html += '<a class="bl-page-link" data-page="' + next.page + '" rel="next" href="' + buildHref(next) + '">Далее</a>';
    } else {
      html += '<span class="bl-page-link" aria-disabled="true">Далее</span>';
    }
    pager.innerHTML = html;
  }

  function reasonText() {
    var parts = [];
    if (state.q) parts.push("по запросу «" + state.q + "»");
    if (state.theme !== "all") parts.push("в рубрике «" + themeLabel(state.theme) + "»");
    if (state.type !== "all") parts.push("в формате «" + (TYPE_LABEL[state.type] || state.type) + "»");
    if (parts.length) return "Попробуйте сократить запрос или снять фильтр.";
    return "Сбросьте фильтры или загляните позже.";
  }

  function apply() {
    var words = normalize(state.q).split(" ").filter(Boolean);
    var searching = isSearching(state);
    /* Без поиска и фильтров главный материал остаётся закреплённым сверху; при активном поиске
       он уходит в выдачу и возвращается ровно один раз, если совпал с запросом. */
    var pool = cards.filter(function (card) {
      return !card.hasAttribute("data-featured") || searching;
    });
    var matched = pool.filter(function (card) {
      var typeOk = state.type === "all" || card.getAttribute("data-type") === state.type;
      var themeOk = state.theme === "all" || card.getAttribute("data-theme") === state.theme;
      var textOk = !words.length || words.every(function (w) { return card._blText.indexOf(w) !== -1; });
      return typeOk && themeOk && textOk;
    });
    if (featuredBlock) featuredBlock.hidden = searching;
    var pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
    if (state.page > pages) { state.page = pages; syncUrl("replace"); }
    var from = (state.page - 1) * PAGE_SIZE;
    var slice = matched.slice(from, from + PAGE_SIZE);
    cards.forEach(function (card) { card.hidden = slice.indexOf(card) === -1; });

    if (empty) empty.hidden = matched.length !== 0;
    if (emptyReason && matched.length === 0) emptyReason.textContent = reasonText();

    if (result) {
      if (!matched.length) {
        result.textContent = "Подходящих материалов нет";
      } else {
        var text = "Показано " + slice.length + " из " + matched.length + " материалов";
        if (pages > 1) text += " · страница " + state.page + " из " + pages;
        result.textContent = text;
      }
    }

    chips.forEach(function (chip) {
      var filter = chip.getAttribute("data-filter");
      var value = chip.getAttribute("data-value");
      var active = (filter === "type" && value === state.type) || (filter === "theme" && value === state.theme);
      if (active) chip.setAttribute("aria-current", "true");
      else chip.removeAttribute("aria-current");
    });

    if (search && document.activeElement !== search) search.value = state.q;
    renderPager(pages);
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function (event) {
      event.preventDefault();
      var filter = chip.getAttribute("data-filter");
      var value = chip.getAttribute("data-value") || "all";
      if (filter === "type") state.type = value;
      if (filter === "theme") state.theme = value;
      state.page = 1;
      syncUrl("push");
      apply();
      var top = feedSection ? feedSection.getBoundingClientRect().top + window.scrollY - 70 : 0;
      if (window.scrollY > top) window.scrollTo(0, top);
    });
  });

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      state.q = search ? search.value.trim().slice(0, 100) : "";
      state.page = 1;
      syncUrl("push");
      apply();
    });
  }

  var timer = 0;
  if (search) {
    search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = search.value.trim().slice(0, 100);
        state.page = 1;
        syncUrl("replace");
        apply();
      }, 180);
    });
  }

  if (reset) {
    reset.addEventListener("click", function (event) {
      event.preventDefault();
      state = { q: "", type: "all", theme: "all", page: 1 };
      if (search) search.value = "";
      syncUrl("push");
      apply();
      if (search) search.focus();
    });
  }

  if (pager) {
    pager.addEventListener("click", function (event) {
      var link = event.target.closest("a[data-page]");
      if (!link) return;
      event.preventDefault();
      state.page = Math.max(1, parseInt(link.getAttribute("data-page"), 10) || 1);
      syncUrl("push");
      apply();
      var top = feedSection ? feedSection.getBoundingClientRect().top + window.scrollY - 70 : 0;
      window.scrollTo(0, top);
    });
  }

  window.addEventListener("popstate", function () {
    state = stateFromUrl();
    if (search) search.value = state.q;
    apply();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
    var t = event.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (!search) return;
    event.preventDefault();
    search.focus();
  });

  /* Возврат из материала сохраняет позицию и фильтры (фильтры уже в адресе). */
  var STORE_KEY = "bl-feed-scroll";
  function savePosition() {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ href: location.pathname + location.search, y: Math.round(window.scrollY) }));
    } catch (e) {}
  }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  grid.addEventListener("click", function (event) {
    if (event.target.closest("a[href]")) savePosition();
  });
  window.addEventListener("pagehide", savePosition);

  if (search) search.value = state.q;
  apply();
  if (location.search && location.search.length > 1) updateRobots();

  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
    if (saved && saved.href === location.pathname + location.search && saved.y > 0) {
      sessionStorage.removeItem(STORE_KEY);
      window.requestAnimationFrame(function () { window.scrollTo(0, saved.y); });
    }
  } catch (e) {}
})();
