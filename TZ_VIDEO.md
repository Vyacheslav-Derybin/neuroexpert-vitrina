# Живой фон героя: видео-методика и промты — 2026-12-07

## Методика (эталон wade.is, как у Apple-скраб-анимаций)

1. **Рендер** анимации заранее (не в реальном времени на сайте):
   `scripts/render_anim_frames.py` (PIL) — та же математика, что была в
   canvas-движке: частицы в разлёте → сборка в чертёж фундамента
   (stagger + smoothstep, дрожание, мерцание).
2. **Нарезка**: 72 кадра на набор, прозрачный WebP с альфой
   (`assets/anim/{dark,light}/{d,m}/f00..f71.webp`). Наборы:
   темы (dark/light) × устройства (d = 1600×900, m = 900×1350).
   Итог: 288 кадров, 10.5 МБ; рабочий набор — 4.6 МБ (desktop dark).
3. **Оптимизация**: WebP q82 method=4 (альфа + сжатие), MP4-превью
   через ffmpeg (h264, crf23, faststart) — `preview-dark.mp4`,
   `preview-light.mp4` для просмотра, на сайт не идут.
4. **Привязка к скроллу** (`assets/design/live.js`, режим «кадры»):
   `frame = scrollY / (0.45·высота героя) · (N−1)`; вниз — собирается,
   вверх — разбирается (обратный скраб). Показ одного `<img>` из стопки
   `.live-frames` (display), остальные скрыты. Загрузка: 12 кадров сразу
   (fetchpriority high у первых двух), остальные цепочкой onload→next;
   если кадры не грузятся — запасной canvas-движок (v3) в том же файле.
5. **Живость в покое**: CSS-дрейф всей стопки (transform, 16 s) +
   мерцание, запечённое в кадры. `prefers-reduced-motion` — кадр 71
   (собранный чертёж), без движения и без дрейфа.

Перегенерация: `python scripts/render_anim_frames.py` (выход — те же
папки; потом при желании ffmpeg-превью).

## Промт для генератора видео (финальная версия — оператор генерит сам)

### Десктоп (16:9, 6 с, 30 fps)

> Fixed-camera motion-design animation, 6 seconds, seamless loop.
> Deep navy void (#141b28 → #2e3f55, soft vertical gradient) with faint
> aurora glow — electric cyan #00d4ff bleeding from one corner, hot
> magenta #ff0080 from another. Thousands of tiny luminous square
> particles — cool white #e0f4ff as the mass, plus electric cyan and rare
> magenta/violet sparks — drift weightlessly, each with a faint bloom.
> They accelerate from random positions and ASSEMBLE into a precise
> isometric blueprint line drawing of a house foundation: hairline
> white-cyan strokes draw outer walls, inner room lines, ground dimension
> lines with arrow ticks, hatch marks, a glowing node circle at the roof
> apex; thin monospace dimension labels ("24 000", "6 000", "Ø12 A500C")
> fade in last. Easing: smoothstep — fast gather, soft settle; the
> assembled drawing shimmers gently, then gently DISASSEMBLES back into
> the drifting field. Style: engineering precision meets aurora glow — a
> blueprint drawn by light. Additive blending, subtle bloom, fine grain.
> No camera movement, no people, no logos. 16:9, 30 fps.

**Негатив:** camera movement, zoom, pan, people, hands, logos, watermark,
paragraphs of text, photorealistic objects, bright background, busy
background, harsh lens flare, low contrast, jitter.

### Мобильный (9:16)

Тот же промт, первый абзац заменить:

> Portrait 9:16, 6 seconds. The blueprint assembles centered in the upper
> two-thirds of the frame; the particle field fills the entire frame; keep
> 10% safe margins top and bottom.

### Требования к файлу для обработки

MP4/MOV/WebM, 1080p+, 3–8 с, 24–30 fps. Желательно два видео: тёмное и
светлое («чертёж на бумаге»: терракота/чернила на #f4f1e8). Из одного
тёмного светлую тему можно сделать CSS-фильтром, но хуже.

**Обработка (моя часть):** ffmpeg → кадры; отрезок сборки; 72 кадра WebP
q82 (альфа, если фон 키руется, иначе фон запечён); масштабы 1600×900 и
900×1350; привязка к скроллу в live.js (вниз — сборка, вверх — разбор).

## Что дало сравнение с canvas-движком

| | canvas v3 | кадры v4 |
|---|---|---|
| Богатство анимации | точки + дрожание | свечение, мерцание, «богатая» физика — что能从 рендерере |
| Нагрузка CPU | rAF на каждом кадре | ноль JS-анимации, только переключение img |
| Вес | 0 | 4.6 МБ desktop dark (прогрессивно) |
| Обратный скраб | да | да (те же кадры) |

Canvas-движок оставлен как запасной путь (onerror ×3).

---

# v2 (07.12 вечер) — видео №1 оператора и промт №2: фон ВСЕГО сайта

## Что стало с видео №1 («Blueprint-of-light», 1344×768, 24 fps, 6.58 с)
- Нарезано в 4 набора по 72 кадра (`assets/anim/{dark,light}/{d,m}/`, WebP q82 m4),
  скраб-сегмент idx 0..45 (дрейф 0–25 → сборка 26–40 → шиммер 41–45), kеш `?v=20261219`.
- m-набор: ambient-фон (cover+blur 22+затемнение 0.85) + чёткая полоса кадра
  с центром чертежа на ~0.35 высоты (верхняя треть). Светлая тема: чернила/
  терракота на бумаге (t от яркости, тёплые искры → терракота).
- Вердикт оператора: **качество не тянет фон всех страниц** — нужен новый рендер.
  Набор остаётся временным фоном на проде до нового видео (тот же пайплайн,
  те же имена файлов — замена без правок кода).
- Постороонний фикс: `light.css` — `.bp` в светлой теме имел фиксированный
  `opacity:.35` (специфичнее calc) и не гас по `--asm`; теперь `calc(.35·(1−asm))`.

## Концепция видео №2 — «Мост, начерченный светом»
Инженерная сборка: тысячам мелких кусочков собирается единое — подвесной мост.
Почему: широкий силуэт ложится в 16:9 и не спорит с текстом (низкий центр
массы); последовательность сборки (опоры → пролёт → тросы → вертикали →
огни) — чистая инженерия; мост = связь (клиент ↔ бизнес) — история сайта;
не дублирует фундамент-чертёж (его доработаем отдельно).

### Десктоп тёмный (16:9, 7 с, 24–30 fps, seamless loop)

> Fixed-camera motion-design animation, 7 seconds, seamless loop.
> Deep navy void (#141b28 → #2e3f55, soft vertical gradient) with faint
> aurora glow — electric cyan #00d4ff bleeding from one corner, hot
> magenta #ff0080 from another. Thousands of tiny luminous particles —
> cool white #e0f4ff as the mass, plus electric cyan and rare magenta
> sparks — drift weightlessly through the dark field, each with a faint
> bloom. Then they accelerate and ASSEMBLE, piece by piece, into a precise
> engineering suspension bridge seen from a slight three-quarter angle:
> two pylons rise first from the void, then the deck extends outward
> segment by segment, then the main cables string themselves into perfect
> catenaries, thin vertical hangers drop from the cables to the deck, and
> warm deck lights switch on one by one along the span. After assembly:
> bright light pulses travel along the main cables and across the deck
> like data and traffic, the whole structure shimmers with a soft
> breathing glow. Then the bridge RELEASES — particles let go and drift
> upward and outward, dissolving back into the scattered drifting field.
> The final frame must match the first frame exactly (seamless loop).
> Style: engineering precision meets aurora glow — a bridge drawn by
> light. Additive blending, subtle bloom, fine grain, dark quiet edges so
> foreground text stays readable. No camera movement, no people, no cars,
> no logos, no text. 16:9, 24–30 fps.

**Негатив:** camera movement, zoom, pan, dolly, people, hands, cars, logos,
watermark, paragraphs of text, photorealistic objects, bright background,
busy background, harsh lens flare, washed-out contrast, jitter, flicker,
morphing bridge, extra pylons, crooked cables.

### Светлый вариант («чертёжника»)

> Same bridge, palette swapped: warm paper background #f4f1e8 with faint
> grain; the bridge assembles from thousands of tiny ink and terracotta
> particles — ink #151510 as the mass, terracotta #d9481c accents, rare
> deep-green sparks #1f4d3b — like a draftsman's drawing coming alive;
> deck lights become small terracotta glows; light pulses travel the
> cables in ink; the release returns particles to a quiet drifting dust
> field on paper. Soft ink blending, subtle paper texture, no bloom.
> Fixed camera, seamless loop, no text/logos/people. 16:9.

### Мобильный (9:16)

> Portrait 9:16, 7 seconds, seamless loop. The suspension bridge spans the
> frame horizontally, centered in the middle third (safe margins ~12% top
> and bottom); the particle field fills the entire portrait frame; both
> pylons fully visible; same assemble → pulses → release cycle.

### Требования к файлу

MP4/MOV/WebM, 1920×1080+ (лучше 4K — уменьшим), 6–8 с, 24–30 fps,
**бесшовный луп** (первый кадр = последний). Желательно два видео: тёмное и
светлое. Из одного тёмного светлое можно сделать фильтром, но хуже.
Одно мастер-видео идёт фоном ВСЕХ страниц; m-набор режем кропом/композицией.

## Обработка (моя часть, тот же пайплайн)

ffmpeg → кадры; найти фазы сборки по метрикам яркости/центра; 72 кадра
WebP q82 m4 на каждый набор; d = полный кадр 1600×900, m = ambient-blur +
полоса кадра; превью mp4; `live.js` без правок (те же пути и имена).

## Итог 07.12 (поздний вечер): видео №1 снято с сайта

- `assets/anim` удалён (290 файлов: 4×72 кадра + 2 превью), `FRAMES = false`
  в live.js. Временный фон держит **canvas-движок**: тысячи частиц собираются
  в чертёж фундамента по скроллу (проверено: частицы рисуются, asm 0→1,
  `.bp` гаснет, консоль чистая).
- Новое видео → тот же пайплайн нарезки (Temp\opencode\build_anim_sets.py) →
  файлы с теми же именами в `assets/anim/{dark,light}/{d,m}/` → в live.js
  `FRAMES = true` + обновить кеш-ключ `FV`. Код больше не менять.
- Цепочка кеша на этот заход: html → `apple.js?v=20261219c` →
  `live.js?v=20261219c` (13 страниц).

