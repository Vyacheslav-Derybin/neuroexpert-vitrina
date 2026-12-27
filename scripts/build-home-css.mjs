// Собирает CSS главной в один критический файл и один отложенный.
// Run: node scripts/build-home-css.mjs
// Источники и их порядок — scripts/home-css.manifest.json. Inline <style> из <head>
// вынесены в assets/design/home.inline-N.20261227.css, чтобы сохранить порядок каскада.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML_PATH = path.join(ROOT, 'index.html');
const MANIFEST = path.join(ROOT, 'scripts', 'home-css.manifest.json');
const OUT_CRITICAL = 'assets/design/home.critical.20261227.css';
const OUT_DEFERRED = 'assets/design/home.deferred.20261227.css';
const DEFERRED = new Set([
  'assets/agent/agent.css',
  'assets/audit/audit-form.css',
  'assets/audit/author-block.css',
  'assets/monitor/metrika.css',
]);

const entries = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const critical = [];
const deferred = [];
for (const e of entries) {
  const css = fs.readFileSync(path.join(ROOT, e.file), 'utf8');
  if (DEFERRED.has(e.file)) deferred.push({ label: e.file, css });
  else critical.push({ label: e.file, css });
}
const stamp = '/* built by scripts/build-home-css.mjs — не редактировать вручную */\n';
const toBundle = (parts) => stamp + parts.map((p) => `/* ---- ${p.label} ---- */\n${p.css}\n`).join('');
fs.writeFileSync(path.join(ROOT, OUT_CRITICAL), toBundle(critical));
fs.writeFileSync(path.join(ROOT, OUT_DEFERRED), toBundle(deferred));

const criticalLink = `<link rel="stylesheet" href="/${OUT_CRITICAL}?v=20261227b">`;
const deferredLink = `<link rel="stylesheet" href="/${OUT_DEFERRED}?v=20261227b" media="print" onload="this.media='all'">\n<noscript><link rel="stylesheet" href="/${OUT_DEFERRED}?v=20261227b"></noscript>`;

let html = fs.readFileSync(HTML_PATH, 'utf8');
if (!html.includes(`/${OUT_CRITICAL}`)) {
  const headStart = html.indexOf('<head');
  const headEnd = html.indexOf('</head>');
  if (headStart < 0 || headEnd < 0) throw new Error('index.html: no <head>');
  const head = html.slice(headStart, headEnd);
  const tagRe = /<link\b[^>]*rel=["']stylesheet["'][^>]*>|<style\b[^>]*>[\s\S]*?<\/style>/gi;
  const tags = [...head.matchAll(tagRe)];
  if (!tags.length) throw new Error('index.html: no stylesheets');
  let newHead = head;
  for (const m of [...tags].reverse()) {
    newHead = newHead.slice(0, m.index) + newHead.slice(m.index + m[0].length);
  }
  const firstAt = tags[0].index;
  const lastEnd = tags[tags.length - 1].index + tags[tags.length - 1][0].length;
  const removed = tags.reduce((sum, m) => sum + m[0].length, 0);
  const deferredAt = lastEnd - removed;
  newHead = newHead.slice(0, deferredAt) + '\n' + deferredLink + '\n' + newHead.slice(deferredAt);
  newHead = newHead.slice(0, firstAt) + criticalLink + newHead.slice(firstAt);
  html = html.slice(0, headStart) + newHead + html.slice(headEnd);
  fs.writeFileSync(HTML_PATH, html);
}
console.log('critical:', critical.length, 'parts ->', OUT_CRITICAL, fs.statSync(path.join(ROOT, OUT_CRITICAL)).size, 'bytes');
console.log('deferred:', deferred.length, 'parts ->', OUT_DEFERRED, fs.statSync(path.join(ROOT, OUT_DEFERRED)).size, 'bytes');
