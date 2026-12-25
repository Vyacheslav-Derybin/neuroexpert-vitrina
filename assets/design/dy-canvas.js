/* Дерябин · Crystal — живое полотно.
   Один фиксированный Canvas2D-слой позади контента: светлый фон, медленно плывущие
   стеклянные блики и тонкая оранжевая дуга. Одна rAF-очередь, пауза во вкладке,
   статичный кадр при prefers-reduced-motion. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;
  if (document.querySelector('.dy-live-layer')) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'dy-live-layer';
  canvas.setAttribute('aria-hidden', 'true');
  var ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  document.body.insertBefore(canvas, document.body.firstChild);

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var w = 0, h = 0, raf = 0, last = 0, started = 0, resizeTimer = 0;
  var FRAME = 33;

  function blob(x, y, r, stops) {
    if (r <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function draw(t) {
    var W = w, H = h, k = Math.min(W, H);
    if (!W || !H) return;
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, W, H);

    blob(W * (.20 + .05 * Math.sin(t * .045)), H * (.16 + .05 * Math.cos(t * .035)), k * .66, [
      [0, 'rgba(255,255,255,.88)'], [.52, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,0)']
    ]);
    blob(W * (.88 + .04 * Math.sin(t * .038 + 1.2)), H * (.84 + .05 * Math.cos(t * .03 + .6)), k * .7, [
      [0, 'rgba(214,227,244,.55)'], [.58, 'rgba(214,227,244,.16)'], [1, 'rgba(214,227,244,0)']
    ]);
    blob(W * (.58 + .05 * Math.sin(t * .03 + .4)), H * (.42 + .06 * Math.cos(t * .027)), k * .5, [
      [0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']
    ]);

    var arcY = H * (.7 + .05 * Math.sin(t * .05));
    blob(W * (.74 + .04 * Math.sin(t * .04)), arcY, k * .4, [
      [0, 'rgba(255,116,8,.075)'], [.5, 'rgba(255,116,8,.028)'], [1, 'rgba(255,116,8,0)']
    ]);

    ctx.save();
    ctx.lineCap = 'round';
    var grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(255,116,8,0)');
    grad.addColorStop(.26, 'rgba(255,116,8,.24)');
    grad.addColorStop(.54, 'rgba(255,116,8,.5)');
    grad.addColorStop(.8, 'rgba(255,116,8,.2)');
    grad.addColorStop(1, 'rgba(255,116,8,0)');
    ctx.strokeStyle = grad;
    ctx.shadowColor = 'rgba(255,116,8,.45)';
    ctx.shadowBlur = k * .05;
    ctx.lineWidth = Math.max(1.3, k * .0034);
    ctx.beginPath();
    ctx.moveTo(-W * .04 + W * .03 * Math.sin(t * .03), H * (.87 + .02 * Math.sin(t * .06)));
    ctx.bezierCurveTo(W * .28, arcY + k * .18, W * .58, arcY - k * .12, W * 1.06, H * (.32 + .03 * Math.cos(t * .04)));
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.42)';
    ctx.lineWidth = Math.max(1, k * .0012);
    ctx.beginPath();
    ctx.moveTo(-W * .04, H * (.855 + .02 * Math.sin(t * .06)));
    ctx.bezierCurveTo(W * .28, arcY + k * .16, W * .58, arcY - k * .14, W * 1.06, H * (.305 + .03 * Math.cos(t * .04)));
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(W * .5, H * .5);
    ctx.rotate(-.34 + .05 * Math.sin(t * .035));
    var sheen = ctx.createLinearGradient(-W * .6, 0, W * .6, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(.45, 'rgba(255,255,255,.42)');
    sheen.addColorStop(.55, 'rgba(255,255,255,.42)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    var sx = -W * .6 + W * .22 * Math.sin(t * .028);
    ctx.fillRect(sx, -H * .08, W * .5, k * .16);
    ctx.restore();
  }

  function resize() {
    var vw = window.innerWidth || 1024, vh = window.innerHeight || 768;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    var cap = 1600 / Math.max(1, vw);
    if (cap < 1) dpr *= cap;
    w = Math.max(1, Math.round(vw * dpr));
    h = Math.max(1, Math.round(vh * dpr));
    canvas.width = w;
    canvas.height = h;
    draw(reduce.matches ? .7 : (started ? (performance.now() - started) / 1000 : .7));
  }

  function frame(now) {
    raf = 0;
    if (document.hidden || reduce.matches) return;
    if (now - last >= FRAME) {
      last = now;
      draw((now - started) / 1000);
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || document.hidden || reduce.matches) return;
    if (!started) started = performance.now();
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  }

  function onMotion() {
    if (reduce.matches) {
      stop();
      if (!started) started = performance.now();
      draw(.7);
    } else {
      start();
    }
  }

  function onVisibility() {
    if (document.hidden) stop();
    else if (reduce.matches) draw(.7);
    else start();
  }

  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  if (reduce.addEventListener) reduce.addEventListener('change', onMotion);
  else if (reduce.addListener) reduce.addListener(onMotion);

  resize();
  start();
})();
