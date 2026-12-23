# Живые обложки витрины

Конвейер снимает **реальные страницы-продукты** локального сайта (не макеты и не ручные картинки)
и раскладывает их в три размера WebP. Реестр обложек — `assets/showcase/shots.json`.

## Что делает `capture_covers.py`

1. Читает реестр `assets/showcase/shots.json`.
2. Поднимает локальный HTTP-сервер на `127.0.0.1` (свободный порт) с корнем репозитория.
3. Для каждой записи открывает страницу `url` в headless Chromium:
   viewport `1280×800`, `device_scale_factor=1`, `reduced_motion="reduce"`,
   `wait_until="load"`, ждёт `document.fonts.ready` и ещё 600 мс, снимает PNG в память.
4. Pillow (LANCZOS) делает три размера и сохраняет WebP `quality=86`, `method=6`:
   - `<file>.webp` — `1280×800`;
   - `<file>-768.webp` — `768×480`;
   - `<file>-480.webp` — `480×300`.
5. При съёмке в штатную папку обновляет в реестре `capturedAt` (дата) и `version`
   (первые 12 hex sha256 базового WebP).

Зависимости: Python 3.10+, `playwright` с установленным Chromium, `Pillow`.
Пути `--registry` и `--out` считаются от корня репозитория, если не абсолютные.

## Запуск

```powershell
# Все карточки реестра (6 прототипов + 4 продуктовые в assets/shots-02)
python scripts/shots/capture_covers.py --all

# Одна карточка (перезапишет её 3 webp и обновит запись в реестре)
python scripts/shots/capture_covers.py --slug 01-orders-hub

# Проверка актуальности: снимает во временную папку, в репозиторий НЕ пишет
python scripts/shots/capture_covers.py --check

# Проверка одной карточки
python scripts/shots/capture_covers.py --check --slug 01-orders-hub

# Съёмка в отдельную папку (реестр не меняется без --update-registry)
python scripts/shots/capture_covers.py --slug 01-orders-hub --out C:\Temp\covers

# Обновить capturedAt/version по уже лежащим файлам, без браузера
python scripts/shots/capture_covers.py --update-registry

# Другой реестр / порог сравнения
python scripts/shots/capture_covers.py --check --registry assets/showcase/shots.json --threshold 8
```

### Режим `--check`

- Переснимает выбранные карточки во временную папку (`tempfile`), существующие файлы не трогает.
- Сравнивает каждый размер с текущим файлом: средняя абсолютная разница пикселей RGB
  после приведения к одному размеру; порог по умолчанию **8/255**.
- Вывод по строке на карточку: `slug`, размеры, байты текущих файлов, разница по размерам,
  `max`, статус `ok` / `changed` и причина (`missing`, `size`, `diff`).
- Код возврата: `0` — все проверенные обложки актуальны; `1` — есть устаревшие,
  отсутствующие или ошибка съёмки; в конце печатается список устаревших.
- Без `--slug`/`--all` проверяет записи дефолтной папки `assets/showcase/shots`
  (6 прототипов showcase). Продуктовые записи с `outputDir: "assets/shots-02"`
  пропускаются и печатаются строкой `skip`; их можно проверить явно:
  `python scripts/shots/capture_covers.py --check --slug nyrecord`.

## Реестр `assets/showcase/shots.json`

Массив объектов:

| Поле | Назначение |
|---|---|
| `slug` | Идентификатор карточки и имя для `--slug` |
| `title` | Название продукта/прототипа |
| `url` | Относительный путь живой страницы, например `/showcase/01-orders-hub/` |
| `file` | Базовое имя файлов без суффикса размера |
| `sizes` | Ширины: `[1280, 768, 480]` (высота сохраняет пропорцию 16:10) |
| `source` | Должно быть `"live-screen"` — только живой экран |
| `notes` | Что за страница, особенности и статус обложек |
| `outputDir` | Необязательно: папка вывода вместо `assets/showcase/shots` (у продуктов — `assets/shots-02`) |
| `capturedAt` | Дата съёмки `YYYY-MM-DD` (пишет скрипт) |
| `version` | Хэш базового WebP (пишет скрипт) |

Сейчас в реестре 6 прототипов showcase (дефолтная проверка `--check`) и 4 продуктовые
страницы: `ks23`, `parser`, `smeta`, `nyrecord` — их `outputDir` указывает на `assets/shots-02`.
Для `ks23` и `smeta` обложек по этой схеме там ещё нет; у `parser` и `nyrecord` в
`assets/shots-02` лежат файлы прежней съёмки, которые перезапишет только явный
`--slug parser` / `--slug nyrecord` (или `--all`).

## Как добавить новую карточку

1. Добавьте объект в `assets/showcase/shots.json` (уникальный `slug`, `url` живой страницы,
   `file`, `sizes: [1280, 768, 480]`, `source: "live-screen"`, `notes`).
2. Снимите её: `python scripts/shots/capture_covers.py --slug <slug>`.
   Для продуктовой папки добавьте `"outputDir": "assets/shots-02"` в запись.
3. Проверьте: `python scripts/shots/capture_covers.py --check --slug <slug>`.
4. Подключите файлы в HTML (`srcset` для 480/768/1280 и `width="1280" height="800"`),
   при необходимости обновите cache-busting `?v=...`. Скрипт HTML не правит.

## Как откатить

```powershell
git status --short assets/showcase/shots assets/showcase/shots.json
git checkout -- assets/showcase/shots
git checkout -- assets/showcase/shots.json   # если файл уже в индексе/коммите
# новый ещё не добавленный в git реестр/скрипты убрать вручную, если нужно
```

## Требования к обложке

- Обложка — только **живой экран** реальной страницы-продукта (`source: "live-screen"`),
  снятый этим конвейером; не коллаж, не ручной макет, не заглушка.
- При любом изменении страницы (вёрстка, тексты, данные, шрифты) обложку нужно переснять
  и прогнать `--check` до публикации; `--check` с кодом `1` — блокер для релиза.
- Не редактировать WebP вручную и не подменять файлы из других папок; размеры и имена
  строго по схеме `1280×800 / 768×480 / 480×300`.
- Временные/экспериментальные снимки складывать через `--out` вне `assets/`, чтобы не
  засорять репозиторий и не менять реестр.
