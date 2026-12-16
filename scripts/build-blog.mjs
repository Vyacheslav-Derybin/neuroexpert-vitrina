// Сборка блога-хаба из scripts/blog-content.json (Node stdlib, без зависимостей).
// Запуск: node C:\SuperAgent\vitrine\scripts\build-blog.mjs
// Что делает: заполняет blog/index.html статичными карточками (SEO/no-JS), пишет
// assets/blog/digest.json для cron-рассылки Telegram и feed.xml (RSS).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const content = JSON.parse(fs.readFileSync(path.join(HERE, "blog-content.json"), "utf8"));
const blogPath = path.join(ROOT, "blog", "index.html");
const digestPath = path.join(ROOT, "assets", "blog", "digest.json");
const feedPath = path.join(ROOT, "feed.xml");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = (s) => esc(s).replace(/'/g, "&#39;");
const catLabel = (id) => (content.categories.find((c) => c.id === id) || { label: id }).label;
const MONTHS_RU = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const ruDate = (date) => {
  const [y, m, d] = String(date || "").split("-").map(Number);
  if (!y || !m || !d) return String(date || "");
  return `${d} ${MONTHS_RU[m - 1]} ${y}`;
};

const items = [...content.items].sort((a, b) => {
  if (Boolean(b.featured) !== Boolean(a.featured)) return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
  return String(b.date).localeCompare(String(a.date));
});
const featured = items.find((it) => it.featured) || items[0];
if (!featured) throw new Error("blog-content.json: нет материалов");
const feedItems = items.filter((it) => it !== featured);

const sourceOrg = (name) => {
  const n = String(name || "");
  if (/google/i.test(n)) return "Google";
  if (/github/i.test(n)) return "GitHub";
  if (/cloudflare/i.test(n)) return "Cloudflare";
  if (/openai/i.test(n)) return "OpenAI";
  if (/hugging\s*face/i.test(n)) return "Hugging Face";
  return n;
};
const sources = new Set(items.map((it) => sourceOrg(it.source && it.source.name)).filter(Boolean));

function sourceLink(it, cls = "bl-source") {
  return `<a class="${cls}" href="${attr(it.source.url)}" target="_blank" rel="noopener">Первоисточник: ${esc(it.source.name)} <svg class="bl-icon" aria-hidden="true"><use href="#i-ext"/></svg></a>`;
}

function renderFeatured(it) {
  return `<article class="bl-featured">
  <div class="bl-featured-top">
    <span class="bl-featured-label">Главное сегодня</span>
    <span>Опубликовано <time datetime="${attr(it.date)}">${esc(ruDate(it.date))}</time></span>
  </div>
  <h2 class="bl-featured-title">${esc(it.title)}</h2>
  <p class="bl-featured-what">${esc(it.what)}</p>
  <p class="bl-featured-why"><span>Почему важно</span>${esc(it.why)}</p>
  <div class="bl-featured-foot">
    ${sourceLink(it, "bl-featured-source")}
    <span class="bl-verified"><svg class="bl-icon" aria-hidden="true"><use href="#i-check"/></svg>Проверено ${esc(ruDate(it.verified || content.updated))}</span>
  </div>
</article>`;
}

function renderStory(it, idx = 0) {
  const search = [it.title, it.summary || "", it.what || "", it.why || "", it.source.name, catLabel(it.category)].join(" ").toLowerCase();
  const compact = idx >= 2;
  const cls = compact ? "bl-story bl-story-compact" : "bl-story";
  const body = compact
    ? `<p class="bl-story-what">${esc(it.summary || it.what)}</p>`
    : `<p class="bl-story-what">${esc(it.what)}</p>\n    <p class="bl-story-why"><span class="bl-story-why-label">Почему важно</span>${esc(it.why)}</p>`;
  return `<article class="${cls}" data-category="${attr(it.category)}" data-search="${attr(search)}" id="item-${attr(it.id)}">
  <div class="bl-story-side">
    <time class="bl-story-date" datetime="${attr(it.date)}">${esc(ruDate(it.date))}</time>
    <span class="bl-tag bl-tag-${attr(it.category)}">${esc(catLabel(it.category))}</span>
  </div>
  <div class="bl-story-main">
    <h3 class="bl-story-title">${esc(it.title)}</h3>
    ${body}
    <div class="bl-story-foot">
      ${sourceLink(it)}
      <span class="bl-verified"><svg class="bl-icon" aria-hidden="true"><use href="#i-check"/></svg>Проверено ${esc(ruDate(it.verified || content.updated))}</span>
    </div>
  </div>
</article>`;
}

function renderFilters() {
  const counts = new Map();
  for (const it of feedItems) counts.set(it.category, (counts.get(it.category) || 0) + 1);
  const buttons = [`<button class="bl-chip" type="button" data-filter="all" aria-pressed="true">Все <b>${feedItems.length}</b></button>`];
  for (const c of content.categories) {
    if (!counts.get(c.id)) continue;
    buttons.push(`<button class="bl-chip" type="button" data-filter="${attr(c.id)}" aria-pressed="false">${esc(c.label)} <b>${counts.get(c.id)}</b></button>`);
  }
  return buttons.join("\n        ");
}

function renderArticles() {
  return content.articles.map((a) => `<article class="bl-article-card">
  <div class="bl-article-top"><span class="bl-tag">${esc(a.tag)}</span><span class="bl-read">${esc(a.read)} чтения</span></div>
  <h3 class="bl-article-title"><a href="${attr(a.href)}">${esc(a.title)}</a></h3>
  <p class="bl-article-desc">${esc(a.desc)}</p>
  <div class="bl-article-foot">
    <a class="bl-article-link" href="${attr(a.href)}">Читать разбор <svg class="bl-icon" aria-hidden="true"><use href="#i-arrow"/></svg></a>
    <a class="bl-article-cta" href="${attr(a.cta.href)}"${/^https?:/.test(a.cta.href) ? ' target="_blank" rel="noopener"' : ""}>${esc(a.cta.label)}</a>
  </div>
</article>`).join("\n      ");
}

function renderJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Блог: проверенные новости ИИ и автоматизации",
    description: "Ежедневный дайджест проверенных новостей ИИ и автоматизации со ссылками на первоисточники и практические разборы.",
    url: "https://ai-deryabin.ru/blog/",
    inLanguage: "ru-RU",
    dateModified: content.updated,
    author: { "@type": "Person", name: "Вячеслав Дерябин", url: "https://ai-deryabin.ru/" },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((it, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: it.title,
        url: it.source.url,
      })),
    },
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function rfc822(dateStr, hourMsk = 9) {
  // 09:00 МСК = 06:00 UTC
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, hourMsk - 3, 0, 0));
  return dt.toUTCString();
}

function renderFeed() {
  const rows = [];
  for (const it of items) {
    rows.push({
      title: it.title,
      link: it.source.url,
      guid: it.source.url,
      date: it.date,
      desc: `${it.summary} Первоисточник: ${it.source.name} (${it.source.url}). Проверено ${ruDate(it.verified || content.updated)}.`,
      cat: catLabel(it.category),
    });
  }
  for (const a of content.articles) {
    rows.push({
      title: a.title,
      link: "https://ai-deryabin.ru" + a.href,
      guid: "https://ai-deryabin.ru" + a.href,
      date: a.date,
      desc: a.desc,
      cat: a.tag,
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
    <title>Блог Вячеслава Дерябина: ИИ и автоматизация</title>
    <link>https://ai-deryabin.ru/blog/</link>
    <atom:link href="https://ai-deryabin.ru/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Проверенные новости ИИ и автоматизации со ссылками на первоисточники и практические разборы для бизнеса.</description>
    <language>ru</language>
    <lastBuildDate>${rfc822(content.updated, 9)}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
}

function inject(html, name, value) {
  const re = new RegExp(`<!--${name}-->[\\s\\S]*?<!--/${name}-->`, "g");
  const out = html.replace(re, () => `<!--${name}-->${value}<!--/${name}-->`);
  if (out === html && !re.test(html)) throw new Error(`marker ${name} not found`);
  return out;
}

let html = fs.readFileSync(blogPath, "utf8");
html = html.replace(/<time datetime="\d{4}-\d{2}-\d{2}"><!--DATE_LABEL-->/g, `<time datetime="${content.updated}"><!--DATE_LABEL-->`);
html = inject(html, "DATE_LABEL", esc(content.dateLabel));
html = inject(html, "ISSUE_TIME", esc(content.issueTime));
html = inject(html, "ITEM_COUNT", String(items.length));
html = inject(html, "FEED_COUNT", String(feedItems.length));
html = inject(html, "SOURCE_COUNT", String(sources.size));
html = inject(html, "FEATURED", renderFeatured(featured));
html = inject(html, "FILTERS", renderFilters());
html = inject(html, "FEED", feedItems.map((it, i) => renderStory(it, i)).join("\n        "));
html = inject(html, "ARTICLES", renderArticles());
html = inject(html, "JSONLD", renderJsonLd());
fs.writeFileSync(blogPath, html, "utf8");

fs.mkdirSync(path.dirname(digestPath), { recursive: true });
fs.writeFileSync(digestPath, JSON.stringify({
  updated: content.updated,
  issue: content.issue,
  dateLabel: content.dateLabel,
  issueTime: content.issueTime,
  items: items.map((it) => ({ id: it.id, category: it.category, date: it.date, title: it.title, summary: it.summary, source: it.source })),
}, null, 2) + "\n", "utf8");

fs.writeFileSync(feedPath, renderFeed(), "utf8");

console.log(`blog built: ${items.length} news, ${content.articles.length} articles, sources ${sources.size}`);
console.log(`written: ${path.relative(ROOT, digestPath)}, ${path.relative(ROOT, feedPath)}, ${path.relative(ROOT, blogPath)}`);
