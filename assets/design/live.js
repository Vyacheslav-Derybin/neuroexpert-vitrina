/* Живой фон героя (live.js) — эталон wade.is.
   Канвас-слой под контентом героя:
   - тёмная тема «Стекло»: аурора — ленты света и медленно восходящие искры;
   - светлая тема «Чертёж»: дышащие тёплые пятна на бумаге (terracotta/olive).
   Рисуем в SCALE раза мельче экрана и растягиваем — мягкость и экономия
   бесплатно. Кадр ≤30 fps, пауза когда герой вне экрана или вкладка скрыта,
   prefers-reduced-motion — один статичный кадр.
   Цвета дублируют палитру ауроры из apple.css (там же их источник). */
(function () {
  'use strict';

  var HOST = document.querySelector('.hero, .page-hero, main > section:first-of-type');
  if (!HOST || HOST.querySelector('canvas.live-bg')) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'live-bg';
  canvas.setAttribute('aria-hidden', 'true');
  HOST.insertBefore(canvas, HOST.firstChild);
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var SCALE = 0.25;
  var FRAME_MS = 33; /* ~30 fps: движение медленное, больше не нужно */
  var W = 0, H = 0, raf = 0, last = 0;
  var t0 = performance.now();
  var inView = true, pageVisible = !document.hidden;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  function theme() {
    return document.documentElement.getAttribute('data-theme') === 'glass' ? 'glass' : 'drawing';
  }

  /* Палитры: glass — cyan/magenta как аурора героя в apple.css;
     drawing — терракота и зелёный из tokens.css, альфы на порядок ниже. */
  var P = {
    glass: {
      dark: true,
      ribbons: [
        { c: '0,212,255',   base: 0.30, amp: 0.10, freq: 2.1, speed: 0.045, phase: 0.0, w: 0.17, a: 0.10 },
        { c: '255,0,128',   base: 0.56, amp: 0.12, freq: 1.6, speed: 0.032, phase: 2.1, w: 0.13, a: 0.07 },
        { c: '122,92,255',  base: 0.76, amp: 0.08, freq: 2.6, speed: 0.055, phase: 4.2, w: 0.10, a: 0.06 }
      ],
      blobs: [
        [0, 212, 255, 0.13],
        [255, 0, 128, 0.07]
      ],
      spark: '223,244,255',
      sparks: 44
    },
    drawing: {
      dark: false,
      ribbons: [],
      blobs: [
        [217, 72, 28, 0.045],
        [31, 77, 59, 0.035],
        [217, 72, 28, 0.028]
      ],
      spark: null,
      sparks: 0
    }
  };

  /* Искры: позиции нормализованы 0..1, разрешение на них не влияет. */
  var sparkList = [];
  for (var s = 0; s < 60; s++) {
    sparkList.push({
      x: Math.random(), y: Math.random(),
      r: 0.6 + Math.random() * 1.4,
      sp: 0.004 + Math.random() * 0.010,
      tw: 0.4 + Math.random() * 0.9,
      ph: Math.random() * Math.PI * 2
    });
  }

  function blobPos(i, t) {
    var per = 16 + i * 7; /* период 16–30 с — медленное дыхание */
    var a = (t / per) * Math.PI * 2;
    return {
      x: W * (0.5 + 0.42 * Math.sin(a + i * 2.4)),
      y: H * (0.45 + 0.40 * Math.cos(a * 0.8 + i * 1.7)),
      r: Math.max(W, H) * (0.30 + 0.08 * i)
    };
  }

  function drawRibbon(rb, t) {
    var steps = 26;
    ctx.beginPath();
    for (var k = 0; k <= steps; k++) {
      var u = k / steps;
      var x = u * W;
      var y = H * (rb.base
        + rb.amp * Math.sin(u * Math.PI * 2 * rb.freq + t * rb.speed * Math.PI * 2 + rb.phase)
        + rb.amp * 0.5 * Math.sin(u * Math.PI * 2 * rb.freq * 2.3 - t * rb.speed * 1.7 * Math.PI * 2));
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(' + rb.c + ',0)');
    g.addColorStop(0.5, 'rgba(' + rb.c + ',' + rb.a + ')');
    g.addColorStop(1, 'rgba(' + rb.c + ',0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(2, H * rb.w);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    var pal = P[theme()];
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = pal.dark ? 'lighter' : 'source-over';

    var i, b, bl, g, pos;
    for (i = 0; i < pal.ribbons.length; i++) drawRibbon(pal.ribbons[i], t);

    for (b = 0; b < pal.blobs.length; b++) {
      bl = pal.blobs[b];
      pos = blobPos(b, t);
      g = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, pos.r);
      g.addColorStop(0, 'rgba(' + bl[0] + ',' + bl[1] + ',' + bl[2] + ',' + bl[3] + ')');
      g.addColorStop(1, 'rgba(' + bl[0] + ',' + bl[1] + ',' + bl[2] + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    if (pal.sparks) {
      var n = Math.min(pal.sparks, sparkList.length);
      var scale = W / 320;
      for (i = 0; i < n; i++) {
        var sp = sparkList[i];
        var yy = (sp.y - t * sp.sp) % 1;
        if (yy < 0) yy += 1;
        var alpha = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t * sp.tw + sp.ph));
        ctx.fillStyle = 'rgba(' + pal.spark + ',' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(sp.x * W, yy * H, Math.max(0.5, sp.r * scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function loop(now) {
    raf = 0;
    if (now - last >= FRAME_MS) { last = now; draw(now); }
    if (inView && pageVisible && !reduceMQ.matches) raf = requestAnimationFrame(loop);
  }

  function kick() {
    if (!raf && inView && pageVisible && !reduceMQ.matches) raf = requestAnimationFrame(loop);
    else if (reduceMQ.matches) draw(t0 + 9000); /* статичный кадр: удачная фаза волн */
  }

  function resize() {
    var r = HOST.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    W = Math.max(2, Math.round(r.width * SCALE));
    H = Math.max(2, Math.round(r.height * SCALE));
    canvas.width = W;
    canvas.height = H;
    draw(performance.now());
    kick();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      if (inView) kick();
    }, { threshold: 0 }).observe(HOST);
  }

  document.addEventListener('visibilitychange', function () {
    pageVisible = !document.hidden;
    if (pageVisible) kick();
  });

  document.addEventListener('DOMContentLoaded', resize);
  if (document.readyState !== 'loading') resize();
  window.addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(HOST);

  /* Смена темы: перерисовать под новую палитру (в т.ч. статичный кадр). */
  new MutationObserver(kick).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme']
  });
  reduceMQ.addEventListener
    ? reduceMQ.addEventListener('change', kick)
    : reduceMQ.addListener(kick);
})();
