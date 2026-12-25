// Собирает единый каталог заявки (assets/lead/catalog.js) из QA-таблиц и прайса.
// Запуск: node scripts/build-lead-catalog.mjs [--check]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "scripts", "lead-source");
const out = path.join(root, "assets", "lead", "catalog.js");
const checkOnly = process.argv.includes("--check");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const clean = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ";") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (ch !== "\r") field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function toObjects(text) {
  const rows = parseCsv(text);
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}

const pairsRaw = toObjects(fs.readFileSync(path.join(src, "01-Services-56.csv"), "utf8"));
const tasksRaw = toObjects(fs.readFileSync(path.join(src, "02-Tasks-11.csv"), "utf8"));
const prices = JSON.parse(fs.readFileSync(path.join(src, "prices.json"), "utf8"));

const sectors = {};
const services = {};
const pairs = {};
for (const r of pairsRaw) {
  const key = `${r.sector}|${r.service}`;
  if (pairs[key]) throw new Error("Дубль пары: " + key);
  sectors[r.sector] ||= r["Сфера"];
  services[r.service] ||= r["Услуга"];
  pairs[key] = {
    id: r.ID,
    sector: r.sector,
    service: r.service,
    sectorTitle: r["Сфера"],
    serviceTitle: r["Услуга"],
    card: r["Текст карточки"],
    hint: r["Ориентир ТЗ"],
    discuss: r["Обсудить"],
    action2: r["Действие 2"],
    address2: r["Адрес 2"],
    duplicate: r["Дубль"] === "Да",
    proposal: r["Предложение"],
    task: r["Поле задачи"],
    draft: r["Черновик без контактов"],
  };
}

const tasks = {};
for (const r of tasksRaw) {
  const slug = r["Код"];
  if (tasks[slug]) throw new Error("Дубль кода задачи: " + slug);
  tasks[slug] = {
    slug,
    demo: r["Демо"],
    direct: r["Прямая заявка"],
    title: r["Ожидаемая задача без расчёта"],
    extra: r["Дополнительно"],
  };
}

const errors = [];
if (Object.keys(sectors).length !== 7) errors.push("Сфер должно быть 7: " + Object.keys(sectors).length);
if (Object.keys(services).length !== 8) errors.push("Услуг должно быть 8: " + Object.keys(services).length);
if (Object.keys(pairs).length !== 56) errors.push("Пар должно быть 56: " + Object.keys(pairs).length);
for (const s of Object.keys(sectors)) for (const v of Object.keys(services)) if (!pairs[`${s}|${v}`]) errors.push("Нет пары " + s + "|" + v);
for (const [key, p] of Object.entries(pairs)) {
  if (p.service === "audit" && p.address2 !== "/#quick-audit") errors.push(`Пара ${key}: адрес аудита на главной должен быть /#quick-audit, а не ${p.address2}`);
}
if (Object.keys(tasks).length !== 11) errors.push("Кодов задач должно быть 11: " + Object.keys(tasks).length);
if (prices.packages.length !== 3) errors.push("Комплектов должно быть 3");
const expectPkg = { start: [55000, "7–10 дней"], business: [90000, "2–3 недели"], turnkey: [130000, "3–4 недели"] };
for (const p of prices.packages) {
  const e = expectPkg[p.id];
  if (!e) errors.push("Неизвестный комплект " + p.id);
  else if (p.from !== e[0] || p.term !== e[1]) errors.push(`Комплект ${p.id}: ${p.from}/${p.term} ≠ ${e[0]}/${e[1]}`);
}
const expectSvc = { tasks: 5000, maintenance: 3000, "ai-support": 15000, "ai-impl": 150000 };
for (const s of prices.services) if (expectSvc[s.id] !== s.from) errors.push(`Услуга ${s.id}: ${s.from} ≠ ${expectSvc[s.id]}`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }

const catalog = {
  version: prices.revision,
  prices,
  sectors,
  services,
  pairs,
  tasks,
};
const code = "/* Автогенерация: scripts/build-lead-catalog.mjs. Не править руками. */\n" +
  "window.DyCatalog = " + JSON.stringify(catalog, null, 1) + ";\n";

if (checkOnly) {
  const current = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "";
  if (current !== code) { console.error("catalog.js расходится с исходниками. Запустите node scripts/build-lead-catalog.mjs"); process.exit(1); }
  console.log(`OK: 56 пар, 11 кодов, 3 комплекта, ${prices.services.length} позиций прайса.`);
} else {
  fs.writeFileSync(out, code);
  console.log(`catalog.js обновлён: 56 пар, 11 кодов, 3 комплекта, ${prices.services.length} позиций прайса.`);
}
