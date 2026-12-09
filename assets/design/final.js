/* ai-deryabin.ru — главная: шапка, карусель. */
(() => {
  "use strict";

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

  /* ── Карусель ──────────────────────────────────────── */

  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const viewport = carousel.querySelector("[data-viewport]");
    const track = carousel.querySelector("[data-track]");
    const slides = Array.from(track ? track.children : []);
    const count = carousel.querySelector("[data-count]");
    const prev = carousel.querySelector("[data-prev]");
    const next = carousel.querySelector("[data-next]");
    const ticks = carousel.querySelector("[data-ticks]");
    const tickBtns = [];
    const n = slides.length;
    let index = 0;
    let dragStart = 0;
    let dragDelta = 0;
    let dragging = false;
    let suppressClick = false;

    if (n) {
      const pad = (v) => String(v).padStart(2, "0");
      const relOf = (i) => {
        let r = i - index;
        if (r > n / 2) r -= n;
        if (r < -n / 2) r += n;
        return r;
      };

      // Реальный путь каждой карточки — прямо из её ссылки.
      slides.forEach((slide) => {
        const card = slide.querySelector(".fin-card");
        const body = card && card.querySelector(".fin-body");
        if (!card || !body || body.querySelector(".fin-path")) return;
        const a = card.matches("a") ? card : card.querySelector('a[href]');
        const u = new URL(a ? a.getAttribute("href") : "/", location.href);
        let label = u.origin === location.origin ? u.pathname + u.hash : u.host + u.pathname;
        label = label.replace(/\/$/, "") || "/";
        const path = document.createElement("span");
        path.className = "fin-path";
        path.textContent = label;
        body.appendChild(path);
        card.querySelectorAll("img").forEach((img) => {
          img.draggable = false;
        });
      });

      if (ticks) {
        slides.forEach((slide, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "fin-tick";
          b.setAttribute("aria-label", slide.getAttribute("aria-label") || "Слайд " + (i + 1));
          b.addEventListener("click", () => {
            index = i;
            render();
          });
          ticks.appendChild(b);
          tickBtns.push(b);
        });
      }

      /* Настоящее 3D-кольцо (docs/03): карточки лежат на окружности радиуса R
         в пространстве, кольцо вращается одним углом theta вокруг оси Y.
         Слайды закреплены на кольце статично; вращается общий .fin-track. */
      const TWO_PI = 2 * Math.PI;
      const rad2deg = (r) => (r * 180) / Math.PI;

      const render = (extra = 0, animate = true) => {
        const rect = viewport.getBoundingClientRect();
        const w = rect.width || 1;
        const narrow = w < 620;
        const R = narrow ? 160 : 340;            // радиус кольца, px
        const step = TWO_PI / n;                 // угол между карточками, рад
        const theta = -index * step + extra / R; // drag двигает кольцо по касательной

        track.style.transform = "rotateY(" + rad2deg(theta) + "deg)";

        slides.forEach((slide, i) => {
          let rel = relOf(i);
          if (rel > n / 2) rel -= n;
          if (rel < -n / 2) rel += n;
          const abs = Math.abs(rel);
          slide.style.transform =
            "translate(-50%,-50%) rotateY(" + rad2deg(i * step) + "deg) translateZ(" + R + "px)";
          const opacity = rel === 0 ? 1 : Math.max(0.82, 1 - abs * 0.09);
          slide.style.opacity = String(opacity);
          const hidden = abs > 2.2;
          slide.inert = hidden;
          slide.classList.toggle("is-active", rel === 0);
          slide.setAttribute("aria-hidden", hidden ? "true" : "false");
        });

        tickBtns.forEach((b, i) => {
          if (i === index) b.setAttribute("aria-current", "true");
          else b.removeAttribute("aria-current");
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

      /* Колесо: только горизонтальный жест (тачпад, Shift+колесо) —
         вертикальный скролл страницы карусель не перехватывает. */
      let wheelAcc = 0;
      let wheelLast = 0;
      let wheelLock = 0;
      viewport.addEventListener("wheel", (e) => {
        if (e.ctrlKey) return;
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        const d = e.deltaX;
        if (!d) return;
        if ((index === 0 && d < 0) || (index === n - 1 && d > 0)) return;
        e.preventDefault();
        const now = performance.now();
        if (now < wheelLock) return;
        if (now - wheelLast > 200) wheelAcc = 0;
        wheelLast = now;
        wheelAcc += d;
        if (Math.abs(wheelAcc) >= 42) {
          go(wheelAcc > 0 ? 1 : -1);
          wheelAcc = 0;
          wheelLock = now + 240;
        }
      }, { passive: false });

      /* После протяжки ссылка не должна срабатывать.
         Из-за pointer capture мышиные события уходят на viewport, поэтому
         обычный клик по ссылке внутри слайда здесь обрабатываем вручную. */
      viewport.addEventListener("click", (e) => {
        if (!suppressClick) {
          const t = document.elementFromPoint(e.clientX, e.clientY);
          const a = t && t.closest ? t.closest("a[href]") : null;
          if (a && (e.button === 0 || e.button === undefined)) {
            const url = new URL(a.getAttribute("href"), location.href);
            if (e.ctrlKey || e.metaKey || e.shiftKey) {
              window.open(url, "_blank", "noopener");
            } else {
              window.location.assign(url);
            }
            e.preventDefault();
            e.stopPropagation();
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }, true);

      viewport.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" && e.isPrimary === false) return;
        dragging = true;
        suppressClick = false;
        dragStart = e.clientX;
        dragDelta = 0;
        viewport.classList.add("is-drag");
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        dragDelta = e.clientX - dragStart;
        if (Math.abs(dragDelta) > 6) suppressClick = true;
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