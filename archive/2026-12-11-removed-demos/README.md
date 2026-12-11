# Архив: снятые с витрины демо (2026-12-11)

Убрано по задаче оператора: «убрать с витрины автосервис, печатную продукцию и фотосалон,
карточки из карусели». Файлы не удалены, а перенесены сюда; в деплой (`dist`) не попадают.

## Что здесь

| Папка/файл | Откуда | Что это |
|---|---|---|
| `avtoklub/` | `demo/avtoklub/` | демо записи в автосервис (Автоклуб8) |
| `print/` | `demo/print/` | демо вёрстки печатной продукции |
| `photo-studio/` | `demo/photo-studio/` | демо записи в фотостудию (PWA) |
| `assets/m-avtoklub.jpg` | `assets/` | кадр карточки карусели «Автосервис» |
| `assets/m-photostudio.jpg` | `assets/` | кадр карточки карусели «Фотостудия» |
| `assets/m-booking.svg` | `assets/` | графика карточки карусели «ИИ-секретарь» |
| `assets/case-avtoklub8.svg` | `assets/` | превью карточки в `/tools/` |
| `assets/case-ivanovs-photo.webp` | `assets/` | превью карточки в `/tools/` |
| `assets/case-print.png` | `assets/` | превью карточки в `/tools/` |

Страницы, где они были: главная (карусель), `/tools/`, `/portfolio/`, `sitemap.xml`.

## Как вернуть

```powershell
cd C:\SuperAgent\vitrine
git mv archive/2026-12-11-removed-demos/avtoklub demo/avtoklub
git mv archive/2026-12-11-removed-demos/print demo/print
git mv archive/2026-12-11-removed-demos/photo-studio demo/photo-studio
git mv archive/2026-12-11-removed-demos/assets/* assets/
```

Затем вернуть карточки в `index.html`, `tools/index.html`, `portfolio/index.html` и строки
в `sitemap.xml` по истории git (`git log --follow`).

Не удалять эту папку без отдельного решения оператора.
