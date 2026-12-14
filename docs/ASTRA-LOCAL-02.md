# Проверка карточек (локальный порт refresh-cards-02.cjs, Python Playwright)

| Карточка | Файл | Источник | Дата UTC | Куда ведёт | Статус |
|---|---|---|---|---|---|
|index.html: Арсенал|НЕТ|https://arsenalcom.ru/|нет|http://127.0.0.1:8901/portfolio/#arsenal|200 OK|
|index.html: Блог|assets/shots-02/blog.webp|http://127.0.0.1:8901/blog/|2026-12-13|http://127.0.0.1:8901/blog/|200 OK|
|index.html: КС-2 / КС-3|assets/shots-02/ks.webp|http://127.0.0.1:8901/demo/ks/cabinet/|2026-12-13|http://127.0.0.1:8901/demo/ks/|200 OK|
|index.html: Онлайн-запись|assets/shots-02/nyrecord.webp|http://127.0.0.1:8901/demo/ny-record/|2026-12-13|http://127.0.0.1:8901/demo/ny-record/|200 OK|
|index.html: Парсер прайса|assets/shots-02/parser.webp|http://127.0.0.1:8901/tools/parser/|2026-12-13|http://127.0.0.1:8901/tools/parser/|200 OK|
|index.html: Arbarea Mobile|assets/shots-02/arbarea.webp|https://arbarea-mobile-app.vercel.app/|2026-12-13|http://127.0.0.1:8901/portfolio/#arbarea|200 OK|
|index.html: Аудит сайта|assets/shots-02/audit.webp|http://127.0.0.1:8901/blog/audit-saita/|2026-12-13|http://127.0.0.1:8901/blog/audit-saita/|200 OK|
|index.html: Локальный ИИ|assets/shots-02/ai.webp|http://127.0.0.1:8901/ai/|2026-12-13|http://127.0.0.1:8901/ai/|200 OK|
|portfolio/index.html: Арсенал|НЕТ|https://arsenalcom.ru/|нет|https://arsenalcom.ru/|FAIL Page.goto: Timeout 18000ms exceeded.
Call log:
  - navigating to "https://arsenalcom.ru/", waiting until "domcontentloaded"
|
|portfolio/index.html: Arbarea Mobile|assets/shots-02/arbarea.webp|https://arbarea-mobile-app.vercel.app/|2026-12-13|https://arbarea-mobile-app.vercel.app/|200 OK|
|portfolio/index.html: Сверка сметы и КС-2|assets/shots-02/sverka.webp|http://127.0.0.1:8901/demo/sverka/|2026-12-13|http://127.0.0.1:8901/demo/sverka/|200 OK|
|portfolio/index.html: Аудит сайта|assets/shots-02/audit.webp|http://127.0.0.1:8901/blog/audit-saita/|2026-12-13|http://127.0.0.1:8901/blog/audit-saita/|200 OK|
|portfolio/index.html: Прайс поставщиков|assets/shots-02/parser.webp|http://127.0.0.1:8901/tools/parser/|2026-12-13|http://127.0.0.1:8901/tools/parser/|200 OK|
|portfolio/index.html: Смета|assets/shots-02/smeta.webp|http://127.0.0.1:8901/tools/smeta/|2026-12-13|http://127.0.0.1:8901/tools/smeta/|200 OK|
|tools/index.html: |НЕТ|https://arsenalcom.ru/|нет|https://arsenalcom.ru/|FAIL Page.goto: Timeout 18000ms exceeded.
Call log:
  - navigating to "https://arsenalcom.ru/", waiting until "domcontentloaded"
|
|tools/index.html: |assets/shots-02/arbarea.webp|https://arbarea-mobile-app.vercel.app/|2026-12-13|https://arbarea-mobile-app.vercel.app/|200 OK|
|tools/index.html: Аудит сайта по домену|assets/shots-02/audit.webp|http://127.0.0.1:8901/blog/audit-saita/|2026-12-13|http://127.0.0.1:8901/blog/audit-saita/|200 OK|
|tools/index.html: Разбор прайса|assets/shots-02/parser.webp|http://127.0.0.1:8901/tools/parser/|2026-12-13|http://127.0.0.1:8901/tools/parser/|200 OK|
|tools/index.html: Расчёт сметы|assets/shots-02/smeta.webp|http://127.0.0.1:8901/tools/smeta/|2026-12-13|http://127.0.0.1:8901/tools/smeta/|200 OK|
|tools/index.html: Голосовой ассистент|assets/shots-02/voice.webp|http://127.0.0.1:8901/tools/#voice|2026-12-13|http://127.0.0.1:8901/tools/#voice|200 OK|
|tools/index.html: Комплект КС-2 / КС-3|assets/shots-02/ks.webp|http://127.0.0.1:8901/demo/ks/cabinet/|2026-12-13|http://127.0.0.1:8901/demo/ks/|200 OK|

- FAIL: https://arsenalcom.ru/
- FAIL: Снимок arsenal: Page.goto: net::ERR_TIMED_OUT at https://arsenalcom.ru/
Call log:
  - navigating to "https://arsenalcom.ru/", waiting until "domcontentloaded"

- FAIL: Нет arsenal

## Итог локальной приёмки (дополнено тем же вечером)

- Arsenal: `arsenalcom.ru` из NL-выхода недоступен (curl напрямую и через прокси 8888 — timeout, Chromium — `ERR_TIMED_OUT`, встроенный браузер — `ERR_TUNNEL_CONNECTION_FAILED`). Снимок сделан локально с `/portfolio/#arsenal` (фолбэк из отчёта Астры), записан в `assets/shots-02/arsenal.webp`, все три карточки переключены на него, старых `case-*.webp` на живых страницах не осталось. Строки FAIL выше — первый прогон, снимок строки не отменяет.
- КС: веб-сборка пересобрана с `basePath=/demo/ks` (env `KS_BASE_PATH` в `next.config.mjs` репозитория ks-automatizaciya; ручные пути в layout/manifest/page/login/cabinet/sw.js и hero приведены к префиксу), развёрнута в `demo/ks/`. Маршруты `/demo/ks/`, `/demo/ks/cabinet/`, `/demo/ks/login/`, manifest и sw.js отвечают 200 локально, голых корневых `/_next/...` в выдаче нет. Кабинет снят в `ks.webp` с живых локальных страниц.
- sloplint: 0 FAIL / 0 REFLEX / 0 WARN — `index.html`, `portfolio/index.html`, `tools/index.html`, `assets/design/edition.css` (в edition.css добавлены Hallmark-штамп, `:active`-состояние, ширина лида 45ch).
- Кольцо: `.fin-slide.is-active` инициализируется; переполнения на 320/390/768/1280 нет; фильтры портфолио tool/prod/all = 4/2/6.
- Триал КС: `node docs/ks-trial-policy.cjs` — 7/7 тестов зелёные (проверено локально, в приложение не интегрировано).
- Коммит и публикация не выполнялись.