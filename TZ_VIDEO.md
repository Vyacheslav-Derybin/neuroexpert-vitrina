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

## Промт для генератора видео (внешний, если захочется «богатее» рендера)

### Десктоп (16:9, 1600×900+)

> Cinematic motion-design shot, fixed camera, no camera movement.
> Thousands of tiny glowing square particles drift in deep navy darkness
> (#1a2331 → #2e3f55 vertical gradient). On a count, the particles rush
> from random positions and ASSEMBLE into a precise white-cyan isometric
> blueprint line drawing of a house foundation: outline, inner room lines,
> ground dimension lines, hatch ticks, a node marker circle at the roof
> apex, mono-font dimension labels ("24 000", "6 000", "Ø12 A500C") fading
> in last. Accent particles: electric cyan #00d4ff, hot magenta #ff0080,
> soft violet #7a5cff; most particles cool white #e0f4ff. Additive glow,
> subtle bloom, fine film grain. Motion eases like smoothstep — fast start,
> soft landing; particles settle with a faint shimmer. Seamless loop: the
> final assembled drawing holds 1 second, then particles gently scatter
> back. Style: engineering precision meets aurora glow — like a blueprint
> drawn by light. 6 seconds, 30 fps, 16:9, dark background, no text except
> the dimension labels, no camera moves, no people.

Мобильный вариант — то же, но: «9:16 portrait, the blueprint drawing
centered in the upper third, particles fill the whole frame, safe margins
10% top and bottom, composition readable on a phone».

### Короткая версия (для Kling/Veo/Pika)

> Particles-to-blueprint: thousands of glowing dots in deep navy space
> converge on a count into a cyan-white isometric house-foundation
> blueprint with dimension lines and mono labels; additive glow, bloom,
> smoothstep easing, hold 1 s, scatter back, seamless loop. Fixed camera.
> 16:9 (или 9:16), 30 fps, dark, no people.

## Что дало сравнение с canvas-движком

| | canvas v3 | кадры v4 |
|---|---|---|
| Богатство анимации | точки + дрожание | свечение, мерцание, «богатая» физика — что能从 рендерере |
| Нагрузка CPU | rAF на каждом кадре | ноль JS-анимации, только переключение img |
| Вес | 0 | 4.6 МБ desktop dark (прогрессивно) |
| Обратный скраб | да | да (те же кадры) |

Canvas-движок оставлен как запасной путь (onerror ×3).
