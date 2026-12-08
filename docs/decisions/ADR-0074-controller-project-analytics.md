# ADR-0074 — версии проектов контроллеров, эталон и XLSX

Дата: 2026-12-08. Статус: принято по запросу и двум уточнениям администратора.

## Область и неизменяемость

Отдельный readonly контур существующего project-versions renderer: main по классу
SR controller; child по классу device и Тип Контроллер. Источники — сохранённые
equipmentTypeRaw/Normalized, modelTypeRaw/Normalized и approved rawRow aliases.
Тип/Тип модели/пользовательское Тим допускаются при отсутствии противоречия.
Не использовать category=controller как область: child глобально может быть other.
Не менять общий классификатор, eligibility опросов, JSON matching или vendor writes.

Существующие rejected category_conflict записи имеют candidateIds, но не принятое
сопоставление/снимок идентичности/SR digest. Их нельзя восстановить по IP/кандидату.
Оставить контроллер видимым no_data; уже bound child анализировать нормально.
Новые стабильные ID не наследуют историю заменённого оборудования.

## Наблюдения и сравнения

Project Info.Version и Firmware.Version — независимые параметры. Scalar/result
values извлекаются из safe projection, не из metadata URI. Старые r.project/r.fw
могли отбросить wrappers: пустой denormalized scalar не означает отсутствия поля.
Быстрый путь допустим для корректных scalar values; исходный тип больших чисел/
недопустимые значения не подменяются старой строковой колонкой.

Effective time — payload observation UTC, иначе явно limited file time. Latest
выбирается до проверки успеха/firmware, чтобы не вернуть старый подходящий успех.
JSON read-part proof остаётся применимым при отдельной неуспешной management/log
задаче. Дубли времени/значений схлопываются; противоречивое равное время — unknown.
Unknown/empty/error не равны unchanged/noncompliant. First — первое доступное
подтверждённое значение, не доказательство первоначальной установки проекта.

Previous known вычисляется до фильтров строки и может быть до начала периода.
История — отдельный режим; не смешивать её наблюдения с количеством устройств.
Эталон проекта применяется только к одной выбранной модели, снимается при её
смене/сбросе. Фильтр прошивки независим и относится к тому же выбранному наблюдению.
Сравнение строковое после краевых пробелов, без выдуманного semver порядка.

## DB-first и UI

Новые protected view names project-analytics/project-facets используют прежние
session/admin/Origin/CSRF/workspace/revision gates. Generic legacy project-versions
API совместим, firmware/другие views не меняются. Compact TEMP scopes и partial
rm_idx_hostname_latest (историческое имя индекса) обеспечивают indexed time seeks.
Событийные таблицы/оригиналы не читаются, checksum/ревизия records не меняются.

Dedicated project UI делегирован через dbViews lifecycle. Не переиспользовать
generic event filters/export: чужой kind раньше попадал в питание/Учёт. Отдельные
facets keys содержат роль/metadata scope; firmware options приходят с analysis
response, без второго расчёта ради списка. Outer/mode change снимает firmware до
новых значений. Applied/draft различаются, stale/cancelled intent не заменяет новое.

Четыре кольца — изменения, роли, версии, модельный эталон (при его вводе).
Denominator — latest devices основных фильтров до row drilldown; выбранный subset
и единицы истории подписаны отдельно. Клики секторов/легенд работают как детализация.
Обязательный порядок колонок сохранён; актуальные location/address/MAC из SR.
Поиск MAC нормализует разделители только в этом модуле. file:// — тот же UI/reference,
сеансово и без сети. Остальные module states/facets/операционный план не загрязняются.

## Экспорт без повторного полного расчёта

project-export создаёт временную подготовленную SQL-выборку со scalar/provenance,
не source payload. Соединение принадлежит одному daemon worker thread; HTTP
порции через очередь не нарушают SQLite thread affinity. После фиксации scalar
TEMP результата main read transaction отпускается: JSON publication не блокируется
на время браузерной сборки XLSX даже в DELETE journal-mode тестовой БД.

Каждая порция<=100 проверяет свежую ревизию/выбранную рабочую БД. Итоговый
project-export-verify проверяет их ещё раз после ZIP, перед download. Close удаляет
только временный контекст, допускает устаревшую ревизию для отмены, но не обходит
workspace/admin/Origin/CSRF. Контекст закрывается явно, по idle120s, при смене рабочей
папки и server close. Два одновременно cached exports — resource guard, не лимит
строк, объёма БД или общего сохраняемого результата. Ничего в rm_records не пишется.

Worker с фиксированным локальным SheetJS накапливает листы порциями и сжимает вне
UI thread. Строки явно literal; cell descriptor из данных не допускается. Реальная
вместимость Excel-листа приводит к разделению листов без потери строк. Файл содержит
данные/сводку/условия, роль, SR-реквизиты/ID/serial/inventory, проект/прошивку/эталон,
текущие и предыдущие source/time и причины unknown. Cancellation/source change
не повторяет устройство, не публикует незавершённый файл и не меняет аналитику.

## Проверки

Shared JS/Python fixtures и SQL/reference parity: роли/aliases/conflicts, wrappers/
числа/ошибки, latest-before-firmware, predecessor-before-period, late/duplicate/
equal-time conflicts, read-part proof, MAC, model reference и stable replacement ID.
Export scope prepares once, закрывается без record writes, не мешает публикации;
new revision и final verify блокируют устаревший download. Server guards и локальные
assets/launcher проверяются отдельно.

Real Python/SQLite/Chrome + file://: 240 synthetic контроллеров, оба role/domain,
модель/эталон/период/прошивка, page2/page3, обязательные колонки, live rings, 240 строк
XLSX с literal formula-like text, progress/cancel и переходы в другие модули.
Временный QA browser блокирует внешние HTTP; обнаруженная OS web-injection
Kaspersky не меняется в production и не допускается в тестовую сеть.
26k контроллеров/39k наблюдений с миллионом посторонних событий: ~4.0с latest,
~3.3с history, ~1.8с model/domain subset, ответы ~44КБ. Это замер, не лимит/гарантия ПК.
Оригиналы, настоящая БД/устройства/credentials не использовались и не менялись.
