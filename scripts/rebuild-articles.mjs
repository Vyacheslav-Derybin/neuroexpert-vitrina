// Пересборка четырёх статей блога в единый шаблон публикации.
// Контент статьи сохраняется в маркерах ART_BODY_START/END, поэтому скрипт идемпотентен.
// Запуск: node scripts/rebuild-articles.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadContent, buildFeed, renderPublication, categoryLabel, SITE } from "./build-blog.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const content = loadContent();
const feedModel = buildFeed(content);

function cleanBody(raw) {
  let body = String(raw || "").trim();
  body = body.replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/i, "");
  body = body.replace(/<div class="meta">[\s\S]*?<\/div>\s*/i, "");
  body = body.replace(/<div class="toc">[\s\S]*?<\/div>\s*/i, "");
  const ctaAt = body.indexOf('<div class="cta">');
  if (ctaAt !== -1) body = body.slice(0, ctaAt).trim();
  // Широкие таблицы получают собственную горизонтальную прокрутку.
  if (!body.includes('<div class="bl-table-wrap">')) {
    body = body.replace(/<table([^>]*)>([\s\S]*?)<\/table>/gi, '<div class="bl-table-wrap"><table$1>$2</table></div>');
  }
  return body;
}

let changed = 0;
for (const a of content.articles) {
  const slug = a.href.replace(/^\/blog\//, "").replace(/\/$/, "");
  const file = path.join(ROOT, "blog", slug, "index.html");
  if (!fs.existsSync(file)) { console.log("SKIP (no file)", slug); continue; }
  const old = fs.readFileSync(file, "utf8");

  const grab = (re, fallback = "") => { const m = old.match(re); return m ? m[1].trim() : fallback; };
  const seoTitle = grab(/<title>([\s\S]*?)<\/title>/, a.title);
  const description = grab(/<meta name="description" content="([^"]*)"/, a.desc);

  let body;
  if (old.includes("<!--ART_BODY_START-->") && old.includes("<!--ART_BODY_END-->")) {
    body = old.slice(old.indexOf("<!--ART_BODY_START-->") + "<!--ART_BODY_START-->".length, old.indexOf("<!--ART_BODY_END-->"));
  } else {
    const m = old.match(/<main id="main" class="prose">([\s\S]*?)<\/main>/);
    if (!m) { console.log("SKIP (no body)", slug); continue; }
    body = m[1];
  }
  body = cleanBody(body);

  const ogPath = path.join(ROOT, "assets", "og", `og-blog-${slug}.jpg`);
  const ogImage = fs.existsSync(ogPath) ? `${SITE}/assets/og/og-blog-${slug}.jpg` : `${SITE}/assets/og/og-blog.jpg`;

  const related = feedModel.all
    .filter((x) => x.url !== a.href && !x.featured)
    .sort((x, y) => Number(y.theme === a.theme) - Number(x.theme === a.theme) || String(y.date).localeCompare(String(x.date)))
    .slice(0, 3)
    .map((x) => ({ url: x.url, title: x.title, tag: x.kind === "news" ? categoryLabel(content, x.category) : x.tag }));

  const html = renderPublication({
    kind: "article",
    slug,
    url: a.href,
    title: a.title,
    seoTitle,
    description,
    summary: a.desc,
    audience: a.audience,
    themeLabel: a.tag,
    typeLabel: a.type || "Разбор",
    published: a.date,
    updated: a.updated || a.date,
    read: a.read,
    coverKind: { booking: "booking", audit: "audit", docs: "docs", agents: "assistant" }[a.theme] || "ai",
    body: `<!--ART_BODY_START-->\n${body}\n<!--ART_BODY_END-->`,
    service: a.service,
    contact: a.contact,
    related,
    ogImage
  });

  fs.writeFileSync(file, html, "utf8");
  changed += 1;
  console.log("rebuilt", slug);
}
console.log("done:", changed);
