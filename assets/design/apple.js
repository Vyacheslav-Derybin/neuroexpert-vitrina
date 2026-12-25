/* Apple Engineering Layer — микродвижения.
   Инжектит световые сферы в герой/первую секцию и добавляет
   лёгкий параллакс за курсором. Только transform, rAF,
   отключается при prefers-reduced-motion или на тач-устройствах.
   Живой фон героя (canvas) — отдельный live.js, грузится только
   там, где есть герой; CSP script-src 'self' его не мешает. */
(function () {
  'use strict';
  if (document.querySelector('.hero, .page-hero, main > section:first-of-type:not(.hv)')) {
    var ls = document.createElement('script');
    ls.src = '/assets/design/live.js?v=20261225a';
    ls.defer = true;
    document.head.appendChild(ls);
  }
}());
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  var HERO = document.querySelector('.hero, .page-hero, main > section:first-of-type:not(.hv)');
  if (!HERO) return;

  var orbs = [];
  var colors = ['a', 'b', 'c'];
  for (var i = 0; i < colors.length; i++) {
    var o = document.createElement('div');
    o.className = 'au-orb ' + colors[i];
    o.setAttribute('aria-hidden', 'true');
    HERO.appendChild(o);
    orbs.push({ el: o, depth: 0.04 + i * 0.03, x: 0, y: 0 });
  }

  var raf = null;
  var tx = 0, ty = 0, cx = 0, cy = 0;

  function onMove(e) {
    var r = HERO.getBoundingClientRect();
    tx = (e.clientX - r.left - r.width / 2) / r.width;
    ty = (e.clientY - r.top - r.height / 2) / r.height;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function tick() {
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    for (var i = 0; i < orbs.length; i++) {
      var b = orbs[i];
      b.el.style.transform =
        'translate3d(calc(-50% + ' + (cx * b.depth * 120) + 'px), calc(-50% + ' + (cy * b.depth * 120) + 'px),0)';
    }
    raf = null;
  }

  HERO.addEventListener('pointermove', onMove, { passive: true });
})();
