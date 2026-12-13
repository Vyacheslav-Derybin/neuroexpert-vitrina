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
  let settleAt = 0;
  let introFrame = 0;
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

  // Гранёный осколок для краевых частиц (приём из приложения КС: кромка глифа —
  // фасет, нутро буквы — сфера). Краевая частица опознаётся по дистант-трансформе:
  // dd мал у границы буквы, см. сборку частиц ниже.
  const fragSprite = (() => {
    const s = document.createElement("canvas");
    s.width = s.height = 48;
    const g = s.getContext("2d");
    const m = 24, R = 20;
    g.translate(m, m);
    g.fillStyle = "rgba(10,14,20,.5)";
    g.beginPath();
    g.moveTo(R * 0.2, -R + R * 0.4); g.lineTo(R + R * 0.2, R * 0.4); g.lineTo(R * 0.2, R + R * 0.4); g.lineTo(-R + R * 0.2, R * 0.4);
    g.closePath(); g.fill();
    const facets = [
      ["#ffffff", [0, -R], [R, 0], [0, 0]],
      ["#6fa8d8", [R, 0], [0, R], [0, 0]],
      ["#22344a", [0, R], [-R, 0], [0, 0]],
      ["#cfe2f2", [-R, 0], [0, -R], [0, 0]]
    ];
    for (const [col, a, b, c] of facets) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]);
      g.closePath(); g.fill();
    }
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

    // Only the three layout lines are canvas targets.  The first line contains
    // .fin-ai-tag as a nested span; including it here duplicated that line and
    // made the particle geometry drift away from the real heading.
    const lines = Array.from(h1.children).filter((s) => s.textContent.trim());
    const boxes = [];
    const originX = left;
    const originY = top;

    lines.forEach((span, li) => {
      const cs = getComputedStyle(span);
      const rect = span.getBoundingClientRect();
      const cx = rect.left - hr.left - originX + rect.width / 2;
      const cy = rect.top - hr.top - originY + rect.height / 2;
      const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize)}px ${cs.fontFamily}`;
      g.font = fontStr;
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

    // (Промежуточные тела букв для перехода убраны: частицы переходят напрямую в DOM-статику.)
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
      ? Math.max(3.4, Math.min(4.6, fontSize * 0.055))
      : Math.max(2.6, Math.min(3.6, fontSize * 0.03));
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
          const travel = 420 + h * 520;
          list.push({
            x,
            y,
            sx: x + Math.cos(ang) * travel,
            sy: y + Math.sin(ang) * travel * 0.72,
            swirl: (h2 - 0.5) * 2.4,
            bend: (hash2(i * 3 + 1) - 0.5) * 0.7,
            edge: dd < 2.05,
            ux: Math.cos(ang),
            uy: Math.sin(ang),
            r: Math.max(0.65, Math.min(1.7, dd * 0.5, step * 0.38)) * (0.9 + 0.2 * h),
            delay: 0.02 + 0.22 * h + 0.34 * (bi / Math.max(1, boxes.length)),
            dur: 0.58 + 0.24 * (1 - h),
            letter: bi,
            ai: bi < 2 ? h < 0.55 : h < 0.14
          });
        }
      }
    });

    if (!list.length) return false;
    if (list.length > 11000) { // потолок для слабых устройств: равномерное прореживание
      const stride = Math.ceil(list.length / 11000);
      const thinned = list.filter((_, idx) => idx % stride === 0);
      list.length = 0;
      list.push(...thinned);
    }
    parts = list;
    settleAt = 0;
    for (const p of list) settleAt = Math.max(settleAt, p.delay + p.dur + 0.55);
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

  // (Орбитальное кольцо вокруг «ИИ» удалено: по отзыву оператора за заголовком
  // ничего крутиться не должно.)

  const drawIntro = (t) => {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const crystT = clamp01((t - CRYSTALLIZE_AT()) / FADE_DUR);
    const canvasFade = 1 - easeInOut(crystT);

    if (t >= CRYSTALLIZE_AT() - 0.1 && !revealedText) {
      revealedText = true;
      show();
    }

    // 1. Частицы прилетают по дугам Безье (сборка как в приложении КС): без завихрений,
    // контрольная точка уводит путь перпендикулярно старту, в конце — щелчок на место.
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (t < p.delay) continue;
      const local = clamp01((t - p.delay) / p.dur);
      const e = easeInOut(local);
      const inv = 1 - e;
      const dx = p.sx - p.x;
      const dy = p.sy - p.y;
      const cxp = (p.sx + p.x) / 2 - dy * p.bend;
      const cyp = (p.sy + p.y) / 2 + dx * p.bend;
      let x = inv * inv * p.sx + 2 * inv * e * cxp + e * e * p.x;
      let y = inv * inv * p.sy + 2 * inv * e * cyp + e * e * p.y;
      if (local >= 1) { // затухающий отскок при сборке (приём из КС): частица «щёлкает» на место
        const tau = t - p.delay - p.dur;
        if (tau < 0.55) {
          const o = 4.5 * Math.exp(-tau * 10) * Math.sin(tau * 30);
          x += p.ux * o;
          y += p.uy * o;
        }
      }
      const scale = 0.35 + 0.65 * e + 0.25 * Math.sin(local * Math.PI) * inv;
      const r = p.r * scale;
      if (r < 0.15) continue;
      ctx.globalAlpha = (0.25 + 0.75 * e) * canvasFade;
      const spr = p.edge ? fragSprite : p.ai ? cyanSprite : sprite;
      const sr = p.edge ? r * 2.2 : r;
      ctx.drawImage(spr, x - sr, y - sr, sr * 2, sr * 2);
    }

    ctx.globalAlpha = 1;

    // 2. Голографический сканер (сеть связей при сборке и кольцо-прицел вокруг «ИИ»
    // убраны по отзыву оператора: сборка чистая, за заголовком ничего не крутится)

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

    // 1. Периодический ИИ-сканер раз в 5.5 секунд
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
      if (t > settleAt && introFrame++ % 2) { raf = requestAnimationFrame(loop); return; }
      drawIntro(t);
      raf = requestAnimationFrame(loop);
    } else {
      show();
      canvas.style.opacity = '0';
      measureRoute();
      setTimeout(() => h1.classList.add('wf-live'), 650);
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
