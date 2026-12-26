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

      const savedState = (() => { try { return JSON.parse(sessionStorage.getItem("arsenal_carousel_v2") || "null") || {}; } catch (_) { return {}; } })();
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
          sessionStorage.setItem("arsenal_carousel_v2", JSON.stringify({
            index,
            paused: !!(pauseEl && pauseEl.getAttribute("aria-pressed") === "true"),
            sector: sectorEl ? sectorEl.value : "general",
            niche: ""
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
      const orderedIds = window.ARSENAL_DISPLAY.order;
      const allProducts = window.CATALOG;
      const group = (value) => {
        const g = Math.max(0, Math.min(4, Number(value)||0));
        sectorSelect.value=String(g);
        slides.forEach((s,i)=>{
          const p=allProducts.find(x=>x.id===orderedIds[g*8+i]);
          const label=(i+1)+" из 8: "+p.name;
          s.dataset.service=String(p.id);
          s.setAttribute("aria-label",label);
          s.querySelector(".sv-num").textContent=String(p.id).padStart(2,"0");
          s.querySelector(".sv-title").textContent=p.name;
          const img=s.querySelector(".sv-art");
          img.src=(window.ARSENAL_DISPLAY.covers[p.id]||p.thumbs["400"].webp).slice(1); img.removeAttribute("data-src");img.alt=p.alt;img.draggable=false;
          const pkg=(["confirmed","weight_only"].includes(p.packagingStatus)&&p.packaging)?p.packaging:"Фасовка уточняется";
          s.querySelector("[data-example]").textContent=p.category+" · "+pkg;
          const a=s.querySelector("[data-primary]"); a.href="#add-"+p.id;
          const b=s.querySelector("[data-secondary]"); b.href="#product-"+p.id;
          tickBtns[i].setAttribute("aria-label",label);tickBtns[i].title=p.name;
        });
      };
      let groupReadTimer=0;
      sectorSelect.addEventListener("change",()=>{
        hold("group-read",true);
        clearTimeout(groupReadTimer);
        group(sectorSelect.value);go(0,0);persistState();
        groupReadTimer=setTimeout(()=>hold("group-read",false),9000);
      });
      if (savedState.sector && /^[0-4]$/.test(savedState.sector)) group(savedState.sector);
      else group(0);
      window.arsenalRingGroup=group;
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
      viewport.addEventListener("click", (e) => {
        if (e.detail === 0) return;
        if (!suppressClick) {
          const t = document.elementFromPoint(e.clientX, e.clientY);
          const slideEl = t && t.closest ? t.closest(".fin-slide") : null;
          const a = t && t.closest ? t.closest("a[href]") : null;
          if (slideEl) {
            const clickedIdx = slides.indexOf(slideEl);
            if (clickedIdx !== -1 && clickedIdx !== index) {
              e.preventDefault();
              e.stopPropagation();
              go(0, clickedIdx);
              return;
            }
          }
          if (a && (e.button === 0 || e.button === undefined)) {
            if (window.arsenalAction) window.arsenalAction(a.getAttribute("href"));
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
          suppressClick = false;
          go(0, indexOfSpin(dragBaseSpin));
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


})();
