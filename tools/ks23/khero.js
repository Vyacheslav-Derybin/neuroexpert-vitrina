/* Главная КС-2/КС-3 — hero «Кс2 / Кс3 — полный комплект».
   По ТЗ TZ_Kc2_Kc3_hero.md: Canvas 2D + Inline SVG + DOM, без библиотек.
   Детерминированный хеш, стоп после 6.5 с, reduced-motion = финальный кадр.
   Сцена 1920×1080, масштабируется под контейнер (16:9). */
(function () {
  'use strict';

  var hero = document.querySelector('.khero');
  var stage = document.querySelector('.khero-stage');
  var cv = document.getElementById('kcv');
  if (!hero || !stage || !cv) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.innerWidth < 1024) return;

  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var W = 1920, H = 1080;
  cv.width = W * DPR; cv.height = H * DPR;
  var ctx = cv.getContext('2d');
  ctx.scale(DPR, DPR);

  var Stage = {
    hash: function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); },
    prog: function (t, a, b) { return Math.min(1, Math.max(0, (t - a) / (b - a))); },
    lerp: function (a, b, k) { return a + (b - a) * k; },
    ease: {
      out: function (p) { return 1 - Math.pow(1 - p, 3); },
      inOut: function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    }
  };
  var H1 = Stage.hash;
  var P = [], bodies = [], ready = false, SPR = {};
  var t0 = 0, raf = 0, finished = false, lastFit = 0;

  function sprite(r, kind) {
    var s = Math.ceil(r * 2 * 4 + 8), c = document.createElement('canvas');
    c.width = c.height = s;
    var g = c.getContext('2d'), m = s / 2, R = r * 4;
    if (kind === 'sphere' || kind === 'hi') {
      if (kind === 'sphere') {
        var sh = g.createRadialGradient(m + R * .25, m + R * .45, 0, m + R * .25, m + R * .45, R * 1.15);
        sh.addColorStop(0, 'rgba(40,46,56,.45)'); sh.addColorStop(1, 'rgba(40,46,56,0)');
        g.fillStyle = sh; g.beginPath(); g.arc(m + R * .25, m + R * .45, R * 1.15, 0, 7); g.fill();
        var gr = g.createRadialGradient(m - R * .35, m - R * .4, R * .05, m, m, R);
        gr.addColorStop(0, '#fbfcfd'); gr.addColorStop(.35, '#d9dce1'); gr.addColorStop(.75, '#9ea3ab'); gr.addColorStop(1, '#6c717a');
        g.fillStyle = gr; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
      } else {
        var hg = g.createRadialGradient(m - R * .2, m - R * .25, 0, m, m, R);
        hg.addColorStop(0, 'rgba(255,255,255,1)'); hg.addColorStop(.6, 'rgba(255,255,255,.55)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = hg; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
      }
    } else {
      g.translate(m, m);
      g.fillStyle = 'rgba(40,46,56,.35)';
      g.beginPath(); g.moveTo(R * .2, -R + R * .4); g.lineTo(R + R * .2, R * .4); g.lineTo(R * .2, R + R * .4); g.lineTo(-R + R * .2, R * .4); g.fill();
      var f = [['#f4f5f7', [0, -R], [R, 0], [0, 0]], ['#c3c7cd', [R, 0], [0, R], [0, 0]], ['#8d929a', [0, R], [-R, 0], [0, 0]], ['#e2e4e8', [-R, 0], [0, -R], [0, 0]]];
      for (var fi = 0; fi < f.length; fi++) {
        g.fillStyle = f[fi][0]; g.beginPath(); g.moveTo.apply(g, f[fi][1]); g.lineTo.apply(g, f[fi][2]); g.lineTo.apply(g, f[fi][3]); g.fill();
      }
    }
    return c;
  }

  function sampleLine(text, cx, top, targetW, spacing, base, idx0, fontW) {
    var oc = document.createElement('canvas'); oc.width = W; oc.height = 400;
    var g = oc.getContext('2d');
    var fs = 200; g.font = fontW + ' ' + fs + 'px M';
    fs = fs * targetW / g.measureText(text).width;
    g.font = fontW + ' ' + fs + 'px M';
    g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
    var m = g.measureText(text); var asc = m.actualBoundingBoxAscent;
    var x0 = cx - m.width / 2, by = asc + 40;
    g.fillText(text, x0, by);
    var img = g.getImageData(0, 0, W, 400).data;
    function A(x, y) { x = Math.round(x); y = Math.round(y); return (x < 0 || y < 0 || x >= W || y >= 400) ? 0 : img[(y * W + x) * 4 + 3]; }
    var pts = [], row = 0;
    for (var y = 0; y < 400; y += spacing * 0.866, row++) {
      for (var x = (row % 2) * spacing / 2; x < W; x += spacing) {
        if (A(x, y) > 140) {
          var e = Math.min(A(x + spacing, y), A(x - spacing, y), A(x, y + spacing), A(x, y - spacing)) < 60;
          pts.push([x, y, e]);
        }
      }
    }
    var minX = Math.min.apply(null, pts.map(function (p) { return p[0]; }));
    var maxX = Math.max.apply(null, pts.map(function (p) { return p[0]; }));
    var yoff = top - (by - asc);
    pts.forEach(function (p, k) {
      var i = idx0 + k, h = H1(i * 3 + 1), h2 = H1(i * 3 + 2), h3 = H1(i * 7 + 5);
      var side = h < 0.5 ? -1 : 1, ang = (side < 0 ? Math.PI : 0) + (h2 - 0.5) * 1.9, rad = 1050 + H1(i * 17 + 9) * 500;
      var sx = W / 2 + Math.cos(ang) * rad, sy = H * 0.45 + Math.sin(ang) * rad * 0.55;
      var frag = p[2] && h3 < 0.55;
      var L = base + h3 * 0.7 + 0.25 * (p[0] - minX) / (maxX - minX + 1);
      var D = (spacing > 4.5 ? 1.25 : 1.05) + H1(i * 11 + 3) * 0.45;
      P.push({ tx: p[0], ty: p[1] + yoff, sx: sx, sy: sy, L: L, D: D, frag: frag, ph: h2 * 6.283, dep: 0.55 + h * 0.9, bend: (H1(i * 13 + 7) - 0.5) * 0.7, rot: (h2 - 0.5) * 9, r: spacing * 0.43 });
    });
    var lockEnd = 0;
    for (var q = idx0; q < P.length; q++) lockEnd = Math.max(lockEnd, P[q].L + P[q].D);
    bodies.push({ text: text, font: fontW + ' ' + fs + 'px M', x: x0, y: by + yoff, start: base + 1.45, end: lockEnd });
    return pts.length;
  }

  function build() {
    var n = 0;
    n += sampleLine('Кс2', 962, 275, 345, 5.2, -0.55, n, 600);
    n += sampleLine('Кс3', 962, 438, 345, 5.2, -0.35, n, 600);
    n += sampleLine('полный комплект', 960, 652, 1132, 3.6, 0.85, n, 600);
    SPR.s52 = sprite(5.2 * 0.43, 'sphere'); SPR.s36 = sprite(3.6 * 0.43, 'sphere');
    SPR.f52 = sprite(5.2 * 0.5, 'frag'); SPR.f36 = sprite(3.6 * 0.5, 'frag');
    SPR.h52 = sprite(5.2 * 0.6, 'hi'); SPR.h36 = sprite(3.6 * 0.6, 'hi');
    ready = true;
  }

  function inOut(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      if (t < p.L) continue;
      var lp = Stage.prog(t, p.L, p.L + p.D);
      var e = Stage.ease.out(lp);
      var x = Stage.lerp(p.sx, p.tx, e), y = Stage.lerp(p.sy, p.ty, e);
      var sc = 1 + (1.6 + 1.1 * p.dep) * (1 - e);
      var rot = p.rot * (1 - e);
      var k = Math.max(0, t - (p.L + p.D));
      var mag = 2.2 * Math.exp(-16 * k) * Math.sin(38 * k);
      x += Math.cos(p.ph) * mag; y += Math.sin(p.ph) * mag * 0.6;
      // гранёные фрагменты
      if (p.frag) {
        if (e < 1) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
          ctx.drawImage(SPR.f52, -p.r * 4 / 2, -p.r * 4 / 2, p.r * 4, p.r * 4);
          ctx.restore();
        } else {
          ctx.drawImage(SPR.f52, x - p.r * 2, y - p.r * 2, p.r * 4, p.r * 4);
        }
      } else {
        if (e < 1) {
          ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
          ctx.drawImage(SPR.s52, -p.r * 2, -p.r * 2, p.r * 4, p.r * 4);
          ctx.restore();
        } else {
          ctx.drawImage(SPR.s52, x - p.r * 2, y - p.r * 2, p.r * 4, p.r * 4);
        }
      }
    }
    // тело букв
    for (var b = 0; b < bodies.length; b++) {
      var B = bodies[b];
      var v = Stage.prog(t, B.start, B.end);
      if (v > 0 && v < 1) {
        ctx.save();
        ctx.globalAlpha = inOut(v);
        ctx.font = B.font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#8f949c'; ctx.shadowColor = 'rgba(60,66,78,.28)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 12;
        ctx.fillText(B.text, B.x + 2, B.y + 5);
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.fillStyle = '#a9adb4'; ctx.fillText(B.text, B.x + 1, B.y + 2.5);
        ctx.fillStyle = '#c9ccd1'; ctx.fillText(B.text, B.x, B.y);
        ctx.restore();
      } else if (v >= 1) {
        ctx.save();
        ctx.font = B.font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#c9ccd1'; ctx.fillText(B.text, B.x, B.y);
        ctx.fillStyle = '#a9adb4'; ctx.fillText(B.text, B.x + 1, B.y + 2.5);
        ctx.restore();
      }
    }
    // блик
    var z = Stage.prog(t, 3.25, 4.15);
    if (z > 0 && z < 1) {
      var c = Stage.lerp(200, 2400, Stage.ease.inOut(z));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var i2 = 0; i2 < P.length; i2++) {
        var q = P[i2];
        var u = q.tx + 0.45 * q.ty;
        var a = Math.exp(-Math.pow(u - c, 2) / (2 * 150 * 150));
        if (a > 0.02) ctx.drawImage(SPR.h52, q.tx - q.r * 3, q.ty - q.r * 3, q.r * 6, q.r * 6);
      }
      ctx.restore();
    }
  }

  function fit() {
    var w = hero.clientWidth;
    if (!w || w === lastFit) return;
    lastFit = w;
    var k = w / W;
    stage.style.transform = 'scale(' + k + ')';
  }

  function paintFinal() {
    frame(4.2 + 3);
    hero.classList.add('ready');
  }

  function loop(now) {
    var t = (now - t0) / 1000;
    frame(t);
    if (t >= 6.5) {
      finished = true;
      hero.classList.add('ready');
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (finished) return;
    t0 = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (finished) return;
    cancelAnimationFrame(raf);
  }

  function boot() {
    if (!ready) return;
    fit();
    window.addEventListener('resize', fit, { passive: true });
    if (reduce) {
      paintFinal();
      return;
    }
    start();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    }, { passive: true });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.load('600 200px M');
    document.fonts.load('400 30px M');
    document.fonts.ready.then(function () { build(); boot(); }).catch(function () { build(); boot(); });
    setTimeout(function () { if (!ready) { build(); boot(); } }, 1800);
  } else {
    build(); boot();
  }
})();
