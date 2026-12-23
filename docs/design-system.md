# Дизайн-система витрины «Белое стекло»

Версия 1.0 · 23.12.2026 · ai-deryabin.ru  
Живой стайлгайд: `/docs/design-system.html`  
Ядро токенов: `/assets/design/tokens-glass.css` · компоненты: `/assets/design/components.css`

> Важно: старый `assets/design/tokens.css` («Чертёж») не изменён — на него ещё ссылаются `404.html` и демо-страницы. Новое ядро лежит в `tokens-glass.css`. При переезде страниц на новую систему подключите `tokens-glass.css` + `components.css`, а старый файл удаляйте только после миграции всех его потребителей.

## Как подключить

```html
<link rel="stylesheet" href="/assets/design/tokens-glass.css">
<link rel="stylesheet" href="/assets/design/components.css">
```

```html
<body class="ds-page ds-studio">
  <a class="skip-link" href="#main">Перейти к содержанию</a>
  <header class="wrap"><div class="topbar">…</div></header>
  <main id="main">
    <section class="section"><div class="wrap">…</div></section>
  </main>
</body>
```

- `tokens-glass.css` содержит только `@font-face` и `:root`; шрифты локальные (`/assets/fonts/*.woff2`, кириллица + латиница, `font-display: swap`), внешних запросов нет.
- `components.css` содержит базу, сетку, компоненты и состояния; hex-хардкоды в разметке не нужны — только `var(--…)`.
- `.ds-studio` — опциональный фон «белой студии» (радиальные блики + линейный градиент); без него `body` получает `--bg`.
- Старые страницы с другими бандлами не подключают `components.css` до миграции: имена `.wrap`, `.btn`, `.eyebrow`, `.lead`, `.section` могут пересекаться со старыми стилями.

## Токены

### Цвет

| Токен | Значение | Назначение |
|---|---|---|
| `--bg-studio` | `#f8f8fa` | фон белой студии |
| `--bg` | `#f4f5f7` | базовый фон страницы |
| `--surface` | `#ffffff` | непрозрачная белая поверхность |
| `--glass` | `rgba(255,255,255,.62)` | полупрозрачное стекло |
| `--glass-strong` | `rgba(255,255,255,.86)` | стекло в фокусе/наведении |
| `--glass-line` | `rgba(255,255,255,.95)` | белая грань 1.5px |
| `--edge` / `--edge-strong` | `rgba(33,52,84,.12)` / `.22` | холодные границы, hover |
| `--ceramic` / `--ceramic-hi` | `#f4f2ee` / `#ffffff` | матовая керамика |
| `--ink` | `#121418` | основной текст (18.4:1) |
| `--ink-2` | `#4c545f` | вторичный текст (7.7:1) |
| `--ink-3` | `#7b8492` | только декор и крупные подписи (3.8:1) |
| `--ink-muted` | `#626b78` | мелкий вторичный текст 12–15px (5.4:1) |
| `--ink-inverse` | `#ffffff` | текст на тёмной пилюле |
| `--accent` | `#ff7c00` | ядро акцента |
| `--accent-hover` | `#e85f00` | акцент при наведении |
| `--accent-hi` / `--accent-lo` | `#ffb24d` / `#df5500` | светлый и тёмный концы градиента цифр |
| `--accent-soft` | `#fff2e6` | подложка акцентного бейджа |
| `--accent-ink` | `#9a3d00` | оранжевый текст на светлом (6.9:1) |
| `--focus` | `#c2410c` | контур фокуса (5.2:1; выбран вместо `#ff7c00` из-за требования WCAG 2.4.11 ≥3:1) |
| `--focus-halo` | `rgba(255,124,0,.24)` | мягкий ореол фокуса |
| `--success` / `--warning` / `--danger` | `#15803d` / `#b45309` / `#b91c1c` | статусы |
| `--success-ink` / `--warning-ink` | `#116532` / `#8a3f07` | текст на тонированных подложках статусов (6.3:1 / 6.6:1) |

### Типографика

- Семейства: `--ff-display` Manrope (400–800, заголовки и цифры плит), `--ff-display2` Unbounded (400–800, крупные акценты и H1 главной), `--ff-body` Onest (300–700, текст), `--ff-mono` IBM Plex Mono (400/500, подписи, числа, код).
- Насыщенность: `--fw-regular` 400, `--fw-medium` 500, `--fw-semibold` 600, `--fw-bold` 700, `--fw-extrabold` 800.
- Шкала: `--fs-12`, `--fs-13`, `--fs-14`, `--fs-15`, `--fs-17`, `--fs-19`, `--fs-22`, `--fs-26`, `--fs-32`, `--fs-40`, `--fs-52`, `--fs-64`; роли `--fs-h1` (40→64), `--fs-h2` (32→52), `--fs-h3` (22→32), `--fs-lead` (17→19). Минимум 12px.
- Интерлиньяж: `--lh-none` 1, `--lh-tight` 1.04, `--lh-snug` 1.15, `--lh-title` 1.22, `--lh-body` 1.55, `--lh-relaxed` 1.65.
- Трекинг: `--ls-tight` −.035em, `--ls-title` −.02em, `--ls-snug` −.01em, `--ls-normal` 0, `--ls-mono` .01em.

### Отступы, форма, тени

- Отступы: `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 20, `--sp-6` 24, `--sp-8` 32, `--sp-10` 40, `--sp-12` 48, `--sp-14` 56, `--sp-16` 64, `--sp-20` 80, `--sp-24` 96; `--section-y` (48→96), `--section-y-sm` (32→56).
- Радиусы: `--r-8`, `--r-12`, `--r-16`, `--r-20`, `--r-28`, `--r-pill` / `--r-full` 999px.
- Тени: `--shadow-soft`, `--shadow-glass`, `--shadow-lift`, `--shadow-btn`, `--shadow-ceramic`, `--shadow-plate`, `--shadow-inset-glass`. Только мягкие, без свечений.
- Стекло: `--blur-glass` 14px, `--blur-nav` 10px, `--blur-s` 8px, `--glass-sat` 1.15.
- Слои: `--z-base` 0, `--z-raised` 1, `--z-plates` 5, `--z-header` 40, `--z-dropdown` 60, `--z-overlay` 80, `--z-modal` 100, `--z-tooltip` 110, `--z-toast` 120, `--z-skip` 200.
- Движение: `--dur-fast` 140ms, `--dur` 200ms, `--dur-slow` 320ms, `--dur-float` 7s; `--ease-out`, `--ease-in-out`, `--ease-spring`.
- Контейнеры: `--wrap` 1280px, `--wrap-narrow` 1200px, `--wrap-text` 860px; `--gutter` clamp(16px, 4vw, 48px).
- Брейкпоинты: 1440, 1280, 960, 760, 390.

## Классы компонентов

| Группа | Классы |
|---|---|
| Сетка | `.wrap`, `.wrap--narrow`, `.wrap--text`, `.section`, `.section--tight`, `.section--flush-top`, `.grid-2`, `.grid-3`, `.grid-4` |
| Доступность | `.sr-only`, `.skip-link`, глобальный `:focus-visible` |
| Типографика | `.eyebrow`, `.h-display`, `.h-section`, `.h-card`, `.lead`, `.muted` |
| Материалы | `.glass`, `.glass--sm`, `.glass--quiet`, `.ceramic` |
| Карточки | `.card-commerce` (+ `__head`, `__title`, `__text`, `__price`, `__meta`, `__foot`), `.card-lift` |
| Кнопки | `.btn`, `.btn--dark`, `.btn--glass`, `.btn--ghost`, `.btn--sm` / `--md` / `--lg`, `.btn--block`, `.btn__arrow` |
| Шапка | `.topbar` (+ `__logo`, `__cube`, `__nav`, `__actions`), `.pill-nav`, `.cta-top` |
| Плиты | `.plate-stack`, `.plate-3d`, `.plate-3d__num`, `.plate-3d__body`, `.plate-3d__title`, `.plate-3d__desc`, `.plate-3d__icon` (+ `.is-accent` на SVG-штрихах) |
| Поля | `.field`, `.field-group`, `.field-label`, `.field-hint`, `.field-error`, `.field-row` |
| Выбор | `.chip` (+ `.chip__count`), `.badge` (`--accent`, `--success`, `--warning`, `--danger`), `.tabs`, `.tabs__tab`, `.tabs__panel` |
| Обратная связь | `.empty-state` (+ `__icon`, `__title`, `__text`), `.skeleton` (`--title`, `--text`, `--text-short`, `--avatar`, `--chip`, `--button`, `--chart`), `.tooltip` + `.tooltip__bubble` (`.is-open`) |
| Живой фон | `.bg-living` (фиксированный слой-декорация: два белых блика, 32–40 с; на 390 один блик; reduced-motion — статика) |
| ИИ-ассистент | `.ai-dialog` (+ `__head`, `__avatar`, `__id`, `__name`, `__status`, `__close`, `__log`, `__msg` / `--ai` / `--user`, `__bubble`, `__meta`, `__badges`, `__hint`, `__quick`, `__form`, `__send`), `.ai-fab` (+ `__label`) |
| Чистая панель | `.panel-clean` (+ `__head`, `__title`, `__name`, `__sub`, `__tools`, `__metrics`, `__metric`, `__metric-value`, `__metric-label`, `__canvas`, `__list`, `__row`, `__row-main`, `__row-title`, `__row-meta`, `__foot`) |
| Меню команд | `.menu-popover` (+ `__trigger`, `__menu`, `--left`, `__label`, `__item`, `--accent`, `__badge`, `__sep`) |

Состояния: нативные `:hover`, `:active`, `:focus-visible`, `:disabled` / `[aria-disabled="true"]`; для документации и тестов — `.is-hover`, `.is-focus`, `.is-pressed`, `.is-active`, `.is-disabled`. `.is-active` также помечает выбранный пункт `.pill-nav`, вкладку, чип (`aria-pressed="true"` / `aria-selected="true"`).

## Правила применения

### Стекло или керамика

- **Стекло (`.glass`, `.pill-nav`, `.btn--glass`, `.tabs`, `.plate-3d`)** — для навигации, hero-панелей, парящих плит 01–05, вкладок и подсказок. Полупрозрачный белый, белая грань 1.5px, `backdrop-filter: blur(14px) saturate(1.15)`. Не более 2–3 стеклянных слоёв на экране; на 390 (≤480px) blur отключается, фон становится плотнее (`.97`/`.86`).
- **Керамика (`.ceramic`, `.card-commerce`, подложки иконок)** — для карточек услуг, контентных блоков, длинных текстов, таблиц и всего, что должно читаться без «плавания» фона. Матовая, тёплый белый `#f4f2ee → #ffffff`, без blur и блика.
- **Плиты 01–05** — на десктопе 3D-перспектива и парение 7 с; на ≤760px вертикальная стопка без 3D/blur/анимации; при `prefers-reduced-motion` анимации и сдвиги выключены.
- **Тени** — только функциональные: покой `--shadow-soft` / `--shadow-glass`, подъём `--shadow-lift`, тёмная кнопка `--shadow-btn`. Никаких цветных свечений и пульсаций.

### Живой фон, ИИ-диалог, чистая панель, меню команд

- **`.bg-living`** — первый ребёнок `<body>` с `aria-hidden="true"`. Фиксированный слой `z-index:-1` с двумя белыми бликами (CSS-градиенты + blur, без цвета и свечений), цикл 32–40 секунд. Используйте вместо фонового градиента на `body` (html/body оставьте прозрачными). На ≤480px остаётся один упрощённый блик; при `prefers-reduced-motion` анимация замирает.
- **`.ai-dialog`** — стеклянное окно ассистента: шапка с аватаром-керамикой, именем, статусом с зелёной точкой и кнопкой закрытия 40px; лента сообщений (`role="log"`, `aria-live="polite"`, ответы — белое стекло слева, пользователь — тёмная пилюля справа); бейдж `расчёт кодом`; быстрые подсказки-чипы; форма с полем `.field` и круглой кнопкой отправки 44px. На 390 — на всю ширину, blur отключается.
- **`.ai-fab`** — фиксированная кнопка вызова справа внизу (`z-index: var(--z-overlay)`): на десктопе пилюля с подписью, на ≤480px — круглая 52×52px, подпись скрыта, учтён `safe-area-inset-bottom`. Обязательно `aria-label`, `aria-controls` и синхронный `aria-expanded`.
- **`.panel-clean`** — шаблон чистой панели: 3–5 ключевых метрик (`.panel-clean__metric`) и один рабочий список или холст (`.panel-clean__list` / `.panel-clean__canvas`). Остальные метрики и фильтры «под капотом» — вызываются через `.ai-dialog` и `.menu-popover`. На 390 blur отключается.
- **`.menu-popover`** — стеклянное выпадающее меню команд: триггер с `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`; список с `role="menu"`, пункты `role="menuitem"` (кнопки и ссылки) высотой ≥40px, разделитель `.menu-popover__sep`, подпись группы `.menu-popover__label`. Клавиатура: стрелки ↑/↓, Home/End, Escape закрывает и возвращает фокус на триггер, клик вне меню закрывает. Для выравнивания по левому краю — `.menu-popover__menu--left`.

### Оранжевый — только тонкий акцент

Допустим: дуга, цифры плит 01–05 (единственный градиентный текст), стрелка в тёмной кнопке, точка CTA, линия и точка графика, тонкая черта у `.eyebrow`, акцентный бейдж, фокус-ореол.  
Недопустим: заливка кнопок, больших фонов и карточек, оранжевый основной текст (для текста на светлом — `--accent-ink`), широкие цветные тени.

### Запреты

- Фиолетовые и «неоновые» градиенты, блобы, стекло с цветным оттенком.
- Эмодзи в интерфейсе и текстах.
- Капс-лейблы с трекингом (верхний регистр с letter-spacing) — исключение только бренд-лого «ДЕРЯБИН»; `.eyebrow` пишется обычным регистром, моно-шрифтом, без трекинга.
- Тени-свечения, пульсации, градиентный текст вне цифр 01–05.
- Внешние CDN, шрифты, картинки и библиотеки; `!important`.
- Текст меньше 12px и тач-цели меньше 40px (кнопки sm — 40px, md — 44px, поля — 48px, пункты навигации — 40px).
- Мёртвые контролы в панелях и прототипах: каждая кнопка/вкладка/чип меняет состояние.

### Доступность

- Фокус: `:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px }`; для полей — дополнительный ореол `--focus-halo`; для ошибок — `aria-invalid="true"` + `.field-error` + `aria-describedby`.
- Контраст: основной и вторичный текст — AA; `--ink-3` не использовать для мелкого текста; `--accent-ink` — для оранжевых надписей; белый текст — только на `--ink` / тёмных кнопках.
- Иконки — линейные SVG 1.6–2.4 stroke, `currentColor`, декоративные — `aria-hidden="true"`.
- `prefers-reduced-motion`: отключает `scroll-behavior: smooth`, парение плит, скелетон, живой фон, сдвиги кнопок/карточек и плавающей кнопки.
- У `.ai-dialog` — `role="dialog"`, `aria-labelledby` на имя; лента `role="log"` + `aria-live="polite"`; быстрые подсказки — `role="group"`; живой режим в стайлгайде — демонстрационный (реальные ответы даёт `/api/chat`).
- У графика — `role="img"`, `<title>`, `<desc>`; у вкладок — `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `role="tabpanel"`, `hidden`.
- Подсказка `.tooltip` должна иметь `aria-describedby` у триггера; показ по `:hover` и `:focus-within`.
