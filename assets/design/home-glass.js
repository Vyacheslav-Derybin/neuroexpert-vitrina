/* ai-deryabin.ru — главная: бело-стеклянная карусель 8 карточек, аудит в карточке 01,
   конструктор пилота, график KPI 7/30/90 и фильтр парсера. Без внешних зависимостей. */
(() => {
  "use strict";

  const mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reduced = () => !!(mqReduce && mqReduce.matches);
  const pad2 = (v) => String(v).padStart(2, "0");

  /* ── Карусель 8 карточек ─────────────────────────────── */

  const root = document.querySelector("[data-hg-carousel]");
  if (root) {
    const viewport = root.querySelector("[data-hg-viewport]");
    const track = root.querySelector("[data-hg-track]");
    const slides = Array.from(root.querySelectorAll("[data-hg-slide]"));
    const ticks = Array.from(root.querySelectorAll("[data-hg-tick]"));
    const prevBtn = root.querySelector("[data-hg-prev]");
    const nextBtn = root.querySelector("[data-hg-next]");
    const playBtn = root.querySelector("[data-hg-autoplay]");
    const count = root.querySelector("[data-hg-count]");
    const section = root.closest(".hg-carousel-sec") || root;
    const n = slides.length;
    let index = 0;
    let autoplayOn = false;
    let timer = 0;

    slides.forEach((slide) => {
      slide.querySelectorAll("img").forEach((img) => {
        img.draggable = false;
      });
    });

    const indexFromHash = (hash) => {
      const m = /^#slide-0?([1-8])$/.exec(hash || "");
      if (!m) return -1;
      const value = Number(m[1]) - 1;
      return value >= 0 && value < n ? value : -1;
    };

    const updateUI = () => {
      if (count) count.textContent = pad2(index + 1) + " / " + pad2(n);
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle("is-active", active);
        if (active) {
          slide.removeAttribute("inert");
          slide.removeAttribute("aria-hidden");
        } else {
          slide.setAttribute("inert", "");
          slide.setAttribute("aria-hidden", "true");
        }
      });
      ticks.forEach((tick, i) => {
        tick.setAttribute("aria-current", i === index ? "true" : "false");
      });
      root.dataset.hgIndex = String(index);
    };

    const clearTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = 0;
      }
    };

    const schedule = () => {
      clearTimer();
      if (!autoplayOn || reduced() || n < 2 || document.hidden) return;
      timer = setInterval(() => {
        go(index + 1);
      }, 7000);
    };

    const canAutoplay = () => !reduced() && n > 1;

    const syncPlay = () => {
      if (!playBtn) return;
      const off = !canAutoplay();
      playBtn.setAttribute("aria-pressed", autoplayOn ? "true" : "false");
      playBtn.dataset.hgOff = off ? "true" : "false";
      const label = off
        ? "Автопрокрутка отключена: reduced motion"
        : autoplayOn
          ? "Остановить автопрокрутку"
          : "Включить автопрокрутку";
      playBtn.setAttribute("aria-label", label);
      playBtn.setAttribute("title", label);
    };

    function go(next, opts = {}) {
      if (!n) return;
      index = ((next % n) + n) % n;
      if (viewport) viewport.classList.remove("is-dragging");
      if (track) {
        if (opts.instant) track.style.transition = "none";
        else track.style.transition = "";
        track.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
        if (opts.instant) {
          requestAnimationFrame(() => {
            track.style.transition = "";
          });
        }
      }
      updateUI();
      if (opts.hash !== false) {
        const hash = "#slide-" + pad2(index + 1);
        if (location.hash !== hash && history.replaceState) {
          history.replaceState(null, "", hash);
        }
      }
      if (autoplayOn) schedule();
    }

    const alignDeepLink = () => {
      const header = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--head"), 10) || 96;
      const top = section.getBoundingClientRect().top + window.scrollY - header - 12;
      const rootStyle = document.documentElement.style;
      const prev = rootStyle.scrollBehavior;
      rootStyle.scrollBehavior = "auto";
      window.scrollTo(0, Math.max(0, top));
      rootStyle.scrollBehavior = prev;
      if (viewport) viewport.scrollLeft = 0;
    };

    const startFromHash = indexFromHash(location.hash);
    index = startFromHash >= 0 ? startFromHash : 0;
    if (track) track.style.transition = "none";
    if (track) track.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
    updateUI();
    requestAnimationFrame(() => {
      if (track) track.style.transition = "";
      if (viewport) viewport.scrollLeft = 0;
      if (startFromHash >= 0) {
        alignDeepLink();
        setTimeout(alignDeepLink, 80);
      }
    });

    if (prevBtn) prevBtn.addEventListener("click", () => go(index - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => go(index + 1));

    ticks.forEach((tick) => {
      tick.addEventListener("click", () => {
        const target = parseInt(tick.dataset.hgTick || "0", 10);
        if (!Number.isNaN(target)) go(target);
      });
    });

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (!canAutoplay()) {
          autoplayOn = false;
          syncPlay();
          schedule();
          return;
        }
        autoplayOn = !autoplayOn;
        syncPlay();
        schedule();
      });
    }

    root.addEventListener("keydown", (e) => {
      const target = e.target;
      const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select" || (target && target.isContentEditable)) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        go(0);
      } else if (e.key === "End") {
        e.preventDefault();
        go(n - 1);
      }
    });

    window.addEventListener("hashchange", () => {
      const target = indexFromHash(location.hash);
      if (target >= 0 && target !== index) go(target, { hash: false });
    });

    if (viewport && track) {
      let pointerId = null;
      let startX = 0;
      let startY = 0;
      let dragging = false;
      let suppressClick = false;

      const onDown = (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        dragging = false;
      };

      const onMove = (e) => {
        if (pointerId === null || e.pointerId !== pointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!dragging) {
          if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
          if (Math.abs(dy) > Math.abs(dx)) {
            pointerId = null;
            return;
          }
          dragging = true;
          viewport.classList.add("is-dragging");
          try {
            viewport.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        const width = viewport.getBoundingClientRect().width || 1;
        const pct = (-index * 100) + (dx / width) * 90;
        track.style.transform = "translate3d(" + pct + "%, 0, 0)";
        suppressClick = Math.abs(dx) > 6;
        if (e.cancelable) e.preventDefault();
      };

      const finishDrag = (e) => {
        if (pointerId === null) return;
        if (e && e.pointerId !== undefined && e.pointerId !== pointerId) return;
        const dx = (e && e.clientX !== undefined ? e.clientX : startX) - startX;
        const wasDragging = dragging;
        pointerId = null;
        dragging = false;
        viewport.classList.remove("is-dragging");
        if (wasDragging) {
          const width = viewport.getBoundingClientRect().width || 1;
          const threshold = Math.max(36, width * 0.12);
          if (dx <= -threshold) go(index + 1);
          else if (dx >= threshold) go(index - 1);
          else track.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
          setTimeout(() => {
            suppressClick = false;
          }, 80);
        } else {
          suppressClick = false;
        }
      };

      viewport.addEventListener("pointerdown", onDown);
      viewport.addEventListener("pointermove", onMove);
      viewport.addEventListener("pointerup", finishDrag);
      viewport.addEventListener("pointercancel", finishDrag);
      viewport.addEventListener("lostpointercapture", finishDrag);
      viewport.addEventListener(
        "click",
        (e) => {
          if (suppressClick) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick = false;
          }
        },
        true
      );
    }

    document.addEventListener("visibilitychange", () => schedule());

    if (mqReduce) {
      const onMq = () => {
        if (reduced()) autoplayOn = false;
        syncPlay();
        schedule();
      };
      if (mqReduce.addEventListener) mqReduce.addEventListener("change", onMq);
      else if (mqReduce.addListener) mqReduce.addListener(onMq);
    }

    syncPlay();
    schedule();
  }

  /* ── Карточка 01: аудит ссылки за 60 секунд ──────────── */

  document.querySelectorAll("[data-hg-audit]").forEach((box) => {
    const input = box.querySelector("[data-hg-audit-input]");
    const btn = box.querySelector("[data-hg-audit-run]");
    const report = box.querySelector("[data-hg-report]");
    const hint = box.querySelector("[data-hg-audit-hint]");
    const domain = box.querySelector("[data-hg-audit-domain]");
    if (!input || !btn || !report) return;

    const clean = (value) => {
      let v = String(value || "").trim();
      v = v.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
      v = v.split(/[/?#]/)[0];
      return v || "example.ru";
    };

    const run = () => {
      const host = clean(input.value);
      if (!input.value.trim()) input.value = host;
      if (domain) domain.textContent = host;
      report.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      btn.textContent = "Отчёт готов";
      if (hint) hint.textContent = "Демо-отчёт готов: 12 блоков проверено. Полный отчёт — 500 ₽.";
    };

    btn.addEventListener("click", run);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        run();
      }
    });
  });

  /* ── Карточка 05: конструктор пилота ─────────────────── */

  document.querySelectorAll("[data-hg-pilot]").forEach((box) => {
    const nicheBtns = Array.from(box.querySelectorAll("[data-hg-niche]"));
    const moduleBtns = Array.from(box.querySelectorAll("[data-hg-module]"));
    const priceEl = box.querySelector("[data-hg-pilot-price]");
    const termEl = box.querySelector("[data-hg-pilot-term]");
    if (!nicheBtns.length) return;

    const fmt = (value) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");

    const update = () => {
      const active = nicheBtns.find((b) => b.getAttribute("aria-pressed") === "true") || nicheBtns[0];
      let sum = Number(active.dataset.hgPrice || 0);
      moduleBtns.forEach((b) => {
        if (b.getAttribute("aria-pressed") === "true") sum += Number(b.dataset.hgPrice || 0);
      });
      if (priceEl) priceEl.textContent = "от " + fmt(sum * 1000) + " ₽";
      if (termEl) termEl.textContent = active.dataset.hgTerm || "3 недели";
    };

    nicheBtns.forEach((b) => {
      b.addEventListener("click", () => {
        nicheBtns.forEach((x) => {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
          x.classList.toggle("is-on", x === b);
        });
        update();
      });
    });

    moduleBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const on = b.getAttribute("aria-pressed") === "true";
        b.setAttribute("aria-pressed", on ? "false" : "true");
        b.classList.toggle("is-on", !on);
        update();
      });
    });

    update();
  });

  /* ── Карточка 06: пульт директора, график 7/30/90 ────── */

  document.querySelectorAll("[data-hg-kpi]").forEach((box) => {
    const periodBtns = Array.from(box.querySelectorAll("[data-hg-period]"));
    const valEl = box.querySelector("[data-hg-kpi-val]");
    const lineEl = box.querySelector("[data-hg-kpi-line]");
    const areaEl = box.querySelector("[data-hg-kpi-area]");
    const briefEl = box.querySelector("[data-hg-kpi-brief]");
    if (!periodBtns.length) return;

    const data = {
      "7": {
        val: "1,12 млн ₽",
        line: "M0 92 C15 90 30 80 45 80 C60 80 75 88 90 86 C105 84 120 66 135 64 C150 62 165 72 180 70 C195 68 210 50 225 48 C240 46 255 54 270 52 C285 50 305 38 320 34",
        brief: "За 7 дней: 42 заявки, средний чек 26 700 ₽; канал «сайт» дал 17 заявок."
      },
      "30": {
        val: "4,82 млн ₽",
        line: "M0 84 C15 84 30 80 45 78 C60 76 75 66 90 66 C105 66 120 74 135 72 C150 70 165 56 180 56 C195 56 210 62 225 60 C240 58 255 44 270 42 C285 40 305 40 320 38",
        brief: "За 30 дней маржа канала «сайт» выросла на 6 п.п.; Telegram даёт 18% заявок."
      },
      "90": {
        val: "13,6 млн ₽",
        line: "M0 98 C15 94 30 84 45 84 C60 84 75 90 90 88 C105 86 120 72 135 70 C150 68 165 62 180 62 C195 62 210 68 225 66 C240 64 255 48 270 46 C285 44 305 32 320 28",
        brief: "За 90 дней выручка +14% к прошлому периоду; доля повторных клиентов 31%."
      }
    };

    const apply = (key, animate) => {
      const item = data[key];
      if (!item) return;
      periodBtns.forEach((b) => {
        const on = b.dataset.hgPeriod === key;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.classList.toggle("is-on", on);
      });
      if (valEl) valEl.textContent = item.val;
      if (lineEl) {
        lineEl.setAttribute("d", item.line);
        lineEl.classList.remove("is-redraw");
      }
      if (areaEl) {
        areaEl.setAttribute("d", item.line + " L320 112 L0 112 Z");
        areaEl.classList.remove("is-redraw");
      }
      if (briefEl) briefEl.textContent = item.brief;
      if (animate && !reduced()) {
        void box.offsetWidth;
        if (lineEl) lineEl.classList.add("is-redraw");
        if (areaEl) areaEl.classList.add("is-redraw");
      }
    };

    periodBtns.forEach((b) => {
      b.addEventListener("click", () => apply(b.dataset.hgPeriod, true));
    });

    const initial = periodBtns.find((b) => b.getAttribute("aria-pressed") === "true") || periodBtns[0];
    apply(initial.dataset.hgPeriod, false);
  });

  /* ── Карточка 07: парсер, фильтр таблицы и CSV ───────── */

  document.querySelectorAll("[data-hg-parse]").forEach((box) => {
    const filterBtns = Array.from(box.querySelectorAll("[data-hg-filter]"));
    const rows = Array.from(box.querySelectorAll("[data-hg-row]"));
    const csvBtn = box.querySelector("[data-hg-csv]");
    const csvCount = box.querySelector("[data-hg-csv-n]");
    const status = box.querySelector("[data-hg-parse-status]");
    if (!filterBtns.length) return;

    const applyFilter = (key) => {
      filterBtns.forEach((b) => {
        const on = b.dataset.hgFilter === key;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.classList.toggle("is-on", on);
      });
      let shown = 0;
      rows.forEach((row) => {
        const match = key === "all" || row.dataset.hgRow === key;
        if (match) {
          shown += 1;
          row.removeAttribute("hidden");
        } else {
          row.setAttribute("hidden", "");
        }
      });
      if (csvCount) csvCount.textContent = String(shown);
      if (csvBtn) csvBtn.classList.remove("is-ready");
      if (status) status.textContent = "Показано " + shown + " из " + rows.length + " строк · фильтр по типу";
    };

    filterBtns.forEach((b) => {
      b.addEventListener("click", () => applyFilter(b.dataset.hgFilter));
    });

    if (csvBtn) {
      csvBtn.addEventListener("click", () => {
        const shown = rows.filter((r) => !r.hasAttribute("hidden")).length;
        csvBtn.classList.add("is-ready");
        if (status) status.textContent = "CSV готов: " + shown + " строк · разделитель ; · кодировка UTF-8";
      });
    }

    const initial = filterBtns.find((b) => b.getAttribute("aria-pressed") === "true") || filterBtns[0];
    applyFilter(initial.dataset.hgFilter);
  });
})();
