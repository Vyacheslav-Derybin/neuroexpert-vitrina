/* ai-deryabin.ru, hero: сложная многослойная ИИ-анимация заголовка.
   Фаза 1: спиральный 3D-прилёт хромовых микро-сфер и цианово-синих нейронов,
   построение динамической нейронной сети с бегущими импульсами данных.
   Фаза 2: голографический ИИ-сканер, орбитальный прицел вокруг «ИИ» и разряд по буквам.
   Фаза 3: бесшовная кристаллизация в 3D-металл (.fin-title.is-ready) + непрерывный
   живой ИИ-реактор поверх заголовка (нейро-связи, периодическое сканирование, реакция на курсор).
   Пауза вне экрана и при скрытой вкладке; reduced-motion = статичный заголовок. */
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
  const PAD_TOP = 64;
  const PAD_BOTTOM = 24;
  const PAD_X = 40;
  const HOP = 0.062;
  const RELAY = 1.28;
  const FADE_DUR = 0.55;
  const LIVE_FRAME_MS = 1000 / 30;

  let W = 0;
  let H = 0;
  let parts = [];
  let links = [];
  let orbiters = [];
  let letters = [];
  let sparks = [];
  let aiCenter = { x: 0, y: 0, r: 44 };
  let startAt = 0;
  let raf = 0;
  let lastLiveFrame = 0;
  let lastHop = -1;
  let ready = false;
  let revealedText = false;
  let isVisible = true;
  let mouse = { x: -9999, y: -9999, active: false };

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

  // Хромовая микро-сфера с холодным циановым рефлексом
  const sprite = (() => {
    const s = document.createElement("canvas");
    s.width = s.height = 48;
    const g = s.getContext("2d");
    const r = 24;
    const body = g.createRadialGradient(r * 0.56, r * 0.38, r * 0.04, r, r, r * 0.94);
    body.addColorStop(0, "#eef4fa");
    body.addColorStop(0.2, "#9cb0c9");
    body.addColorStop(0.52, "#515d6e");
    body.addColorStop(0.8, "#29313d");
    body.addColorStop(1, "#12161c");
    g.fillStyle = body;
    g.beginPath();
    g.arc(r, r, r * 0.9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(140,225,250,.65)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(r, r, r * 0.78, Math.PI * 0.95, Math.PI * 1.65);
    g.stroke();
    return s;
  })();

  // Цианово-синий нейронный узел (ИИ-акцент)
  const cyanSprite = (() => {
    const s = document.createElement("canvas");
    s.width = s.height = 48;
    const g = s.getContext("2d");
    const r = 24;
    const body = g.createRadialGradient(r * 0.52, r * 0.38, r * 0.04, r, r, r * 0.92);
    body.addColorStop(0, "#ffffff");
    body.addColorStop(0.24, "#8ce1fa");
    body.addColorStop(0.55, "#3a57cd");
    body.addColorStop(0.86, "#1c2b6b");
    body.addColorStop(1, "rgba(28,43,107,0)");
    g.fillStyle = body;
    g.beginPath();
    g.arc(r, r, r * 0.92, 0, Math.PI * 2);
    g.fill();
    return s;
  })();

  const build = () => {
    const h1r = h1.getBoundingClientRect();
    const hr = host.getBoundingClientRect();
    if (!h1r.width || !h1r.height) return false;

    const left = h1r.left - hr.left - PAD_X;
    const top = h1r.top - hr.top - PAD_TOP;
    W = Math.round(h1r.width + PAD_X * 2);
    H = Math.round(h1r.height + PAD_TOP + PAD_BOTTOM);
    canvas.style.left = left + "px";
    canvas.style.top = top + "px";
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    canvas.style.opacity = "1";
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

      const x0 = cx - rect.width / 2;
      for (let i = 0; i < text.length; i++) {
        const a = g.measureText(text.slice(0, i)).width * sx;
        const b = g.measureText(text.slice(0, i + 1)).width * sx;
        if (text[i].trim()) {
          boxes.push({
            l: x0 + a,
            r: x0 + b,
            cy: cy - rect.height * 0.08,
            h: rect.height,
            line: li,
            idx: boxes.length
          });
        }
      }
    });

    if (boxes.length >= 2) {
      aiCenter = {
        x: (boxes[0].l + boxes[1].r) * 0.5,
        y: boxes[0].cy + boxes[0].h * 0.06,
        r: Math.max(36, (boxes[1].r - boxes[0].l) * 0.68)
      };
    }

    const img = g.getImageData(0, 0, off.width, off.height).data;
    const alphaAt = (x, y) => {
      const px = x * DPR;
      const py = y * DPR;
      if (px < 0 || py < 0 || px >= off.width || py >= off.height) return 0;
      return img[((py | 0) * off.width + (px | 0)) * 4 + 3];
    };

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

    const fontSize = parseFloat(getComputedStyle(h1).fontSize) || 92;
    const narrow = window.innerWidth < 600;
    const step = narrow
      ? Math.max(5.5, Math.min(7.5, fontSize * 0.085))
      : Math.max(4.4, Math.min(6.0, fontSize * 0.048));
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
          const ang = Math.atan2(y - H / 2, x - W / 2) + (h2 - 0.5) * 1.1;
          const travel = 240 + h * 340;
          list.push({
            x,
            y,
            sx: x + Math.cos(ang) * travel,
            sy: y + Math.sin(ang) * travel * 0.72,
            swirl: (h2 - 0.5) * 2.4,
            r: Math.max(1.05, Math.min(2.85, dd * 0.72, step * 0.5)) * (0.9 + 0.2 * h),
            delay: 0.02 + 0.22 * h + 0.34 * (bi / Math.max(1, boxes.length)),
            dur: 0.58 + 0.24 * (1 - h),
            letter: bi,
            ai: bi < 2 ? h < 0.55 : h < 0.14
          });
        }
      }
    });

    if (!list.length) return false;
    parts = list;
    letters = boxes;
    sparks = [];

    // Синаптические связи между нейро-узлами
    const aiNodes = list.filter((p) => p.ai);
    const syn = [];
    for (let i = 0; i < aiNodes.length && syn.length < 72; i += 2) {
      const a = aiNodes[i];
      for (let j = i + 1; j < aiNodes.length; j++) {
        const b = aiNodes[j];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist >= 16 && dist <= 62) {
          syn.push({ a, b, phase: hash(i * 13 + j), speed: 0.7 + hash2(i + j) * 0.9 });
          break;
        }
      }
    }
    links = syn;

    // Постоянные живые нейро-спутники для фазы непрерывного ИИ-реактора
    const orb = [];
    const stride = Math.max(1, Math.floor(aiNodes.length / 32));
    for (let i = 0; i < aiNodes.length && orb.length < 32; i += stride) {
      const p = aiNodes[i];
      orb.push({
        bx: p.x,
        by: p.y,
        amp: 4 + hash(i * 17) * 8,
        sp: 0.8 + hash2(i * 23) * 1.1,
        ph: hash(i * 31) * Math.PI * 2,
        r: 1.6 + hash2(i * 7) * 1.5,
        isAI: p.letter < 2
      });
    }
    orbiters = orb;
    return true;
  };

  const CRYSTALLIZE_AT = () => RELAY + letters.length * HOP + 0.14;
  const END_INTRO = () => CRYSTALLIZE_AT() + FADE_DUR;

  const drawScanner = (scanX, alpha) => {
    if (alpha <= 0.01) return;
    const grad = ctx.createLinearGradient(scanX - 38, 0, scanX + 12, 0);
    grad.addColorStop(0, "rgba(56,190,224,0)");
    grad.addColorStop(0.75, "rgba(56,190,224," + (0.14 * alpha).toFixed(3) + ")");
    grad.addColorStop(0.95, "rgba(140,225,250," + (0.48 * alpha).toFixed(3) + ")");
    grad.addColorStop(1, "rgba(56,190,224,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(scanX - 38, PAD_TOP * 0.45, 50, H - PAD_TOP * 0.45 - PAD_BOTTOM * 0.4);

    ctx.strokeStyle = "rgba(110,205,226," + (0.55 * alpha).toFixed(3) + ")";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(scanX, PAD_TOP * 0.45);
    ctx.lineTo(scanX, H - PAD_BOTTOM * 0.4);
    ctx.stroke();
  };

  const drawAIRing = (t, alpha) => {
    if (alpha <= 0.01 || !aiCenter.r) return;
    const { x, y, r } = aiCenter;
    ctx.save();
    ctx.translate(x, y);

    // Внешняя прерывистая орбита вокруг «ИИ»
    ctx.rotate(t * 0.45);
    ctx.strokeStyle = "rgba(56,190,224," + (0.42 * alpha).toFixed(3) + ")";
    ctx.lineWidth = 1.15;
    ctx.setLineDash([12, 10, 4, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();

    // Внутренний встречный контур
    ctx.rotate(-t * 1.05);
    ctx.strokeStyle = "rgba(58,87,205," + (0.36 * alpha).toFixed(3) + ")";
    ctx.setLineDash([6, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2 орбитальных маркера-узла
    for (let k = 0; k < 2; k++) {
      const a = t * 1.2 + k * Math.PI;
      const ox = Math.cos(a) * r * 1.18;
      const oy = Math.sin(a) * r * 1.18;
      ctx.globalAlpha = 0.85 * alpha;
      ctx.drawImage(cyanSprite, ox - 4, oy - 4, 8, 8);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  const drawIntro = (t) => {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const crystT = clamp01((t - CRYSTALLIZE_AT()) / FADE_DUR);
    const canvasFade = 1 - easeInOut(crystT);

    if (t >= CRYSTALLIZE_AT() - 0.1 && !revealedText) {
      revealedText = true;
      show();
    }

    // 1. Частицы со спиральным 3D-прилётом
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (t < p.delay) continue;
      const local = clamp01((t - p.delay) / p.dur);
      const e = easeOut(local);
      const inv = 1 - e;
      const dx = p.sx - p.x;
      const dy = p.sy - p.y;
      const sw = p.swirl * inv * inv;
      const cs = Math.cos(sw);
      const sn = Math.sin(sw);
      const x = p.x + (dx * cs - dy * sn) * inv;
      const y = p.y + (dx * sn + dy * cs) * inv;
      const scale = 0.35 + 0.65 * e + 0.25 * Math.sin(local * Math.PI) * inv;
      const r = p.r * scale;
      if (r < 0.15) continue;
      ctx.globalAlpha = (0.25 + 0.75 * e) * canvasFade;
      ctx.drawImage(p.ai ? cyanSprite : sprite, x - r, y - r, r * 2, r * 2);
    }

    // 2. Динамическая нейронная сеть + пакеты данных
    if (links.length && t > 0.24) {
      ctx.lineWidth = 1;
      for (let i = 0; i < links.length; i++) {
        const L = links[i];
        const la = clamp01((t - L.a.delay) / L.a.dur);
        const lb = clamp01((t - L.b.delay) / L.b.dur);
        const gate = Math.min(la, lb);
        if (gate < 0.3) continue;
        const ea = easeOut(la);
        const eb = easeOut(lb);
        const ax = L.a.sx + (L.a.x - L.a.sx) * ea;
        const ay = L.a.sy + (L.a.y - L.a.sy) * ea;
        const bx = L.b.sx + (L.b.x - L.b.sx) * eb;
        const by = L.b.sy + (L.b.y - L.b.sy) * eb;

        const pulse = 0.5 + 0.5 * Math.sin(t * 7 + L.phase * 6.28);
        ctx.globalAlpha = (0.14 + 0.28 * pulse) * gate * canvasFade;
        ctx.strokeStyle = "#38bee0";
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Пакет данных, бегущий по синапсу
        const pkt = (t * L.speed + L.phase) % 1;
        const px = ax + (bx - ax) * pkt;
        const py = ay + (by - ay) * pkt;
        ctx.globalAlpha = 0.8 * gate * canvasFade;
        ctx.fillStyle = "#8ce1fa";
        ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
      }
    }
    ctx.globalAlpha = 1;

    // 3. Орбитальный прицел вокруг «ИИ» и голографический сканер
    const ringAlpha = clamp01((t - 0.55) / 0.4) * canvasFade;
    drawAIRing(t, ringAlpha);

    const scanProg = clamp01((t - 0.85) / 1.15);
    if (scanProg > 0 && scanProg < 1) {
      const scanX = PAD_X * 0.5 + (W - PAD_X) * easeInOut(scanProg);
      drawScanner(scanX, Math.sin(scanProg * Math.PI) * canvasFade);
    }

    // 4. Волна нейронного разряда по буквам
    const rt = t - RELAY;
    if (rt >= 0 && letters.length > 1) {
      const k = Math.min(letters.length - 2, Math.floor(rt / HOP));
      const f = clamp01((rt - k * HOP) / HOP);
      const from = letters[k];
      const to = letters[k + 1];
      const e = easeInOut(clamp01((f - 0.14) / 0.72));
      const x = (from.l + from.r) / 2 + ((to.l + to.r) / 2 - (from.l + from.r) / 2) * e;
      const y = from.cy + (to.cy - from.cy) * e - 16 - Math.sin(f * Math.PI) * 10;

      if (k !== lastHop) {
        lastHop = k;
        for (let s = 0; s < 3; s++) {
          sparks.push({
            x,
            y,
            vx: (hash(s + k * 7) - 0.5) * 58,
            vy: -28 - hash(s + k * 3) * 42,
            life: 0.65,
            t: 0
          });
        }
      }

      letters.forEach((L, i) => {
        const age = rt - i * HOP;
        if (age < 0 || age > 0.42) return;
        const a = (1 - age / 0.42) * 0.34 * canvasFade;
        const cx = (L.l + L.r) / 2;
        const cy = L.cy;
        const rx = Math.max(12, (L.r - L.l) * 0.85);
        const ry = 24;
        const fl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1);
        fl.addColorStop(0, "rgba(140,225,250," + a + ")");
        fl.addColorStop(0.5, "rgba(58,87,205," + a * 0.7 + ")");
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

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.t += 1 / 60;
      if (s.t > s.life) {
        sparks.splice(i, 1);
        continue;
      }
      const k = s.t / s.life;
      const x = s.x + s.vx * s.t;
      const y = s.y + s.vy * s.t + 96 * s.t * s.t;
      ctx.globalAlpha = (1 - k) * 0.65 * canvasFade;
      ctx.fillStyle = "#38bee0";
      ctx.fillRect(x - 1.1, y - 1.1, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  };

  // Непрерывный живой ИИ-реактор поверх готового 3D-заголовка
  const drawLiveReactor = (t) => {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const fadeIn = clamp01((t - CRYSTALLIZE_AT()) / 0.7);
    if (fadeIn <= 0.01) return;

    // 1. Деликатная орбита вокруг «ИИ»
    drawAIRing(t, 0.52 * fadeIn);

    // 2. Периодический ИИ-сканер раз в 5.5 секунд
    const cycle = (t - END_INTRO()) % 5.5;
    if (cycle >= 0 && cycle < 1.35) {
      const p = cycle / 1.35;
      const scanX = PAD_X * 0.5 + (W - PAD_X) * easeInOut(p);
      drawScanner(scanX, Math.sin(p * Math.PI) * 0.45 * fadeIn);
    }

    // 3. Парящие нейро-спутники и синаптические связи с реакцией на курсор
    const pts = [];
    for (let i = 0; i < orbiters.length; i++) {
      const o = orbiters[i];
      const ox = o.bx + Math.cos(t * o.sp + o.ph) * o.amp;
      const oy = o.by + Math.sin(t * o.sp * 1.15 + o.ph) * (o.amp * 0.65);
      let boost = 0;
      if (mouse.active) {
        const md = Math.hypot(ox - mouse.x, oy - mouse.y);
        if (md < 120) boost = (1 - md / 120);
      }
      pts.push({ x: ox, y: oy, r: o.r * (1 + 0.55 * boost), isAI: o.isAI, boost });
    }

    ctx.lineWidth = 0.85;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y);
        if (d < 92) {
          const b = Math.max(pts[i].boost, pts[j].boost);
          ctx.globalAlpha = ((1 - d / 92) * (0.14 + 0.34 * b)) * fadeIn;
          ctx.strokeStyle = b > 0.2 ? "#38bee0" : "#3a57cd";
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      ctx.globalAlpha = (p.isAI ? 0.65 : 0.42 + 0.45 * p.boost) * fadeIn;
      ctx.drawImage(cyanSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now) => {
    raf = 0;
    if (!isVisible || document.hidden) return;
    const t = (now - startAt) / 1000;
    if (t <= END_INTRO()) {
      drawIntro(t);
      raf = requestAnimationFrame(loop);
    } else {
      show();
      canvas.style.opacity = '0';
      measureRoute();
      h1.classList.add('wf-live');
      parts = []; links = []; sparks = []; orbiters = [];
    }
  };

  const start = () => {
    if (!build()) {
      canvas.remove();
      show();
      return;
    }
    h1.classList.remove("is-ready", "wf-live");
    revealedText = false;
    lastHop = -1;
    startAt = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  };

  const measureRoute = () => {
    const actors = h1.querySelectorAll('.wf-letter');
    if (actors.length !== 3) return;
    const centers = Array.from(actors, a => a.offsetLeft + a.offsetWidth / 2);
    h1.style.setProperty('--leg1', (centers[1] - centers[0]) + 'px');
    h1.style.setProperty('--leg2', (centers[2] - centers[1]) + 'px');
  };
  if ('ResizeObserver' in window) new ResizeObserver(measureRoute).observe(h1);
  document.fonts?.ready.then(measureRoute);
  const boot = () => {
    if (!ready) {
      ready = true;
      start();
    }
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot).catch(boot);
    setTimeout(boot, 1400);
  } else {
    setTimeout(boot, 250);
  }

  const syncMotion = () => {
    const paused = !isVisible || document.hidden;
    h1.classList.toggle('wf-rest', paused);
    if (!paused && ready && canvas.isConnected && !raf && !h1.classList.contains('wf-live')) raf = requestAnimationFrame(loop);
  };
  document.addEventListener('visibilitychange', syncMotion);

  // Пауза при уходе заголовка за пределы экрана (экономия ресурсов)
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      syncMotion();
    }, { threshold: 0.05 }).observe(h1);
  }

  let resizeTimer = 0;
  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (Math.abs(window.innerWidth - lastWidth) < 20) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (h1.classList.contains('wf-live')) { measureRoute(); return; }
      cancelAnimationFrame(raf);
      ready = false;
      boot();
    }, 260);
  }, { passive: true });
})();
