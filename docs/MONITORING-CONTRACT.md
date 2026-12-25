# Контракт мониторинга витрины (2026-12-25)

Источник: локальный сборщик `C:\SuperAgent\tools\vitrine_monitor.py` (каждые 15 мин) →
Cloudflare KV `status:snapshot` → Worker `GET https://ai-deryabin.ru/api/status`.
Публичная страница дашборда: `/status/` (статика в репозитории vitrine, без секретов).

## GET /api/status → 200 application/json

```json
{
  "ok": true,
  "service": "vitrine-status",
  "version": "1.9",
  "generated_at": "2026-12-25T19:50:00Z",
  "stale": false,
  "overall": "ok",
  "summary": { "routes_total": 30, "routes_ok": 30, "failed": 0, "avg_ms": 240, "max_ms": 620 },
  "checks": [
    { "name": "home", "url": "https://ai-deryabin.ru/", "ok": true, "status": 200, "ms": 210 }
  ],
  "uptime": { "d1": 100.0, "d7": 99.9, "d30": null, "samples": 120 },
  "worker": { "ok": true, "version": "1.9", "model": "deepseek/deepseek-v4.1-flash-1214",
              "flags": { "deepseek": true, "telegram": true, "kv": true, "webhook": true, "digest": true, "audit_proxy": true, "dry_run": false } },
  "traffic": {
    "source": "cloudflare", "period_days": 7, "requests": 16935, "page_views": 2963,
    "cache_share_pct": 39.1, "status_5xx": 0, "status_4xx": 120,
    "daily": [ { "date": "2026-12-18", "requests": 2211, "page_views": 479 } ],
    "top_countries": [ { "code": "NL", "requests": 10717 } ]
  },
  "seo": {
    "as_of": "2026-12-25",
    "gsc": { "indexed": 18, "not_indexed": 11,
             "reasons": [ { "reason": "Исключено тегом noindex", "count": 3 } ],
             "clicks": 5, "impressions": 120,
             "top_queries": [ { "q": "ии автоматизация", "clicks": 0, "impressions": 5 } ] },
    "yandex": { "indexed": null, "pages_in_search": null, "iks": null, "note": "..." }
  },
  "visits": {
    "source": "own-counter", "period_days": 7,
    "today": { "pv": 12, "uv": 9 },
    "last7d": { "pv": 131, "uv": 84 },
    "daily": [ { "date": "2026-12-19", "pv": 18, "uv": 14 } ],
    "top_pages": [ { "path": "/", "pv": 40 } ],
    "top_referrers": [ { "host": "ya.ru", "pv": 5 } ],
    "top_countries": [ { "code": "RU", "pv": 90 } ],
    "last_visit_at": "2026-12-25T19:00:00Z"
  },
  "leads": { "today": 0, "last7d": 0, "last_lead_at": null },
  "errors": { "client_24h": 0, "client_last": [ { "at": "2026-12-25T19:00:00Z", "page": "/", "message": "..." } ] },
  "incidents": [ { "at": "2026-12-25T18:00:00Z", "service": "worker", "message": "...", "resolved": true } ]
}
```

Поля могут быть `null`, если источник недоступен; страница обязана показывать «нет данных», а не выдумывать цифры.
`overall`: `ok` (все проверки ок), `warn` (есть деградация/устаревшие данные), `down` (сайт или воркер лежат).

## Требования к странице /status/ (редизайн 26.12.2026: «Пульт витрины»)

- Файлы: `vitrine/status/index.html` + `vitrine/assets/monitor/status.css` + `vitrine/assets/monitor/status.js`.
- Смысл: профессиональный, интуитивно понятный пульт для не разработчика. Каждая метрика — отдельная карточка; всё второстепенное спрятано в свёрнутые панели `<details>`.
- Оформление: единая тема витрины (`body.ds-page.dy-three`): керамика `#FEFEFE`, графит `#32383B`, оранжевая дуга `#FF8300`, шрифт Manrope; без синего/фиолетового, без эмодзи-лейблов. Шапка и футер как на `/contacts/` (`site-nav.css`), версии ассетов `?v=` подняты вместе с шапкой.
- Hero: заголовок «Пульт витрины», пояснение простыми словами, чип общего состояния («Всё работает» / «Есть замечания» / «Нет связи с сервером»), время замера, кнопка «Обновить», «обновлено N сек назад».
- 6 KPI-карточек: Посетители сегодня (uv + за 7 дней + спарклайн); Просмотры страниц (pv + за 7 дней + спарклайн); Заявки с сайта (сегодня/7 дней); Страницы сайта (N из M, среднее время, кнопка-переход к списку); Ошибки у посетителей (за сутки); Поиск Google (страниц в поиске, клики/показы, переход к SEO).
- Свёрнутые панели `<details>`: «Посещаемость по дням» (столбцы pv/uv, топ страниц, источники, страны), «Все страницы сайта» (таблица в скролле с человеческими названиями и путями), «Нагрузка и стабильность» (Cloudflare 7 дней: обращения, успешные ответы, отдано из кэша, ошибки сервера, ненайденные адреса, состав ответов, спарклайн, страны), «Поиск: Google и Яндекс» (индексация, причины исключения, показы/клики/CTR/позиция, топ-запросы, Яндекс или `note`), «Для разработчика» (версия воркера, модель, флаги, аптайм, HTTPS, sitemap, время замера), «Журнал сбоев».
- Термины — простыми словами: 5xx → «ошибки сервера», кэш → «отдано из кэша», 4xx → «ненайденные адреса», CTR поясняется, «просмотры/посетители», а не pv/uv. Технические детали — только в панели «Для разработчика».
- Данные: `fetch('/api/status', {cache:'no-store'})`, автообновление раз в 60 с; состояния загрузки, ошибки (плашка «Повторить»), устаревания (`stale` / старше 45 мин), `visits=null` («счётчик ещё не накопил данные»). Только `textContent`/`createElement`, без innerHTML.
- Адаптив: 1440, 1280×680, 390; без горизонтального overflow; семантика и aria; `prefers-reduced-motion`; печать.
- SEO-мета: title «Пульт витрины: что происходит на сайте ai-deryabin.ru | Вячеслав Дерябин», description по делу, canonical https://ai-deryabin.ru/status/, OG/Twitter-теги, `robots: index, follow`.
- Запрещено: секреты, токены, внутренние пути, выдуманные цифры, внешние CDN-скрипты.
