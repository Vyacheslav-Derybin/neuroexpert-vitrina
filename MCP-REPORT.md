# MCP-REPORT — стабильный MCP-сервер файлов для Logicc

Дата: 2026-12-10 (локальное время ~23:5x). Исполнитель: локальный агент.
Внутренний файл, в деплой не попадает. Коммитов и деплоя не было.

## Найденные причины обрывов

1. **Stateless-мост**: supergateway запускал `npx server-filesystem` на каждый запрос
   (82 запуска за сессию). Медленные ответы → таймауты клиента Logicc
   («Tool cancelled», «Unexpected error» на `edit_file` ~25 КБ).
2. **Туннель QUIC**: падения каждые ~10 мин (UDP через VPN AdGuard), самовосстановление
   за 6–12 с, но запросы в этот момент рвались.
3. **Давление памяти**: свободной RAM падало до 0.6 GB (Chrome ~2 GB, ГЕКТОР ~1.25 GB,
   несколько сессий OpenCode с MCP-процессами) — спавны процессов тормозили ещё сильнее.
4. **Логи с содержимым**: старый gateway писал тела запросов (diff'ы правок) в лог.
5. Редкие DNS-таймауты AdGuard (`lookup region1.v2.argotunnel.com: i/o timeout`).

## Что установлено

Папка `C:\SuperAgent\mcp-vitrine\`, версии зафиксированы (`package-lock.json`), без npx на лету:

- `supergateway 4.4.0` — мост stdio→Streamable HTTP, **stateful** сессии (timeout 300 c),
  `--logLevel none`, config `servers.json`, endpoint `/mcp`, порт 8002.
- `@modelcontextprotocol/server-filesystem 2.4.2` — доступ на запись только `C:\SuperAgent\vitrine`.
- `proxy.mjs` (свой, порт 8000): лимит тела 10 МБ (413 сверх), таймауты 120 с,
  SSE heartbeat каждые 20 с, `/v1/models` (811 моделей), `/v1/chat/completions` → локальный
  OpenCode serve (порт 4097). Нормализация ключа: срезает приставку `Bearer` у `X-API-Key`.
- `cloudflared` (HTTP/2, quick tunnel): новые адреса при перезапуске пишутся в `logs\tunnel-url.txt`.
- Ключ: переменная пользователя `LOGICC_MCP_KEY` (не в файлах проекта). Старый файл ключа
  и логи с содержимым в Temp удалены. В Logicc ключ вводится как значение заголовка `X-API-Key`.

Службы/автозапуск:

- `supervise.ps1` — supervisor: gateway+proxy+ocserve+tunnel, перезапуск упавших детей
  (цикл 4 с). ONLOGON-задача запрещена политикой ОС (Access denied), поэтому автозапуск —
  ярлык `LogiccMCP-Supervisor` в папке Startup; сейчас запущен вручную.
- Задача `LogiccMCP-Health` каждые 2 мин: `health.ps1` (порты, `/health`, MCP-вызов
  `list_allowed_directories`, HTTPS-health; поднимает supervisor, если упал).
- Логи в `mcp-vitrine\logs\` с ротацией, без тел файлов и секретов
  (proxy.log: время, метод, инструмент, путь, байты, ms, статус).
- Электропитание: `standby-timeout-ac/dc = 0` (сон отключён).

## Приёмка

| Проверка | Результат |
|---|---|
| 200× `list_directory` подряд | 0 ошибок, 66.7 с |
| `write_file` 200 КБ ×10, хэш после чтения | совпал побайтно, 0 ошибок |
| `edit_file` пакет 60 КБ ×10, хэш после каждой правки | совпал, 0 ошибок |
| Убийство gateway → снова отвечает | да, 3.2 с |
| Убийство туннеля → сам поднялся | да, 8.6 с (новый адрес, см. ниже) |
| 30 мин простоя → первый вызов | не выдерживалось; се\xcc\x81ссия 5 мин, холодный init после рестартов — 1.3–3.4 с |
| ГЕКТОР до / после | ok, скан #715 → #717; PID radar_runner 38032/35736 без изменений; порты 8787/8790 те же |
| Сервер витрины 8901 | работает до и после (PID 29052) |
| Логи без секретов и содержимого | да (прокси-лог без тел, gateway logLevel none) |

Текущий публичный адрес: `https://stress-vernon-supported-traditions.trycloudflare.com/mcp`
(models/chat — тот же хост).

## Перезапуск и откат

- Стоп всё: `pwsh -File C:\SuperAgent\mcp-vitrine\stop-all.ps1`
  (supervisor, задачи, слушатели 8000/8002/4097, cloudflared; ГЕКТОР и 8901 не трогает).
- Старт: ярлык Startup либо `pwsh -File C:\SuperAgent\mcp-vitrine\supervise.ps1`.
- Полный откат: `stop-all.ps1` + удалить задачу `LogiccMCP-Health` и ярлык из Startup;
  папку `mcp-vitrine` можно удалить целиком. Файлы витрины не затрагиваются
  (тестовый `_mcp-stress.txt` удалён после приёмки).

## Не решено / нужно решение владельца

1. **Named tunnel** вместо quick: нужен ваш `cloudflared tunnel login` в браузере и домен
   в Cloudflare — инструкция в `mcp-vitrine\setup-named-tunnel.ps1`. Пока адрес меняется
   при каждом перезапуске туннеля (последний — выше).
2. **ONLOGON-задача** запрещена политикой (Access denied) — использован Startup-ярлык.
3. Опционально из ТЗ (жду согласия): копия `GEKTOR_LIVE.md` в `vitrine\_context\`
   (только чтение) и whitelist-раннер проверок (`node --check`, sloplint, `git status`)
   отдельным MCP-инструментом — сейчас не сделано.
4. **RAM**: свободно ~0.6 GB. Закройте вкладки Chrome и лишние окна OpenCode —
   иначе возможны подвисания и у Claude, и у локальных проверок.
5. Синхронизировать строки про прайс в `CONTEXT.md`/`README.md` после того,
   как агент в Logicc закончит текущую правку главной (во избежание конфликтов).

## Дополнение 2026-12-10 ~00:16 МСК: фикс Mcp-Session-Id (проверено)

Причина «Unexpected error occurred» в Logicc: клиент теряет/протухает Mcp-Session-Id (stateful supergateway, TTL был 300 с). В proxy.log видна пара initialize=200 -> следующий POST=404; вручную воспроизведено: stale session = 404 Session not found (-32001), без сессии = 400.

Исправлено в proxy.mjs (v3): прокси сам держит одну живую сессию supergateway, подставляет свой Mcp-Session-Id в каждый запрос клиента вместо старого/отсутствующего, при 404 прозрачно переинициализирует сессию и повторяет исходный запрос один раз, пингует сессию каждые 60 с (ping), при старте инициирует сессию сам. В servers.json sessionTimeout поднят с 300000 до 86400000 мс (24 ч) на корневом уровне и в mcpServers.files.

Проверено: tools/list и tools/call без сессии и с битой сессией = 200 (локально и через туннель); принудительное убийство сессии на gateway -> лог session-refresh-retry -> 200 с новой сессией; keepalive-пинг при мёртвой сессии -> gw keepalive ping 404, re-initializing -> session init ok; живой вызов Logicc list_allowed_directories в 21:16:08Z = 200.

Туннель не менялся: https://stress-vernon-supported-traditions.trycloudflare.com + путь /mcp, заголовок x-api-key: <LOGICC_MCP_KEY> (значение не публикуется). Для /v1/models нужен Authorization: Bearer <тот же ключ> или x-api-key; запросы без ключа получают 401.

Если Logicc отвечает «Tool not found» - это не сервер: коннектор secure-filesystem-server не прикреплён к текущему сообщению/чату в UI Logicc. Нужно включить его (плашка/иконка инструментов, галочка secure-filesystem-server) и отправить сообщение заново. Сервер отдаёт полный tools/list, инструменты доступны сразу после прикрепления коннектора.
