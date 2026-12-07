/* Живой фон героя (live.js) — механизм wade.is: тысячи мелких кусочков,
   которые появляются при скролле и собираются в изображение.
   Инженерная версия: точки-частицы собираются В ЧЕРТЁЖ — геометрия целей
   берётся из SVG-чертежа фундамента (.bp) на главной; на внутренних
   страницах чертежа нет — там живой дрейфующий поле-пыль с бегущей волной.
   - тёмная тема «Стекло»: холодные точки (cyan/white, редкие magenta),
     composite 'lighter', свечение;
   - светлая тема «Чертёж»: чернильные точки + терракотовые акценты на бумаге.
   Скролл-привязка: progress = scrollY / (0.85 * высота героя), у каждой
   частицы свой сдвиг (stagger) — сборка выглядит живой, не машинной.
   ≤30 fps, пауза вне экрана/на скрытой вкладке,
   prefers-reduced-motion — собранный статичный кадр. */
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

  var FRAME_MS = 33; /* ~30 fps */
  var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  var W = 0, H = 0, raf = 0, last = 0;
  var t0 = performance.now();
  var inView = true, pageVisible = !document.hidden;
  var scrollY = window.pageYOffset || 0;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var parts = [];
  var targets = [];
  var glowSprite = null;

  function theme() {
    return document.documentElement.getAttribute('data-theme') === 'glass' ? 'glass' : 'drawing';
  }

  /* Палитры. Источник истины для glass — аурора героя в apple.css
     (cyan #00d4ff, magenta #ff0080); для drawing — токены tokens.css. */
  var P = {
    glass: {
      dark: true,
      dots: ['224,244,255', '224,244,255', '224,244,255', '0,212,255', '0,212,255', '255,0,128', '122,92,255'],
      alpha: 0.85, glow: 0.5
    },
    drawing: {
      dark: false,
      dots: ['21,21,16', '21,21,16', '21,21,16', '217,72,28', '217,72,28', '31,77,59'],
      alpha: 0.72, glow: 0
    }
  };

  /* Спрет свечения: радиальный градиент в маленьком канвасе,
     drawImage вместо shadowBlur — дёшево. */
  function makeGlow(color) {
    var s = document.createElement('canvas');
    s.width = s.height = 24;
    var g = s.getContext('2d');
    var gr = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    gr.addColorStop(0, 'rgba(' + color + ',.5)');
    gr.addColorStop(1, 'rgba(' + color + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 24, 24);
    return s;
  }

  /* Цели-точки: сэмплируем пути SVG-чертежа (.bp) с нормализацией 0..1.
     Шаг подобран под desired — итоговое число частиц ≈ desired. */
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

  /* Раскладка чертежа внутри героя: справа по центру, крупно.
     На узких экранах — шире (0.9), иначе чертёж теряется. */
  function targetRect() {
    var narrow = HOST.clientWidth < 640;
    var w = Math.min(HOST.clientWidth * (narrow ? 0.9 : 0.78), 860);
    var h = w * 0.75; /* viewBox 400x300 */
    if (h > HOST.clientHeight * 0.92) { h = HOST.clientHeight * 0.92; w = h / 0.75; }
    return {
      x: HOST.clientWidth - w - Math.min(HOST.clientWidth * 0.04, 40),
      y: (HOST.clientHeight - h) / 2,
      w: w, h: h
    };
  }

  function build() {
    var area = HOST.clientWidth * HOST.clientHeight;
    var desired = Math.round(Math.max(500, Math.min(2200, area / 520)));
    sampleTargets(targets.length ? targets.length : desired);
    var rect = targets.length ? targetRect() : null;

    parts = [];
    for (var i = 0; i < desired; i++) {
      var onShape = targets.length > 0;
      var tg = onShape ? targets[i % targets.length] : null;
      parts.push({
        /* разброс: по всей ширине героя, чуть выше центра */
        sx: Math.random(),
        sy: 0.15 + Math.random() * 0.8,
        /* цель (0..1 в rect) */
        tx: tg ? rect.x + tg.x * rect.w : 0,
        ty: tg ? rect.y + tg.y * rect.h : 0,
        onShape: onShape,
        /* stagger: чем дальше точка от центра будущего чертежа, тем позже летит */
        delay: Math.random() * 0.55,
        jx: Math.random() * Math.PI * 2, /* фазы дрожания */
        jy: Math.random() * Math.PI * 2,
        ja: 0.6 + Math.random() * 1.6,   /* амплитуда дрожания, px */
        js: 0.4 + Math.random() * 1.2,   /* скорость дрожания */
        sz: 1 + Math.random() * 1.6,
        c: P[theme()].dots[(Math.random() * P[theme()].dots.length) | 0],
        glow: Math.random() < 0.09
      });
    }
    if (!glowSprite) glowSprite = makeGlow('160,225,255');
  }

  function ease(x) { return x * x * (3 - 2 * x); } /* smoothstep */

  function draw(now) {
    var t = (now - t0) / 1000;
    var pal = P[theme()];
    var heroH = HOST.clientHeight || 1;
    /* 0.45·heroH: сборка завершается, пока чертёж ещё в кадре
       (замер критика: 0.85 уводил его за экран, «вау» терялось). */
    var prog = reduceMQ.matches ? 1 : Math.max(0, Math.min(1, scrollY / (heroH * 0.45)));
    HOST.style.setProperty('--asm', prog.toFixed(2));

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = pal.dark ? 'lighter' : 'source-over';

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var x, y;
      if (p.onShape) {
        var lp = ease(Math.max(0, Math.min(1, (prog - p.delay) / (1 - p.delay))));
        var bx = p.sx * W, by = p.sy * H;
        x = bx + (p.tx - bx) * lp;
        y = by + (p.ty - by) * lp;
        /* дрожание: сильное в разлёте, тихое в сборке */
        var amp = p.ja * (1.6 - lp);
        x += Math.sin(t * p.js + p.jx) * amp;
        y += Math.cos(t * p.js * 0.9 + p.jy) * amp;
      } else {
        /* нет чертежа: поле-пыль с бегущей волной */
        x = p.sx * W + Math.sin(t * p.js * 0.5 + p.jx) * p.ja * 2;
        y = p.sy * H + Math.sin(t * 0.5 + p.sx * 9 + p.jy) * 6;
      }
      var a = pal.alpha * (p.onShape ? (0.25 + 0.75 * Math.min(1, prog * 1.4)) : 0.65)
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
    if (now - last >= FRAME_MS) { last = now; draw(now); }
    if (inView && pageVisible && !reduceMQ.matches) raf = requestAnimationFrame(loop);
  }

  function kick() {
    if (!raf && inView && pageVisible && !reduceMQ.matches) raf = requestAnimationFrame(loop);
    else if (reduceMQ.matches) draw(t0 + 9000);
  }

  function resize() {
    var r = HOST.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    W = Math.round(r.width * DPR);
    H = Math.round(r.height * DPR);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    W = r.width; H = r.height; /* логика в CSS-пикселях */
    build();
    draw(performance.now());
    kick();
  }

  window.addEventListener('scroll', function () {
    scrollY = window.pageYOffset || 0;
  }, { passive: true });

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

  if (document.readyState !== 'loading') resize();
  else document.addEventListener('DOMContentLoaded', resize);
  window.addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(HOST);

  new MutationObserver(function () {
    /* смена темы: перекрасить частицы под новую палитру */
    var pal = P[theme()];
    for (var i = 0; i < parts.length; i++) {
      parts[i].c = pal.dots[(Math.random() * pal.dots.length) | 0];
    }
    kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  reduceMQ.addEventListener
    ? reduceMQ.addEventListener('change', kick)
    : reduceMQ.addListener(kick);
})();
