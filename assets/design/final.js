/* ai-deryabin.ru — главная: шапка, карусель. */
(() => {
  "use strict";

  /* ── Фон-видео ─────────────────────────────────────── */

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroVideo = document.querySelector(".fin-hero-video");

  if (heroVideo) {
    // Финальный кадр: заголовок уже собран.
    const showFinal = () => {
      const seek = () => {
        try {
          heroVideo.removeAttribute("poster");
          heroVideo.currentTime = Math.max(0, heroVideo.duration - 0.05);
          heroVideo.pause();
        } catch (_) {}
      };
      if (heroVideo.readyState >= 1) seek();
      else heroVideo.addEventListener("loadedmetadata", seek, { once: true });
    };

    heroVideo.addEventListener("playing", () => heroVideo.removeAttribute("poster"), { once: true });

    if (reduce) {
      heroVideo.removeAttribute("autoplay");
      showFinal();
    } else {
      const started = heroVideo.play();
      if (started && started.catch) started.catch(showFinal);
    }

    // Не гонять декодер, когда hero вне экрана.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) {
            heroVideo.pause();
          } else if (!reduce && !heroVideo.ended && heroVideo.paused) {
            heroVideo.play().catch(() => {});
          }
        });
      }, { threshold: 0 }).observe(heroVideo);
    }
  }

  /* ── Шапка ─────────────────────────────────────────── */

  const head = document.querySelector(".fin-head");
  if (head) {
    const onScroll = () => head.classList.toggle("is-stuck", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const burger = document.querySelector(".fin-burger");
  const mnav = document.getElementById("fin-mnav");
  if (burger && mnav) {
    const setMenu = (open) => {
      burger.setAttribute("aria-expanded", String(open));
      mnav.hidden = !open;
      mnav.classList.toggle("is-open", open);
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

  /* ── Карусель ──────────────────────────────────────── */

  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const viewport = carousel.querySelector("[data-viewport]");
    const track = carousel.querySelector("[data-track]");
    const slides = Array.from(track ? track.children : []);
    const count = carousel.querySelector("[data-count]");
    const prev = carousel.querySelector("[data-prev]");
    const next = carousel.querySelector("[data-next]");
    const n = slides.length;
    let index = 0;
    let dragStart = 0;
    let dragDelta = 0;
    let dragging = false;

    if (n) {
      const pad = (v) => String(v).padStart(2, "0");
      const relOf = (i) => {
        let r = i - index;
        if (r > n / 2) r -= n;
        if (r < -n / 2) r += n;
        return r;
      };

      const render = (extra = 0, animate = true) => {
        const rect = viewport.getBoundingClientRect();
        const w = rect.width || 1;
        const narrow = w < 620;
        const cardW = (slides[0] && slides[0].offsetWidth) || 300;
        const step = cardW * (narrow ? 0.78 : 0.86);
        const rotBase = narrow ? 10 : 15;
        const scaleFactor = narrow ? 0.9 : 1;

        slides.forEach((slide, i) => {
          let rel = relOf(i);
          if (rel > n / 2) rel -= n;
          if (rel < -n / 2) rel += n;
          const abs = Math.abs(rel);
          const z = -abs * (narrow ? 80 : 110);
          const x = rel * step + extra;
          const rotY = -rel * (rotBase / 6) * (1 - z / -330);
          const scale = 1 - abs * 0.075;
          const opacity = abs === 0 ? 1 : abs === 1 ? 0.9 : abs === 2 ? 0.4 : 0;
          slide.style.transform =
            "translate(-50%,-50%) translateX(" + x + "px) translateZ(" + z + "px) rotateY(" + rotY + "deg) scale(" + scale * scaleFactor + ")";
          slide.style.opacity = String(opacity);
          slide.style.zIndex = String(100 - Math.round(abs * 10));
          const hidden = abs > 2.2;
          slide.inert = hidden;
          slide.setAttribute("aria-hidden", hidden ? "true" : "false");
        });

        if (count) count.textContent = `${pad(index + 1)} / ${pad(n)}`;
        if (!animate) viewport.classList.add("is-drag");
        else viewport.classList.remove("is-drag");
      };

      const go = (dir) => {
        index = (index + dir + n) % n;
        render();
      };

      if (prev) prev.addEventListener("click", () => go(-1));
      if (next) next.addEventListener("click", () => go(1));

      viewport.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(1);
        } else if (e.key === "Home") {
          e.preventDefault();
          index = 0;
          render();
        } else if (e.key === "End") {
          e.preventDefault();
          index = n - 1;
          render();
        }
      });

      viewport.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" && e.isPrimary === false) return;
        dragging = true;
        dragStart = e.clientX;
        dragDelta = 0;
        viewport.classList.add("is-drag");
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        dragDelta = e.clientX - dragStart;
        render(dragDelta, false);
      });

      viewport.addEventListener("pointerup", () => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove("is-drag");
        const cardW = (slides[0] && slides[0].offsetWidth) || 300;
        const threshold = cardW * 0.22;

        if (dragDelta < -threshold) go(1);
        else if (dragDelta > threshold) go(-1);
        else render();
      });

      let ro = null;
      if ("ResizeObserver" in window) {
        ro = new ResizeObserver(() => render());
        ro.observe(viewport);
      } else {
        window.addEventListener("resize", render, { passive: true });
      }

      let first = true;
      const layout = () => {
        requestAnimationFrame(() => {
          render(0, !first);
          if (first) {
            first = false;
            viewport.classList.add("is-in");
          }
        });
      };
      layout();
    }
  }
})();