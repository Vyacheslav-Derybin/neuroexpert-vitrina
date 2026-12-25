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

## Требования к странице /status/

- Файлы: `vitrine/status/index.html` (+ при необходимости `vitrine/assets/monitor/status.css`, `status.js`).
- Оформление: в стиле витрины (токены `assets/design/deryabin.tokens.css`, `site-nav.css`, `crystal-theme.css`), светлая тема, акцент оранжевый `#ff7c00`, без фиолетовых градиентов/свечений/эмодзи-лейблов. Шапка как на `/contacts/` (site-nav).
- Данные: `fetch('/api/status', {cache:'no-store'})`, автообновление раз в 60 с, кнопка «Обновить», индикатор «обновлено N сек назад», состояние загрузки/ошибки/пустых данных.
- Блоки: общий статус + время замера; ПОСЕЩАЕМОСТЬ (реальные данные собственного счётчика: посетители сегодня/7 дней, просмотры, спарклайн 7 дней по pv/uv, топ страниц, источники, страны — если `visits` null, показать «счётчик ещё не накопил данные»); здоровье маршрутов (таблица/сетка со статусом и мс); воркер (версия + флаги); трафик Cloudflare (7 дней, SVG-спарклайн без внешних библиотек, запросы/просмотры/кэш/5xx/страны); SEO (GSC проиндексировано/исключено/причины, показы/клики, Яндекс Вебмастер); заявки (сегодня/7 дней); клиентские ошибки; инциденты.
- Адаптив: 1440, 1280×680, 390; без горизонтального overflow; семантика и aria; `prefers-reduced-motion`.
- SEO-мета: title «Статус и метрики витрины — Вячеслав Дерябин», description по делу, canonical https://ai-deryabin.ru/status/, OG-теги, `robots: index, follow` (публичный дашборд).
- Запрещено: секреты, токены, внутренние пути, выдуманные цифры, внешние CDN-скрипты.
