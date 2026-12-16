// Пересборка четырёх статей блога в единый шаблон editorial (blog.css + fin-head/fin-foot).
// Запуск: node C:\SuperAgent\vitrine\scripts\rebuild-articles.mjs
// Контент статьи сохраняется в маркерах ART_BODY_START/END, поэтому скрипт идемпотентен.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const content = JSON.parse(fs.readFileSync(path.join(HERE, "blog-content.json"), "utf8"));
const articles = content.articles || [];

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const HEADER = `<header class="fin-head" id="fin-head">
  <div class="fin-head-in">
    <a class="fin-logo" href="/" aria-label="ai-deryabin.ru, на главную">
      <span class="fin-mark" aria-hidden="true">AI</span>
      <span class="fin-domain">ai-deryabin.ru</span>
    </a>
    <nav class="fin-nav" id="site-nav" aria-label="Разделы">
      <a href="/">Главная</a>
      <a href="/portfolio/">Портфолио</a>
      <a href="/tools/">Инструменты</a>
      <a href="/blog/" aria-current="page">Блог</a>
      <a href="/#contacts">Контакты</a>
    </nav>
    <a class="fin-id" href="/#about" aria-label="Обо мне: Вячеслав Дерябин, Нижний Новгород, разработчик">
      <span class="fin-id-txt">
        <strong>Вячеслав Дерябин</strong>
        <span>Нижний Новгород / разработчик<br>инженер / автоматизация</span>
      </span>
      <img src="/assets/portrait.webp" alt="Вячеслав Дерябин" width="54" height="54" decoding="async" fetchpriority="high">
    </a>
    <button class="fin-burger" type="button" aria-expanded="false" aria-controls="fin-mnav"><i aria-hidden="true"></i><span>Меню</span></button>
  </div>
  <div class="fin-mnav" id="fin-mnav" hidden>
    <a href="/">Главная <span>01</span></a>
    <a href="/portfolio/">Портфолио <span>02</span></a>
    <a href="/tools/">Инструменты <span>03</span></a>
    <a href="/blog/" aria-current="page">Блог <span>04</span></a>
    <a href="/#contacts">Контакты <span>05</span></a>
  </div>
</header>`;

const SVG = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-send" viewBox="0 0 24 24"><path d="M3.4 11.3 20.6 3.7c.7-.3 1.3.3 1 1l-7.6 17.2c-.3.7-1.3.7-1.6 0l-2.2-5.8-5.8-2.2c-.7-.3-.7-1.3-.1-1.6z"/></symbol>
  <symbol id="i-ext" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M11 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></symbol>
  <symbol id="i-cal" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16M8 14h3M8 17.5h6"/></symbol>
  <symbol id="i-rss" viewBox="0 0 24 24"><circle cx="6" cy="18" r="1.4"/><path d="M5 11a8 8 0 0 1 8 8M5 6a13 13 0 0 1 13 13"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></symbol>
</svg>`;

const FOOTER = `<footer class="fin-foot">
  <div class="fin-wrap fin-foot-in">
    <span>Вячеслав Дерябин / Нижний Новгород / 2026</span>
    <div class="fin-foot-links">
      <a href="/">Главная</a>
      <a href="/portfolio/">Портфолио</a>
      <a href="/tools/">Инструменты</a>
      <a href="/blog/">Блог</a>
      <a href="/feed.xml">RSS</a>
      <a href="https://github.com/Vyacheslav-Derybin" target="_blank" rel="noopener">GitHub</a>
      <a href="https://t.me/neuroslide_pro_bot" target="_blank" rel="noopener">Telegram</a>
    </div>
    <span class="fin-foot-meta"><span>Лист 06 / Блог</span><span>56.3269° N / 44.0959° E</span></span>
  </div>
</footer>`;

const SUBSCRIBE = `<section class="bl-sub bl-art-sub" aria-labelledby="art-sub-title">
        <p class="bl-sub-time">09:00 МСК</p>
        <h2 id="art-sub-title">Дайджест дня в Telegram</h2>
        <p>Одно короткое сообщение каждое утро: главные проверенные новости ИИ и автоматизации со ссылками на первоисточники.</p>
        <ul class="bl-sub-list">
          <li><svg class="bl-icon" aria-hidden="true"><use href="#i-check"/></svg>Одно сообщение в день</li>
          <li><svg class="bl-icon" aria-hidden="true"><use href="#i-check"/></svg>Только первоисточники</li>
          <li><svg class="bl-icon" aria-hidden="true"><use href="#i-check"/></svg>Отписка одной командой</li>
        </ul>
        <a class="bl-btn bl-btn-primary" href="https://t.me/neuroslide_pro_bot?start=digest" target="_blank" rel="noopener"><svg class="bl-icon" aria-hidden="true"><use href="#i-send"/></svg>Подписаться в Telegram</a>
        <div class="bl-sub-links">
          <a href="/assets/blog/digest-reminder.ics" download><svg class="bl-icon" aria-hidden="true"><use href="#i-cal"/></svg>Напоминание в календарь</a>
          <a href="/feed.xml" type="application/rss+xml"><svg class="bl-icon" aria-hidden="true"><use href="#i-rss"/></svg>RSS-лента</a>
        </div>
        <p class="bl-sub-note">Подписка открывается в Telegram-ассистенте <a href="https://t.me/neuroslide_pro_bot" target="_blank" rel="noopener">@neuroslide_pro_bot</a>. <a href="/privacy.html">Политика</a>.</p>
      </section>`;

let changed = 0;
for (const a of articles) {
  const slug = a.href.replace(/^\/blog\//, "").replace(/\/$/, "");
  const file = path.join(ROOT, "blog", slug, "index.html");
  if (!fs.existsSync(file)) { console.log("SKIP (no file)", slug); continue; }
  const old = fs.readFileSync(file, "utf8");

  // Метаданные из прежней версии страницы.
  const grab = (re, fallback = "") => { const m = old.match(re); return m ? m[1].trim() : fallback; };
  const title = grab(/<title>([\s\S]*?)<\/title>/, a.title);
  const desc = grab(/<meta name="description" content="([^"]*)"/, a.desc);
  const canonical = grab(/<link rel="canonical" href="([^"]*)"/, "https://ai-deryabin.ru" + a.href);
  const ogImage = grab(/<meta property="og:image" content="([^"]*)"/, "https://ai-deryabin.ru/assets/og.jpg");
  const ld = [...old.matchAll(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g)].map((m) => m[0].replace(/"dateModified":"[^"]*"/g, '"dateModified":"2026-12-16"'));

  let body;
  if (old.includes("<!--ART_BODY_START-->") && old.includes("<!--ART_BODY_END-->")) {
    body = old.slice(old.indexOf("<!--ART_BODY_START-->") + "<!--ART_BODY_START-->".length, old.indexOf("<!--ART_BODY_END-->")).trim();
  } else {
    const m = old.match(/<main id="main" class="prose">([\s\S]*?)<\/main>/);
    if (!m) { console.log("SKIP (no body)", slug); continue; }
    body = m[1].trim();
  }
  // Чистим известный дубль заголовка в online-zapis.
  body = body.replace(/<h2>Разборы по темам<\/h2>\s*/g, "");

  const related = articles.filter((x) => x.href !== a.href).map((x) => `<li><a href="${esc(x.href)}"><span class="bl-related-tag">${esc(x.tag)}</span><span>${esc(x.title)}</span></a></li>`).join("\n          ");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ru_RU">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<meta name="robots" content="index, follow, max-snippet:-1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="author" content="Вячеслав Дерябин">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#eff1f4">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/assets/icon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Блог ai-deryabin.ru" href="/feed.xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/fonts/unbounded-400800-cyrillic.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/fonts/onest-300700-cyrillic.woff2">
<link rel="stylesheet" href="/assets/fonts/fonts.css?v=20261208">
<link rel="stylesheet" href="/assets/design/final.css?v=20261211a">
<link rel="stylesheet" href="/assets/design/workflow.css?v=3">
<link rel="stylesheet" href="/assets/blog/blog.css?v=20261216a">
<link rel="stylesheet" href="/assets/agent/agent.css?v=20261216b">
<style>
/* Hallmark · checked: 2026-12-16 · genre: editorial · surface: absolute · inline guard layer */
html, body { overflow-x: clip; }
:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
a:active, button:active { filter: brightness(0.92); }
button:disabled, [aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; }
</style>
${ld.join("\n")}
</head>
<body class="bl-page">
<a class="skip" href="#main">К содержанию</a>
${SVG}
<div class="bl-art-progress" aria-hidden="true"><i></i></div>
${HEADER}
<main id="main">
<div class="wf-sheet">
<div class="wf-field" aria-hidden="true"><div class="wf-atmosphere"></div></div>
<article class="bl-art">
  <div class="bl-art-wrap">
    <nav class="bl-crumb" aria-label="Хлебные крошки">
      <a href="/">Главная</a><span aria-hidden="true">/</span><a href="/blog/">Блог</a><span aria-hidden="true">/</span><span aria-current="page">${esc(a.tag)}</span>
    </nav>
    <div class="bl-prose">
<!--ART_BODY_START-->
${body}
<!--ART_BODY_END-->
    </div>
  </div>
</article>

<section class="bl-art-after" aria-labelledby="art-sub-title">
  <div class="bl-art-wrap">
      ${SUBSCRIBE}
    <div class="bl-related">
      <h2>Другие разборы</h2>
      <ul class="bl-related-list">
          ${related}
      </ul>
    </div>
  </div>
</section>
</div>
</main>
${FOOTER}
<script src="/assets/design/page.js?v=20261210a" defer></script>
<script src="/assets/blog/blog.js?v=20261216a" defer></script>
<script src="/assets/agent/agent.js?v=20261216b" defer></script>
</body>
</html>
`;
  fs.writeFileSync(file, html, "utf8");
  changed += 1;
  console.log("rebuilt", slug);
}
console.log("done:", changed);
