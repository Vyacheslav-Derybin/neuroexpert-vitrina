/* Лёгкий заголовок витрины: h1 видим сразу (LCP не ждёт шрифтов и canvas-интро).
   После загрузки шрифтов включает CSS-цикл букв (.wf-live) и меряет расстояния
   между буквами для перелёта иконок. Без canvas и без постоянного rAF-цикла. */
(() => {
  "use strict";

  const h1 = document.getElementById("fin-title");
  if (!h1) return;

  let started = false;

  const measureLegs = () => {
    const actors = h1.querySelectorAll(".wf-letter");
    if (actors.length !== 3) return;
    const centers = Array.from(actors, a => a.offsetLeft + a.offsetWidth / 2);
    h1.style.setProperty("--leg1", (centers[1] - centers[0]) + "px");
    h1.style.setProperty("--leg2", (centers[2] - centers[1]) + "px");
  };

  const start = () => {
    if (started) return;
    started = true;
    h1.classList.add("is-ready", "wf-live");
    measureLegs();
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start).catch(start);
    setTimeout(start, 400);
  } else {
    setTimeout(start, 150);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureLegs).catch(() => {});
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(measureLegs).observe(h1);
  } else {
    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measureLegs, 120);
    }, { passive: true });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      h1.classList.toggle("wf-rest", !entries[0].isIntersecting);
    }, { threshold: 0.05 }).observe(h1);
  }

  document.addEventListener("visibilitychange", () => {
    h1.classList.toggle("wf-rest", document.hidden);
  });
})();
