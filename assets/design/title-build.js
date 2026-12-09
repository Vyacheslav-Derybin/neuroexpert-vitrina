/* ai-deryabin.ru, hero: заголовок собирается из хромовых кусочков,
   затем документ переходит от буквы к букве. Canvas 2D, детерминированный
   хеш, пауза вне экрана, reduced-motion = сразу готовый заголовок. */
(() => {
  "use strict";

  const h1 = document.querySelector(".fin-title");
  const host = h1 && h1.parentElement;
  if (!h1 || !host) return;

  const show = () => h1.classList.add("is-ready");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    show();
    return;
  }

  // Мелкий кегль: шарики сливаются в пыль, оставляем живой текст.
  if (window.innerWidth < 600) {
    show();
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.className = "fin-build";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    canvas.remove();
    show();
    return;
  }

  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  const PAD_TOP = 56;
  const HOP = 0.22;
  const RELAY = 3.2;

  let W = 0;
  let H = 0;
  let parts = [];
  let letters = [];
  let sparks = [];
  let total = 0;
  let startAt = 0;
  let raf = 0;
  let lastHop = -1;
  let ready = false;
  let finished = false;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const hash = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const hash2 = (i) => {
    const x = Math.sin(i * 269.5 + 183.3) * 24634.6345;
    return x - Math.floor(x);
  };

  // Хромовый кусочек: сфера с бликом и тёмной кромкой.
  const sprite = (() => {
    const s = document.createElement("canvas");
    s.width = s.height = 48;
    const g = s.getContext("2d");
    const r = 24;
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
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(r, r, r * 0.78, Math.PI, Math.PI * 1.6);
    g.stroke();
    return s;
  })();

  const build = () => {
    const h1r = h1.getBoundingClientRect();
    const hr = host.getBoundingClientRect();
    if (!h1r.width || !h1r.height) return false;

    const left = h1r.left - hr.left;
    const top = h1r.top - hr.top - PAD_TOP;
    W = Math.round(h1r.width);
    H = Math.round(h1r.height + PAD_TOP + 10);
    canvas.style.left = left + "px";
    canvas.style.top = top + "px";
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const off = document.createElement("canvas");
    off.width = canvas.width;
    off.height = canvas.height;
    const g = off.getContext("2d", { willReadFrequently: true });
    g.scale(DPR, DPR);
    g.fillStyle = "#000";
    g.textAlign = "center";
    g.textBaseline = "middle";

    const lines = Array.from(h1.querySelectorAll("span")).filter((s) => s.textContent.trim());
    const boxes = [];
    const originX = left;
    const originY = top;

    lines.forEach((span, li) => {
      const cs = getComputedStyle(span);
      const rect = span.getBoundingClientRect();
      const cx = rect.left - hr.left - originX + rect.width / 2;
      const cy = rect.top - hr.top - originY + rect.height / 2;
      g.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize)}px ${cs.fontFamily}`;
      if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing;
      const text = span.textContent;
      const mw = g.measureText(text).width || 1;
      const sx = rect.width / mw;
      g.save();
      g.translate(cx, cy);
      g.scale(sx, 1);
      g.fillText(text, 0, 0);
      g.restore();

      // границы каждой буквы: ширина префикса текста
      const x0 = cx - rect.width / 2;
      for (let i = 0; i < text.length; i++) {
        const a = g.measureText(text.slice(0, i)).width * sx;
        const b = g.measureText(text.slice(0, i + 1)).width * sx;
        if (text[i].trim()) boxes.push({ l: x0 + a, r: x0 + b, cy: cy - rect.height * 0.1, line: li, idx: boxes.length });
      }
    });

    const img = g.getImageData(0, 0, off.width, off.height).data;
    const alphaAt = (x, y) => {
      const px = x * DPR;
      const py = y * DPR;
      if (px < 0 || py < 0 || px >= off.width || py >= off.height) return 0;
      return img[((py | 0) * off.width + (px | 0)) * 4 + 3];
    };

    // маска букв и карта расстояний до края: шарик всегда вписан в глиф
    const mw = Math.max(1, Math.round(W));
    const mh = Math.max(1, Math.round(H));
    const dt = new Float32Array(mw * mh);
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        dt[y * mw + x] = alphaAt(x, y) > 140 ? 1e6 : 0;
      }
    }
    const D1 = 1;
    const D2 = 1.4142;
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const i = y * mw + x;
        if (dt[i] === 0) continue;
        let v = dt[i];
        if (x > 0) v = Math.min(v, dt[i - 1] + D1);
        if (y > 0) v = Math.min(v, dt[i - mw] + D1);
        if (x > 0 && y > 0) v = Math.min(v, dt[i - mw - 1] + D2);
        if (x < mw - 1 && y > 0) v = Math.min(v, dt[i - mw + 1] + D2);
        dt[i] = v;
      }
    }
    for (let y = mh - 1; y >= 0; y--) {
      for (let x = mw - 1; x >= 0; x--) {
        const i = y * mw + x;
        if (dt[i] === 0) continue;
        let v = dt[i];
        if (x < mw - 1) v = Math.min(v, dt[i + 1] + D1);
        if (y < mh - 1) v = Math.min(v, dt[i + mw] + D1);
        if (x < mw - 1 && y < mh - 1) v = Math.min(v, dt[i + mw + 1] + D2);
        if (x > 0 && y < mh - 1) v = Math.min(v, dt[i + mw - 1] + D2);
        dt[i] = v;
      }
    }

    // один шаг сетки на весь заголовок: плотность ровная
    const fontSize = parseFloat(getComputedStyle(h1).fontSize) || 100;
    const step = Math.max(4.4, Math.min(6.2, fontSize * 0.048));
    const list = [];
    const used = new Set();
    let id = 0;
    boxes.forEach((box, bi) => {
      let row = 0;
      for (let y = step * 0.5; y < H; y += step * 0.866, row++) {
        const shift = row % 2 ? step / 2 : 0;
        for (let x = Math.ceil((box.l - shift) / step) * step + shift; x <= box.r; x += step) {
          if (x < box.l) continue;
          const xi = Math.round(x);
          const yi = Math.round(y);
          if (xi < 0 || yi < 0 || xi >= mw || yi >= mh) continue;
          if (alphaAt(x, y) <= 140) continue;
          const key = yi * mw + xi;
          if (used.has(key)) continue;
          used.add(key);

          const i = id++;
          const h = hash(i);
          const h2 = hash2(i);
          const dd = dt[key];
          const ang = Math.atan2(y - H / 2, x - W / 2) + (h2 - 0.5) * 0.9;
          const travel = 380 + h * 420;
          list.push({
            x, y,
            sx: x + Math.cos(ang) * travel,
            sy: y + Math.sin(ang) * travel * 0.8,
            r: Math.max(0.95, Math.min(2.75, dd * 0.7, step * 0.48)) * (0.9 + 0.2 * h),
            delay: 0.04 + 0.32 * h + 0.5 * (bi / Math.max(1, boxes.length)),
            dur: 0.72 + 0.3 * (1 - h),
            letter: bi
          });
        }
      }
    });

    if (!list.length) return false;
    parts = list;
    letters = boxes;
    total = boxes.length;
    sparks = [];
    return true;
  };

  // Документ: лист с загнутым углом и парой строк.
  const docSprite = (() => {
    const s = document.createElement("canvas");
    s.width = 34;
    s.height = 42;
    const g = s.getContext("2d");
    g.translate(17, 21);
    g.fillStyle = "rgba(255,255,255,.96)";
    g.strokeStyle = "rgba(58,87,205,.8)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-7, -9);
    g.lineTo(3, -9);
    g.lineTo(8, -4);
    g.lineTo(8, 9);
    g.lineTo(-7, 9);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(3, -9);
    g.lineTo(3, -4);
    g.lineTo(8, -4);
    g.stroke();
    g.strokeStyle = "rgba(58,87,205,.45)";
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-4, 0 + i * 3.4);
      g.lineTo(5 - i * 1.6, 0 + i * 3.4);
      g.stroke();
    }
    return s;
  })();

  const drawFrame = (t) => {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // кусочки
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (t < p.delay) continue;
      const local = clamp01((t - p.delay) / p.dur);
      const e = easeOut(local);
      const x = p.sx + (p.x - p.sx) * e;
      const y = p.sy + (p.y - p.sy) * e;
      const scale = 0.5 + 0.5 * e;
      const r = p.r * scale;
      if (r < 0.15) continue;
      ctx.globalAlpha = 0.3 + 0.7 * e;
      ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;

    // документ идёт по буквам
    const rt = t - RELAY;
    if (rt >= 0 && letters.length > 1) {
      const k = Math.min(letters.length - 2, Math.floor(rt / HOP));
      const f = clamp01((rt - k * HOP) / HOP);
      const from = letters[k];
      const to = letters[k + 1];
      const e = easeInOut(clamp01((f - 0.18) / 0.64));
      const x = (from.l + from.r) / 2 + ((to.l + to.r) / 2 - (from.l + from.r) / 2) * e;
      const y = from.cy + (to.cy - from.cy) * e - 20 - Math.sin(f * Math.PI) * 10;

      if (k !== lastHop) {
        lastHop = k;
        for (let s = 0; s < 2; s++) {
          sparks.push({ x, y, vx: (hash(s + k * 7) - 0.5) * 44, vy: -26 - hash(s + k * 3) * 40, life: 0.7, t: 0 });
        }
      }

      // документ долетел до последней буквы и уходит
      if (rt < (letters.length - 1) * HOP) {
        // мягкое свечение под документом
        ctx.save();
        ctx.globalAlpha = 0.18;
        const gl = ctx.createRadialGradient(x, y, 0, x, y, 20);
        gl.addColorStop(0, "rgba(58,87,205,.7)");
        gl.addColorStop(1, "rgba(58,87,205,0)");
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(rt * 6) * 0.06);
        ctx.drawImage(docSprite, -17, -21);
        ctx.restore();
      }

      // буква вспыхивает, когда документ её достиг
      letters.forEach((L, i) => {
        const age = rt - i * HOP;
        if (age < 0 || age > 0.5) return;
        const a = (1 - age / 0.5) * 0.24;
        const cx = (L.l + L.r) / 2;
        const cy = L.cy;
        const rx = Math.max(8, (L.r - L.l) * 0.75);
        const ry = 20;
        const fl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1);
        fl.addColorStop(0, "rgba(58,87,205," + a + ")");
        fl.addColorStop(1, "rgba(58,87,205,0)");
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(rx, ry);
        ctx.fillStyle = fl;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // искры
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.t += 1 / 60;
      if (s.t > s.life) {
        sparks.splice(i, 1);
        continue;
      }
      const k = s.t / s.life;
      const x = s.x + s.vx * s.t;
      const y = s.y + s.vy * s.t + 90 * s.t * s.t;
      ctx.globalAlpha = (1 - k) * 0.45;
      ctx.fillStyle = "#5d6673";
      ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;

  };

  // Шарики остаются заголовком: после сборки и передачи документа
  // canvas держит финальный кадр, живой текст под ним скрыт.
  const END = () => RELAY + letters.length * HOP + 0.55;

  const loop = (now) => {
    const t = (now - startAt) / 1000;
    drawFrame(t);
    if (t >= END()) {
      finished = true;
      return;
    }
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (!build()) {
      canvas.remove();
      show();
      return;
    }
    h1.classList.remove("is-ready");
    lastHop = -1;
    finished = false;
    startAt = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  };

  const boot = () => {
    if (!ready) {
      ready = true;
      start();
    }
  };

  // Шрифт должен быть загружен до выборки букв.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot).catch(boot);
    setTimeout(boot, 1500);
  } else {
    setTimeout(boot, 250);
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      cancelAnimationFrame(raf);
      ready = false;
      boot();
    }, 260);
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (finished) return;
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      startAt = performance.now() - 1;
      raf = requestAnimationFrame(loop);
    }
  });
})();
