/* Внутренние страницы: шапка, бургер, появление блоков (.fin-reveal) и spotlight
   за курсором — та же логика, что portfolio/app.js, без библиотек. */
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

  /* ── Появление при скролле с каскадом ────────────────── */

  const blocks = Array.from(document.querySelectorAll(".fin-reveal"));

  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });

    blocks.forEach((el) => {
      const i = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--rd", (Math.min(i, 5) * 0.07).toFixed(2) + "s");
      io.observe(el);
    });
  } else {
    blocks.forEach((el) => el.classList.add("is-in"));
  }

  /* ── Spotlight за курсором ───────────────────────────── */

  if (finePointer && !reduceMotion) {
    const spots = document.querySelectorAll(".fin-svc, .fin-step, .fin-verify, .fin-price-col, .fin-limits > div, .fin-contact");
    spots.forEach((el) => {
      let raf = 0;
      let mx = 50;
      let my = 50;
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
})();
