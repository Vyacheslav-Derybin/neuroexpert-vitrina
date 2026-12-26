/* ai-deryabin.ru — главная: шапка, 3D-карусель-кольцо, живые блоки, быстрый конструктор заявки. */
(() => {
  "use strict";

  /* ── Шапка: три колонки, компактный режим, мобильное меню, активный якорь ── */

  const head = document.querySelector(".fin-head");
  const headIn = head ? head.querySelector(".fin-head-in") : null;
  const finNav = head ? head.querySelector(".fin-nav") : null;
  const burger = document.querySelector(".fin-burger");
  const mnav = document.getElementById("fin-mnav");
  const html = document.documentElement;

  const headHeight = () => (head ? Math.round(head.getBoundingClientRect().height) : 0);
  const instantScroll = (y) => {
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    if (prev) html.style.scrollBehavior = prev;
    else html.style.scrollBehavior = "";
  };

  const syncHeadVars = () => {
    html.style.setProperty("--fin-head-h", headHeight() + "px");
  };

  if (head) {
    const onHeadScroll = () => head.classList.toggle("is-stuck", window.scrollY > 12);
    onHeadScroll();
    window.addEventListener("scroll", onHeadScroll, { passive: true });
  }

  let menuOpen = false;
  let lockY = 0;
  let menuTimer = 0;
  let lastMenuTrigger = null;

  const menuFocusables = () =>
    mnav ? Array.from(mnav.querySelectorAll('a[href], button:not([disabled]):not([hidden])')).filter((el) => el.offsetParent !== null) : [];

  const updateMnavMetrics = () => {
    if (!mnav || !head) return;
    const top = Math.round(head.getBoundingClientRect().bottom + 8);
    const vh = Math.round((window.visualViewport && window.visualViewport.height) || window.innerHeight);
    const maxH = Math.max(140, vh - top - 12);
    mnav.style.setProperty("--fin-mnav-top", top + "px");
    mnav.style.maxHeight = maxH + "px";
  };

  const lockScroll = () => {
    lockY = window.scrollY || window.pageYOffset || 0;
    html.classList.add("fin-menu-open");
    document.body.style.position = "fixed";
    document.body.style.top = "-" + lockY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
  };

  const unlockScroll = () => {
    html.classList.remove("fin-menu-open");
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    instantScroll(lockY);
  };

  const setMenu = (open, restoreFocus) => {
    if (!burger || !mnav || open === menuOpen) return;
    clearTimeout(menuTimer);
    if (open) {
      menuOpen = true;
      lastMenuTrigger = document.activeElement && document.activeElement !== document.body ? document.activeElement : burger;
      lockScroll();
      updateMnavMetrics();
      mnav.hidden = false;
      mnav.classList.remove("is-closing");
      mnav.classList.add("is-open");
      burger.setAttribute("aria-expanded", "true");
      burger.setAttribute("aria-label", "Закрыть меню");
      const first = menuFocusables()[0];
      if (first) {
        try { first.focus({ preventScroll: true }); } catch (_) { first.focus(); }
      }
    } else {
      menuOpen = false;
      mnav.classList.remove("is-open");
      mnav.classList.add("is-closing");
      burger.setAttribute("aria-expanded", "false");
      burger.setAttribute("aria-label", "Открыть меню");
      menuTimer = setTimeout(() => {
        if (!menuOpen) {
          mnav.hidden = true;
          mnav.classList.remove("is-closing");
        }
      }, 160);
      unlockScroll();
      if (restoreFocus) {
        const target = lastMenuTrigger && document.contains(lastMenuTrigger) && lastMenuTrigger.offsetParent !== null ? lastMenuTrigger : burger;
        try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
      }
    }
  };

  if (burger && mnav) {
    burger.addEventListener("click", () => setMenu(!menuOpen, false));
    mnav.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) setMenu(false, false);
    });
    document.addEventListener("keydown", (e) => {
      if (!menuOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setMenu(false, true);
        return;
      }
      if (e.key !== "Tab") return;
      const list = (burger ? [burger] : []).concat(menuFocusables());
      if (!list.length) return;
      const idx = list.indexOf(document.activeElement);
      e.preventDefault();
      const next = idx === -1 ? (e.shiftKey ? list.length - 1 : 0) : (idx + (e.shiftKey ? -1 : 1) + list.length) % list.length;
      list[next].focus();
    });
    document.addEventListener("click", (e) => {
      if (!menuOpen) return;
      if (!mnav.contains(e.target) && !burger.contains(e.target)) setMenu(false, true);
    });
    const onViewport = () => {
      if (menuOpen) {
        if (getComputedStyle(burger).display === "none") setMenu(false, false);
        else updateMnavMetrics();
      }
    };
    window.addEventListener("resize", onViewport);
    window.addEventListener("orientationchange", () => setTimeout(onViewport, 120));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onViewport);
  }

  /* Подгонка шапки: сначала сокращаем подпись автора, затем переходим в компактный режим. */
  const fitHead = () => {
    if (!head || !headIn || !finNav) return;
    if (window.innerWidth <= 1080) {
      head.classList.remove("is-tight");
      head.classList.add("is-compact");
      syncHeadVars();
      updateMnavMetrics();
      return;
    }
    const measure = () => {
      const logo = headIn.querySelector(".fin-logo");
      const id = headIn.querySelector(".fin-id");
      const links = finNav.querySelectorAll("a");
      if (!logo || !id || !links.length) return 0;
      const navW = links[links.length - 1].getBoundingClientRect().right - links[0].getBoundingClientRect().left;
      const style = getComputedStyle(headIn);
      const available = headIn.clientWidth - parseFloat(style.paddingLeft || 0) - parseFloat(style.paddingRight || 0);
      const gap = parseFloat(style.columnGap || style.gap || 14) || 14;
      const need = logo.getBoundingClientRect().width + navW + id.getBoundingClientRect().width + gap * 2;
      return need - available;
    };
    head.classList.remove("is-tight", "is-compact");
    void headIn.offsetWidth;
    if (measure() > 0.5) {
      head.classList.add("is-tight");
      void headIn.offsetWidth;
      if (measure() > 0.5) {
        head.classList.remove("is-tight");
        head.classList.add("is-compact");
      }
    }
    syncHeadVars();
    updateMnavMetrics();
  };

  let fitRaf = 0;
  const scheduleFit = () => {
    if (fitRaf) return;
    fitRaf = requestAnimationFrame(() => {
      fitRaf = 0;
      fitHead();
    });
  };
  if (head) {
    scheduleFit();
    window.addEventListener("resize", scheduleFit);
    window.addEventListener("load", scheduleFit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit).catch(() => {});
    if ("ResizeObserver" in window && headIn) {
      new ResizeObserver(() => { syncHeadVars(); scheduleFit(); }).observe(headIn);
    }
  }

  /* Активный пункт для якорей главной: считается по видимой секции, при #about снимается. */
  const trackedNav = Array.from(document.querySelectorAll('.fin-nav a[href^="#"], .fin-mnav a[href^="#"]'))
    .map((a) => ({ a, sec: document.getElementById(a.getAttribute("href").slice(1)) }))
    .filter((x) => x.sec);
  if (trackedNav.length) {
    let navRaf = 0;
    const updateActive = () => {
      navRaf = 0;
      const hh = headHeight();
      const line = hh + Math.min(240, Math.round(window.innerHeight * 0.28));
      let active = null;
      // #quick-audit вложен в #about: на якоре #quick-audit подсвечивается сам аудит,
      // на #about и при обычной прокрутке по секции about пункт снимается.
      if (location.hash === "#quick-audit") {
        const q = document.getElementById("quick-audit");
        if (q) {
          const qr = q.getBoundingClientRect();
          if (qr.top >= hh - 60 && qr.top <= hh + 100 && qr.bottom > hh) {
            const link = trackedNav.find((x) => x.a.getAttribute("href") === "#quick-audit" && !x.a.closest(".fin-mnav")) || trackedNav.find((x) => x.a.getAttribute("href") === "#quick-audit");
            active = link ? link.a : null;
          }
        }
      }
      if (!active) {
        trackedNav.forEach((item) => {
          const r = item.sec.getBoundingClientRect();
          if (r.top <= line && r.bottom > line) active = item.a;
        });
        const about = document.getElementById("about");
        if (active && about) {
          const ar = about.getBoundingClientRect();
          if (ar.top <= line && ar.bottom > line) active = null;
        }
      }
      trackedNav.forEach((item) => {
        if (item.a === active) item.a.setAttribute("aria-current", "true");
        else item.a.removeAttribute("aria-current");
      });
    };
    const scheduleActive = () => {
      if (!navRaf) navRaf = requestAnimationFrame(updateActive);
    };
    window.addEventListener("scroll", scheduleActive, { passive: true });
    window.addEventListener("resize", scheduleActive);
    window.addEventListener("load", scheduleActive);
    window.addEventListener("hashchange", () => setTimeout(scheduleActive, 30));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleActive).catch(() => {});
    updateActive();
  }

  /* ── 3D-карусель-кольцо ────────────────────────────── */

  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const viewport = carousel.querySelector("[data-viewport]");
    const track = carousel.querySelector("[data-track]");
    const slides = Array.from(track ? track.children : []);
    const count = carousel.querySelector("[data-count]");
    const prev = carousel.querySelector("[data-prev]");
    const next = carousel.querySelector("[data-next]");
    const ticks = carousel.querySelector("[data-ticks]");
    const tickBtns = [];
    const n = slides.length;
    let index = 0;
    let dragStart = 0;
    let dragDelta = 0;
    let dragging = false;
    let suppressClick = false;

    if (n) {
      const pad = (v) => String(v).padStart(2, "0");

      // Реальный путь каждой карточки — прямо из её ссылки.
      slides.forEach((slide) => {
        const card = slide.querySelector(".fin-card");
        const body = card && card.querySelector(".fin-body");
        if (!card || !body || body.querySelector(".fin-path")) return;
        const a = card.matches("a") ? card : card.querySelector("a[href]");
        const u = new URL(a ? a.getAttribute("href") : "/", location.href);
        let label = u.origin === location.origin ? u.pathname + u.hash : u.host + u.pathname;
        label = label.replace(/\/$/, "") || "/";
        const path = document.createElement("span");
        path.className = "fin-path";
        path.textContent = label;
        body.appendChild(path);
        card.querySelectorAll("img").forEach((img) => {
          img.draggable = false;
        });
      });

      if (ticks) {
        slides.forEach((slide, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "fin-tick";
          const titleEl = slide.querySelector("h3");
          const label = slide.getAttribute("aria-label") || "Слайд " + (i + 1);
          b.setAttribute("aria-label", label);
          if (titleEl && titleEl.textContent.trim()) {
            b.title = titleEl.textContent.trim();
          }
          b.addEventListener("click", () => {
            go(0, i);
          });
          ticks.appendChild(b);
          tickBtns.push(b);
        });
      }

      const TWO_PI = 2 * Math.PI;
      const rad2deg = (r) => (r * 180) / Math.PI;
      const STEP_DEG = 360 / n;
      // Непрерывный ход: 8 карточек за 56 секунд. Скорость в градусах/мс.
      const speed = STEP_DEG / 7000;
      const links = slides.map(slide => Array.from(slide.querySelectorAll('a[href]')));
      const loadSlideImages = (slide) => {
        if (!slide) return;
        slide.querySelectorAll("img[data-src], img[data-srcset]").forEach((img) => {
          if (img.dataset.srcset) {
            img.srcset = img.dataset.srcset;
            img.removeAttribute("data-srcset");
          }
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute("data-src");
          }
        });
      };
      const hydrateNeighborhood = (center, immediate) => {
        if (!n) return;
        const run = () => {
          const indexes = [center, (center - 1 + n) % n, (center + 1) % n];
          indexes.forEach((i) => {
            const slide = slides[i];
            if (!slide) return;
            const primary = slide.querySelector(".fin-shot img");
            if (primary) primary.fetchPriority = i === center ? "high" : "low";
            loadSlideImages(slide);
          });
        };
        if (immediate) run();
        else if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 1400 });
        else setTimeout(run, 320);
      };
      const concealed = new Array(n);
      const lastOpacity = new Array(n);
      const lastZ = new Array(n);
      let front = -1;
      if (count) count.setAttribute('aria-live', 'off');

      const ringR = () => {
        // Нормируем радиус по ширине карточки и шагу кольца, не экрана.
        return Math.max(1, slides[0].offsetWidth * 0.945 / Math.sin(TWO_PI / n));
      };

      let R = 470;
      let prefersReduce = false;
      try { prefersReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}

      const savedState = (() => { try { return JSON.parse(sessionStorage.getItem("sv_carousel_v1") || "null") || {}; } catch (_) { return {}; } })();
      let startIdx = parseInt(carousel.dataset.start || "0", 10) || 0;
      if (Number.isInteger(savedState.index)) startIdx = savedState.index;
      startIdx = Math.min(n - 1, Math.max(0, startIdx));
      index = startIdx;
      let spin = -startIdx * STEP_DEG;
      let stateReady = false;
      function persistState() {
        if (!stateReady) return;
        try {
          const pauseEl = carousel.querySelector("[data-pause]");
          const sectorEl = document.querySelector("[data-sector]");
          const nicheEl = document.querySelector("[data-niche-input]");
          sessionStorage.setItem("sv_carousel_v1", JSON.stringify({
            index,
            paused: !!(pauseEl && pauseEl.getAttribute("aria-pressed") === "true"),
            sector: sectorEl ? sectorEl.value : "general",
            niche: nicheEl && nicheApplied ? nicheEl.value.trim().slice(0, 80) : ""
          }));
        } catch (_) {}
      }
      let spinRAF = null;
      let animRAF = null;
      let lastFrame = null;
      let keyboard = false;

      const holds = new Set();
      const hold = (why, on) => {
        if (on) holds.add(why); else holds.delete(why);
        if (holds.size) spinStop();
        else spinStart();
      };

      const applyTrack = (deg) => {
        track.style.transform = `translateZ(${-R}px) rotateY(${deg}deg)`;
      };

      // Угловая дистанция карточки i от фронтальной точки при угле кольца deg (в единицах шага 0..n/2)
      const angularStepsFromFront = (i, deg) => {
        const a = i * STEP_DEG;
        let diff = ((a + deg) % 360 + 540) % 360 - 180;
        return Math.abs(diff) / STEP_DEG;
      };

      // Позиция карточки i на кольце + billboard-компенсация + лёгкий масштаб переднего плана
      const slideTransform = (i, deg, stepDist) => {
        const a = i * STEP_DEG;
        const t = Math.min(1, stepDist);
        const scale = 1 - t*t*(3 - 2*t)*0.12;
        const yaw = -Math.sin((deg + a) * Math.PI / 180) * 22;
        return (
          "translate(-50%,-50%) rotateY(" +
          a.toFixed(2) +
          "deg) translateZ(" +
          R.toFixed(1) +
          "px) rotateY(" +
          (yaw - deg - a).toFixed(3) +
          "deg) scale(" +
          scale.toFixed(3) +
          ")"
        );
      };

      const indexOfSpin = (deg) => {
        const a = ((-deg % 360) + 360) % 360;
        return Math.round(a / STEP_DEG) % n;
      };

      const syncIndicators = () => {
        tickBtns.forEach((b, i) => {
          if (i === index) b.setAttribute("aria-current", "true");
          else b.removeAttribute("aria-current");
        });
        if (count) count.textContent = `${pad(index + 1)} / ${pad(n)}`;
      };

      // Непрерывное обновление глубины, резкости и прозрачности для заданного угла deg
      const updateSlidesForAngle = (deg) => {
        const activeIdx = indexOfSpin(deg);
        slides.forEach((slide, i) => {
          const dist = angularStepsFromFront(i, deg);
          const hidden = dist >= 2;
          if (front !== activeIdx) {
            links[i].forEach((a) => { a.tabIndex = i === activeIdx ? 0 : -1; });
            slide.classList.toggle('is-active', i === activeIdx);
          }
          if (concealed[i] !== hidden) {
            concealed[i] = hidden;
            slide.inert = hidden;
            slide.setAttribute('aria-hidden', String(hidden));
            if (hidden) slide.style.opacity = '0';
          }
          if (hidden) return;
          slide.style.transform = slideTransform(i, deg, dist);
          const side = Math.min(1,dist);
          const fade = Math.max(0,dist-1);
          const op = ((1 - side*side*0.16)*(1 - fade*fade*(3-2*fade))).toFixed(3);
          if (lastOpacity[i] !== op) {
            lastOpacity[i] = op;
            slide.style.opacity = op;
          }
          const zi = String(Math.round((n-dist)*10));
          if (lastZ[i] !== zi) {
            lastZ[i] = zi;
            slide.style.zIndex = zi;
          }
        });

        if (front !== activeIdx) {
          front = activeIdx;
          hydrateNeighborhood(activeIdx, false);
        }
        if (activeIdx !== index) {
          index = activeIdx;
          syncIndicators();
          persistState();
        }
      };

      const render = (extra = 0, animate = true) => {
        R = ringR();
        applyTrack(spin);
        updateSlidesForAngle(spin);
        syncIndicators();
        if (!animate) viewport.classList.add("is-drag");
        else viewport.classList.remove("is-drag");
      };

      const spinStop = () => {
        if (spinRAF !== null) cancelAnimationFrame(spinRAF);
        spinRAF = null;
        lastFrame = null;
        if (!animRAF) viewport.classList.remove('is-spin');
      };

      const animStop = () => {
        if (animRAF) { cancelAnimationFrame(animRAF); animRAF = null; }
      };

      const advance = now => {
        spinRAF = requestAnimationFrame(advance);
        // Автовращение: 30 кадров/с вместо 60 — вдвое меньше пересчёта стилей,
        // визуально ход кольца не меняется.
        if (lastFrame !== null && now - lastFrame < 30) return;
        const dt = lastFrame === null ? 0 : Math.min(80, Math.max(0, now - lastFrame));
        lastFrame = now;
        spin = (spin - dt * speed) % 360;
        applyTrack(spin);
        updateSlidesForAngle(spin);
      };
      const spinStart = () => {
        if (n < 2 || prefersReduce || holds.size || animRAF || dragging || spinRAF !== null) return;
        viewport.classList.add('is-spin');
        lastFrame = null;
        spinRAF = requestAnimationFrame(advance);
      };

      // Магнитный доворот кратчайшим путём по дуге
      const shortestTargetSpin = (targetIdx) => {
        const desiredMod = (-targetIdx * STEP_DEG) % 360;
        let delta = ((desiredMod - spin) % 360 + 540) % 360 - 180;
        return spin + delta;
      };

      // Синхронная плавная интерполяция трека и billboard-карточек (без перекоса)
      const animateToSpin = (targetSpin, duration = 520) => {
        animStop();
        spinStop();
        if (prefersReduce) {
          spin = targetSpin;
          applyTrack(spin);
          updateSlidesForAngle(spin);
          return;
        }
        const fromSpin = spin;
        const delta = targetSpin - fromSpin;
        if (Math.abs(delta) < 0.05) {
          spin = targetSpin;
          applyTrack(spin);
          updateSlidesForAngle(spin);
          spinStart();
          return;
        }
        viewport.classList.add("is-spin");
        const startT = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - startT) / duration);
          const ease = 1 - Math.pow(1 - p, 3);
          spin = fromSpin + delta * ease;
          applyTrack(spin);
          updateSlidesForAngle(spin);
          if (p < 1) {
            animRAF = requestAnimationFrame(step);
          } else {
            animRAF = null;
            spin = ((spin % 360) + 360) % 360;
            if (spin > 180) spin -= 360;
            applyTrack(spin);
            updateSlidesForAngle(spin);
            viewport.classList.remove('is-spin');
            spinStart();
          }
        };
        animRAF = requestAnimationFrame(step);
      };

      const go = (dir, to = null) => {
        if (viewport.contains(document.activeElement) && document.activeElement !== viewport) viewport.focus({preventScroll:true});
        const cur = indexOfSpin(spin);
        const ni = to == null ? (cur + dir + n) % n : ((to % n) + n) % n;
        const target = shortestTargetSpin(ni);
        animateToSpin(target);
      };

      const inViewport = (el) => !!(el && el.closest && el.closest(".fin-viewport"));
      carousel.addEventListener("focusin", (e) => hold("focus", inViewport(e.target)));
      carousel.addEventListener("focusout", (e) => { if (!inViewport(e.relatedTarget)) hold("focus", false); });
      document.addEventListener("visibilitychange", () => hold("hidden", document.hidden));
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((en) => hold("offscreen", !en[0].isIntersecting), { threshold: 0 }).observe(viewport);
      }
      const pauseBtn = carousel.querySelector("[data-pause]");
      if (pauseBtn) {
        if (prefersReduce) pauseBtn.hidden = true;
        if (savedState.paused) {
          pauseBtn.setAttribute("aria-pressed", "true");
          pauseBtn.setAttribute("aria-label", "Включить вращение");
          hold('user', true);
        }
        pauseBtn.addEventListener("click", () => {
          const on = !holds.has("user");
          pauseBtn.setAttribute("aria-pressed", String(on));
          pauseBtn.setAttribute("aria-label", on ? "Включить вращение" : "Остановить вращение");
          if (!on) hold('focus', false);
          hold('user', on);
          persistState();
        });
      }

      const sectorSelect = document.querySelector("[data-sector]");
      const nicheWrap = document.querySelector("[data-niche-wrap]");
      const nicheInput = document.querySelector("[data-niche-input]");
      const nicheApply = document.querySelector("[data-niche-apply]");
      const nicheNote = document.querySelector("[data-niche-note]");
      const serviceSlides = new Map(slides.map((slide) => [slide.dataset.service, slide]));
      let cardsData = null;
      let readTimer = 0;
      let nicheApplied = !!(savedState.niche && savedState.sector === "other");
      const pauseForRead = () => {
        hold("read", true);
        clearTimeout(readTimer);
        readTimer = setTimeout(() => hold("read", false), 9000);
      };
      const demos = [...document.querySelectorAll('#tasks .fin-task')];
      const grid = demos[0]?.parentNode;
      const originalCase = document.querySelector('#verify');
      const caseLead = document.querySelector('#reviews .fin-sec-lead');
      const originalLead = caseLead?.textContent;
      const demoCase = originalCase?.cloneNode(true);
      function personalizeOffers(sec) {
        const plans = window.DySectorPlans;
        if (!plans) return;
        const [prefix, service] = plans.profile(sec);
        const first = demos.find(a => new URL(a.href).pathname.startsWith('/showcase/' + prefix + '-'));
        const ordered = first ? [first, ...demos.filter(a => a !== first)] : demos;
        ordered.forEach(a => {
          const u = new URL(a.href); u.searchParams.set('sector', sec);
          a.href = u.pathname + u.search; grid.append(a);
        });
        document.querySelectorAll('.fin-plan').forEach(el => {
          const a = el.querySelector('.fin-plan-btn'), u = new URL(a.href);
          const pkg = u.searchParams.get('package');
          u.searchParams.set('sector', sec); u.searchParams.set('service', service);
          a.href = u.pathname + u.search + u.hash;
          el.querySelector('.fin-plan-desc').textContent = plans.description(sec, pkg);
        });
        if (originalCase && demoCase && caseLead) {
          if (sec === 'general') {
            if (demoCase.isConnected) demoCase.replaceWith(originalCase);
            caseLead.textContent = originalLead;
          } else if (first) {
            demoCase.querySelector('.fin-case-kicker').textContent = 'Демонстрация / тестовые данные';
            demoCase.querySelector('h3').textContent = first.querySelector('h3').textContent;
            demoCase.querySelector('.dy-card__text').textContent = 'Попробуйте сценарий на примере. Это демонстрация интерфейса, а не результат клиентского проекта.';
            const link = document.createElement('a'); link.href = first.href; link.textContent = 'Открыть демо';
            demoCase.querySelector('.fin-case-links').replaceChildren(link);
            if (originalCase.isConnected) originalCase.replaceWith(demoCase);
            caseLead.textContent = 'Проверьте подходящий сценарий для своей отрасли на демонстрационных данных.';
          }
        }
      }
      const applySector = (code) => {
        if (!cardsData || !cardsData.cards) return;
        const sec = cardsData.sectors && Object.prototype.hasOwnProperty.call(cardsData.sectors, code) ? code : "general";
        if (sectorSelect) sectorSelect.value = sec;
        cardsData.cards.forEach((card) => {
          const slide = serviceSlides.get(card.id);
          if (!slide || !card.variants) return;
          const variant = card.variants[sec] || card.variants.general;
          if (!variant) return;
          const ex = slide.querySelector("[data-example]");
          if (ex) ex.textContent = variant.text;
          const secLink = slide.querySelector("[data-secondary]");
          const oneAction = !!(variant.duplicate || !variant.href);
          if (secLink) {
            if (oneAction) {
              secLink.style.display = "none";
              secLink.hidden = true;
              secLink.setAttribute("aria-hidden", "true");
              secLink.removeAttribute("href");
              secLink.tabIndex = -1;
            } else {
              secLink.style.display = "";
              secLink.hidden = false;
              secLink.removeAttribute("aria-hidden");
              secLink.removeAttribute("tabindex");
              secLink.textContent = variant.linkLabel;
              const dest = new URL(variant.href, location.href);
              if (dest.origin === location.origin && dest.pathname.startsWith("/showcase/")) dest.searchParams.set("sector", sec);
              secLink.setAttribute("href", dest.href);
            }
          }
          const main = slide.querySelector("[data-primary]");
          if (main) {
            main.setAttribute("href", "/contacts/?service=" + encodeURIComponent(card.id) + "&sector=" + encodeURIComponent(sec) + "#lead");
            if (oneAction && variant.cta) {
              main.textContent = variant.cta;
              main.setAttribute("aria-label", variant.cta);
            } else {
              main.textContent = "Обсудить";
              main.setAttribute("aria-label", "Обсудить услугу «" + card.title + "»");
            }
          }
        });
        const niche = nicheInput ? nicheInput.value.trim().slice(0, 80) : "";
        if (nicheWrap) nicheWrap.hidden = sec !== "other";
        if (nicheApply) nicheApply.hidden = sec !== "other";
        if (nicheNote) {
          nicheNote.hidden = !(sec === "other" && niche);
          nicheNote.textContent = sec === "other" && niche ? "· " + niche : "";
        }
        personalizeOffers(sec);
        const sectorLabel = (cardsData.sectors && cardsData.sectors[sec]) || sec;
        document.dispatchEvent(new CustomEvent("sv:sector-change", { detail: { key: sec, label: sectorLabel } }));
        persistState();
      };
      if (sectorSelect) {
        if (savedState.sector && Object.prototype.hasOwnProperty.call({ general: 1, services: 1, retail: 1, construction: 1, production: 1, logistics: 1, other: 1 }, savedState.sector)) sectorSelect.value = savedState.sector;
        if (savedState.niche && nicheInput) nicheInput.value = String(savedState.niche).slice(0, 80);
        sectorSelect.addEventListener("pointerdown", () => hold("pick", true));
        sectorSelect.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") hold("pick", true); });
        sectorSelect.addEventListener("blur", () => hold("pick", false));
        sectorSelect.addEventListener("change", () => {
          hold("pick", false);
          nicheApplied = false;
          pauseForRead();
          applySector(sectorSelect.value);
          if (sectorSelect.value === "other" && nicheInput) {
            nicheInput.focus({ preventScroll: true });
          }
        });
        if (nicheInput) {
          nicheInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); if (nicheApply) nicheApply.click(); }
          });
        }
        if (nicheApply) {
          nicheApply.addEventListener("click", () => {
            nicheApplied = true;
            pauseForRead();
            applySector("other");
          });
        }
        fetch("/assets/design/cards.ru.json")
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!data || !data.cards) return;
            cardsData = data;
            applySector(sectorSelect.value);
          })
          .catch(() => {});
      }
      stateReady = true;
      addEventListener("pagehide", persistState);
      document.addEventListener("visibilitychange", () => { if (document.hidden) persistState(); });

      if (prev) prev.addEventListener("click", () => go(-1));
      if (next) next.addEventListener("click", () => go(1));

      viewport.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(1);
        } else if (e.key === "Home") {
          e.preventDefault();
          go(0, 0);
        } else if (e.key === "End") {
          e.preventDefault();
          go(0, n - 1);
        }
      });

      let wheelAcc = 0;
      let wheelLast = 0;
      let wheelLock = 0;
      viewport.addEventListener("wheel", (e) => {
        if (e.ctrlKey || e.metaKey) return;
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        const d = e.deltaX;
        if (!d) return;
        e.preventDefault();
        const now = performance.now();
        if (now < wheelLock) return;
        if (now - wheelLast > 200) wheelAcc = 0;
        wheelLast = now;
        wheelAcc += d;
        if (Math.abs(wheelAcc) >= 42) {
          go(wheelAcc > 0 ? 1 : -1);
          wheelAcc = 0;
          wheelLock = now + 240;
        }
      }, { passive: false });

      // Клик по боковой карточке плавно поворачивает кольцо к ней;
      // клик по центральной карточке или кнопке .fin-go — переходит по ссылке.
      let pressed = null;
      viewport.addEventListener("click", (e) => {
        if (e.detail === 0) return;
        if (!suppressClick) {
          const point = pressed; pressed = null;
          const t = point?.target || e.target;
          const slideEl = t && t.closest ? t.closest(".fin-slide") : null;
          const a = t && t.closest ? t.closest("a[href]") : null;
          if (slideEl) {
            const clickedIdx = slides.indexOf(slideEl);
            if (clickedIdx !== -1 && clickedIdx !== (point?.center ?? index)) {
              e.preventDefault();
              e.stopPropagation();
              go(0, clickedIdx);
              return;
            }
          }
          if (a && (e.button === 0 || e.button === undefined)) {
            const url = new URL(a.getAttribute("href"), location.href);
            if (e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank") {
              window.open(url, "_blank", "noopener");
            } else {
              window.location.assign(url);
            }
            e.preventDefault();
            e.stopPropagation();
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }, true);

      let dragBaseSpin = 0;
      let dragLastX = 0;
      let dragLastT = 0;
      let dragVel = 0;
      viewport.addEventListener("pointerdown", (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        pressed = {target: e.target, center: indexOfSpin(spin)};
        dragging = true;
        suppressClick = false;
        dragStart = e.clientX;
        dragLastX = e.clientX;
        dragLastT = performance.now();
        dragVel = 0;
        dragDelta = 0;
        dragBaseSpin = spin;
        animStop();
        spinStop();
        viewport.classList.add("is-drag");
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const now = performance.now();
        const dt = Math.max(8, now - dragLastT);
        dragVel = (e.clientX - dragLastX) / dt;
        dragLastX = e.clientX;
        dragLastT = now;
        dragDelta = e.clientX - dragStart;
        if (Math.abs(dragDelta) > 6) suppressClick = true;
        spin = dragBaseSpin + (dragDelta / R) * rad2deg(1);
        applyTrack(spin);
        updateSlidesForAngle(spin);
      });

      const endDrag = (event) => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove("is-drag");
        const cardW = (slides[0] && slides[0].offsetWidth) || 300;
        const threshold = cardW * 0.18;
        // Не передаём фокус ссылке отложенным кликом после свайпа.
        if (Math.abs(dragDelta) > 12) suppressClick = true;

        // Учитываем инерционный импульс при резком свайпе
        if (event.type === 'pointercancel') {
          pressed = null; suppressClick = true;
          go(0, indexOfSpin(dragBaseSpin));
        } else if (!suppressClick && Math.abs(dragDelta) <= 6) {
          spinStart();
        } else if (Math.abs(dragDelta) > 12 && Math.abs(dragVel) > 0.45) {
          go(0, indexOfSpin(dragBaseSpin) + (dragDelta < 0 ? 1 : -1));
        } else if (dragDelta < -threshold) {
          go(1, indexOfSpin(dragBaseSpin) + 1);
        } else if (dragDelta > threshold) {
          go(-1, indexOfSpin(dragBaseSpin) - 1);
        } else {
          go(0, indexOfSpin(spin));
        }
      };
      viewport.addEventListener("pointerup", endDrag);
      viewport.addEventListener("pointercancel", endDrag);
      viewport.addEventListener('lostpointercapture', endDrag);
      hold('hidden', document.hidden);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion.addEventListener?.('change', event => {
        prefersReduce = event.matches;
        if (pauseBtn) pauseBtn.hidden = prefersReduce;
        animStop();
        spinStop();
        go(0, indexOfSpin(spin));
      });

      if ("ResizeObserver" in window) {
        new ResizeObserver(() => render()).observe(viewport);
      } else {
        window.addEventListener("resize", render, { passive: true });
      }

      let first = true;
      const layout = () => {
        requestAnimationFrame(() => {
          render(0, !first);
          if (first) {
            first = false;
            applyTrack(spin);
            hydrateNeighborhood(index, false);
            viewport.classList.add("is-in");
            spinStart();
          }
        });
      };
      layout();
    }
  }

  /* ── Интерактивный конструктор быстрой заявки (#contacts) ── */

  const brief = document.querySelector("[data-brief]");
  if (brief) {
    const chips = Array.from(brief.querySelectorAll("[data-brief-chip]"));
    const input = brief.querySelector("[data-brief-niche]");
    const preview = brief.querySelector("[data-brief-preview]");
    const copyBtn = brief.querySelector("[data-brief-copy]");
    const tgBtn = document.querySelector("[data-contact-tg]");
    const mailBtn = document.querySelector("[data-contact-mail]");
    let currentMsg = "";

    const kitChip = chips.find((c) => /комплект/i.test(c.dataset.briefChip || ""));

    const updateBrief = () => {
      const selected = chips
        .filter((c) => c.getAttribute("aria-pressed") === "true")
        .map((c) => c.dataset.briefChip);
      const niche = input ? input.value.trim() : "";
      const hasSelection = selected.length > 0;
      const tasksText = hasSelection ? selected.join(", ") : "Хочу обсудить задачу и подобрать решение";
      const subjectText = hasSelection ? selected.join(", ") : "подобрать решение";
      const pageTag = "Страница: ai-deryabin.ru" + (window.location.pathname || "/");
      const nichePrefix = niche ? `Ниша: ${niche}. ` : "";
      const taskLine = hasSelection ? `Интересует: ${tasksText}.` : `${tasksText}.`;
      const tail = hasSelection ? "Хочу обсудить бесплатное демо." : "Бесплатное демо под мою задачу.";
      currentMsg = niche
        ? `Здравствуйте, Вячеслав! ${nichePrefix}${taskLine} ${tail}\n\n${pageTag}`
        : `Здравствуйте, Вячеслав! ${taskLine} ${tail}\n\n${pageTag}`;

      if (preview) preview.textContent = currentMsg;
      if (tgBtn) {
        tgBtn.href = "https://t.me/ai_deryabin_bot?text=" + encodeURIComponent(currentMsg);
      }
      if (mailBtn) {
        mailBtn.href =
          "mailto:neuroexpertv.d@gmail.com?subject=" +
          encodeURIComponent("Задача для демо: " + subjectText) +
          "&body=" +
          encodeURIComponent(currentMsg);
      }
    };

    if (copyBtn) {
      let copyTimer = 0;
      copyBtn.addEventListener("click", async () => {
        const text = currentMsg || (preview ? preview.textContent : "");
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = "✓ Скопировано";
          copyBtn.setAttribute("data-copied", "true");
        } catch (_) {
          copyBtn.textContent = "Скопируйте текст выше";
        }
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = "Скопировать текст";
          copyBtn.removeAttribute("data-copied");
        }, 2000);
      });
    }

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const pressed = chip.getAttribute("aria-pressed") === "true";
        if (chip === kitChip) {
          chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip && !pressed)));
        } else {
          if (kitChip) kitChip.setAttribute("aria-pressed", "false");
          chip.setAttribute("aria-pressed", String(!pressed));
        }
        updateBrief();
      });
    });

    if (input) {
      input.addEventListener("input", updateBrief);
    }
    updateBrief();
  }

  /* ── Метка источника: у Telegram-ссылок без своего текста подставляем страницу ── */
  document.querySelectorAll('a[href^="https://t.me/ai_deryabin_bot"]').forEach((a) => {
    if (a.hasAttribute("data-contact-tg")) return;
    if (a.href.indexOf("text=") !== -1) return;
    const msg = "Здравствуйте, Вячеслав! Пишу по задаче с ai-deryabin.ru" + (window.location.pathname || "/");
    a.href += (a.href.indexOf("?") === -1 ? "?" : "&") + "text=" + encodeURIComponent(msg);
  });

  /* ── Пауза фоновых анимаций вне экрана и в фоновой вкладке ── */
  const hero = document.querySelector(".fin-hero");
  if (hero) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        const en = entries[entries.length - 1];
        if (en) hero.classList.toggle("is-paused", !en.isIntersecting);
      }, { threshold: 0 }).observe(hero);
    }
    const syncHidden = () => document.documentElement.classList.toggle("is-page-hidden", document.hidden);
    document.addEventListener("visibilitychange", syncHidden);
    syncHidden();
  }

  /* ── Прямой переход к якорю: раскрыть details и стабилизировать позицию ── */

  const openHashDetails = () => {
    const hash = location.hash;
    if (hash === "#contacts" || hash === "#brief-fold") {
      const fold = document.querySelector("[data-brief-fold]");
      if (fold) fold.open = true;
    }
    if (hash === "#review-form") {
      const form = document.querySelector("#review-form");
      const fold = form && form.closest("details");
      if (fold) fold.open = true;
    }
    const target = hash && hash !== "#" ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    const fold = target && target.closest ? target.closest("details") : null;
    if (fold) fold.open = true;
  };
  openHashDetails();

  /* M5: после загрузки отзывов/шрифтов один раз выравниваем якорь, пока пользователь не скроллил сам. */
  const STABLE_HASHES = ["quick-audit", "prices", "tasks", "about", "reviews", "price-more", "support-terms", "lead", "verify"];
  let stab = null;

  const stopStab = () => {
    if (!stab) return;
    const st = stab;
    stab = null;
    st.stopped = true;
    cancelAnimationFrame(st.raf);
    clearTimeout(st.selfTimer);
    window.removeEventListener("scroll", st.onScroll);
    window.removeEventListener("wheel", st.onUser);
    window.removeEventListener("touchstart", st.onUser);
    window.removeEventListener("keydown", st.onKey);
    window.removeEventListener("load", st.schedule);
    window.removeEventListener("dy:reviews-rendered", st.schedule);
    window.removeEventListener("resize", st.schedule);
    if (st.ro) st.ro.disconnect();
    st.timers.forEach(clearTimeout);
    st.cleanup = null;
  };

  const startHashStab = () => {
    stopStab();
    const raw = location.hash ? decodeURIComponent(location.hash.slice(1)) : "";
    if (!raw || STABLE_HASHES.indexOf(raw) === -1) return;
    const el = document.getElementById(raw);
    if (!el) return;
    const st = {
      id: raw,
      userMoved: false,
      stopped: false,
      raf: 0,
      selfScroll: false,
      selfTimer: 0,
      startedAt: (window.performance && performance.now) ? performance.now() : Date.now(),
      timers: [],
      ro: null,
      schedule: null,
      onScroll: null,
      onUser: null,
      onKey: null,
      cleanup: null,
    };
    const align = () => {
      if (st.stopped || st.userMoved || stab !== st) return;
      const target = document.getElementById(st.id);
      if (!target) return;
      const headH = headHeight();
      const y = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - headH - 12));
      if (Math.abs(window.scrollY - y) <= 1) return;
      st.selfScroll = true;
      instantScroll(y);
      clearTimeout(st.selfTimer);
      st.selfTimer = setTimeout(() => { st.selfScroll = false; }, 160);
    };
    st.schedule = () => {
      if (st.stopped || st.userMoved) return;
      cancelAnimationFrame(st.raf);
      st.raf = requestAnimationFrame(align);
    };
    st.onUser = () => {
      if (st.stopped) return;
      st.userMoved = true;
      stopStab();
    };
    st.onScroll = () => {
      if (st.stopped || st.selfScroll) return;
      const now = (window.performance && performance.now) ? performance.now() : Date.now();
      if (now - st.startedAt < 600) {
        st.schedule();
        return;
      }
      st.onUser();
    };
    st.onKey = (e) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].indexOf(e.key) !== -1) st.onUser();
    };
    stab = st;
    window.addEventListener("scroll", st.onScroll, { passive: true });
    window.addEventListener("wheel", st.onUser, { passive: true });
    window.addEventListener("touchstart", st.onUser, { passive: true });
    window.addEventListener("keydown", st.onKey);
    window.addEventListener("load", st.schedule);
    window.addEventListener("dy:reviews-rendered", st.schedule);
    window.addEventListener("resize", st.schedule);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(st.schedule).catch(() => {});
    if ("ResizeObserver" in window) {
      st.ro = new ResizeObserver(st.schedule);
      ["reviews", "quick-audit", "price-more", "prices", "tasks", "about", "faq"].forEach((id) => {
        const node = document.getElementById(id);
        if (node) st.ro.observe(node);
      });
    }
    [60, 180, 400, 900, 1600, 2600].forEach((ms) => st.timers.push(setTimeout(st.schedule, ms)));
    st.schedule();
  };

  window.addEventListener("hashchange", () => {
    openHashDetails();
    startHashStab();
  });
  startHashStab();

  /* ── Живые блоки: spotlight за курсором, мягкий tilt с инерцией, reveal ── */

  const finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll(".fin-card,.fin-svc,.fin-step,.fin-verify,.fin-price-col,.fin-limits > div,.fin-figures,.fin-faq details,.fin-contact,.fin-portrait,.fin-kit-note").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    }, { passive: true });
  });

  if (finePointer && !reduceMotion) {
    const tiltSpecs = [
      [".fin-svc", 4], [".fin-price-col", 3.5],
      [".fin-step", 3], [".fin-limits > div", 3], [".fin-figures", 3], [".fin-portrait", 3],
      [".fin-verify", 2], [".fin-contact", 1.8], [".fin-faq details", 2],
    ];
    tiltSpecs.forEach(([sel, max]) => {
      document.querySelectorAll(sel).forEach((el) => {
        let raf = null, inside = false, tx = 0, ty = 0, cx = 0, cy = 0;
        const step = () => {
          cx += (tx - cx) * 0.16;
          cy += (ty - cy) * 0.16;
          if (!inside && Math.abs(cx) < 0.002 && Math.abs(cy) < 0.002) {
            el.style.transform = "";
            raf = null; tx = 0; ty = 0; cx = 0; cy = 0;
            return;
          }
          el.style.transform =
            "perspective(960px) translateY(-3px) rotateX(" +
            (-cy * max).toFixed(2) +
            "deg) rotateY(" +
            (cx * max).toFixed(2) +
            "deg)";
          if (inside && Math.abs(tx - cx) < 0.002 && Math.abs(ty - cy) < 0.002) { raf = null; return; }
          raf = requestAnimationFrame(step);
        };
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          inside = true;
          tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
          if (!raf) raf = requestAnimationFrame(step);
        }, { passive: true });
        el.addEventListener("pointerleave", () => {
          inside = false; tx = 0; ty = 0;
          if (!raf) raf = requestAnimationFrame(step);
        });
      });
    });
  }

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealEls = document.querySelectorAll(".fin-sec .fin-svc,.fin-sec .fin-step,.fin-sec .fin-verify,.fin-sec .fin-price-col,.fin-limits > div,.fin-portrait,.fin-figures,.fin-faq details,.fin-contact,.fin-kit-note");
    document.documentElement.classList.add("js");
    const byParent = new Map();
    revealEls.forEach((el) => {
      el.classList.add("fin-reveal");
      const n = (byParent.get(el.parentElement) || 0) + 1;
      byParent.set(el.parentElement, n);
      el.style.setProperty("--rd", (((n - 1) % 4) * 0.08).toFixed(2) + "s");
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "600px 0px 600px 0px" });
    revealEls.forEach((el) => io.observe(el));
  }
  /* ── Якоря внутри раскрытых блоков: открыть details и доскроллить с учётом шапки ── */
  const openHashFold = () => {
    openHashDetails();
    const hash = location.hash ? decodeURIComponent(location.hash.slice(1)) : "";
    if (hash !== "support-terms" && hash !== "price-more") return;
    const anchor = document.getElementById(hash);
    if (!anchor) return;
    const details = anchor.closest("details");
    if (details) details.open = true;
    requestAnimationFrame(() => {
      const y = Math.max(0, Math.round(anchor.getBoundingClientRect().top + window.scrollY - headHeight() - 12));
      instantScroll(y);
    });
  };
  window.addEventListener("hashchange", openHashFold);
  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest('a[href="#support-terms"], a[href="#price-more"]');
    if (link) setTimeout(openHashFold, 0);
  });
  openHashFold();

})();
