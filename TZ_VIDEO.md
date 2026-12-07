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
