/* Портфолио: шапка, появление, фильтр и живой отклик карточек. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ── Шапка ───────────────────────────────────────────── */

  const head = document.querySelector(".fin-head");
  if (head) {
    const onScroll = () => head.classList.toggle("is-stuck", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const burger = document.querySelector(".fin-burger");
  const mnav = document.getElementById("fin-mnav");
  if (burger && mnav) {
    let menuTimer = 0;
    const setMenu = (open) => {
      clearTimeout(menuTimer);
      burger.setAttribute("aria-expanded", String(open));
      if (open) {
        mnav.hidden = false;
        mnav.classList.remove("is-closing");
        mnav.classList.add("is-open");
      } else {
        mnav.classList.remove("is-open");
        mnav.classList.add("is-closing");
        menuTimer = setTimeout(() => {
          mnav.hidden = true;
          mnav.classList.remove("is-closing");
        }, 160);
      }
    };
    burger.addEventListener("click", () => setMenu(mnav.hidden));
    mnav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mnav.hidden) {
        setMenu(false);
        burger.focus();
      }
    });
    document.addEventListener("click", (e) => {
      if (mnav.hidden) return;
      if (!mnav.contains(e.target) && !burger.contains(e.target)) setMenu(false);
    });
  }

  /* ── Появление при скролле и заголовок ───────────────── */

  const title = document.querySelector(".pf-title");
  const cases = Array.from(document.querySelectorAll(".pf-case"));
  const grid = document.querySelector("[data-grid]");

  if (title) requestAnimationFrame(() => title.classList.add("is-in"));

  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });

    cases.forEach((el, i) => {
      el.style.setProperty("--pf-delay", ((i % 2) * 0.07).toFixed(2) + "s");
      io.observe(el);
    });
  } else {
    cases.forEach((el) => el.classList.add("is-in"));
  }

  /* ── Фильтр по статусу ───────────────────────────────── */

  const filter = document.querySelector("[data-filter]");
  const countEl = document.querySelector("[data-count]");
  const buttons = filter ? Array.from(filter.querySelectorAll("button[data-kind]")) : [];
  const indexLinks = Array.from(document.querySelectorAll(".pf-reg a"));
  let active = "all";

  const applyFilter = (kind) => {
    active = kind;
    let shown = 0;
    cases.forEach((el) => {
      const match = kind === "all" || el.dataset.kind === kind;
      el.hidden = !match;
      if (match) shown += 1;
    });
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    if (countEl) {
      const total = cases.length;
      countEl.textContent = kind === "all"
        ? "Показано " + total + " из " + total
        : "Показано " + shown + " из " + total;
    }
    if (grid) grid.dataset.filtered = kind;
  };

  if (filter && buttons.length) {
    filter.hidden = false;
    filter.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-kind]");
      if (!btn) return;
      applyFilter(btn.dataset.kind);
    });
  }

  /* из реестра всегда открываем видимую карточку */
  indexLinks.forEach((a) => {
    a.addEventListener("click", () => {
      if (active !== "all") applyFilter("all");
    });
  });

  /* ── Spotlight за курсором ───────────────────────────── */

  if (finePointer && !reduceMotion) {
    cases.forEach((el) => {
      let raf = 0;
      let mx = 50;
      let my = 30;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        mx = ((e.clientX - r.left) / r.width) * 100;
        my = ((e.clientY - r.top) / r.height) * 100;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          el.style.setProperty("--mx", mx.toFixed(1) + "%");
          el.style.setProperty("--my", my.toFixed(1) + "%");
          raf = 0;
        });
      }, { passive: true });
    });
  }

  /* ── Оригинал отзыва по запросу, с возвратом фокуса ──── */

  const origDialog = document.getElementById("pf-orig-dialog");
  const origImg = origDialog ? origDialog.querySelector(".pf-orig-img") : null;
  let origTrigger = null;

  if (origDialog && origImg) {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".pf-orig");
      if (!btn || typeof origDialog.showModal !== "function") return;
      origTrigger = btn;
      origImg.src = btn.dataset.orig || "";
      origImg.alt = btn.dataset.origAlt || "Фото из отзыва клиента";
      origDialog.showModal();
    });
    origDialog.addEventListener("click", (e) => {
      if (e.target === origDialog) origDialog.close();
    });
    origDialog.addEventListener("close", () => {
      if (origTrigger) origTrigger.focus();
      origTrigger = null;
    });
  }
})();
