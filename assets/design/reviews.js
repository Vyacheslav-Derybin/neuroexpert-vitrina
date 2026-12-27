/* Отзывы: отправка в Telegram с фото/видео и рендер опубликованных отзывов. */
(() => {
  "use strict";

  const root = document.querySelector("[data-reviews]");
  if (!root) return;

  const list = root.querySelector("[data-reviews-list]");
  const summary = root.querySelector("[data-reviews-summary]");
  const empty = root.querySelector("[data-reviews-empty]");
  const form = root.querySelector("[data-review-form]");
  const preview = root.querySelector("[data-review-preview]");
  const statusEl = root.querySelector("[data-review-status]");
  const stars = root.querySelector("[data-review-stars]");
  const copyBtn = root.querySelector("[data-review-copy]");
  const TG = "https://t.me/Deryabin_ai";
  const PAGE = "ai-deryabin.ru/#reviews";

  const clean = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const field = (name) => {
    const el = form ? form.elements.namedItem(name) : null;
    return el && "value" in el ? el : null;
  };

  const rating = () => {
    const checked = form ? form.querySelector('input[name="rating"]:checked') : null;
    return checked ? checked.value : "5";
  };

  const paintStars = () => {
    if (stars) stars.setAttribute("data-rating", rating());
  };

  const buildMessage = () => {
    const name = clean(field("name") && field("name").value);
    const project = clean(field("project") && field("project").value);
    const text = field("text") ? field("text").value.trim() : "";
    const lines = ["Здравствуйте, Вячеслав! Оставляю отзыв: " + PAGE];
    if (name) lines.push("Имя: " + name);
    if (project) lines.push("Проект: " + project);
    lines.push("Оценка: " + rating() + " из 5");
    if (text) lines.push("", text);
    lines.push("", "Фото и видео прикреплю к этому сообщению.");
    return lines.join("\n");
  };

  const updatePreview = () => {
    if (preview) preview.textContent = buildMessage();
  };

  const setStatus = (message, isError) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    if (isError) statusEl.setAttribute("data-error", "");
    else statusEl.removeAttribute("data-error");
  };

  const markInvalid = () => {
    let first = null;
    Array.prototype.forEach.call(form.elements, (el) => {
      if (!el.willValidate) return;
      if (el.checkValidity()) {
        el.removeAttribute("aria-invalid");
        return;
      }
      el.setAttribute("aria-invalid", "true");
      if (!first) first = el;
    });
    if (first) first.focus();
  };

  if (form) {
    form.addEventListener("input", (event) => {
      if (event.target && event.target.removeAttribute) event.target.removeAttribute("aria-invalid");
      updatePreview();
    });
    form.addEventListener("change", (event) => {
      if (event.target && event.target.removeAttribute) event.target.removeAttribute("aria-invalid");
      paintStars();
      updatePreview();
    });
    paintStars();
    updatePreview();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        markInvalid();
        setStatus("Заполните имя, отзыв и согласие на публикацию.", true);
        return;
      }
      Array.prototype.forEach.call(form.elements, (el) => el.removeAttribute("aria-invalid"));
      const url = TG + "?text=" + encodeURIComponent(buildMessage());
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatus("Открыт черновик в Telegram: проверьте текст, прикрепите фото или видео и отправьте сами.");
    });
  }

  if (copyBtn) {
    let timer = 0;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildMessage());
        copyBtn.textContent = "Скопировано";
        copyBtn.setAttribute("data-copied", "true");
      } catch (_) {
        copyBtn.textContent = "Выделите текст вручную";
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        copyBtn.textContent = "Скопировать текст";
        copyBtn.removeAttribute("data-copied");
      }, 2200);
    });
  }

  /* ── Опубликованные отзывы ── */

  const safeSrc = (src) => typeof src === "string" && /^\/[A-Za-z0-9._~\-/%]+$/.test(src);

  const formatDate = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const text = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(date).replace(/\s*г\.$/, "");
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  const plural = (count) => {
    const tail = count % 10;
    const hundred = count % 100;
    if (tail === 1 && hundred !== 11) return "отзыв";
    if (tail >= 2 && tail <= 4 && (hundred < 12 || hundred > 14)) return "отзыва";
    return "отзывов";
  };

  const renderSummary = (reviews) => {
    if (!summary) return;
    const rated = reviews.filter((item) => parseInt(item.rating, 10) > 0);
    if (!rated.length) {
      summary.hidden = true;
      return;
    }
    const total = rated.reduce((sum, item) => sum + Math.max(1, Math.min(5, parseInt(item.rating, 10))), 0);
    const average = (total / rated.length).toFixed(1).replace(".", ",");
    summary.textContent = "";
    const stars = starRow(total / rated.length);
    stars.classList.add("fin-reviews-summary-stars");
    summary.appendChild(stars);
    const label = document.createElement("span");
    label.textContent = average + " из 5 · " + reviews.length + " " + plural(reviews.length);
    summary.appendChild(label);
    summary.hidden = false;
  };

  const starRow = (value) => {
    const wrap = document.createElement("div");
    const count = Math.max(1, Math.min(5, parseInt(value, 10) || 5));
    wrap.className = "fin-review-score";
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", "Оценка " + count + " из 5");
    for (let i = 0; i < 5; i += 1) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", "#i-star");
      svg.appendChild(use);
      if (i >= count) svg.classList.add("is-off");
      wrap.appendChild(svg);
    }
    return wrap;
  };

  const photoLink = (src, item, className) => {
    const link = document.createElement("a");
    link.className = className || "fin-review-photo";
    link.href = src;
    link.setAttribute("data-review-photo", "");
    link.setAttribute("aria-label", "Открыть фото из отзыва");
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Фото проекта" + (clean(item.project) ? ": " + clean(item.project) : "");
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 480;
    img.height = 640;
    link.appendChild(img);
    return link;
  };

  const buildCard = (item) => {
    const card = document.createElement("article");
    card.className = "fin-review-card";

    const photos = Array.isArray(item.photos) ? item.photos.filter(safeSrc) : [];
    const videos = Array.isArray(item.videos) ? item.videos.filter(safeSrc) : [];

    const top = document.createElement("div");
    top.className = "fin-review-top";
    const ident = document.createElement("div");
    ident.className = "fin-review-ident";
    if (photos.length) ident.appendChild(photoLink(photos[0], item, "fin-review-avatar"));
    const who = document.createElement("div");
    who.className = "fin-review-who";
    const name = document.createElement("b");
    name.textContent = clean(item.name) || "Клиент";
    who.appendChild(name);
    if (clean(item.project)) {
      const project = document.createElement("span");
      project.textContent = clean(item.project);
      who.appendChild(project);
    }
    ident.appendChild(who);
    top.appendChild(ident);
    top.appendChild(starRow(item.rating));
    card.appendChild(top);

    if (clean(item.text)) {
      const text = document.createElement("p");
      text.className = "fin-review-txt";
      text.textContent = item.text.trim();
      card.appendChild(text);
    }

    const extraPhotos = photos.slice(1);
    if (extraPhotos.length || videos.length) {
      const media = document.createElement("div");
      media.className = "fin-review-media";

      extraPhotos.forEach((src) => media.appendChild(photoLink(src, item)));

      videos.forEach((src) => {
        const wrap = document.createElement("div");
        wrap.className = "fin-review-video";
        const video = document.createElement("video");
        video.src = src;
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        if (safeSrc(item.poster)) video.poster = item.poster;
        wrap.appendChild(video);
        media.appendChild(wrap);
      });

      card.appendChild(media);
    }

    const foot = document.createElement("div");
    foot.className = "fin-review-foot";
    const source = document.createElement("span");
    source.textContent = clean(item.source) || "Отзыв клиента";
    const date = document.createElement("span");
    date.textContent = formatDate(item.date);
    foot.append(source, date);
    card.appendChild(foot);

    return card;
  };

  const render = (items) => {
    const reviews = Array.isArray(items) ? items.filter((item) => item && typeof item === "object") : [];
    if (!reviews.length) {
      if (list) list.hidden = true;
      if (summary) summary.hidden = true;
      if (empty) empty.hidden = false;
      try { window.dispatchEvent(new CustomEvent("dy:reviews-rendered", { detail: { count: 0 } })); } catch (_) {}
      return reviews.length;
    }
    if (!list) return reviews.length;
    list.textContent = "";
    reviews.forEach((item) => list.appendChild(buildCard(item)));
    list.hidden = false;
    renderSummary(reviews);
    if (empty) empty.hidden = true;
    try { window.dispatchEvent(new CustomEvent("dy:reviews-rendered", { detail: { count: reviews.length } })); } catch (_) {}
    return reviews.length;
  };

  let inlineReviews = null;
  const inlineNode = document.getElementById("reviews-data");
  if (inlineNode) {
    try {
      const parsed = JSON.parse(inlineNode.textContent || "[]");
      if (Array.isArray(parsed)) inlineReviews = parsed;
    } catch (_) { inlineReviews = null; }
  }
  if (inlineReviews) {
    render(inlineReviews);
  } else {
    fetch("/assets/reviews.json?v=1")
      .then((response) => (response.ok ? response.json() : []))
      .then(render)
      .catch(() => render([]));
  }

  /* ── Лайтбокс для фото ── */

  const dialog = document.querySelector("[data-review-lightbox]");
  if (dialog && typeof dialog.showModal === "function" && list) {
    const image = dialog.querySelector("img");
    const closeBtn = dialog.querySelector("[data-review-lightbox-close]");
    let lastFocused = null;

    list.addEventListener("click", (event) => {
      const link = event.target.closest("[data-review-photo]");
      if (!link) return;
      event.preventDefault();
      lastFocused = link;
      image.src = link.href;
      image.alt = "Фото из отзыва";
      dialog.showModal();
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());

    dialog.addEventListener("close", () => {
      image.src = "/assets/design/px.svg";
      if (lastFocused) lastFocused.focus();
    });
  }
})();
