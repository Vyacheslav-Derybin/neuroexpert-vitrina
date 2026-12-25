// Сборка блога из scripts/blog-content.json (Node stdlib, без зависимостей).
// Запуск: node scripts/build-blog.mjs
// Пишет: blog/index.html (лента), blog/news/<id>/index.html (страницы новостей),
// blog/example-*/index.html (демо-страницы для проверки шаблона),
// assets/blog/digest.json (рассылка), feed.xml и блок /blog/ в sitemap.xml.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
export const SITE = "https://ai-deryabin.ru";
export const CONTENT_DATE = "2026-12-24";
const AUTHOR = "Вячеслав Дерябин";
const ASSET_V = "20261225a";

export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const attr = (s) => esc(s).replace(/'/g, "&#39;");

const MONTHS_RU = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
export function ruDate(date) {
  const [y, m, d] = String(date || "").split("-").map(Number);
  if (!y || !m || !d) return String(date || "");
  return `${d} ${MONTHS_RU[m - 1]} ${y}`;
}

export const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-ext" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M11 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></symbol>
  <symbol id="i-cal" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16M8 14h3M8 17.5h6"/></symbol>
  <symbol id="i-rss" viewBox="0 0 24 24"><circle cx="6" cy="18" r="1.4"/><path d="M5 11a8 8 0 0 1 8 8M5 6a13 13 0 0 1 13 13"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M3.4 11.3 20.6 3.7c.7-.3 1.3.3 1 1l-7.6 17.2c-.3.7-1.3.7-1.6 0l-2.2-5.8-5.8-2.2c-.7-.3-.7-1.3-.1-1.6z"/></symbol>
</svg>`;

export function renderHeader() {
  return `<header class="sn-head">
 <div class="sn-box">
  <a class="sn-mark" href="/" aria-label="ДЕРЯБИН, на главную">ДЕРЯБИН</a>
  <button type="button" class="sn-toggle" aria-label="Открыть меню" aria-controls="sn-menu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/><path d="M5 5l14 14M19 5L5 19"/></svg></button>
  <nav id="sn-menu" class="sn-menu" aria-label="Разделы сайта">
   <a href="/showcase/">Решения</a>
   <a href="/try/">Демо</a>
   <a href="/portfolio/">Кейсы</a>
   <a href="/tools/">Инструменты</a>
   <a href="/blog/" aria-current="page">Блог</a>
   <a href="/contacts/">Контакты</a>
  </nav>
  <a class="sn-audit" href="/#quick-audit">Аудит за 60 секунд</a>
 </div>
</header>`;
}

export function renderFooter() {
  return `<footer class="sn-foot"><div class="sn-box"><div><a class="sn-mark" href="/" aria-label="ДЕРЯБИН, на главную">ДЕРЯБИН</a><small>© 2026 Вячеслав Дерябин, самозанятый</small></div><div class="sn-links"><a href="/blog/">Блог</a><a href="/try/">Все демо</a><a href="/feed.xml">RSS</a><a href="https://t.me/Deryabin_ai">Telegram</a><a href="/privacy.html">Политика</a><a href="/terms.html">Условия</a><a href="/dogovor/">Договор</a></div></div></footer>`;
}

const FAVICON = `<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/assets/icon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Блог ai-deryabin.ru" href="/feed.xml">`;

export function loadContent() {
  const raw = fs.readFileSync(path.join(HERE, "blog-content.json"), "utf8");
  let content;
  try {
    content = JSON.parse(raw);
  } catch (e) {
    console.error("blog-content.json не читается, прошлый выпуск оставлен без изменений: " + e.message);
    process.exit(1);
  }
  validateContent(content);
  content.items = dedupe(content.items);
  return content;
}

function validateContent(content) {
  const errors = [];
  if (!content || typeof content !== "object") errors.push("файл не содержит объект");
  if (!Array.isArray(content.items) || !content.items.length) errors.push("нет ни одного материала в items");
  if (!Array.isArray(content.articles)) errors.push("нет массива articles");
  if (!Array.isArray(content.categories)) errors.push("нет массива categories");
  for (const it of content.items || []) {
    if (!it.id || !it.title || !it.date) errors.push(`материал без id/title/date: ${JSON.stringify(it).slice(0, 80)}`);
    if (!it.source || !it.source.url) errors.push(`материал ${it.id || "?"} без первоисточника`);
  }
  if (errors.length) {
    console.error("blog-content.json не прошёл проверку, прошлый выпуск оставлен без изменений:");
    for (const e of errors) console.error(" - " + e);
    process.exit(1);
  }
}

function dedupe(items) {
  const byId = new Set();
  const byUrl = new Set();
  const out = [];
  for (const it of items) {
    const url = it.source && it.source.url ? it.source.url.replace(/\/$/, "") : "";
    if (byId.has(it.id) || (url && byUrl.has(url))) {
      console.warn(`пропущен дубликат: ${it.id} ${url}`);
      continue;
    }
    byId.add(it.id);
    if (url) byUrl.add(url);
    out.push(it);
  }
  return out;
}

export function categoryLabel(content, id) {
  return (content.categories.find((c) => c.id === id) || { label: id }).label;
}

/* ── Обложки 16:9: статический SVG, без WebGL и внешних ресурсов ─────── */

export function coverSvg(kind, seed = "x") {
  const id = "cg" + String(seed).replace(/[^a-z0-9]/gi, "").slice(0, 14);
  const G = "#32383B", C = "#FEFEFE", A = "#FF8300";
  const panel = (x, y, w, h, rx = 24) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${C}" stroke="${G}" stroke-opacity=".28" stroke-width="2"/>`;
  const bar = (x, y, w, h, op = 0.18, rx = h / 2, fill = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" fill-opacity="${op}"/>`;
  const head = `<svg class="bl-cover-svg" viewBox="0 0 640 360" role="presentation" focusable="false" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C}"/><stop offset="1" stop-color="${A}" stop-opacity=".14"/></linearGradient></defs><rect width="640" height="360" fill="url(#${id})"/><path d="M0 120h640M0 240h640M213 0v360M427 0v360" stroke="${G}" stroke-opacity=".12" stroke-width="1" fill="none"/>`;
  const end = "</svg>";
  const doc = (x, y, w, h) => `${panel(x, y, w, h, 18)}${bar(x + 22, y + 24, Math.round(w * 0.36), 10, 1, 5)}${bar(x + 22, y + 56, w - 44, 8)}${bar(x + 22, y + 78, w - 70, 8)}${bar(x + 22, y + 100, w - 54, 8)}`;
  if (kind === "analytics") {
    const cols = [[112, 206, 66, 0.2], [166, 176, 96, 0.34], [220, 150, 122, 0.5], [274, 188, 84, 0.34], [328, 132, 140, 1], [382, 160, 112, 0.5], [436, 118, 154, 0.34]];
    const bars = cols.map(([x, y, h, op], i) => bar(x, y, 38, h, op, 9, i === 6 ? A : G)).join("");
    return `${head}${panel(72, 54, 496, 252)}${bar(104, 84, 120, 10, 1, 5)}${bar(104, 106, 74, 8)}${bars}<path d="M131 190 185 158 239 136 293 170 347 112 401 140 455 98" fill="none" stroke="${A}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="455" cy="98" r="7" fill="${A}" stroke="${C}" stroke-width="3"/>${end}`;
  }
  if (kind === "booking") {
    const cells = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const x = 104 + c * 36, y = 128 + r * 40;
      const hl = (r === 1 && c === 2) || (r === 2 && c === 4) || (r === 3 && c === 1);
      cells.push(`<rect x="${x}" y="${y}" width="28" height="28" rx="8" fill="${hl ? A : G}" fill-opacity="${hl ? 1 : 0.1}"/>`);
    }
    return `${head}${panel(84, 48, 340, 264)}${bar(108, 72, 112, 10, 1, 5)}${bar(108, 94, 64, 8)}${cells.join("")}${panel(454, 96, 114, 52, 14)}${bar(470, 112, 58, 8, 1, 4)}${bar(470, 126, 36, 8)}<rect x="454" y="160" width="114" height="52" rx="14" fill="${A}" fill-opacity=".14" stroke="${A}" stroke-opacity=".55" stroke-width="2"/>${bar(470, 176, 58, 8, 1, 4)}${bar(470, 190, 36, 8)}<circle cx="511" cy="264" r="30" fill="${G}"/><path d="M498 264l9 9 17-18" fill="none" stroke="${C}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${end}`;
  }
  if (kind === "assistant") {
    return `${head}${doc(64, 56, 214, 248)}<rect x="320" y="74" width="244" height="70" rx="18" fill="${G}"/>${bar(342, 94, 150, 9, 1, 4, C)}${bar(342, 113, 104, 9, 0.65, 4, C)}${panel(320, 166, 196, 58, 18)}${bar(342, 184, 130, 9)}${bar(342, 202, 86, 9)}<rect x="320" y="246" width="150" height="48" rx="16" fill="${A}" fill-opacity=".16"/>${bar(342, 264, 92, 9, 1, 4, A)}<circle cx="524" cy="270" r="20" fill="${A}"/><path d="M516 270l6 6 11-12" fill="none" stroke="${G}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${end}`;
  }
  if (kind === "audit") {
    const rows = [0, 1, 2, 3, 4].map((i) => `<circle cx="112" cy="${118 + i * 36}" r="10" fill="${G}" fill-opacity="${i < 4 ? 1 : 0.12}"/><path d="M107 ${118 + i * 36}l4 4 7-8" fill="none" stroke="${C}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="${i < 4 ? 1 : 0}"/>${bar(136, 112 + i * 36, 160 - i * 14, 9, 0.18, 4)}`).join("");
    return `${head}${panel(72, 52, 286, 256)}${bar(98, 76, 112, 10, 1, 5)}${rows}<circle cx="478" cy="180" r="78" fill="${C}" stroke="${G}" stroke-opacity=".28" stroke-width="2"/><path d="M478 118a62 62 0 1 1-44 18" fill="none" stroke="${A}" stroke-width="12" stroke-linecap="round"/><path d="M462 178l12 12 22-24" fill="none" stroke="${G}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>${end}`;
  }
  if (kind === "docs") {
    return `${head}${panel(64, 56, 512, 248)}${bar(88, 80, 464, 34, 0.08, 10)}${bar(104, 92, 82, 9, 1, 4)}${bar(226, 92, 66, 9, 1, 4)}${bar(330, 92, 72, 9, 1, 4)}${bar(438, 92, 58, 9, 1, 4)}${[0, 1, 2, 3].map((r) => `<rect x="88" y="${130 + r * 38}" width="464" height="1" fill="${G}" fill-opacity=".14"/>${bar(104, 142 + r * 38, 96, 9, 0.18, 4)}${bar(226, 142 + r * 38, 60, 9, 0.18, 4)}${bar(330, 142 + r * 38, 68, 9, r === 1 ? 0.4 : 0.18, 4, r === 1 ? A : G)}${bar(438, 142 + r * 38, 54, 9, 0.18, 4)}`).join("")}<rect x="500" y="24" width="76" height="36" rx="12" fill="${A}"/>${bar(516, 37, 44, 10, 1, 5, G)}${end}`;
  }
  if (kind === "flow") {
    return `${head}<path d="M170 200C250 200 250 110 330 110M330 220c80 0 80-40 150-40" fill="none" stroke="${G}" stroke-opacity=".45" stroke-width="4" stroke-dasharray="7 7"/>${panel(58, 156, 150, 96, 18)}<circle cx="86" cy="184" r="12" fill="${G}"/>${bar(108, 178, 64, 9, 1, 4)}${bar(80, 210, 104, 8)}${bar(80, 226, 72, 8)}${panel(264, 64, 150, 96, 18)}<circle cx="292" cy="92" r="12" fill="${A}"/>${bar(314, 86, 64, 9, 1, 4)}${bar(286, 118, 104, 8)}${bar(286, 134, 72, 8)}${panel(474, 142, 122, 86, 18)}<circle cx="500" cy="168" r="10" fill="${G}"/>${bar(520, 162, 52, 9, 1, 4)}${bar(496, 192, 76, 8)}${bar(496, 208, 52, 8)}${end}`;
  }
  // "ai": документ и модуль ответа
  return `${head}${doc(64, 52, 236, 256)}<path d="M322 180h44" stroke="${G}" stroke-width="5" stroke-linecap="round"/><path d="m356 166 16 14-16 14" fill="none" stroke="${G}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${panel(386, 86, 196, 188, 22)}${bar(408, 104, 72, 10, 1, 5)}<circle cx="548" cy="110" r="9" fill="${A}"/>${bar(408, 156, 144, 9)}${bar(408, 178, 116, 9)}${bar(408, 200, 132, 9)}${bar(408, 232, 86, 26, 1, 13, G)}${bar(424, 242, 52, 6, 1, 3, C)}${end}`;
}

export function coverKind(item) {
  if (item.kind === "news") {
    if (item.category === "business") return "analytics";
    if (item.category === "tools" || item.category === "infra") return "flow";
    return "ai";
  }
  if (item.theme === "booking") return "booking";
  if (item.theme === "audit") return "audit";
  if (item.theme === "docs") return "docs";
  if (item.theme === "agents") return "assistant";
  return "ai";
}

/* ── Модель ленты ─────────────────────────────────────────────────────── */

export function buildFeed(content) {
  const cat = (id) => categoryLabel(content, id);
  const news = content.items.map((it) => ({
    kind: "news",
    id: it.id,
    url: `/blog/news/${it.id}/`,
    category: it.category,
    theme: it.category,
    date: it.date,
    published: it.published || it.verified || it.date,
    title: it.title,
    desc: it.summary || it.what,
    benefit: it.why,
    source: it.source,
    verified: it.verified,
    featured: !!it.featured,
    search: [it.title, it.summary, it.what, it.why, it.source.name, cat(it.category)].join(" ")
  }));
  const articles = content.articles.map((a) => ({
    kind: "article",
    id: a.href.replace(/^\/blog\//, "").replace(/\/$/, ""),
    url: a.href,
    theme: a.theme,
    tag: a.tag,
    date: a.date,
    published: a.date,
    updated: a.updated,
    title: a.title,
    desc: a.desc,
    benefit: a.benefit || a.desc,
    read: a.read,
    readMinutes: a.readMinutes,
    search: [a.title, a.desc, a.benefit || "", a.tag, cat(a.theme)].join(" ")
  }));
  const all = [...news, ...articles];
  all.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const featured = all.find((x) => x.featured) || all[0];
  const feed = all.filter((x) => x !== featured);
  return { all, featured, feed };
}

/* ── Лента ────────────────────────────────────────────────────────────── */

const ICON = (name, cls = "bl-icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

function renderCard(card, content, opts = {}) {
  const label = card.kind === "news" ? categoryLabel(content, card.category) : card.tag;
  const kind = coverKind(card);
  const search = [card.title, card.desc, card.benefit, card.search].join(" ").toLowerCase().replace(/ё/g, "е");
  const foot = card.kind === "news"
    ? `<a class="bl-source" href="${attr(card.source.url)}" target="_blank" rel="noopener">Источник: ${esc(card.source.name)} ${ICON("ext", "bl-icon bl-icon-s")}</a>`
    : `<span class="bl-read">${esc(card.read || `${card.readMinutes} минут чтения`)}</span>`;
  const badge = opts.featured ? `<span class="bl-badge">Главный материал</span>` : "";
  return `<article class="bl-card" data-type="${card.kind === "news" ? "news" : "articles"}" data-theme="${attr(card.theme)}" data-date="${attr(card.date)}" data-id="${attr(card.id)}" data-search="${attr(search)}"${opts.featured ? ' data-featured="1" hidden' : ""}>
  <div class="bl-card-cover">${coverSvg(kind, card.id)}</div>
  <div class="bl-card-body">
    <p class="bl-card-meta">${badge}<span class="bl-tag">${esc(label)}</span><time datetime="${attr(card.date)}">${esc(ruDate(card.date))}</time></p>
    <h3 class="bl-card-title"><a class="bl-card-link" href="${attr(card.url)}">${esc(card.title)}</a></h3>
    <p class="bl-card-benefit">${esc(card.benefit)}</p>
    <div class="bl-card-foot"><span class="bl-card-more">Читать ${ICON("arrow", "bl-icon bl-icon-s")}</span>${foot}</div>
  </div>
</article>`;
}

function chip(filter, value, label, count, active) {
  const params = new URLSearchParams();
  if (filter === "type" && value !== "all") params.set("type", value);
  if (filter === "theme" && value !== "all") params.set("theme", value);
  const qs = params.toString();
  return `<a class="bl-chip" href="/blog/${qs ? "?" + qs : ""}" data-filter="${filter}" data-value="${attr(value)}" data-label="${attr(label)}"${active ? ' aria-current="true"' : ""}>${esc(label)} <b>${count}</b></a>`;
}

function renderFilters(content, feed) {
  const typeCounts = { all: feed.length, news: 0, articles: 0 };
  const themeCounts = new Map();
  for (const c of feed) {
    typeCounts[c.kind === "news" ? "news" : "articles"] += 1;
    themeCounts.set(c.theme, (themeCounts.get(c.theme) || 0) + 1);
  }
  const formatChips = [chip("type", "all", "Все", typeCounts.all, true)];
  if (typeCounts.news) formatChips.push(chip("type", "news", "Новости", typeCounts.news, false));
  if (typeCounts.articles) formatChips.push(chip("type", "articles", "Разборы", typeCounts.articles, false));
  const format = formatChips.join("\n        ");
  const themes = [];
  for (const c of content.categories) {
    const n = themeCounts.get(c.id) || 0;
    if (!n) continue;
    themes.push(chip("theme", c.id, c.label, n, false));
  }
  return { format, themes };
}

export function renderFeedPage(content) {
  const { all, featured, feed } = buildFeed(content);
  const { format, themes } = renderFilters(content, feed);
  const pages = Math.max(1, Math.ceil(feed.length / 6));
  const featureCover = coverSvg(coverKind(featured), "featured-" + featured.id);
  const cards = feed.map((c) => renderCard(c, content)).join("\n") + "\n" + renderCard(featured, content, { featured: true });

  const pager = pages > 1
    ? `<a class="bl-page-link" href="/blog/" aria-disabled="true">${ICON("arrow", "bl-icon bl-icon-s bl-flip")} Назад</a><a class="bl-page-num" href="/blog/" aria-current="page">1</a>${Array.from({ length: pages - 1 }, (_, i) => `<a class="bl-page-num" href="/blog/?page=${i + 2}">${i + 2}</a>`).join("")}<a class="bl-page-link" href="/blog/?page=2" rel="next">Далее ${ICON("arrow", "bl-icon bl-icon-s")}</a>`
    : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "ИИ и автоматизация для бизнеса",
    description: "Новости, разборы и практические примеры автоматизации бизнеса с опорой на первоисточники.",
    url: SITE + "/blog/",
    inLanguage: "ru-RU",
    dateModified: content.updated || CONTENT_DATE,
    author: { "@type": "Person", name: AUTHOR, url: SITE + "/" },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [featured, ...feed].map((it, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: it.title,
        url: SITE + it.url
      }))
    }
  };
  const crumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: SITE + "/" },
      { "@type": "ListItem", position: 2, name: "Блог", item: SITE + "/blog/" }
    ]
  };
  const title = "ИИ и автоматизация для бизнеса — блог Вячеслава Дерябина";
  const desc = "Новости ИИ и автоматизации с проверкой по первоисточникам, разборы и практические примеры: что меняется для бизнеса и что проверить.";

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/blog/">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/blog/">
<meta property="og:image" content="${SITE}/assets/og/og-blog.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Блог: ИИ и автоматизация для бизнеса">
<meta property="og:locale" content="ru_RU">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/assets/og/og-blog.jpg">
<meta name="robots" content="index, follow, max-snippet:-1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="author" content="${AUTHOR}">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#FEFEFE">
${FAVICON}
<link rel="stylesheet" href="/assets/design/tokens-glass.css">
<link rel="stylesheet" href="/assets/design/site-nav.css?v=20261224a">
<link rel="stylesheet" href="/assets/blog/blog-redesign.css?v=${ASSET_V}">
<link rel="stylesheet" href="/assets/design/dy-surface.css?v=20261225b">
<link rel="stylesheet" href="/assets/design/crystal-theme.css?v=20261225b">
<script src="/assets/design/dy-canvas.js?v=20261225b" defer></script>
<script type="application/ld+json">${JSON.stringify(crumbLd)}</script>
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script defer src="/assets/design/site-nav.js?v=20261224c"></script>
<script defer src="/assets/blog/blog-feed.js?v=${ASSET_V}"></script>
</head>
<body class="bl-feed-page dy-three">
<a class="skip" href="#main">К содержанию</a>
${SPRITE}
${renderHeader()}
<nav class="sn-crumb" aria-label="Хлебные крошки"><ol><li><a href="/">Главная</a></li><li aria-current="page"><span>Блог</span></li></ol></nav>
<main id="main">
<section class="bl-hero" aria-labelledby="blog-title">
  <div class="bl-wrap">
    <p class="bl-kicker">Блог / ИИ и автоматизация</p>
    <h1 id="blog-title">ИИ и автоматизация для бизнеса</h1>
    <p class="bl-lead">Новости, разборы и практические примеры: что меняется, кого это касается и что проверить в своём процессе. Новости сверяем по первоисточникам.</p>
  </div>
  <div class="bl-wrap">
    <article class="bl-featured">
      <div class="bl-featured-copy">
        <p class="bl-featured-meta"><span class="bl-badge">Главный материал</span><span>${esc(categoryLabel(content, featured.category))}</span><time datetime="${attr(featured.date)}">${esc(ruDate(featured.date))}</time></p>
        <h2 class="bl-featured-title"><a href="${attr(featured.url)}">${esc(featured.title)}</a></h2>
        <p class="bl-featured-benefit"><span>Что изменится для бизнеса</span>${esc(featured.benefit)}</p>
        <div class="bl-featured-foot">
          <a class="bl-btn" href="${attr(featured.url)}">Читать материал ${ICON("arrow", "bl-icon bl-icon-s")}</a>
          <a class="bl-source" href="${attr(featured.source.url)}" target="_blank" rel="noopener">Первоисточник: ${esc(featured.source.name)} ${ICON("ext", "bl-icon bl-icon-s")}</a>
        </div>
      </div>
      <div class="bl-featured-cover">${featureCover}</div>
    </article>
  </div>
</section>

<section class="bl-feed-section" id="feed" aria-labelledby="feed-title">
  <div class="bl-wrap">
    <div class="bl-feed-head">
      <div>
        <p class="bl-kicker">Лента</p>
        <h2 id="feed-title">Материалы</h2>
      </div>
      <p>Сортировка от новых к старым. Поиск и фильтры сохраняются в адресе страницы.</p>
    </div>
    <form class="bl-controls" id="bl-controls" role="search" action="/blog/" method="get">
      <div class="bl-search-row">
        <label class="bl-search" for="bl-q">
          <span class="bl-sr">Поиск по ленте</span>
          ${ICON("search")}
          <input type="search" id="bl-q" name="q" placeholder="Поиск по заголовкам, вводному тексту и темам" autocomplete="off" spellcheck="false" maxlength="100">
        </label>
        <button class="bl-search-btn" type="submit">Найти</button>
      </div>
      <div class="bl-filter-row">
        <span class="bl-filter-label" id="bl-format-label">Формат</span>
        <div class="bl-chips" role="group" aria-labelledby="bl-format-label">
        ${format}
        </div>
      </div>
      <div class="bl-filter-row">
        <span class="bl-filter-label" id="bl-theme-label">Рубрики</span>
        <div class="bl-chips" role="group" aria-labelledby="bl-theme-label">
        ${themes.join("\n        ")}
        </div>
      </div>
    </form>
    <p class="bl-result" id="bl-result" role="status" aria-live="polite">Показано ${feed.length} материалов</p>
    <p class="bl-count-note" id="bl-count-note">Счётчик и фильтры считают материалы ленты. Главный материал закреплён выше и появляется в выдаче, когда совпадает с поиском или рубрикой.</p>
    <div class="bl-grid" id="bl-grid">
${cards}
    </div>
    <div class="bl-empty" id="bl-empty" hidden>
      <h2>Ничего не найдено</h2>
      <p id="bl-empty-reason">Измените запрос или рубрику либо верните всю ленту.</p>
      <a class="bl-btn" id="bl-reset" href="/blog/">Сбросить фильтры</a>
    </div>
    <nav class="bl-pager" id="bl-pager" aria-label="Страницы ленты">${pager}</nav>
  </div>
</section>

<section class="bl-subscribe-band" aria-labelledby="sub-title">
  <div class="bl-wrap bl-subscribe-in">
    <div>
      <p class="bl-kicker">09:00 МСК</p>
      <h2 id="sub-title">Дайджест дня в Telegram</h2>
      <p>Одно короткое сообщение каждое утро: главные проверенные новости ИИ и автоматизации со ссылками на первоисточники.</p>
    </div>
    <div class="bl-subscribe-actions">
      <a class="bl-btn" href="https://t.me/ai_deryabin_bot?start=digest" target="_blank" rel="noopener">${ICON("send", "bl-icon bl-icon-s")} Подписаться в Telegram</a>
      <a class="bl-btn-ghost" href="/feed.xml">${ICON("rss", "bl-icon bl-icon-s")} RSS-лента</a>
    </div>
  </div>
</section>
</main>
${renderFooter()}
</body>
</html>
`;
}

/* ── Страница публикации ──────────────────────────────────────────────── */

function stripTags(html) {
  return String(html || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

export function tocFromHtml(html) {
  const out = [];
  const re = /<h2[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = re.exec(html))) {
    out.push({ id: m[1], title: stripTags(m[2]) });
  }
  return out.filter((x) => x.id && x.title);
}

export function renderPublication(pub) {
  const isNews = pub.kind === "news";
  const isExample = pub.kind === "example";
  const canonical = SITE + pub.url;
  const ogImage = pub.ogImage || (SITE + "/assets/og/og-blog.jpg");
  const toc = tocFromHtml(pub.body);
  const showToc = toc.length >= 4;
  const ldType = isNews ? "NewsArticle" : "Article";
  const published = pub.published || pub.date;
  const updated = pub.updated || published;
  const ld = {
    "@context": "https://schema.org",
    "@type": ldType,
    headline: pub.title,
    description: pub.description,
    image: [ogImage],
    datePublished: published,
    dateModified: updated,
    inLanguage: "ru-RU",
    articleSection: pub.themeLabel,
    author: { "@type": "Person", name: AUTHOR, url: SITE + "/" },
    publisher: { "@type": "Person", name: AUTHOR, url: SITE + "/" },
    mainEntityOfPage: canonical
  };
  if (isNews && pub.source) ld.citation = pub.source.url;
  const crumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: SITE + "/" },
      { "@type": "ListItem", position: 2, name: "Блог", item: SITE + "/blog/" },
      { "@type": "ListItem", position: 3, name: pub.themeLabel || pub.typeLabel, item: canonical }
    ]
  };
  const robots = isExample ? "noindex, follow" : "index, follow, max-snippet:-1";
  const related = (pub.related || []).filter(Boolean).slice(0, 3);
  const relatedHtml = related.length
    ? `<section class="bl-related" aria-labelledby="bl-related-title">
  <h2 id="bl-related-title">Ещё по теме</h2>
  <ul class="bl-related-list">
    ${related.map((r) => `<li><a href="${attr(r.url)}"><span class="bl-tag">${esc(r.tag)}</span><span>${esc(r.title)}</span></a></li>`).join("\n    ")}
  </ul>
</section>`
    : "";
  const coverHtml = pub.coverKind
    ? `<figure class="bl-pub-cover">${coverSvg(pub.coverKind, pub.slug)}</figure>`
    : "";
  const metaRows = [
    `<div><dt>Автор</dt><dd>${esc(AUTHOR)}</dd></div>`,
    `<div><dt>Тип</dt><dd>${esc(pub.typeLabel)}</dd></div>`,
    isNews && pub.source ? `<div><dt>Событие</dt><dd><time datetime="${attr(pub.eventDate || published)}">${esc(ruDate(pub.eventDate || published))}</time></dd></div>` : "",
    `<div><dt>Опубликовано</dt><dd><time datetime="${attr(published)}">${esc(ruDate(published))}</time></dd></div>`,
    `<div><dt>Обновлено</dt><dd><time datetime="${attr(updated)}">${esc(ruDate(updated))}</time></dd></div>`,
    pub.read ? `<div><dt>Чтение</dt><dd>${esc(pub.read)}</dd></div>` : ""
  ].filter(Boolean).join("\n      ");

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pub.seoTitle || pub.title)}</title>
<meta name="description" content="${esc(pub.description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(pub.title)}">
<meta property="og:description" content="${esc(pub.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(pub.title)}">
<meta property="og:locale" content="ru_RU">
<meta property="article:published_time" content="${attr(published)}">
<meta property="article:modified_time" content="${attr(updated)}">
<meta property="article:section" content="${esc(pub.themeLabel || "")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(pub.title)}">
<meta name="twitter:description" content="${esc(pub.description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<meta name="robots" content="${robots}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="author" content="${esc(AUTHOR)}">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#FEFEFE">
${FAVICON}
<link rel="stylesheet" href="/assets/design/tokens-glass.css">
<link rel="stylesheet" href="/assets/design/site-nav.css?v=20261224a">
<link rel="stylesheet" href="/assets/blog/blog-redesign.css?v=${ASSET_V}">
<link rel="stylesheet" href="/assets/design/dy-surface.css?v=20261225b">
<link rel="stylesheet" href="/assets/design/crystal-theme.css?v=20261225b">
<script src="/assets/design/dy-canvas.js?v=20261225b" defer></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script type="application/ld+json">${JSON.stringify(crumbLd)}</script>
<script defer src="/assets/design/site-nav.js?v=20261224c"></script>
<script defer src="/assets/blog/blog-article.js?v=${ASSET_V}"></script>
</head>
<body class="bl-pub-page dy-three${isExample ? " bl-example-page" : ""}">
<a class="skip" href="#main">К содержанию</a>
${SPRITE}
${renderHeader()}
<nav class="sn-crumb" aria-label="Хлебные крошки"><ol><li><a href="/">Главная</a></li><li><a href="/blog/">Блог</a></li><li aria-current="page"><span>${esc(pub.themeLabel || pub.typeLabel)}</span></li></ol></nav>
<main id="main" class="bl-pub">
  <article class="bl-pub-article">
    <header class="bl-pub-head">
      <p class="bl-kicker">${esc(pub.typeLabel)} / ${esc(pub.themeLabel)}</p>
      <h1>${esc(pub.title)}</h1>
      <p class="bl-pub-lead">${esc(pub.description)}</p>
      <dl class="bl-pub-meta">
      ${metaRows}
      </dl>
    </header>
    ${isExample ? `<p class="bl-demo-banner" role="note"><strong>Пример макета.</strong> Демонстрационный материал для проверки шаблона публикации. Не является реальной новостью, кейсом, ценой или предложением.</p>` : ""}
    <aside class="bl-keypoints" aria-labelledby="bl-keypoints-title">
      <h2 id="bl-keypoints-title">Суть и кому важно</h2>
      <p>${esc(pub.summary || pub.description)}</p>
      <p><b>Кому важно:</b> ${esc(pub.audience || "Тем, кто отвечает за сайт и процессы компании.")}</p>
    </aside>
    ${showToc ? `<details class="bl-toc" open>
      <summary>Содержание</summary>
      <ol>
        ${toc.map((t) => `<li><a href="#${attr(t.id)}">${esc(t.title)}</a></li>`).join("\n        ")}
      </ol>
    </details>` : ""}
    ${coverHtml}
    <div class="bl-prose">
${pub.body}
    </div>
    <footer class="bl-pub-foot">
      <section class="bl-next" aria-labelledby="bl-next-title">
        <p class="bl-kicker">Следующий шаг</p>
        <h2 id="bl-next-title">${esc(pub.service.label)}</h2>
        <p>${esc(pub.service.note)}</p>
        <div class="bl-next-actions">
          <a class="bl-btn" href="${attr(pub.service.href)}"${/^https?:/.test(pub.service.href) ? ' target="_blank" rel="noopener"' : ""}>${esc(pub.service.label)} ${ICON("arrow", "bl-icon bl-icon-s")}</a>
          <a class="bl-btn-ghost" href="${attr(pub.contact || "/contacts/")}">Обсудить задачу</a>
          <a class="bl-text-link" href="/#quick-audit">Проверить свой сайт</a>
        </div>
      </section>
      ${relatedHtml}
      <p class="bl-back"><a href="/blog/">${ICON("arrow", "bl-icon bl-icon-s bl-flip")} Вернуться в блог</a></p>
    </footer>
  </article>
</main>
${renderFooter()}
</body>
</html>
`;
}

/* ── Новости ──────────────────────────────────────────────────────────── */

const NEWS_SERVICE = {
  agents: { label: "Открыть демо ассистента", href: "/tools/#agent-lineup", note: "Сценарий ответов ассистента для пяти ниш." },
  business: { label: "Обсудить задачу", href: "/contacts/?task=ai", note: "Разобрать один процесс и что в нём можно автоматизировать." },
  models: { label: "Обсудить задачу", href: "/contacts/?task=ai", note: "Начать с пилота на одном участке и измерить результат." },
  tools: { label: "Посмотреть демо", href: "/try/", note: "Рабочие примеры автоматизации на тестовых данных." },
  infra: { label: "Проверить свой сайт", href: "/#quick-audit", note: "Проверить, что мешает сайту приносить заявки." }
};

function newsBody(it) {
  const checks = (it.check || []).map((c) => `<li>${esc(c)}</li>`).join("\n");
  return `<h2 id="what">Что произошло</h2>
<p>${esc(it.what)}</p>
<h2 id="why">Почему это важно</h2>
<p>${esc(it.why)}</p>
<h2 id="check">Что проверить</h2>
<ul>
${checks}
</ul>
<h2 id="source">Первоисточник</h2>
<p><a href="${attr(it.source.url)}" target="_blank" rel="noopener">${esc(it.source.name)}: ${esc(it.source.url)}</a></p>
${it.verified ? `<p class="bl-verified-note">${ICON("check", "bl-icon bl-icon-s")} Проверено ${esc(ruDate(it.verified))} по первоисточнику.</p>` : ""}`;
}

export function renderNewsPage(content, it, feedModel) {
  const url = `/blog/news/${it.id}/`;
  const themeLabel = categoryLabel(content, it.category);
  const related = feedModel.all
    .filter((x) => x.url !== url && !x.featured)
    .sort((a, b) => Number(b.theme === it.category) - Number(a.theme === it.category) || String(b.date).localeCompare(String(a.date)))
    .slice(0, 3)
    .map((x) => ({ url: x.url, title: x.title, tag: x.kind === "news" ? categoryLabel(content, x.category) : x.tag }));
  return renderPublication({
    kind: "news",
    slug: it.id,
    url,
    title: it.title,
    seoTitle: `${it.title} — ${themeLabel}`,
    description: it.summary,
    summary: it.summary,
    audience: it.audience,
    themeLabel,
    typeLabel: "Новость",
    eventDate: it.date,
    published: it.published || it.verified || it.date,
    updated: it.verified || it.published || it.date,
    coverKind: coverKind({ kind: "news", category: it.category }),
    body: newsBody(it),
    service: NEWS_SERVICE[it.category] || NEWS_SERVICE.business,
    contact: "/contacts/?task=ai",
    related,
    source: it.source,
    ogImage: SITE + "/assets/og/og-blog.jpg"
  });
}

/* ── Демо-материалы ───────────────────────────────────────────────────── */

function exampleBody(ex) {
  return ex.sections.map((s) => {
    const parts = [`<h2 id="${attr(s.id)}">${esc(s.title)}</h2>`];
    for (const p of s.text || []) parts.push(`<p>${esc(p)}</p>`);
    if (s.table) {
      const head = s.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("");
      const rows = s.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("\n");
      parts.push(`<figure class="bl-figure"><div class="bl-table-wrap"><table><caption>${esc(s.table.caption)}</caption><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div></figure>`);
    }
    if (s.quote) parts.push(`<blockquote><p>${esc(s.quote)}</p></blockquote>`);
    if (s.code) parts.push(`<pre class="bl-code"><code>${esc(s.code)}</code></pre>`);
    return parts.join("\n");
  }).join("\n");
}

export function renderExamplePage(content, ex, feedModel) {
  const url = `/blog/${ex.slug}/`;
  const themeLabel = categoryLabel(content, ex.theme);
  const related = feedModel.all.filter((x) => !x.featured).slice(0, 3).map((x) => ({ url: x.url, title: x.title, tag: x.kind === "news" ? categoryLabel(content, x.category) : x.tag }));
  return renderPublication({
    kind: "example",
    slug: ex.slug,
    url,
    title: ex.title,
    seoTitle: `${ex.title} — пример макета`,
    description: ex.desc,
    summary: ex.desc,
    audience: ex.audience,
    themeLabel,
    typeLabel: ex.type,
    published: ex.published,
    updated: ex.updated,
    coverKind: ex.cover === false ? null : (ex.cover || coverKind({ theme: ex.theme })),
    body: exampleBody(ex),
    service: ex.service,
    contact: "/contacts/?task=ai",
    related
  });
}

/* ── RSS, digest, sitemap ─────────────────────────────────────────────── */

function rfc822(dateStr, hourMsk = 9) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, hourMsk - 3, 0, 0));
  return dt.toUTCString();
}

export function renderFeedXml(content, feedModel) {
  const rows = [];
  for (const it of content.items) {
    const url = `${SITE}/blog/news/${it.id}/`;
    rows.push({
      title: it.title,
      link: url,
      guid: url,
      date: it.date,
      desc: `${it.summary} Первоисточник: ${it.source.name} (${it.source.url}).`,
      cat: categoryLabel(content, it.category)
    });
  }
  for (const a of content.articles) {
    rows.push({
      title: a.title,
      link: SITE + a.href,
      guid: SITE + a.href,
      date: a.date,
      desc: a.desc,
      cat: a.tag
    });
  }
  rows.sort((x, y) => String(y.date).localeCompare(String(x.date)));
  const itemsXml = rows.map((r) => `    <item>
      <title>${esc(r.title)}</title>
      <link>${esc(r.link)}</link>
      <guid isPermaLink="true">${esc(r.guid)}</guid>
      <pubDate>${rfc822(r.date, 12)}</pubDate>
      <category>${esc(r.cat)}</category>
      <description>${esc(r.desc)}</description>
    </item>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Блог Вячеслава Дерябина: ИИ и автоматизация для бизнеса</title>
    <link>${SITE}/blog/</link>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Проверенные новости ИИ и автоматизации со ссылками на первоисточники и практические разборы для бизнеса.</description>
    <language>ru</language>
    <lastBuildDate>${rfc822(content.updated || CONTENT_DATE, 9)}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
}

export function renderDigest(content) {
  return JSON.stringify({
    updated: content.updated,
    issue: content.issue,
    dateLabel: content.dateLabel,
    issueTime: content.issueTime,
    items: content.items.map((it) => ({
      id: it.id,
      category: it.category,
      date: it.date,
      title: it.title,
      summary: it.summary,
      source: it.source,
      url: `${SITE}/blog/news/${it.id}/`
    }))
  }, null, 2) + "\n";
}

export function updateSitemap(content, xml) {
  const lastmod = content.updated || CONTENT_DATE;
  const urls = [
    { loc: `${SITE}/blog/`, freq: "daily", prio: "0.9" },
    ...content.items.map((it) => ({ loc: `${SITE}/blog/news/${it.id}/`, freq: "monthly", prio: "0.6" })),
    ...content.articles.map((a) => ({ loc: SITE + a.href, freq: "monthly", prio: "0.7" }))
  ];
  const blocks = urls.map((u) => `  <url>
    <loc>${esc(u.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.prio}</priority>
  </url>`).join("\n");
  const cleaned = xml.replace(/\s*<url>\s*<loc>https:\/\/ai-deryabin\.ru\/blog\/[^<]*<\/loc>[\s\S]*?<\/url>/g, "");
  if (!cleaned.includes("</urlset>")) throw new Error("sitemap.xml: не найден </urlset>");
  return cleaned.replace(/<\/urlset>/, `${blocks}\n</urlset>`);
}

/* ── Запись ───────────────────────────────────────────────────────────── */

function write(rel, data) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data, "utf8");
}

function main() {
  const content = loadContent();
  const feedModel = buildFeed(content);

  write("blog/index.html", renderFeedPage(content));
  for (const it of content.items) {
    write(`blog/news/${it.id}/index.html`, renderNewsPage(content, it, feedModel));
  }
  for (const ex of content.examples || []) {
    write(`blog/${ex.slug}/index.html`, renderExamplePage(content, ex, feedModel));
  }
  write("assets/blog/digest.json", renderDigest(content));
  write("feed.xml", renderFeedXml(content, feedModel));

  const newsDir = path.join(ROOT, "blog", "news");
  if (fs.existsSync(newsDir)) {
    const keep = new Set(content.items.map((it) => it.id));
    for (const d of fs.readdirSync(newsDir, { withFileTypes: true })) {
      if (d.isDirectory() && !keep.has(d.name)) {
        fs.rmSync(path.join(newsDir, d.name), { recursive: true, force: true });
        console.warn("удалена устаревшая страница новости: " + d.name);
      }
    }
  }

  const sitemapPath = path.join(ROOT, "sitemap.xml");
  if (fs.existsSync(sitemapPath)) {
    write("sitemap.xml", updateSitemap(content, fs.readFileSync(sitemapPath, "utf8")));
  }

  console.log(`blog built: ${content.items.length} news, ${content.articles.length} articles, ${contrast(content)} pages, feed ${feedModel.feed.length} cards`);
  console.log("written: blog/index.html, blog/news/*, blog/example-*, assets/blog/digest.json, feed.xml, sitemap.xml");
}

function contrast(content) {
  return content.items.length + (content.examples || []).length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
