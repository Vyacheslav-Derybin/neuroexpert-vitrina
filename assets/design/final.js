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

  /* ── Заголовок: сборка из кусочков металла ─────────── */

  const stage = document.querySelector("[data-stage]");
  const h1 = stage && stage.querySelector(".fin-metal");
  const canvas = stage && stage.querySelector("canvas");

  if (stage && h1 && canvas) {
    const ctx = canvas.getContext("2d", { alpha: true });
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const LOW_POWER = (navigator.hardwareConcurrency || 8) <= 4;
    const MAX_PARTS = LOW_POWER ? 2200 : 3800;

    let W = 0;
    let H = 0;
    let particles = [];
    let minX = 0;
    let maxX = 0;
    let startAt = 0;
    let raf = 0;
    let safety = 0;
    let finished = false;
    let ready = false;

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    // Детерминированный хеш: сборка одинаковая при каждой загрузке.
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

    // Кусочек металла: сфера с резким бликом и тёмной кромкой.
    const makeSphere = (size) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const r = size / 2;

      g.save();
      g.globalAlpha = 0.3;
      g.filter = "blur(2px)";
      g.fillStyle = "#262b35";
      g.beginPath();
      g.ellipse(r + size * 0.05, r + size * 0.15, r * 0.78, r * 0.62, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();

      const body = g.createRadialGradient(r * 0.58, r * 0.42, r * 0.05, r, r, r * 0.94);
      body.addColorStop(0, "#ffffff");
      body.addColorStop(0.22, "#eef1f5");
      body.addColorStop(0.52, "#b9c0ca");
      body.addColorStop(0.78, "#7e8692");
      body.addColorStop(1, "#4e5561");
      g.fillStyle = body;
      g.beginPath();
      g.arc(r, r, r * 0.9, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = "rgba(255,255,255,.5)";
      g.lineWidth = Math.max(1, size * 0.03);
      g.beginPath();
      g.arc(r, r, r * 0.8, Math.PI * 1.0, Math.PI * 1.6);
      g.stroke();
      return c;
    };

    // Грань: маленький обломок с фасетками, ловит свет при вращении.
    const makeFacet = (size) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const r = size / 2;
      const d = r * 0.8;
      const pts = [
        [r, r - d],
        [r + d, r],
        [r, r + d],
        [r - d, r],
      ];
      const faces = [
        ["#f7f8fa", "#c6cbd3"],
        ["#c6cbd3", "#858c98"],
        ["#858c98", "#dfe2e7"],
        ["#dfe2e7", "#f7f8fa"],
      ];
      for (let i = 0; i < 4; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % 4];
        const lin = g.createLinearGradient(a[0], a[1], b[0], b[1]);
        lin.addColorStop(0, faces[i][0]);
        lin.addColorStop(1, faces[i][1]);
        g.fillStyle = lin;
        g.beginPath();
        g.moveTo(r, r);
        g.lineTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.closePath();
        g.fill();
      }
      g.strokeStyle = "rgba(62,70,82,.4)";
      g.lineWidth = Math.max(1, size * 0.025);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < 4; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
      g.stroke();
      return c;
    };

    const sphere = makeSphere(48);
    const facet = makeFacet(40);
    const glow = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,.9)");
      grad.addColorStop(0.35, "rgba(255,255,255,.4)");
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

      const spans = Array.from(h1.querySelectorAll("span"));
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
        // Кусочки металла: одна деталь на клетку сетки, крупная и читаемая.
        let step = Math.min(9, Math.max(4.6, line.fontSize * (li === 0 ? 0.09 : 0.085)));
        if (LOW_POWER) step *= 1.16;

        let pass = 0;
        let targets = [];
        while (pass < 5) {
          targets = [];
          let row = 0;
          for (let y = line.top + step * 0.5; y < line.bottom + step; y += step * 0.866) {
            const shift = row % 2 ? step / 2 : 0;
            for (let x = line.left - step + shift; x < line.right + step; x += step) {
              if (alphaAt(x, y) > 140) targets.push({ x, y, line: li });
            }
            row++;
          }
          if (targets.length < MAX_PARTS) break;
          step *= 1.12;
          pass++;
        }
        list.step = Math.max(list.step || 0, step);

        const lw = Math.max(1, line.right - line.left);
        targets.forEach((t) => {
          const i = id++;
          const h = hash(i);
          const h2 = hash2(i);
          const px = clamp01((t.x - line.left) / lw);
          const ang = Math.atan2(t.y - H / 2, t.x - W / 2) + (h2 - 0.5) * 0.9;
          const dist = 420 + h * 480;
          const sx = t.x + Math.cos(ang) * dist;
          const sy = t.y + Math.sin(ang) * dist * 0.8;
          const dx = t.x - sx;
          const dy = t.y - sy;
          const len = Math.hypot(dx, dy) || 1;

          list.push({
            x: t.x,
            y: t.y,
            sx,
            sy,
            px,
            kind: h < 0.68 ? 0 : 1,
            size: 0.66 + 0.62 * h,
            delay: 0.05 + 0.5 * h + 0.32 * px,
            dur: 0.82 + 0.32 * (1 - h),
            rot: (h2 - 0.5) * 3.4,
            spin: (h - 0.5) * 5.5,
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
      particles.step = list.step || 6;
    };

    const showTitle = () => {
      if (ready) return;
      ready = true;
      h1.classList.add("is-ready");
    };

    const drawFrame = (t) => {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const base = Math.max(2.4, particles.step * 0.52);
      const shineC = minX + (maxX - minX) * easeInOutCubic(clamp01((t - 1.55) / 0.75));

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (t < p.delay - 0.06) continue;

        const local = (t - p.delay) / p.dur;
        const e = easeOutCubic(clamp01(local));
        const u = 1 - e;
        const x = u * u * p.sx + 2 * u * e * ((p.sx + p.x) / 2) + e * e * p.x;
        const y = u * u * p.sy + 2 * u * e * ((p.sy + p.y) / 2) + e * e * p.y;

        if (e < 0.02 && (x < -140 || x > W + 140 || y < -140 || y > H + 140)) continue;

        const settled = local >= 1;
        const tau = settled ? t - (p.delay + p.dur) : 0;
        const wob = settled ? 1.6 * Math.exp(-14 * tau) * Math.sin(30 * tau) : 0;
        const px2 = x + p.dirX * wob;
        const py2 = y + p.dirY * wob;
        const scale = 0.55 + 0.45 * e + (settled ? 0 : 0.5 * u);
        const r = base * p.size * scale;
        if (r < 0.15) continue;

        let alpha = settled ? 0.9 + 0.1 * Math.sin(t * 3.2 + i) : 0.35 + 0.65 * e;

        if (p.kind === 0) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(sphere, px2 - r, py2 - r, r * 2, r * 2);
        } else {
          const rot = p.rot + p.spin * (t - p.delay);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px2, py2);
          ctx.rotate(rot);
          ctx.drawImage(facet, -r, -r, r * 2, r * 2);
          ctx.restore();
        }

        if (settled) {
          const d = (px2 + 0.35 * py2 - shineC) / 110;
          const a = Math.exp(-0.5 * d * d);
          if (a > 0.04) {
            ctx.globalAlpha = a * 0.75;
            const gr = r * 2.6;
            ctx.drawImage(glow, px2 - gr, py2 - gr, gr * 2, gr * 2);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Кусочки собрались: под ними проявляется металлическая надпись.
      if (t >= 2.25) showTitle();
      const fade = clamp01((t - 2.3) / 0.45);
      canvas.style.opacity = String(1 - fade);
    };

    const END = 2.86;

    const takeFinal = () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      raf = 0;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      canvas.style.opacity = "0";
      showTitle();
      finished = true;
    };

    const loop = (now) => {
      const t = (now - startAt) / 1000;
      if (t >= END) {
        takeFinal();
        return;
      }
      drawFrame(t);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      buildTargets();
      if (!particles.length) {
        takeFinal();
        return;
      }
      if (reduceMotion || ready) {
        takeFinal();
        return;
      }
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      finished = false;
      canvas.style.opacity = "1";
      startAt = performance.now();
      raf = requestAnimationFrame(loop);
      // Если кадры замерли (фоновая вкладка, экономия энергии) — показать финал.
      safety = setTimeout(() => {
        if (!finished) takeFinal();
      }, (END + 1.2) * 1000);
    };

    let booted = false;
    const boot = () => {
      if (booted) return;
      booted = true;
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      start();
    };

    // Страховка: шрифт может не загрузиться, но надпись обязана появиться.
    setTimeout(boot, 250);
    setTimeout(() => {
      if (!finished) takeFinal();
    }, 4200);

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
        if (ready) {
          buildTargets();
          ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
          ctx.clearRect(0, 0, W, H);
          canvas.style.opacity = "0";
        } else {
          start();
        }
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
