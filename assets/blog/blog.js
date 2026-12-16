/* Блог ai-deryabin.ru: фильтр по темам и поиск по ленте дайджеста. Без зависимостей. */
(function () {
  "use strict";

  var progress = document.querySelector(".bl-art-progress i");
  if (progress) {
    var ticking = false;
    var updateProgress = function () {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    };
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateProgress);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    updateProgress();
  }

  var hero = document.querySelector(".bl-hero");
  var widgetTrigger = hero ? Math.max(280, Math.round(hero.offsetHeight * 0.62)) : 260;
  var toggleWidget = function () {
    if (document.body.classList.contains("bl-page")) {
      document.body.classList.toggle("bl-past-hero", window.scrollY > widgetTrigger);
    }
  };
  window.addEventListener("scroll", toggleWidget, { passive: true });
  window.addEventListener("resize", toggleWidget);
  toggleWidget();

  var feed = document.getElementById("bl-feed");
  if (!feed) return;

  var stories = Array.prototype.slice.call(feed.querySelectorAll(".bl-story"));
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var search = document.getElementById("bl-search");
  var result = document.getElementById("bl-result");
  var total = stories.length;
  var active = "all";

  var empty = document.createElement("p");
  empty.className = "bl-feed-empty";
  empty.hidden = true;
  empty.innerHTML = 'По этому запросу материалов нет. <button type="button">Сбросить фильтры</button>';
  feed.appendChild(empty);
  var resetBtn = empty.querySelector("button");

  function normalize(value) {
    return String(value || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  }

  stories.forEach(function (story) {
    var raw = story.getAttribute("data-search") || "";
    story._blText = normalize(raw + " " + (story.textContent || ""));
  });

  function apply() {
    var q = normalize(search ? search.value : "");
    var words = q ? q.split(" ").filter(Boolean) : [];
    var shown = 0;
    stories.forEach(function (story) {
      var catOk = active === "all" || story.getAttribute("data-category") === active;
      var textOk = !words.length || words.every(function (w) { return story._blText.indexOf(w) !== -1; });
      var ok = catOk && textOk;
      story.hidden = !ok;
      if (ok) shown += 1;
    });
    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("data-filter") === active ? "true" : "false");
    });
    if (result) {
      result.textContent = shown === total
        ? "Показано " + total + " материалов"
        : shown === 0
          ? "Ничего не найдено: попробуйте другой запрос или сбросьте тему"
          : "Показано " + shown + " из " + total + " материалов";
    }
    empty.hidden = shown !== 0;
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      active = chip.getAttribute("data-filter") || "all";
      apply();
    });
  });

  if (search) {
    search.addEventListener("input", apply);
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      active = "all";
      if (search) search.value = "";
      apply();
      if (search) search.focus();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
    var t = event.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (!search) return;
    event.preventDefault();
    search.focus();
  });

  apply();
})();
