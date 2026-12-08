/* ai-deryabin.ru — главная: сборка заголовка из частиц, карусель, шапка. */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  /* ── Заголовок из частиц ───────────────────────────── */

  const stage = document.querySelector("[data-stage]");
  const h1 = stage && stage.querySelector(".fin-metal");
  const canvas = stage && stage.querySelector("canvas");

  if (stage && h1 && canvas) {
    const spans = Array.from(h1.querySelectorAll("span"));
    const ctx = canvas.getContext("2d", { alpha: true });
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const LOW_POWER = (navigator.hardwareConcurrency || 8) <= 4;

    let W = 0;
    let H = 0;
    let particles = [];
    let minX = 0;
    let maxX = 0;
    let startAt = 0;
    let raf = 0;
    let finished = false;

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    // Детерминированный хеш: анимация одинаковая при каждой загрузке.
    const hash = (i) => {
      let x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      x -= Math.floor(x);
      return x;
    };
    const hash2 = (i) => {
      let x = Math.sin(i * 269.5 + 183.3) * 24634.6345;
      x -= Math.floor(x);
      return x;
    };

    // Крупный хром-шар: тёмный контур, резкий верхний блик, отражённый свет снизу.
    const makeSphere = (size) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const r = size / 2;

      g.save();
      g.globalAlpha = 0.34;
      g.filter = "blur(2.5px)";
      g.fillStyle = "#262b35";
      g.beginPath();
      g.ellipse(r + size * 0.06, r + size * 0.16, r * 0.8, r * 0.66, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();

      const body = g.createRadialGradient(r * 0.58, r * 0.42, r * 0.04, r, r, r * 0.96);
      body.addColorStop(0, "#ffffff");
      body.addColorStop(0.18, "#f2f4f7");
      body.addColorStop(0.46, "#c2c8d1");
      body.addColorStop(0.72, "#8b929e");
      body.addColorStop(0.9, "#5d6470");
      body.addColorStop(1, "#3f4653");
      g.fillStyle = body;
      g.beginPath();
      g.arc(r, r, r * 0.9, 0, Math.PI * 2);
      g.fill();

      // Отражённый свет из нижней полусферы.
      const bounce = g.createRadialGradient(r * 0.72, r * 1.18, r * 0.05, r * 0.78, r * 1.12, r * 0.72);
      bounce.addColorStop(0, "rgba(255,255,255,.5)");
      bounce.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = bounce;
      g.beginPath();
      g.arc(r, r, r * 0.9, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = "rgba(255,255,255,.5)";
      g.lineWidth = Math.max(1, size * 0.018);
      g.beginPath();
      g.arc(r, r, r * 0.82, Math.PI * 1.02, Math.PI * 1.6);
      g.stroke();
      return c;
    };

    const sphere = makeSphere(64);
    const glow = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,.9)");
      grad.addColorStop(0.32, "rgba(255,255,255,.42)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return c;
    })();

    const measureLine = (span) => {
      const cs = getComputedStyle(span);
      const fontSize = parseFloat(cs.fontSize);
      const rect = span.getBoundingClientRect();
      return { span, cs, fontSize, rect };
    };

    const buildTargets = () => {
      const stageRect = stage.getBoundingClientRect();
      W = Math.round(stageRect.width);
      H = Math.round(stageRect.height);
      if (!W || !H) return;

      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);

      const off = document.createElement("canvas");
      off.width = canvas.width;
      off.height = canvas.height;
      const g = off.getContext("2d", { willReadFrequently: true });
      g.scale(DPR, DPR);
      g.fillStyle = "#000";
      g.textAlign = "center";
      g.textBaseline = "middle";

      const lines = spans.map((span) => {
        const { cs, fontSize, rect } = measureLine(span);
        const cx = rect.left - stageRect.left + rect.width / 2;
        const cy = rect.top - stageRect.top + rect.height / 2;
        g.save();
        g.font = `${cs.fontWeight} ${fontSize}px ${cs.fontFamily}`;
        if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing;
        const mw = g.measureText(span.textContent).width || 1;
        const sx = rect.width / mw;
        g.translate(cx, cy);
        g.scale(sx, 1);
        g.fillText(span.textContent, 0, 0);
        g.restore();
        return {
          cx,
          cy,
          fontSize,
          left: rect.left - stageRect.left,
          right: rect.right - stageRect.left,
          top: rect.top - stageRect.top,
          bottom: rect.bottom - stageRect.top,
        };
      });

      const img = g.getImageData(0, 0, off.width, off.height).data;
      const alphaAt = (x, y) => {
        const px = x * DPR;
        const py = y * DPR;
        if (px < 0 || py < 0 || px >= off.width || py >= off.height) return 0;
        return img[((py | 0) * off.width + (px | 0)) * 4 + 3];
      };

      const list = [];
      let minXl = Infinity;
      let maxXl = -Infinity;
      let id = 0;

      lines.forEach((line, li) => {
        // Крупные шары: примерно один шар на 9–14 px по сетке.
        let step = line.fontSize * (li === 0 ? 0.105 : 0.095);
        if (LOW_POWER) step *= 1.16;
        if (W < 700) step *= 0.92;

        let pass = 0;
        let targets = [];
        while (pass < 3) {
          targets = [];
          let row = 0;
          for (let y = line.top + step * 0.5; y < line.bottom + step; y += step * 0.866) {
            const shift = row % 2 ? step / 2 : 0;
            for (let x = line.left - step + shift; x < line.right + step; x += step) {
              if (alphaAt(x, y) > 140) targets.push({ x, y, line: li });
            }
            row++;
          }
          if (targets.length < 1400) break;
          step *= 1.16;
          pass++;
        }

        const lw = Math.max(1, line.right - line.left);
        targets.forEach((t) => {
          const i = id++;
          const h = hash(i);
          const h2 = hash2(i);
          const side = h2 < 0.5 ? -1 : 1;
          const angle = 0.9 * (h2 * 2 - 1);
          const dist = (0.7 + 0.55 * h) * Math.max(W, 760) * 0.72;
          const sx = t.x + side * dist * Math.cos(angle);
          const sy = t.y + dist * Math.sin(angle) * 0.9;
          const ex = t.x;
          const ey = t.y;
          const mx = (sx + ex) / 2;
          const my = (sy + ey) / 2;
          const dx = ex - sx;
          const dy = ey - sy;
          const len = Math.hypot(dx, dy) || 1;
          const bend = (h - 0.5) * 0.55 * len;
          const cx = mx + (-dy / len) * bend;
          const cy = my + (dx / len) * bend;
          const px = clamp01((t.x - line.left) / lw);

          list.push({
            x: t.x,
            y: t.y,
            sx,
            sy,
            cx,
            cy,
            line: t.line,
            size: 0.8 + 0.45 * h,
            depth: h2,
            px,
            delay: 0.06 + 0.55 * h + 0.3 * px,
            dur: 0.9 + 0.4 * (1 - h),
            dirX: dx / len,
            dirY: dy / len,
          });
          if (t.x < minXl) minXl = t.x;
          if (t.x > maxXl) maxXl = t.x;
        });
      });

      particles = list;
      minX = minXl;
      maxX = maxXl;
      particles.step = Math.max(4, (H > 0 ? H : 200) * 0.042);
    };

    const shade = (t, p) => {
      const local = (t - p.delay) / p.dur;
      const e = easeOutCubic(clamp01(local));
      const done = local >= 1;
      let x;
      let y;
      let scale;
      if (done) {
        const tau = t - (p.delay + p.dur);
        const wob = 2.4 * Math.exp(-16 * tau) * Math.sin(34 * tau);
        x = p.x + p.dirX * wob;
        y = p.y + p.dirY * wob;
        scale = 1;
      } else {
        const u = 1 - e;
        x = u * u * p.sx + 2 * u * e * p.cx + e * e * p.x;
        y = u * u * p.sy + 2 * u * e * p.cy + e * e * p.y;
        scale = 1 + 1.15 * (1 - e);
      }
      return { x, y, scale, e, done, local };
    };

    const drawFrame = (t, final) => {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const base = Math.max(2.7, particles.step * 0.31);
      const shineC = final
        ? null
        : minX + (maxX - minX) * easeInOutCubic(clamp01((t - 1.62) / 0.72));

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!final && t < p.delay - 0.06) continue;
        if (final) continue;

        const s = shade(t, p);
        if (s.x < -140 || s.x > W + 140 || s.y < -140 || s.y > H + 140) continue;

        // Растворение после прохода блика.
        const fadeStart = Math.max(p.delay + p.dur + 0.08, 1.82 + 0.55 * p.px);
        const dissolve = clamp01((t - fadeStart) / 0.38);
        if (dissolve >= 1) continue;

        const alpha = 1 - easeInOutCubic(dissolve);
        const r = base * p.size * s.scale * (1 - 0.55 * dissolve);
        if (r < 0.2) continue;

        ctx.globalAlpha = alpha * 0.92;
        ctx.drawImage(sphere, s.x - r, s.y - r, r * 2, r * 2);

        if (shineC !== null) {
          const u = s.x + 0.35 * s.y;
          const d = (u - shineC) / 120;
          const a = Math.exp(-0.5 * d * d);
          if (a > 0.03) {
            ctx.globalAlpha = alpha * a * 0.8;
            const gr = r * 2.3;
            ctx.drawImage(glow, s.x - gr, s.y - gr, gr * 2, gr * 2);
          }
        }
        ctx.globalAlpha = 1;
      }

      spans.forEach((span) => {
        span.style.opacity = "1";
      });
    };

    const END = 2.72;

    let safety = 0;

    const finish = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      drawFrame(END, true);
      finished = true;
      clearTimeout(safety);
    };

    const loop = (now) => {
      const t = (now - startAt) / 1000;
      if (t >= END) {
        finish();
        return;
      }
      drawFrame(t, false);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      buildTargets();
      if (!particles.length) {
        h1.style.opacity = "1";
        spans.forEach((span) => (span.style.opacity = "1"));
        return;
      }
      if (reduceMotion) {
        finish();
        return;
      }
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      finished = false;
      startAt = performance.now();
      raf = requestAnimationFrame(loop);
      // Если кадры замерли (фоновая вкладка, экономия энергии) — показать финал.
      safety = setTimeout(() => {
        if (!finished) finish();
      }, (END + 1.2) * 1000);
    };

    let booted = false;
    const boot = () => {
      if (booted) return;
      booted = true;
      h1.style.opacity = "1";
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      start();
    };

    setTimeout(boot, 1200);

    if (document.fonts && document.fonts.load) {
      Promise.all([
        document.fonts.load('700 100px "Onest"', "Автоматизация процессов"),
        document.fonts.ready,
      ])
        .catch(() => {})
        .then(() => requestAnimationFrame(boot));
    } else {
      requestAnimationFrame(boot);
    }

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        start();
      }, 220);
    };
    if ("ResizeObserver" in window) {
      let first = true;
      const ro = new ResizeObserver(() => {
        if (first) {
          first = false;
          return;
        }
        onResize();
      });
      ro.observe(stage);
    } else {
      window.addEventListener("resize", onResize, { passive: true });
    }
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
    let suppressClick = false;

    if (n) {
      const pad = (v) => String(v).padStart(2, "0");
      const relOf = (i) => {
        let r = i - index;
        if (r > n / 2) r -= n;
        if (r < -n / 2) r += n;
        return r;
      };

      const render = (extra = 0, animate = true) => {
        const w = slides[0].offsetWidth || 260;
        const narrow = viewport.clientWidth < 700;
        const step = w * (narrow ? 0.82 : 0.94);
        const rotBase = narrow ? 10 : 15;

        slides.forEach((slide, i) => {
          const r = relOf(i);
          const abs = Math.abs(r);
          const x = r * step + extra;
          const rot = Math.max(-32, Math.min(32, r * -rotBase));
          const z = -abs * (narrow ? 80 : 110);
          const scale = 1 - abs * 0.075;
          const opacity = abs === 0 ? 1 : abs === 1 ? 0.9 : abs === 2 ? 0.4 : 0;

          slide.style.transform =
            `translate(-50%,-50%) translateX(${x.toFixed(2)}px) translateZ(${z.toFixed(1)}px) rotateY(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
          slide.style.opacity = String(opacity);
          slide.style.zIndex = String(120 - Math.round(abs * 10));
          slide.classList.toggle("is-active", r === 0);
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
        if (e.button !== 0) return;
        dragging = true;
        suppressClick = false;
        dragStart = e.clientX;
        dragDelta = 0;
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        dragDelta = e.clientX - dragStart;
        if (Math.abs(dragDelta) > 6) suppressClick = true;
        render(dragDelta, false);
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId);
        if (Math.abs(dragDelta) > 44) {
          index = (index + (dragDelta < 0 ? 1 : -1) + n) % n;
        }
        dragDelta = 0;
        render();
        setTimeout(() => {
          suppressClick = false;
        }, 0);
      };
      viewport.addEventListener("pointerup", endDrag);
      viewport.addEventListener("pointercancel", endDrag);

      viewport.addEventListener(
        "click",
        (e) => {
          if (suppressClick) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick = false;
            return;
          }
          const slide = e.target.closest(".fin-slide");
          if (!slide) return;
          const i = slides.indexOf(slide);
          if (i !== index) {
            e.preventDefault();
            index = i;
            render();
          }
        },
        true,
      );

      render();
      window.addEventListener("resize", () => render(), { passive: true });
    }
  }
})();
