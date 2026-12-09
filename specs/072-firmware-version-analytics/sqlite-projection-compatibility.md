# SpecKit-lite: совместимость расчёта проектов со SQLite

2026-12-09. Повторный отчёт администратора: db_query_failed / HTTP400, скриншот.
Реальная БД/версия Python на рабочем месте недоступны; не утверждать её проверку.

## Цель и границы

Исправить воспроизводимый сбой глубоко вложенной SQL-проекции approved JSON paths.
Сохранить source/identity/last-known/latest failure/parity, полный XLSX и DB-first.
Никаких изменений правил сравнения, vendor/network, исходников или переимпорта.
Constitution5.0.0: pre/post check PASS, no exception; derived readonly query change only.

## План / acceptance

- [x] Воспроизвести на настоящей старой SQLite и ограниченной глубине новой.
- [x] Упростить narrow projection без полного safe payload restore в Python/browser.
- [x] Проверить все approved paths, scalar/envelopes/ошибки/конфликты/неполные снимки,
  chronology/duplicates/replacement и source fingerprint.
- [x] Проверить проекты/прошивки/native/file/XLSX/scale и полную регрессию.
- [x] Обновить AGENTS/context-map/implementation-log с точными фактами и ограничениями.

## Файлы / риски

mvp_runtime/project_versions.py; synthetic Python tests, explicit-library compatibility
script. Не повышать production minimum Python и не поставлять SQLite DLL в проекте.
Parser stack and expression-depth failures must not be hidden as empty success.
Malformed DB/other SQL errors remain explicit. Unknown original cause cannot be
claimed resolved on the user's actual DB without a real check.

## Воспроизведение / реализация

Старая проекция (12,272 символа) на SQLite3.40.0: `parser stack overflow`. На3.53.1
при SQLITE_LIMIT_EXPR_DEPTH=60: expression tree too large. Оба red test до правки.
Источник старой dev-библиотеки — официальный
[SQLite archive](https://sqlite.org/2022/sqlite-dll-win64-x64-3400000.zip);
DLL SHA256: 2b0a60e4b682ade0414feb1daa51d2b945d648137bd8d532c3b6a3054afe2ada.
Ни бинарник, ни архив в Git/production не включены, системный Python не менялся.

Теперь конечные approved-path states и shallow recursive CTE, project projection
2,046символов, firmware1,616. Интермедиатные узлы только пустые objects; листовые
typed values/casing/envelope constraints прежние. Python не получает unrelated
ветви normalizedData. Два прохода decode независимы от порядка recursive output;
cached и large uncached evidence проходят одинаковую проверку.

## Проверки / итог

- Явная старая SQLite3.40.0 через ctypes: PASS для обеих проекций, реальных значений
  проекта/прошивки и полного indexed record query с/без UTC period и bound parameters.
- 32 project/firmware unit tests; conservative depth60 и source parity, большие
  leaf envelopes/малые источники/legacy invalid normalizedData, unrelated100k marker
  не появляется в проекции. Правила JS/read-only assessments совпадают.
- Полная регрессия: **345/345 Python**, **268/268 JavaScript**. Синтаксис/справочник/
  whitespace checks; synthetic key/payload/checksum fingerprints неизменны.
- Native/browser/file:// для проектов и прошивок: PASS, filters/rings/full XLSX/
  literal text/cancel/module isolation; никаких новых vendor requests.
- 26k controllers scale: all scope4.485s, project filter3.843s, model/previous1.672s,
  custom period/child2.203s; options100 за0.844s; prepared export26k scalar rows6.422s
  (later pages0.672s). Не обещание скорости пользовательской БД или Excel ZIP.

## Применение / ограничение вывода

Сначала дождаться завершения сохранения/опросов; обновить проект целиком, закрыть
старый Python runtime и запустить START_MVP_SPHERE_SR.py заново. Не удалять БД,
не переимпортировать SR/JSON/логи и не заменять SQLite/Python пользователя.
Администратор отдельно разрешил коммит/пуш после проверок. Причина несовместимости
воспроизведена и исправлена; фактическая рабочая БД/SQLite администратора здесь не
доступна и независимо не проверена. Не скрывать другие возможные ошибки БД.
