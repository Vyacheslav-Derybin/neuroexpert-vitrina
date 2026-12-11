# DEPLOY — чек-лист выкладки витрины (внутренний файл, в dist не попадает)

Деплой только по GO оператора. Ничего из этого не делается агентами автоматически.

## 0. Проверить, что сейчас открыто наружу (до перехода на чистый деплой)

PowerShell, с любого компьютера:

    foreach ($p in "CONTEXT.md","audit-report.md","MANUAL-STEPS.md","REDESIGN.md","promo/PLAN.md","voice/deploy.ps1","voice/wrangler.toml","scripts/sverka.py") {
      try { $r = Invoke-WebRequest "https://ai-deryabin.ru/$p" -Method Head -UseBasicParsing; "$p -> $($r.StatusCode)  ОТКРЫТ" }
      catch { "$p -> закрыт" }
    }

Если что-то «ОТКРЫТ» — переход на п.2 обязателен.

## 1. Локальная проверка (оператор)

- `http://127.0.0.1:8901/` — главная на 1440, 1280×800, 390: карусель 8 слайдов стартует с «Арсенала»,
  кнопка паузы работает, при наведении кольцо стоит; секция «Комплект» 3/2/1 колонки. Снятые демо
  (avtoklub, print, photo-studio) лежат в `archive/2026-12-11-removed-demos/` и в dist не попадают.
- DevTools → Performance, 10 с простоя на середине страницы: нет постоянных кадров
  (фон и карусель стоят, когда hero вне экрана).
- sloplint по `assets/design/final.css` — 0 FAIL.
- Консоль без ошибок.

## 2. Чистый деплой через GitHub Actions (один раз)

1. Закоммитить `.github/workflows/pages.yml` (по GO).
2. GitHub → Settings → Pages → Source: **GitHub Actions**.
3. Actions → «Deploy vitrine (clean dist)» → Run workflow.
   Шаг Guard уронит сборку, если в dist попадут .md/.ps1/.toml/.env или что-то похожее на ключ.
4. Повторить п.0 — все внутренние файлы должны стать «закрыт» (404).

## 3. Заголовки безопасности (Cloudflare, домен проксирован)

GitHub Pages не умеет свои заголовки, поэтому — Cloudflare → Rules → Transform Rules →
Modify Response Header (для `ai-deryabin.ru/*`):

- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` (frame-ancestors в meta-CSP не работает)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), geolocation=(), microphone=(self)` (микрофон нужен голосовому демо)
- SSL/TLS → Full (strict), Always Use HTTPS — вкл.

## 4. Голосовой релей (если используется)

- `wrangler secret put POLY_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — только секретами.
- Лимиты в Worker живут в памяти одного инстанса: для надёжного потолка расходов добавить
  Cloudflare Rate Limiting rule на `/realtime-relay*` (например, 10 запросов/мин с IP).
- В `voice/deploy.ps1` комментарий про `D:\neuroexpert-vitrina` устарел — запуск из корня этого репо.
