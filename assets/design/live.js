/* Живой фон героя (live.js) — механизм wade.is, версия 4: ВИДЕО-КАДРЫ.
   Источник: видео оператора «Blueprint-of-light» (1344×768, 24 fps, 6.6 с):
   дрейф → сборка чертежа → шиммер. Нарезка (Temp\opencode\build_anim_sets.py):
   сегмент idx 0..45 на 72 кадра (сборка 26..40 приоритетна), WebP q82 m4.
   Наборы: assets/anim/{dark,light}/{d,m}/ — d = полный кадр 1600×900,
   m = ambient-фон (cover+blur) + чёткая полоса кадра в верхней трети.
   Светлая тема — чернила/терракота на бумаге (t от яркости, тёплые искры
   -> терракота). Привязка к скроллу: frame = scrollY/(0.45·heroH)·(N−1);
   вниз — собирается, вверх — разбирается (обратный скраб).
   Загрузка: 12 кадров сразу, остальные цепочкой (onload → следующий);
   если кадры не грузятся — запасной режим: canvas-движок (v3).
   prefers-reduced-motion — последний кадр (собранный чертёж), без движения. */
(function () {
  'use strict';

  var HOST = document.querySelector('.hero, .page-hero, main > section:first-of-type');
  if (!HOST || HOST.querySelector('canvas.live-bg, .live-frames')) return;

  var N = 72;
  var SETS = { glass: '/assets/anim/dark/', drawing: '/assets/anim/light/' };
  var FV = '?v=20261219'; /* кеш-ключ нарезки видео оператора 07.12 */
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  function theme() {
    return document.documentElement.getAttribute('data-theme') === 'glass' ? 'glass' : 'drawing';
  }
  function narrow() { return window.innerWidth < 700; }
  function setBase() { return SETS[theme()] + (narrow() ? 'm' : 'd') + '/'; }
  function frameSrc(i) { return setBase() + 'f' + (i < 10 ? '0' : '') + i + '.webp' + FV; }

  var scrollY = window.pageYOffset || 0;
  var inView = true, pageVisible = !document.hidden;

  function prog() {
    var heroH = HOST.clientHeight || 1;
    return reduceMQ.matches ? 1 : Math.max(0, Math.min(1, scrollY / (heroH * 0.45)));
  }
  function applyAsm() { HOST.style.setProperty('--asm', prog().toFixed(2)); }

  /* ============ режим 1: кадры ============ */
  var box = null, imgs = [], errs = 0, shown = -1, fallback = false;

  function nearestLoaded(i) {
    if (imgs[i] && imgs[i].complete && imgs[i].naturalWidth) return i;
    for (var k = 1; k < N; k++) {
      if (i - k >= 0 && imgs[i - k] && imgs[i - k].complete && imgs[i - k].naturalWidth) return i - k;
      if (i + k < N && imgs[i + k] && imgs[i + k].complete && imgs[i + k].naturalWidth) return i + k;
    }
    return -1;
  }

  function show(i) {
    if (i === shown) return;
    if (shown >= 0 && imgs[shown]) imgs[shown].classList.remove('on');
    shown = i;
    if (i >= 0 && imgs[i]) imgs[i].classList.add('on');
  }

  function paint() {
    applyAsm();
    var i = Math.round(prog() * (N - 1));
    show(nearestLoaded(i));
  }

  var pending = false;
  function onScroll() {
    scrollY = window.pageYOffset || 0;
    if (pending || fallback) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; paint(); });
  }

  function chainLoad(i) {
    if (i >= N || fallback) return;
    var im = imgs[i];
    im.addEventListener('load', function () {
      if (shown < 0) paint();
      chainLoad(i + 1);
    });
    im.addEventListener('error', function () {
      errs++;
      if (errs >= 3) canvasMode();
      else chainLoad(i + 1);
    });
    im.src = frameSrc(i); /* src после слушателей — load не потеряется */
  }

  function buildFrames() {
    box.innerHTML = '';
    imgs = []; errs = 0; shown = -1;
    for (var i = 0; i < N; i++) {
      var im = document.createElement('img');
      im.alt = '';
      im.decoding = 'async';
      im.className = 'live-frame';
      im.draggable = false;
      box.appendChild(im);
      imgs.push(im);
    }
    /* первые 12 — сразу; остальные цепочкой, чтобы не душить сеть */
    for (var k = 0; k < 12; k++) {
      imgs[k].fetchPriority = k < 2 ? 'high' : 'auto';
      imgs[k].src = frameSrc(k);
    }
    imgs[11].addEventListener('load', function () { chainLoad(12); });
    imgs[0].addEventListener('load', function () { if (shown < 0) paint(); });
    paint();
  }

  /* ============ режим 2 (запасной): canvas v3 ============ */
  function canvasMode() {
    if (fallback) return;
    fallback = true;
    if (box) box.remove();
    bootCanvas();
  }

  var canvas, ctx, W = 0, H = 0, raf = 0, last = 0, t0 = performance.now();
  var parts = [], targets = [], glowSprite = null;
  var FRAME_MS = 33;
  var DPR = Math.min(window.devicePixelRatio || 1, 1.5);

  var P = {
    glass: {
      dark: true,
      ribbons: [],
      blobs: [[0, 212, 255, 0.13], [255, 0, 128, 0.07]],
      dots: ['224,244,255', '224,244,255', '224,244,255', '0,212,255', '0,212,255', '255,0,128', '122,92,255'],
      alpha: 0.85, glow: 0.5
    },
    drawing: {
      dark: false,
      ribbons: [],
      blobs: [[217, 72, 28, 0.045], [31, 77, 59, 0.035], [217, 72, 28, 0.028]],
      dots: ['21,21,16', '21,21,16', '21,21,16', '217,72,28', '217,72,28', '31,77,59'],
      alpha: 0.72, glow: 0
    }
  };

  function makeGlow(color) {
    var s = document.createElement('canvas');
    s.width = s.height = 24;
    var g = s.getContext('2d');
    var gr = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    gr.addColorStop(0, 'rgba(' + color + ',.5)');
    gr.addColorStop(1, 'rgba(' + color + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 24, 24);
    return s;
  }

  function sampleTargets(desired) {
    var svg = HOST.querySelector('svg.bp');
    targets = [];
    if (!svg || !svg.querySelector) return;
    var vb = svg.viewBox && svg.viewBox.baseVal;
    if (!vb || !vb.width) return;
    var paths = svg.querySelectorAll('path, circle');
    var lens = [], total = 0, i, l;
    for (i = 0; i < paths.length; i++) {
      try { l = paths[i].getTotalLength(); } catch (e) { l = 0; }
      lens.push(l); total += l;
    }
    if (total <= 0) return;
    for (i = 0; i < paths.length; i++) {
      var n = Math.max(4, Math.round(desired * lens[i] / total));
      var step = lens[i] / n;
      for (var k = 0; k <= n; k += step) {
        var pt;
        try { pt = paths[i].getPointAtLength(Math.min(k, lens[i])); } catch (e) { continue; }
        targets.push({ x: pt.x / vb.width, y: pt.y / vb.height });
      }
    }
  }

  function targetRect() {
    var isNarrow = HOST.clientWidth < 640;
    var w = Math.min(HOST.clientWidth * (isNarrow ? 0.9 : 0.78), 860);
    var h = w * 0.75;
    if (h > HOST.clientHeight * 0.92) { h = HOST.clientHeight * 0.92; w = h / 0.75; }
    return {
      x: HOST.clientWidth - w - Math.min(HOST.clientWidth * 0.04, 40),
      y: (HOST.clientHeight - h) / 2, w: w, h: h
    };
  }

  function buildCanvas() {
    var area = HOST.clientWidth * HOST.clientHeight;
    var desired = Math.round(Math.max(500, Math.min(2200, area / 520)));
    sampleTargets(desired);
    var rect = targets.length ? targetRect() : null;
    parts = [];
    for (var i = 0; i < desired; i++) {
      var onShape = targets.length > 0;
      var tg = onShape ? targets[i % targets.length] : null;
      var pal = P[theme()];
      parts.push({
        sx: Math.random(), sy: 0.15 + Math.random() * 0.8,
        tx: tg ? rect.x + tg.x * rect.w : 0,
        ty: tg ? rect.y + tg.y * rect.h : 0,
        onShape: onShape,
        delay: Math.random() * 0.55,
        jx: Math.random() * Math.PI * 2, jy: Math.random() * Math.PI * 2,
        ja: 0.6 + Math.random() * 1.6, js: 0.4 + Math.random() * 1.2,
        sz: 1 + Math.random() * 1.6,
        c: pal.dots[(Math.random() * pal.dots.length) | 0],
        glow: Math.random() < 0.09
      });
    }
    if (!glowSprite) glowSprite = makeGlow('160,225,255');
  }

  function ease(x) { return x * x * (3 - 2 * x); }

  function drawCanvas(now) {
    var t = (now - t0) / 1000;
    var pal = P[theme()];
    var p0 = prog();
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = pal.dark ? 'lighter' : 'source-over';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], x, y;
      if (p.onShape) {
        var lp = ease(Math.max(0, Math.min(1, (p0 - p.delay) / (1 - p.delay))));
        var bx = p.sx * W, by = p.sy * H;
        x = bx + (p.tx - bx) * lp;
        y = by + (p.ty - by) * lp;
        var amp = p.ja * (1.6 - lp);
        x += Math.sin(t * p.js + p.jx) * amp;
        y += Math.cos(t * p.js * 0.9 + p.jy) * amp;
      } else {
        x = p.sx * W + Math.sin(t * p.js * 0.5 + p.jx) * p.ja * 2;
        y = p.sy * H + Math.sin(t * 0.5 + p.sx * 9 + p.jy) * 6;
      }
      var a = pal.alpha * (p.onShape ? (0.25 + 0.75 * Math.min(1, p0 * 1.4)) : 0.65)
            * (0.6 + 0.4 * Math.sin(t * p.js + p.jx));
      if (a <= 0.02) continue;
      ctx.fillStyle = 'rgba(' + p.c + ',' + a.toFixed(3) + ')';
      var s = p.sz * (p.onShape ? 1 : 0.8);
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
      if (p.glow && pal.glow && glowSprite) {
        ctx.globalAlpha = pal.glow * 0.5;
        ctx.drawImage(glowSprite, x - 12, y - 12, 24, 24);
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function loop(now) {
    raf = 0;
    if (now - last >= FRAME_MS) { last = now; drawCanvas(now); }
    if (inView && pageVisible && !reduceMQ.matches) raf = requestAnimationFrame(loop);
  }
  function kick() {
    if (!raf && inView && pageVisible && !reduceMQ.matches) raf = requestAnimationFrame(loop);
    else if (reduceMQ.matches) drawCanvas(t0 + 9000);
  }
  function resizeCanvas() {
    var r = HOST.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    canvas.width = Math.round(r.width * DPR);
    canvas.height = Math.round(r.height * DPR);
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    W = r.width; H = r.height;
    buildCanvas();
    drawCanvas(performance.now());
    kick();
  }

  function bootCanvas() {
    canvas = document.createElement('canvas');
    canvas.className = 'live-bg';
    canvas.setAttribute('aria-hidden', 'true');
    HOST.insertBefore(canvas, HOST.firstChild);
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    window.addEventListener('resize', resizeCanvas, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(HOST);
    new MutationObserver(function () {
      var pal = P[theme()];
      for (var i = 0; i < parts.length; i++) {
        parts[i].c = pal.dots[(Math.random() * pal.dots.length) | 0];
      }
      kick();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (document.readyState !== 'loading') resizeCanvas();
    else document.addEventListener('DOMContentLoaded', resizeCanvas);
    kick();
  }

  /* ============ общий запуск ============ */
  box = document.createElement('div');
  box.className = 'live-frames';
  box.setAttribute('aria-hidden', 'true');
  HOST.insertBefore(box, HOST.firstChild);
  buildFrames();

  window.addEventListener('scroll', onScroll, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
    }, { threshold: 0 }).observe(HOST);
  }
  document.addEventListener('visibilitychange', function () {
    pageVisible = !document.hidden;
  });

  /* смена темы — пересобрать кадры под новую палитру */
  new MutationObserver(function () {
    if (!fallback) { buildFrames(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* смена размера через брейкпоинт d<->m — пересобрать набор */
  var wasNarrow = narrow(), rzT = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rzT);
    rzT = setTimeout(function () {
      var isN = narrow();
      if (isN !== wasNarrow && !fallback) { wasNarrow = isN; buildFrames(); }
    }, 250);
  }, { passive: true });

  reduceMQ.addEventListener
    ? reduceMQ.addEventListener('change', function () { paint(); if (fallback) kick(); })
    : reduceMQ.addListener(function () { paint(); if (fallback) kick(); });
})();
