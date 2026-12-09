# Карта контекста

## Feature 073 — интерактивные ошибки при подключении

- `specs/073-connection-error-analytics/`, ADR-0078: confirmed auth/network only,
  row=device+type retained; cases/row groups/unique devices explicitly separate.
- `connection-error-policy.js`, `connection-errors-audit.js`, `connection_errors.py`:
  own readonly engine, current accepted SR binding, effective period before grouping,
  deterministic last provenance, unknown dates explicit, error-only partial index.
- Nine bounded column options + count range, common table/rings/XLSX filters;
  exclusive cohorts refer to selected area. No processing errors/current-health claim.
- `connection-errors-view.js` and shared pure widgets in project-version-view:
  own lifecycle, 3 rings, left wrench/default-hidden loc/address/MAC, literal full
  XLSX/Worker/progress/cancel, pending disabled selects preserve selected draft.
- `project_exports.py`/`read_model.py`: forced connection namespace, same prepared
  owning-thread/revision/final verify gates. `app.js`/`db-views.js`: native/manual
  dispatch/all event gates and independent module state; three fixed static assets.
- Checks: `test_connection_errors.py`, `test-connection-errors.js`,
  `check-connection-errors-ui.py/.js`; synthetic native/file/9headers/rings/XLSX,
  cancellation/isolation/fingerprints, 26k devices +1m unrelated events. No devices.

## Feature 072 — интерактивный анализ версий прошивок

- `sqlite-projection-compatibility.md`: repeated db_query_failed/HTTP400 follow-up.
  Real SQLite3.40 reproduced parser stack overflow with the old12,272-char nested
  projection. Finite approved-path CTE + narrow node decode, no source/policy
  change; actual old-engine projection/record query/period/version assertions.
  `scripts/check-project-sqlite-compat.py --sqlite-library <explicit dev DLL>`;
  no production dependency/minimum Python change. Full regressions/browser/scale.

- `project-read-error-fix.md`: normalizedData object guard before json_each;
  legacy error strings no longer raise malformed JSON for the entire scope.
  Source unchanged, latest failure retained; safe UI codes/HTTP and Retry tests.

- `specs/072-firmware-version-analytics/`, ADR-0077: all current SR types, one row/
  device, previous/current firmware, visible latest status and retained known value.
- `project-version-audit.js`/`project_versions.py`: shared explicit kind; typed
  Firmware.Version-only source, generic currentVersion/latestVersion, project-only
  aliases. No project .0 stripping for firmware; no Project Info dependency.
- `project-version-view.js`/`db-views.js`: independent mode controllers, four firmware
  header filters, normalized category/maker facets, CSP-safe colored live rings,
  left wrench toggles default hidden, own full firmware XLSX captions/mapper.
- `read_model.py` binds kind by names; `project_exports.py` separates prepared
  contexts by kind. Same owning-thread/revision/final verify/source safeguards.
- `app.js`: native/manual dispatch and lifecycle gates, no new static includes.
- Checks: `test_firmware_versions.py`, `test-firmware-versions.js`, shared project
  regressions, `check-firmware-versions-ui.py/.js` native/file/browser/XLSX/isolation;
  `--scale --events 1000000`: 26k devices and bounded responses, no event dependence.

## Feature 071 — последние пригодные версии и глобальные типы контроллеров

- Follow-up ADR-0076 / `controller-config-followup.md`: primary Version + fixed
  controllerConfig.projfilevers fallback, narrow SQL/result envelopes, root safe
  import leaf. Latest attempt stays visible even on failure; last-known retained
  on missing fresh value with unknown comparison, last complete supplies predecessor.
  Extron producer unwraps exact selected config resource and own nested TLP config;
  empty direct config no longer masks usable nested data. No new vendor requests.

- `specs/071-project-version-controller-types/`, ADR-0075 supersedes semantics070.
- Shared project policy: localized/technical main/child aliases, one device/type.
  `project_versions.py`/`project-version-audit.js`: last two known per-device,
  period carry-forward, separate versionUnknown/comparison, firmware name cleanup.
- `project-version-view.js`: unified table/manual version filter/six accessible
  header popovers; `project-column-options` bounded search/self-filter exclusion.
  Same selection for rings/table/all-row XLSX; prepared export safeguards unchanged.
- Project table wrench/session display toggles live in project-version-view only:
  location/address/MAC hidden by default; local DOM updates, no filter/SQL request.
  Full XLSX schema independent of visibility; compact fixed table/header layout.
- `app.js`/product/device catalog: child classification/JSON routing, primary
  label, existing Extron transport, stable legacy fallback identity. No new writes.
- `read_model.py`: derived category migration/response only, source key/payload/
  checksum stable. `hostname-policy` eight categories + narrow historical adapter alias.
- Regression/parity/browser tests plus 26k controllers/1m unrelated events;
  synthetic inputs only, no vendor network or original JSON/XML re-read.

## Feature 070 — версии проектов главных и дочерних контроллеров

- `specs/070-controller-project-analytics/`, ADR-0074: module-only SR roles,
  latest/history, firmware filter, model project reference, rings and all-row XLSX.
- `runtime/project-version-policy.js`/`project-version-audit.js`: shared policy,
  role/source/time readers, pure manual reference, chronology/unknown/drilldown.
- `mvp_runtime/project_versions.py`: compact TEMP scopes over bound JSON, indexed
  latest/previous, range history, page provenance. Old scalar columns fast path
  never substitutes invalid original values; wrappers decoded from safe payload.
- `runtime/project-version-view.js`: dedicated state/facets/latest/history/charts/
  export, delegated through db-views lifecycle. `app.js` shares bounded manual
  session revision, dispatch and four event gates, not operational-plan fields.
- `mvp_runtime/project_exports.py`: ephemeral prepared scalar export scopes on
  owning daemon threads. Main DB read lock released; pages <=100 and final verify
  use fresh revision guard. No raw/source copy or persistent data; idle/close cleanup.
- `runtime/project-xlsx-worker.js`: fixed local SheetJS, incremental worksheet
  construction, literal cells, format row-capacity split, off-main-thread ZIP.
- Checks: `test_project_versions.py`, `scripts/test-project-versions.js`,
  `check-project-versions-ui.py/.js` (real isolated API/SQLite/browser and file://,
  roles/filters/model reference/rings/XLSX/cancel, source fingerprint unchanged).
  `--scale --events 1000000`: 26k controllers, 39k observations, unrelated event
  independence. Old child category conflicts are not repaired by guessed IP.

## Feature 069 — сетевой Host Name и строгие префиксы

- `specs/069-hostname-prefix-control/`, ADR-0073: семь категорий текущей SR,
  latest JSON, VAC-/VKS-, отдельные неподтверждённые/неохваченные контрактом.
- `runtime/hostname-policy.js`: единая versioned JSON policy для JS/Python.
  `hostname-audit.js`/`mvp_runtime/hostname_audit.py`: approved sources, explicit
  empty, acquisition/file basis, conflicts и parity; VCS Site/System Name запрещены.
- `adapters/extron.py`: сохранение direct empty и safe hostName observation из
  уже выполняемых reads, без расширения сети/transport. Legacy approved paths
  остаются доступны; отсутствие поля не означает пустую строку.
  `result-envelope-fix.md`: пользовательские скриншоты подтвердили одноуровневый
  meta/result. Reader принимает result в обоих Host Name paths и Model, metadata
  не становится именем/запросом. Producer проверяет meta.uri == selected resource.
  `test_extron.py` и shared fixtures содержат red/green regression, invalid URI и
  failed-read guard; UI harness теперь использует сохранённые wrapped fields.
- `read_model.py`: narrow partial latest index, SQL `hostname`/`hostname-overview`,
  compact current-SR scope, агрегаты и страницы <=100, без событийной истории.
- `product-catalog.js`/`app.js`: independent nav group, семь routes, сохранённый
  category binding, Equipment-only inventory map и file:// reference fallback.
  `db-views.js`/`styles.css`: metadata filters, три кольца, две причины, серые группы,
  таблица с источником/временем и адаптивная компоновка.
- Проверки: `test_hostname_audit.py`, `scripts/test-hostname-audit.js`,
  `scripts/check-hostname-ui.py` (real loopback/browser + file://, только synthetic).
  `--scale --events 1000000`: 26k latest records, EXPLAIN/fingerprint/response bounds.

## Feature 068 — применяемые фильтры и итоги доменов ВКС Учёт

- `specs/068-offhours-domain-summary/`, ADR-0072: source/период/домен видны в applied
  panel, заголовок с denominator, общий SR и отдельные domain totals не смешиваются.
- `ReadModel.offhours`: additive SR-only domainSummary, event SQL/cohorts/rules прежние.
- `runtime/db-views.js`/`styles.css`: header/cards/select, длинная новая unknown label,
  объяснение её прежней семантики и XLSX conditions по общей/выбранной области.
- Проверки: `test_offhours_domain_totals_and_filtered_event_denominator_are_distinct`,
  `scripts/test-offhours-domains.js`, `check-real-db-filters.py --offhours`:
  5000 устройств/два домена, select/card/all, denominator/%, XLSX/узкий экран,
  неизменная synthetic БД, без vendor network.

## Feature 067 — отчёт опросов/изменений и XLSX причин отказа

- `specs/067-polling-outcome-report/`, ADR-0071: только отчёт уже выбранных действий,
  при любом источнике целей; vendor/model/TLS/write guards прежние.
- `runtime/polling-report.js`: safe diagnostics/classifier, отдельные JSON/log/write/
  save итоги, current/journal/SQL archive, фильтры/50 строк, XLSX всех страниц.
- `runtime/polling-recovery.js`: optional diagnostics во всех режимах, scoped action
  validation, old journal compatibility, отдельные ошибки сохранения журнала.
- `mvp_runtime/polling_reports.py`, `read_model.py`: typed pollingReports/native mode,
  atomic upsert, scalar archive/JSON query, cleanup только reporting staging.
- `app.js`: monitor/import/report wiring; отчёт не запускает устройства, DB-save
  failure не повторяет writes; источник метаданных сверяется с source digest.
- Проверки: `scripts/test-polling-report.js`, `python_tests/test_polling_reports.py`,
  `scripts/check-explicit-plan-ui.py --report` + `check-polling-report-ui.js`:
  fake writes/auth/unclear/log/save failures, DB restore/journal read-only/XLSX.

## Feature 066 — явные порты и лог-фрагменты

- `specs/066-explicit-ports-log-fragments/`, ADR-0070: bulk port ID retired на всех
  launch/probe/resume путях, UI checkbox/counters удалены. TE20 independent controls
  сохранены, иных port writes не добавлено. Upload/Answer-only не создают port tasks.
- Huawei File scanners: complete/fragment quality после полного byte-read;
  known records сохраняются без XML footer, short IO/header failure не маскируются.
- `workspace.py`: backward-compatible scan enum в checkpoints. `app.js`/`read_model.py`
  объединяют качество источников, complete duplicate wins; SQL offhours не выдаёт
  none при only-fragment coverage. `db-views.js` показывает provenance warning.
- Проверки: `test_explicit_port_policy.py`, `scripts/test-log-fragments.js`,
  `test_read_model.py`, `check-real-db-filters.py --fragment-upgrade` и прежний
  `--recheck` с реальным failure. Byte-identical fragment публикуется с warning,
  два old-shape complete checkpoints восстанавливаются без тела, исходник не меняется.

## Feature 065 — смешанный Answer mode по контрактам

- `specs/065-mixed-answer-mode/`, ADR-0069: новый plan v5 с per-device binding,
  legacy v3/v4 не меняются. Группы выбираются независимо, остальные writes отдельно.
- `app.js`: существующие пять групп, preview действий каждого устройства,
  snapshot и одно подтверждение с распределением. Нет действий — нет подключения.
- `polling.py`/`server.py`: source/catalog/binding validation до сети, dispatch
  только назначенного action, Polycom options только Polycom; интервалы исключают noop.
- `polling_job.py`/`runtime/polling-recovery.js`: отдельный notRequested, immutable
  bindings/outcomes, сохранение scope при resume без повтора неизвестной записи.
- Проверки: `test_mixed_answer_mode.py`, `scripts/test-mixed-answer-plan.js`,
  `scripts/check-explicit-plan-ui.py --mixed` + `check-mixed-answer-ui.js`:
  15 exact моделей, 5 контрактов, forged API reject, No-change/JSON/logs isolation.
  Все устройства/credentials в тестах синтетические, vendor adapters не менялись.

## Feature 064 — продолжение перепроверки при файловых ошибках

- `specs/064-resilient-log-recheck/`, ADR-0068: ошибка файла не прерывает обход;
  atomic publication прежних доказательств не ослаблена.
- `app.js`: prior-analysis predicate, bounded/приоритетный отчёт path/reason,
  checkpoint resume, замена аварийного Worker и видимые причины/счётчики. Metadata
  и явно ошибочные старые scans не блокируют обновление остальных.
- Huawei TE/310/300 parsers: bounded end-tail допускает длинный whitespace,
  но не склеивает токены между chunks и не принимает реальную обрезку.
- `read_model.py`: upgrade notice не считает явно не проанализированные файлы
  устаревшей успешной аналитикой. DB schema/event rules/polling API прежние.
- Проверки: `scripts/test-resilient-log-recheck.js`, `test_read_model.py`,
  `scripts/check-real-db-filters.py --recheck` + `check-log-recheck-ui.js`:
  старая ревизия неизменна при ошибке, остальные scans завершены и сохраняются
  через refresh; после восстановления файла читается только он, без нового loop.

## Feature 063 — отдельный список и только выбранные действия

- `specs/063-explicit-device-list-plan/`, ADR-0067 — source/actions invariant.
- `app.js`: явный SR/XLSX source, выбор одного/нескольких листов, атомарная
  валидация IP/колонок, preview <=100 целей, reset/confirmation и plan v4.
- `mvp_runtime/polling.py`, `server.py`, `polling_job.py`: общий strict validator,
  source membership, frozen job и прежние exact/single-target write guards.
- Huawei TE/310/300 и Polycom adapters: collect_json=false исключает обычные
  ресурсы/настройки/Site name; auth/identity и выбранные logs/write сохраняются.
- `runtime/polling-recovery.js`: безопасные outcome и write-only журнал без
  обычных JSON-файлов; неизменяемые листы/actions при продолжении.
- Проверки: `scripts/test-explicit-plan.js`, `test_explicit_plan.py`,
  `test_selected_adapter_reads.py`, `scripts/check-explicit-plan-ui.py` + `.js`.
  Последняя — real Python API + browser с временной БД и синтетическим adapter,
  без vendor network. DB-first история/аналитика и контракты устройств прежние.

## Feature 062 — Shut down независимо от инициатора

- `runtime/vcs-shutdown.js` — общий semantic guard; три Huawei parser сохраняют
  собственные форматы/время, принимают команду терминала без Web/кнопки пульта,
  исключают ошибки/настройки/компоненты. `index.html`, worker и launcher/static
  allowlist загружают общий helper; обычный polling/write не менялся.
- `app.js`: parser versions + registry analysisRuleset/analysisRuleVersion,
  versioned checkpoints, автоматическая полная перепроверка при смене правил,
  требование всех прежних путей и сохранение старой аналитики до atomic finish.
  UI показывает предупреждение и неизвестного инициатора без угадывания.
- `read_model.py` связывает split-file startup с новой зарегистрированной
  командой только в атомарном native publish, потоково и с прогрессом. Связь
  обратима при позднем промежуточном запуске. Страницы/агрегаты feature 061
  остаются прежними; полного restore истории в браузер нет.
- Проверки: `scripts/test-vcs-shutdown.js`, `test_read_model.py`,
  `check-real-db-filters.py --shutdown` + `check-shutdown-import-ui.js`,
  `benchmark-db-views.py --shutdown`. Polycom RPG пользователь отложил до
  подключения устройства; сейчас TGZ metadata-only. ADR-0066, `specs/062-vcs-shutdown-commands/`.

## Feature 061 — DB-first рабочие экраны

- Нерабочее время ВКС «Учёт»: `offhours.md`, ADR-0065, `read_model.py` view `offhours`
  и локальный `rf_calendar.py`. Пять раздельных групп, начальный период два месяца,
  кольца/карта/страницы/XLSX в `db-views.js`, без новой сети или изменения event rules.
  Календарь РФ 2024–2027 проверен, неизвестный год не угадывается. Только небольшие
  scalar rollups кешируются на сервере для страниц фиксированного экспорта, не
  история событий. `test_offhours.py`, `check-real-db-filters.py --offhours` и
  `check-offhours-ui.js` проверяют настоящие API/SQLite/Chrome на synthetic данных.

- Регрессия запуска и фильтров: `specs/061-db-first-analytics/log-import-start-regression.md`, `scripts/repro-log-import-ui.js`. Локальные причины блокировки/ошибки логов, общий монитор операций, отдельная стадия публикации SR/JSON, SQL facets с каскадом и соседством типа/производителя/модели. Браузер проверяет 3192 синтетических файла, потерю recovery, ошибку БД, ожидание commit и клик после blur; реальная база не используется.
- Проценты/ETA: `specs/061-db-first-analytics/import-progress.md`; `app.js` хранит оценку фаз и измеренный темп, локальные и общий индикаторы, сохранённый terminal result. `read_model.py` сообщает продвижение bounded copy/rebuild внутри одной транзакции; `server.py` action `progress` читает только числовую память текущего admin-сеанса без SQL/файлов. 100% — после commit и bootstrap, не по таймеру.
- JSON publish performance: `JSON_BOOT_OBSERVATIONS_SQL` в `read_model.py` принудительно использует существующий узкий индекс совпадений, не меняя предикаты и правила. `scripts/benchmark-json-publication.py` измеряет публикацию 25 614 синтетических JSON после rollback/reopen; контроль SQL plan и reuse staging — `test_read_model.py`. Пределы замера и безопасное продолжение — `specs/061-db-first-analytics/json-publication-performance.md`.
- Доступность фильтров/тайм-ауты: `filter-availability.md`; `db-views.js` уведомляет актуальный маршрут при shared facets completion, `app.js` обновляет только select/status без сброса фокуса. Metadata не блокирует Apply, тяжёлые запросы — до двух одновременно. `rm_idx_event_scope` и page-keys-before-payload в `read_model.py` ускоряют сводки и страницы существующей БД без переимпорта. Изолированный UI-сценарий: `scripts/check-db-filter-recovery-ui.js`; миллион событий — `scripts/benchmark-db-views.py`.
- Тяжёлые SR-списки: `filter_options` делает один проход в временную скалярную таблицу соединения, без повторного чтения больших payload; `benchmark-sr-filters.py` сравнивает с e5a6b47 и проверяет точное равенство каскада. `db-views.js` передаёт только metadata-поля, выводит whitelisted причину отказа и не смешивает ошибку DOM с чтением БД. Нового импорта/постоянной миграции для этой корректировки нет.
- Поздняя отмена: metadata callback проверяет identity cache entry даже при той же revision. Штатная отмена не отключает новую успешную форму; `metadata_timeout` относится только к сработавшему deadline. Настоящий Python/SQLite/browser сценарий и baseline 9219d15 — `scripts/check-real-db-filters.py` + `.js`, временные synthetic profiles, без подмены API payload и без вывода session values.
- Отдельные XLSX: `separate-xlsx.md`, projection export-devices в `read_model.py` и раздельные колонки `db-views.js`. Когорты только ВКС «Учёт»/logs, снимок фильтров и source/revision, без foreign metrics. Ручной `buildAccountedVcsXlsx` уже был разделён; Site name не менялся. Объяснение unknown_start — `logic-unknown-start` в Справочнике.

- `mvp_runtime/read_model.py`: нормализованные индексированные записи SR/JSON/логов и событий, возобновляемая подготовка из старых порций, staged native imports, bounded SQL views и кеш небольших ответов. Шлюз `/api/workspace/db` в `server.py` сохраняет прежние session/admin/Origin/CSRF gates. Legacy replacement write блокируется после первого native import; прежние порции не удаляются.
- `runtime/db-views.js` и `app.js`: bootstrap не собирает все массивы, страницы и сводки асинхронны, старые ответы не подменяют новые фильтры. Кольца SVG совместимы с CSP, карта 7×24 и TOP-5 кликабельны, экспорт идёт по всем страницам. Для плана/импортов временно читается SR operational context, не история. XML scan отдаётся по файлу в staging; JSON получает максимум двух соседей и tombstones соседней пары для поздних вставок. Polling adapters и команды записи не изменены. ADR-0064, `specs/061-db-first-analytics/`; проверки `test_read_model.py`, `test_server.py`, `tests.js`, `scripts/benchmark-db-views.py`.

## Feature 060 — порционная база и возобновляемый импорт

- `specs/060-resumable-log-import/`, ADR-0063. Текущий клиент больше не сохраняет всю историю одним ограниченным 128 МиБ запросом. `workspaceParts/restoreWorkspacePart` в `app.js`, `workspace.py` и защищённые `/api/workspace/transfer/*` хранят ссылки на неизменные порции и публикуют ревизию транзакционно; прежний BLOB читается до первой успешной записи нового формата.
- В выбранной SQLite отдельно сохраняются компактные результаты каждого XML, только после успешного разбора. После повторного выбора папки ключ SR/версии и отпечаток файла разрешают восстановить scan без чтения тела; новый или изменённый файл обрабатывается. Checkpoints удаляются только после публикации соответствующих результатов. Прогресс показывает фактическую скорость, восстановленные и записанные файлы; исходные event rules и Polycom metadata-only сохраняются. Проверки: `python_tests/test_workspace.py`, `test_server.py`, `tests.js`.

## Feature 059 — терминалы ВКС «Учёт» и события

- `specs/059-accounted-vcs-reliability/`, ADR-0062. Срез использует только терминалы ВКС актуальной SR со статусом оборудования «Учёт». Подтверждённые по логам перезагрузки, штатные выключения и предполагаемые паузы без записей считаются отдельно; отсутствие поддерживаемого разбора не означает исправность устройства. Polycom TGZ пока участвует в знаменателе, но не создаёт событий.
- `app.js` связывает проверенные индексы Huawei TE/310/300 с актуальной SR после существующих model/IP gates, применяет общий набор фильтров домена, модели, производителя, VIP, локации, адреса и периода. В обоих внутренних разделах модуля доступны интерактивные кольца, три отдельных TOP-5, переключаемая карта 7×24 и детализация. Два локальных XLSX содержат отдельно перезагрузки и питание; в последнем штатные выключения и предполагаемые паузы имеют разные столбцы и достоверность. `tests.js` проверяет формульную безопасность и синтетическую большую выборку.

## Feature 058 — массовый импорт и постоянная рабочая база

- `specs/058-large-log-import-performance/`, ADR-0061. Для ~5 000 Huawei XML по 40–80 МБ UI использует один порционный Worker с `file://` fallback, лёгкий прогресс и отмену; старые индексы не очищаются до успешной публикации. Три модельных правила событий не меняются. Повторные источники одного события ограничены 16 примерами плюс `sourceCount`, расчёт интервала питания использует бинарный поиск, сводки кешируются по данным и фильтрам.
- `mvp_runtime/workspace.py` хранит проверенную безопасную проекцию SR/JSON и индексы/registry логов в SQLite выбранной папки; locator содержит только путь в профиле пользователя вне Git. `mvp_runtime/server.py` выдаёт admin-gated Origin/CSRF `/api/workspace/*`, native folder chooser, транзакционные ревизии, проверку целостности и конфликтов. После входа `app.js` восстанавливает последнюю ревизию; новые JSON и логи добавляются, неизменённые исходные файлы пропускаются по metadata+prefix fingerprint, а изменённый старый лог требует полной перепроверки. Polycom TGZ остаётся метаданными. Тесты: `tests.js`, `python_tests/test_workspace.py`, `test_server.py`.

## Feature 057 — Answer mode Polycom RealPresence Group

- `specs/057-polycom-group-answer-mode/`, ADR-0060. Два независимых выбора Point-to-Point и Multipoint доступны одному IP или совместимой группе exact Group 300/310/500/700 из актуальной SR. План содержит один action ID и nullable цели; смешанная группа и другие write-задачи блокируются до сети. UI показывает число целей и требует согласия.
- `mvp_runtime/adapters/polycom_group.py` после прежних pre/post-auth model/identity gates и текущих read/save bundle markers читает оба значения `Yes/No`, при необходимости отправляет максимум один `POST /rest/config` с одним или двумя `vars`, затем ограниченно повторяет только чтение до двух устойчивых совпадений пары. `Do Not Disturb`, drift и неясный исход блокируют успех, write не повторяется. Exact Group 310 ранее проверен контролируемыми одиночными и парными переходами с восстановлением исходного состояния. 2026-11-24 администратор дополнительно подтвердил Answer mode всех четырёх Group в обоих направлениях по одному IP и массово; новые write-результаты — confirmed_user_validation, исторические JSON не меняются. Обычный JSON/логи read-only. Тесты: `python_tests/test_polycom_group.py`, `test_polling.py`, `test_server.py`, `tests.js`.

## Feature 056 — сбор логов Polycom RealPresence Group

- `specs/056-polycom-group-log-collection/`, ADR-0059. Exact Group 310 после текущих model/identity gates и двух download-маркеров использует только `GET /a_getsyslog.cgi` по HTTPS/443 с cookie сеанса; контрольный полный архив `.tgz` проверен в памяти без сохранения. Администратор затем отдельно подтвердил успешный сбор на exact Group 300/310/500/700; новые `logCollection` имеют `confirmed_user_validation`, исторические предварительные файлы не переписываются. Обычный JSON-опрос не меняется.
- `mvp_runtime/polling.py`, `polling_job.py`, `server.py`, `app.js` расширяют существующий независимый `collectLogs` строго согласованным `<IP>.tgz`/gzip-вариантом, сохраняя XML Huawei. Браузер пишет оригинал только в выбранную timestamp-папку и ACK; ручной импорт показывает метаданные Polycom без распаковки/событийного анализа. Тесты: `python_tests/test_polycom_group.py`, `test_polling.py`, `test_polling_job.py`, `test_server.py`, `tests.js`.

## Feature 055 — новые read-only настройки Polycom RealPresence Group

- `specs/055-polycom-group-settings-read/`, ADR-0058. На exact Group 310 после model/identity и текущих bundle markers по одному сверены девять групп: Telnet, Web Access/HTTPS-only/порт, SNMP service+v2, автообновление, два режима автоответа, NTP с двумя адресами, отсутствующий Wi-Fi, SSH и действие долгого нажатия. Поправка SSH: видимый `Enable SSH Service` имеет приоритет только при точной связке меню/bundle/config; когда пункта нет, `Enable Legacy API Over SSH` даёт помеченный `legacy_api_fallback`. На текущем Group 310 fallback подтверждён, прямой путь предварителен до доступной прошивки. Режим сна остаётся неизвестным.
- Общий guarded core `mvp_runtime/adapters/polycom_group.py` условно применяет те же узкие read-only чтения к exact Group 300/500/700. Администратор отдельно подтвердил новые поля всех трёх моделей; успешные новые результаты всех четырёх exact Group получают `confirmed_user_validation`, а прежние provisional JSON сохраняют старый статус. Group 300 со старой HTTPS-несовместимой прошивкой всё ещё не переходит на HTTP с паролем. `app.js` строго проецирует модель/контракт/источник и показывает составные факты в существующей XLSX-сверке. Проверки: `python_tests/test_polycom_group.py`, `tests.js`; Справочник: `product-catalog.js`.

## Feature 054 — аналитика логов Huawei CloudLink 300

- Отдельный потоковый парсер `runtime/huawei-300-log-events.js` принимает полный XML `LogModule`, извлекает проверенный на Bar 300 `LOG_MOD_MC/System boot`, отдельную подтверждённую штатную web-команду `LOG_MOD_WEB/shut down terminal` и паузы перед запуском. Общие `reboot`/`restart` не подтверждают перезагрузку; следующий boot после команды выключения не считается перезагрузкой или предполагаемой потерей питания. Сырые строки не сохраняются. `specs/054-cloudlink-300-log-analytics/`, ADR-0057.
- `app.js` требует уникальный IP в актуальной SR и exact Bar 300/Box 300/Box 600, дедуплицирует выгрузки и показывает все три модели в двух существующих подмодулях. Пауза от 60 минут — только низкодостоверное предположение. Администратор сообщил о проверке Box 300 и Box 600; их новые события имеют `confirmed_user_validation` и входят в общие диаграммы длительности и тепловую карту с собственными версиями правил. Исторические файлы не переписываются. Загрузка скрипта: `index.html`, `tests.html`, `mvp_runtime/server.py`; проверки: `tests.js`.

## Feature 053 — Answer mode Huawei CloudLink 300

- Цель — добавить «Не менять / Автоматически / Вручную» рядом с существующими Answer mode в плане, для одного IP или совместимой группы exact Bar 300/Box 300/Box 600. `specs/053-cloudlink-300-answer-mode/`; существующие плановые gates — `app.js`, `mvp_runtime/polling.py`.
- На Bar 300 по отдельным согласиям выполнен и web-меню подтверждён цикл Answer mode `autoreply=0→1→0`; узкий `WEB_SaveCfgParamAPI` затрагивал только `autoreply`, исходное «Авто» восстановлено. Новый production action — `mvp_runtime/adapters/huawei_300.py`, модельный allowlist — `runtime/device-catalog.json`, план/контроль группы — `app.js` и `mvp_runtime/polling.py`. 2026-11-24 администратор отдельно подтвердил Answer mode Bar 300/Box 300/Box 600 в обоих направлениях по одному IP и массово; новые write-результаты всех трёх моделей — confirmed_user_validation, исторические JSON не меняются. ADR-0056.

## Feature 052 — сбор логов Huawei CloudLink 300

- Сценарий остаётся в существующей опции `collectLogs` раздела опросов: режимы только логов/JSON+логи, выбранная папка с timestamp-папкой, потоковая запись и ручной импорт уже реализованы. `specs/052-cloudlink-300-log-collection/`, `mvp_runtime/polling.py`, `mvp_runtime/polling_job.py`.
- Подтверждён точный Bar 300 export `GET /log?rmd=<nonce>` после exact model/identity и двух маркеров текущего bundle: HTTP 200, `application/x-octet-stream`, потоковый XML `LogModule` с закрывающим тегом. Полный поток проверен без сохранения содержимого. `mvp_runtime/adapters/huawei_300.py`, `specs/052-cloudlink-300-log-collection/research.md`, ADR-0055.
- В `mvp_runtime/polling.py` три exact transport серии 300 подключены к существующему `collectLogs`. Администратор подтвердил успешное формирование опросов и логов Bar 300, Box 300, Box 600; новые `logCollection` получают `confirmed_user_validation`, старые файлы не переписываются. Новый parser событий не добавлен, JSON и логи выбираются независимо. ADR-0055.

## Feature 051 — read-only настройки Huawei CloudLink 300

- Актуальное расширение ADR-0054: общий узкий reader новых настроек действует для exact Bar 300, Box 300 и Box 600. Администратор подтвердил совпадение новых значений обеих Box с меню; новые `deviceSettings` имеют `confirmed_user_validation`, исторические provisional JSON не повышаются автоматически. Отдельные model/identity gates, contract ID и прежде подтверждённые Site name сохраняются. Упоминания «Box не наследуют» ниже описывают прежние этапы Bar-only проверки.

- Только HTTP уже подтверждён на exact Bar 300: после model/identity узкий `WEB_GetCfgParamAPI` читает `enable_http`; администратор вручную проверил цикл `0=Выключено → 1=Включено → 0=Выключено`, текущая форма также содержит `2=Выключено`. `mvp_runtime/adapters/huawei_300.py`, импорт exact Bar 300 в `app.js`; тесты `python_tests/test_huawei_300.py`, `tests.js`.
- Telnet также подтверждён циклом `0=Выключено → 1=Включено → 0=Выключено`; SSH — циклом `1=Включено → 0=Выключено → 1=Включено`; автоответ — циклом `0=Авто → 1=Вручную → 0=Авто`. NTP проверен двумя отдельными циклами `synSerTime=1→0→1` и `ntpGetMode=1→0→1`; сервер сохранён и остаётся только в локальном JSON. Wi‑Fi-клиент на Bar 300 проверен ручным циклом `ucWifiMode=0→2→0`, точка доступа — отдельным циклом `0→1→0`; оба исходных выключенных состояния восстановлены. Совместный код 3 пока следует только bundle. Статусный запрос не запрашивает конфигурацию с SSID/паролем. Питание и другие параметры проверяются далее по одному; Box 300/600 не наследуют новые поля. Решение ADR-0053, требования `specs/051-bar300-settings-read/`.
- Администратор подтвердил отсутствие SNMP v2 в меню exact Bar 300 при SNMP v3 по умолчанию: `snmpV2=not_exposed/version_not_supported` только для этой модели; состояние SNMP v3 и порта не установлено. `mvp_runtime/adapters/huawei_300.py`, `app.js`, ADR-0053.
- «Тип сервера: Вручную» в Bar 300 = `cloudType=7` и `autoUpdate=disabled` по живому узкому read-only чтению; остальные допустимые коды текущего bundle означают `enabled` по правилу администратора, пока проверены синтетически. Версия `bar300-cloud-type-audit-v1`, `meaning=firmware_update_capability`. Не путать с REST-источником Bar 310; Box 300/600 не наследуют. `mvp_runtime/adapters/huawei_300.py`, `app.js`, `specs/051-bar300-settings-read/contracts/auto-update.md`, ADR-0053.
- Интервал сна exact Bar 300: узкое read-only `sleepTime=10` и подтверждение администратора = 10 минут, поле добавлено в JSON после обычного контрольного опроса. Остальные переключатели требуют собственной проверки. `mvp_runtime/adapters/huawei_300.py`, `app.js`, `specs/051-bar300-settings-read/contracts/power-sleep.md`, ADR-0053.
- Wake-on-LAN exact Bar 300: отдельное узкое read-only `enable_wol=0` совпало с меню «Запрещать», добавлено `powerManagement.networkWakeEnabled=false`; прочие переключатели остаются `unconfirmedFields`. `mvp_runtime/adapters/huawei_300.py`, `app.js`, ADR-0053.
- После этого отдельные узкие чтения `faceWakeUp=0`, `sleepCloseAPP=0`, `autoReboot=0` подтвердили оставшиеся видимые выключенные переключатели; контрольный JSON содержит все пять видимых значений питания. При будущем включении автоперезапуска период остаётся неподтверждённым до чтения `autoRebootVal`. Код 1 для переключателей пока только по форме. `mvp_runtime/adapters/huawei_300.py`, `app.js`, `specs/051-bar300-settings-read/contracts/power-sleep.md`.

## Feature 050 — подмодули и интервалы питания

- Разделение внутри существующего маршрута: `app.js` (`rebootSubmodule`, `renderReboots`), визуальные вкладки и donut в `styles.css`; по умолчанию выбран интервал «Более года». Denominator — все устройства текущего фильтра SR, один сектор на устройство по максимальному завершённому интервалу, серый остаток — нет измерения.
- Huawei 310 получил только низкодостоверный `bootGaps` перед неизвестным запуском в `runtime/huawei-310-log-events.js`; после подтверждения администратором Box 310/610 участвуют вместе с Bar 310. TE допускает длительные паузы до неправдоподобной границы, чтобы не скрывать годовые интервалы. Подтверждённые команды и предположения не смешиваются. Тесты: `tests.js`, решение ADR-0052, требования `specs/050-power-outage-analytics/`.
- Тепловая карта в `app.js` строит 7×24 ячейки по уникальным устройствам и двум раздельным видам событий из уже отфильтрованных TE/Bar индексов. Детализация использует только SR-контекст и метаданные источников; CSS-оформление — `styles.css`, синтетическая проверка — `tests.js`. Время остаётся локальным временем терминала без выравнивания часовых поясов.

## Feature 049 — аналитика логов Huawei Bar 310

- Отдельный потоковый парсер `runtime/huawei-310-log-events.js` v2 использует проверенные на Bar 310 web reboot command + последующий System boot и web shutdown command; для пульта — две близкие записи кнопки + boot без shutdown либо отдельная команда shutdown после кнопки. Внутренние restart не считаются. Только точное сопоставление IP с текущей SR: `app.js`; таблицы, рейтинги и графики со способом действия — в модуле перезагрузок. Тесты: `tests.js`.
- Администратор 2026-11-13 отдельно подтвердил аналитику Box 310 и Box 610 на рабочих устройствах. Предварительный просмотр удалён: обе точные модели входят в основной индекс Huawei 310 с модельными версиями правил и `confirmed_user_validation`, участвуют в таблицах, диаграмме длительности и тепловой карте. Exact модель/IP и XML-схема обязательны; сырые строки не входят в state, JSON или документацию. Решение ADR-0051; требования `specs/049-huawei-310-log-analytics/`.

## Feature 048 — логи Huawei Bar 310 / Box 310 / Box 610

- Текущий Bar 310 web-bundle и контролируемый read-only экспорт подтвердили `POST /v1/om/log/export`, HTTP 200 и полный XML `LogModule` поток. Администратор 2026-11-13 подтвердил корректный опрос и сбор логов Bar 310, Box 310 и Box 610 на рабочем ПК; для каждой модели собственные exact model/identity/bundle gates сохраняются. Событийная аналитика Box была подтверждена позднее отдельным сообщением, см. feature 049.
- Поток `mvp_runtime/adapters/huawei_bar310.py` → `mvp_runtime/polling.py` → существующий `polling_job.py`/same-origin browser сохраняет `<IP>.xml` в выбранную папку без spool. Событийный разбор 310-логов не включён. Тесты: `python_tests/test_huawei_bar310.py`, `python_tests/test_polling.py`; решение ADR-0050.

## Feature 047 — массовый Answer mode по фильтрам SR

- Для exact TE20, TE30/40/50/60 и Bar 310/Box 310/Box 610 Answer mode допускает один IP либо фильтры текущей SR; все выбранные модели должны поддерживать один action ID: `app.js`, повторный gate в `mvp_runtime/polling.py` и `mvp_runtime/server.py`.
- Перед массовым запуском UI показывает число целей и требует согласия; per-device guarded write/результат/восстановление остаются прежними. Тесты: `tests.js`, `python_tests/test_polling.py`, `python_tests/test_server.py`. Решение ADR-0049.
- Администратор подтвердил оба направления в одиночном и массовом режимах на TE20/30/40/50/60 и Bar 310/Box 310/Box 610. HTTP write и другие задачи этим не подтверждены.

## Feature 046 — Answer mode Huawei Bar 310 / Box 310 / Box 610

- Выбор «Не менять / Автоматически / Вручную»: `app.js`, `runtime/device-catalog.json`, повторные gates `mvp_runtime/polling.py` и `mvp_runtime/server.py`; с feature 047 доступен один IP или совместимый набор по фильтрам SR.
- Guarded pre-read/one-write/post-read только `autoreply`: `mvp_runtime/adapters/huawei_bar310.py`; синтетические проверки в `python_tests/test_huawei_bar310.py`, `python_tests/test_polling.py`, `tests.js`.
- На Bar 310 обе стороны проверены контролируемой записью и web-меню, исходный automatic восстановлен. Администратор позднее подтвердил обе стороны на Box 310/610 в одиночном и массовом режимах; Answer mode write повышен отдельно от HTTP write. Решения ADR-0048/0049.

## Feature 045 — единый контракт Huawei 310

- Exact Bar 310, Box 310 и Box 610 используют общий `huawei_310_rest_v1` / `huawei-310-rest-v1` при сохранении трёх модельных key и pre/post-auth identity gates: `mvp_runtime/adapters/huawei_bar310.py`, `mvp_runtime/polling.py`, `runtime/device-catalog.json`, `app.js`.
- Bar остаётся подтверждённым; администратор отдельно подтвердил наименования и значения настроек Box 310 и Box 610, поэтому новые результаты каждой модели имеют `confirmed_user_validation`. Старые предварительные JSON не переписываются, model-key сохраняются; тесты: `python_tests/test_huawei_bar310.py`, `python_tests/test_huawei_box.py`, `python_tests/test_catalog.py`, `python_tests/test_polling.py`, `tests.js`.
- Решения ADR-0046/0047. Проверка write-задачи HTTP на Box остаётся отдельной и не подтверждена этим чтением.

## Feature 044 — предварительные настройки exact Huawei Box 310/610

- Требования, профиль и критерии проверки: `specs/044-box310-610-settings-read/`; решение ADR-0046.
- Общий условный read-only профиль после разных exact model/identity gates: `mvp_runtime/adapters/huawei_bar310.py`, wrappers `huawei_box310.py` и `huawei_box610.py`.
- Импорт сохраняет исторические предварительные значения без подмены, а новые подтверждённые показывает как факты: `app.js`; синтетические тесты: `python_tests/test_huawei_bar310.py`, `tests.js`.
- Администратор отдельно подтвердил имена и фактические значения обоих Box; подтверждение относится к read-only настройкам и Site name, но не к HTTP write.

## Feature 043 — фактические настройки exact Huawei Bar 310

- Требования, read-form, модельные коды и границы неполных полей: `specs/043-bar310-settings-read/`.
- `mvp_runtime/adapters/huawei_bar310.py` после exact pre/post-auth gates читает узкие config-ID для Site name, автоответа, NTP, Wi‑Fi, SSH и питания. Bar подтверждён; Box 310/610 получают те же чтения условно с provisional-статусом по feature 044/045.
- `app.js` допускает новые источники при импорте только для точного Bar 310; синтетические проверки: `python_tests/test_huawei_bar310.py`, `tests.js`.
- На подключённом Bar 310 поэтапно сверены автоответ, NTP (включая точное имя сервера без его вывода), три переключателя Wi‑Fi, SSH, три видимых пункта питания, HTTP и точное Site name. Отдельные расписания включения/выключения и очистка памяти после перезагрузки на экране отсутствуют и остаются неподтверждёнными для иных прошивок. Сырые ответы, адрес и учётные данные не сохранялись в проекте.
- `autoUpdate` Bar 310 — подтверждённая администратором возможность обновления прошивки по «Типу сервера»: «Вручную» → `disabled`, прочие доступные варианты → `enabled`. В JSON обязательны `basis=server_type_audit_rule`, версия правила и `meaning=firmware_update_capability`. Текущий ручной режим проверен на Bar; Box 310/610 используют только предварительный вариант правила до отдельных проверок. Значение не утверждает, что обновление уже происходило; см. ADR-0045/0047.

## Feature 042 — аналитика событий логов Huawei TE

- Требования, подтверждённые TE40-маркеры, контракт и критерии: `specs/042-huawei-te-log-events/`; решение ADR-0044.
- Потоковый разбор отдельных строк без XML-дерева: `runtime/huawei-te-log-events.js`; импорт, дедупликация, фильтры и отдельные разделы в `app.js`. Низкодостоверные предположения о питании строятся по паузе перед неизвестным запуском с настраиваемым порогом 60 минут и не меняют подтверждённые итоги.
- Синтетические регрессии: `tests.js`. Exact TE20 использует отдельно подтверждённые после действий администратора маркеры web reboot, web shutdown и выключения с пульта; способ выключения виден отдельно. TE30/50/60 ожидают пользовательской проверки разметки событий. Extron не наследует Huawei-правила.

## Feature 041 — чтение настроек Huawei TE30/40/50/60

- Требования, границы и матрица полей: `specs/041-te-family-settings-read/`; решение ADR-0043.
- Exact model/identity и read-only адаптер: `mvp_runtime/adapters/huawei_te40.py`; фильтрация проверенных полей для импорта/аналитики: `app.js`.
- Проверки: `python_tests/test_huawei_te40.py`, `tests.js`. Администратор подтвердил корректные обычные опросы TE30/40/50/60 на рабочем ПК; write-задачи и сбор логов этим не подтверждены.
- Питание TE40: подтверждены `rp_shutdown` и два независимых расписания — плановое включение и плановое отключение с временем только при активации. По уточнению администратора они заменяют прежний термин «Плановый перезапуск»; TE-family `scheduledRestartCode` не выводится. Источник и ограничения: ADR-0043.

## Feature 040 — Answer Mode Huawei TE30/40/50/60

- Exact model action и контракт: `specs/040-te40-answer-mode/`, `runtime/device-catalog.json`, `app.js`, `mvp_runtime/polling.py`; feature 047 допускает один IP или совместимую группу фильтров SR.
- Guarded pre-read/one-write/post-read: `mvp_runtime/adapters/huawei_te40.py`; администратор подтвердил оба направления одиночно и массово на TE30/40/50/60.
- Тесты: `python_tests/test_huawei_te40.py`, `python_tests/test_polling.py`, `tests.js`.

## Feature 039 — локальный сбор и импорт логов

- Требования, TE20 evidence, контракт потока и режимы JSON/logs: `specs/039-device-log-collection/`; решение ADR-0042.
- План, папки, streaming save и metadata-only import: `app.js`; pending log + ACK: `mvp_runtime/polling_job.py`, `mvp_runtime/server.py`.
- Exact TE20 и TE30/40/50/60 export after identity: `mvp_runtime/adapters/huawei_te40.py`; TE20 использует `actkn`/TLS1.1, TE-семейство — `Token`/обычный модельный TLS. Администратор подтвердил корректные запросы логов всех пяти моделей на рабочем ПК; прочие модели `protocol_required`.
- Синтетические проверки: `tests.js`, `python_tests/test_huawei_te40.py`, `python_tests/test_polling_job.py`, `python_tests/test_server.py`. Пользовательская проверка сбора подтверждена; событийная аналитика содержимого логов не подтверждена.

## Feature 038 — управление питанием exact TE20

- Спецификация, подтверждённые коды сна и отдельный контракт: `specs/038-te20-power-controls/`.
- План/UI: `app.js`; exact action: `runtime/device-catalog.json`; повторная валидация в `mvp_runtime/polling.py` и `mvp_runtime/server.py`.
- Guarded pre-read/one-write/post-read: `mvp_runtime/adapters/huawei_te40.py`; ADR-0041. Администратор подтвердил работу новых параметров на рабочем TE20.

## Feature 037 — настройки NTP exact TE20

- Три поля выбора, контракт, ограничения и тесты: `specs/037-te20-ntp-controls/`.
- План и UI: `app.js`; exact action: `runtime/device-catalog.json`; повторная валидация в `mvp_runtime/polling.py` и `mvp_runtime/server.py`.
- Подтверждённое чтение и one-write/post-read: `mvp_runtime/adapters/huawei_te40.py`; ADR-0040. Администратор подтвердил корректное изменение всех трёх показателей на рабочем TE20.

## Feature 036 — отдельное управление SSH exact TE20

- Контракт и сценарии: `specs/036-te20-ssh-controls/`; решение: ADR-0039.
- Трёхпозиционный UI и exact single-IP gate: `app.js`, `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `mvp_runtime/server.py`.
- Guarded SSH pre-read/one-write/post-read: `mvp_runtime/adapters/huawei_te40.py`; синтетические тесты в `tests.js` и `python_tests/`. Администратор подтвердил работу на рабочем ПК.

## Feature 035 — отключение автообновления exact TE20

- Спецификация и контракт: `specs/035-te20-disable-auto-update/`.
- UI и план одного IP из SR: `app.js`; action allowlist: `runtime/device-catalog.json`.
- Guarded pre-read, максимум одна запись, post-read: `mvp_runtime/adapters/huawei_te40.py`; проверка плана в `mvp_runtime/polling.py` и `mvp_runtime/server.py`.
- Синтетические проверки: `tests.js`, `python_tests/test_huawei_te40.py`, `python_tests/test_polling.py`, `python_tests/test_server.py`; ADR-0038. Администратор подтвердил работу на рабочем ПК.

## Feature 034 — независимое управление HTTP/Telnet на exact TE20

- Требования, отдельные действия и сценарии: `specs/034-te20-independent-port-controls/`.
- Три варианта на каждый порт, план одного IP из SR и подтверждение: `app.js`.
- Exact catalog, проверка плана и раздельное guarded write/post-read: `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `mvp_runtime/server.py`, `mvp_runtime/adapters/huawei_te40.py`.
- Синтетические проверки: `tests.js`, `python_tests/test_huawei_te40.py`, `python_tests/test_polling.py`, `python_tests/test_server.py`. Решение: ADR-0037.
- Администратор подтвердил открытие сервисов на рабочем ПК; новые действия других моделей не затрагивают.

## Feature 033 — сверка настроек терминалов ВКС (в работе)

- Первый вход в план: `mvp_runtime/admin_access.py`, `/api/admin/*` и gate `/api/polling/*` в `mvp_runtime/server.py`, форма в `app.js`; тесты `python_tests/test_admin_access.py`, `python_tests/test_server.py`, `tests.js`; ADR-0035.
- Требования и матрица доступного чтения: `specs/033-device-settings-audit/`.
- Сеансовый XLSX-список, сопоставление с JSON и локальный отчёт: `app.js`; проверка: `tests.js`.
- Поля JSON и подтверждённые read-only config-запросы: `mvp_runtime/adapters/device_settings.py`, `huawei_te40.py`, `huawei_bar310.py`; непроверенные поля явно отмечаются `protocol_required`.
- Site name exact TE20: `mvp_runtime/adapters/huawei_te40.py` использует mailbox при полном контракте либо подтверждённый read-only `WEB_GetCfgParamAPI` fallback `sitename` после model/identity; синтетические тесты в `python_tests/test_huawei_te40.py`, решение ADR-0030.
- Site name TE30/TE40/TE50/TE60: на подключённом exact TE40 после model/identity подтверждено read-only чтение `WEB_GetCfgParamAPI` только `sitename`. Для TE30/TE50/TE60 тот же fallback включён условно по маркерам и строгой схеме, но остаётся предварительным до пользовательской проверки каждой модели. Тесты: `python_tests/test_huawei_te40.py`; решение ADR-0030.
- Exact TE20 actions установки автоматического и ручного ответа: `mvp_runtime/adapters/huawei_te40.py`, `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `mvp_runtime/server.py`, `app.js`; только один IP из SR и отдельное подтверждение. Контракт: `specs/033-device-settings-audit/contracts/separate-setting-change.md`, решение: `docs/decisions/ADR-0036-te20-auto-answer-action.md`.
- Справка: `product-catalog.js`; решение: `docs/decisions/ADR-0034-device-settings-audit-read-boundary.md`.
- Изменение параметров требует отдельного подтверждения модельных контрактов; первый локальный вход реализован и ожидает эксплуатационной проверки на другом ПК.

## Feature 032 — таблица Site name терминалов ВКС

- Требования и критерии: `specs/032-vcs-site-name-report/spec.md`.
- Фильтруемый selector, переключатель и локальный XLSX: `app.js`; тесты: `tests.js`; оформление: `styles.css`.
- Справочник: `product-catalog.js`; решение: `docs/decisions/ADR-0033-vcs-site-name-report.md`.
- Подтверждённое администратором сопоставление Polycom Group `System Name → Site name`: новый JSON в `mvp_runtime/adapters/polycom_group.py`, исторические файлы в `app.js`; только exact Group 300/310/500/700.

## Feature 031 — Polycom RealPresence Group 300/310/500/700

- Спецификация, evidence review, контракт и проверки: `specs/031-polycom-group-polling/`.
- Общий read-only HTTPS core с четырьмя exact-model wrappers: `mvp_runtime/adapters/polycom_group.py`.
- Маршрутизация: `mvp_runtime/polling.py`, `runtime/device-catalog.json`, `app.js`; Справочник: `product-catalog.js`.
- На этапе feature 031 Group 310/500/700 были подтверждены, а Group 300 оставался предварительным. Позднее администратор подтвердил проверенный Group 300 в feature 055; старое ограничение прошивки 4.1.5 и причина единичного model mismatch Group 500 не исчезли.
- Group 300 с 4.1.5-180072 доступен по HTTP, но HTTPS-опрос остановился до credentials; 5.0+ — только кандидат для испытания, не подтверждённая гарантия. Решение: `docs/decisions/ADR-0032-polycom-group-polling.md`.
- Решение и ограничение pre-auth model check: `docs/decisions/ADR-0032-polycom-group-polling.md`.

## Feature 030 — Huawei CloudLink Bar 300 / Box 300 / Box 600

- Спецификация, доказательства Bar 300 и отдельные Box-gates: `specs/030-huawei-cloudlink-300-polling/`.
- Общий guarded CGI core и точные wrappers: `mvp_runtime/adapters/huawei_300.py`; регистрация: `mvp_runtime/polling.py`, `runtime/device-catalog.json`, `app.js`.
- Bar 300 проверен контролируемым read-only запросом; администратор подтвердил успешные отчёты и Site name на Box 300 и Box 600.
- Решение: `docs/decisions/ADR-0031-huawei-cloudlink-300-polling.md`.

## История требований Huawei CloudLink Bar 300 / Box 300 / Box 600

- Подтверждённый администратором путь к Site name и переход от требования к guarded-контракту: `docs/future-huawei-cloudlink-300-600.md`.
- Актуальная реализация и подтверждённый пользователем статус Box описаны в feature 030 выше.

## Feature 029 — продолжение опроса и Site Name

- Требования и контракты: `specs/029-resumable-polling-site-name/`.
- Отказ записи отдельного JSON, счётчики и ACK timeout: `mvp_runtime/polling_job.py`.
- Выбранная папка, видимый несекретный журнал и кнопка продолжения: `app.js`, `runtime/polling-recovery.js`.
- Опциональный Site Name Huawei: `mvp_runtime/adapters/huawei_site_name.py`, `huawei_te40.py`, `huawei_bar310.py`.
- Решение: `docs/decisions/ADR-0030-resumable-polling-site-name.md`.

## Текущая feature 028 — HTTP-only Huawei 310

- Спецификация, user-confirmed safe value, отдельные Box-контракты и задачи: `specs/028-huawei-310-http-only/`.
- Общий guarded HTTP read/minimal-write/post-read: `mvp_runtime/adapters/huawei_bar310.py`; точные Box wrappers: `mvp_runtime/adapters/huawei_box310.py`, `mvp_runtime/adapters/huawei_box610.py`.
- Opt-in action и UI: `runtime/device-catalog.json`, `app.js`, `product-catalog.js`.
- Архитектурное решение: `docs/decisions/ADR-0029-huawei-310-http-only.md`.
- Для Box 310/610 action provisional до отдельных контролируемых эксплуатационных проверок; `not_exposed` для Telnet означает отсутствие web-управления, не состояние TCP/23.

## Случайный интервал автоматического опроса

- Парные поля диапазона и экспорт плана: `app.js`, `styles.css`.
- Проверка границ и независимый выбор перед следующим устройством: `mvp_runtime/server.py`, `mvp_runtime/polling.py`.
- Решение: `docs/decisions/ADR-0028-random-polling-interval.md`.

## Feature 027 — раскрываемая аналитика

- Правила таблиц перезагрузок, истории версий и ошибок: `specs/027-analytics-drilldowns/`.
- Производные selectors и renderers: `app.js`; названия и Справочник: `product-catalog.js`; оформление: `styles.css`.
- Архитектурное решение: `docs/decisions/ADR-0027-analytics-drilldowns.md`.

## Текущая feature 026

- Спецификация и exact Bar 310 management contract: `specs/026-huawei-bar310-port-closure/`.
- Guarded HTTP read/minimal-write/post-read и безопасный Telnet `not_exposed`: `mvp_runtime/adapters/huawei_bar310.py`.
- Capability routing: `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `app.js`.
- Архитектурное решение: `docs/decisions/ADR-0026-huawei-bar310-port-closure.md`.

## Feature 025

- Спецификация, отдельные подтверждённые контракты Box 310/610 и задачи: `specs/025-huawei-box-polling/`.
- Общий guarded core и подтверждённый Bar 310 contract: `mvp_runtime/adapters/huawei_bar310.py`.
- Отдельные Box wrappers: `mvp_runtime/adapters/huawei_box310.py`, `mvp_runtime/adapters/huawei_box610.py`.
- Catalog/routing: `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `app.js`.
- Архитектурное решение: `docs/decisions/ADR-0025-huawei-box-polling.md`.

## Feature 024

- Спецификация, Bar 310 HTTPS-контракт и задачи: `specs/024-huawei-bar310-polling/`.
- Отдельный read-only adapter: `mvp_runtime/adapters/huawei_bar310.py`.
- Catalog/routing: `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `app.js`.
- Архитектурное решение: `docs/decisions/ADR-0024-huawei-bar310-polling.md`.

## Feature 023

- Спецификация, TE20 write-contract и задачи: `specs/023-huawei-te20-port-closure/`.
- Guarded read/minimal-write/re-read: `mvp_runtime/adapters/huawei_te40.py`.
- Exact action eligibility и per-model transport: `runtime/device-catalog.json`, `mvp_runtime/catalog.py`, `runtime/model-catalog.js`, `app.js`.
- Архитектурное решение: `docs/decisions/ADR-0023-huawei-te20-port-closure.md`.

## Feature 022

- Спецификация, TE20 transport contract и задачи: `specs/022-huawei-te20-polling/`.
- Exact TLS 1.1, legacy pre-auth gate, post-auth model/identity и read-only resources: `mvp_runtime/adapters/huawei_te40.py`.
- Catalog/routing: `runtime/device-catalog.json`, `mvp_runtime/polling.py`, `app.js`.
- Архитектурное решение: `docs/decisions/ADR-0022-huawei-te20-polling.md`.

## Feature 021

- Спецификация, полный 42-колоночный контракт и задачи: `specs/021-sr-export-schema/`.
- Канонические заголовки, совместимые псевдонимы, нормализация и identity: `app.js`.
- Пользовательская терминология и справка: `product-catalog.js`, `README.md`.
- Архитектурное решение: `docs/decisions/ADR-0021-sr-export-schema.md`.

## Feature 020

- Спецификация, общий guarded write-contract и задачи: `specs/020-huawei-te-family-port-closure/`.
- Exact-model capability TE30/TE40/TE50/TE60: `runtime/device-catalog.json`, `runtime/model-catalog.js`, `app.js`.
- Общая read/write/re-read реализация с firmware/schema gates: `mvp_runtime/adapters/huawei_te40.py`, `mvp_runtime/polling.py`.
- Архитектурное решение и provisional live-validation boundary: `docs/decisions/ADR-0020-huawei-te-family-port-closure.md`.

## Feature 019

- Спецификация, plan v3, management-action contract и задачи: `specs/019-close-insecure-ports/`.
- Opt-in checkbox и capability projection: `app.js`, `product-catalog.js`, `runtime/device-catalog.json`.
- Guarded TE40 read/write/re-read verification по значениям меню кодека: `mvp_runtime/adapters/huawei_te40.py`, `mvp_runtime/polling.py`, `mvp_runtime/server.py`.
- Архитектурное решение и критерий успеха по значениям меню кодека: `docs/decisions/ADR-0019-huawei-te40-close-ports.md`.

## Feature 018

- Спецификация, план, общий контракт и задачи: `specs/018-huawei-te-family/`.
- Общий guarded transport Huawei TE30/TE40/TE50/TE60: `mvp_runtime/adapters/huawei_te40.py`, `mvp_runtime/polling.py`.
- Exact-model routing: `runtime/device-catalog.json`, `runtime/model-catalog.js`, `app.js`.
- Архитектурное решение: `docs/decisions/ADR-0018-huawei-te-family.md`.

## Feature 017

- Спецификация, план, контракт и задачи: `specs/017-polling-target-domain/`.
- Exact current-SR IP selector, карточка цели и доменный каскад: `app.js`, `styles.css`.
- Пользовательская справка: `product-catalog.js`.
- Архитектурное решение: `docs/decisions/ADR-0017-polling-target-domain.md`.

## Feature 016

- Спецификация, план, контракт и задачи: `specs/016-huawei-te40-polling/`.
- Подтверждённый адаптер Huawei TE40: `mvp_runtime/adapters/huawei_te40.py`.
- Exact-model-first routing: `mvp_runtime/catalog.py`, `runtime/model-catalog.js`, `runtime/device-catalog.json`.
- Архитектурное решение: `docs/decisions/ADR-0016-huawei-te40-polling.md`.

## Feature 015

- Спецификация, правило, модель, контракт и задачи: `specs/015-reboot-analytics/`.
- Производный индекс, фильтры, KPI и renderer: `app.js`.
- Маршрут и пользовательская справка: `product-catalog.js`.
- Архитектурное решение: `docs/decisions/ADR-0015-reboot-analytics.md`.

## Production runtime feature 014

- Спецификация, план, задачи и контракты: `specs/014-python-runtime-migration/`.
- Пользовательский запуск: `START_MVP_SPHERE_SR.py`, `mvp_runtime/launcher.py`.
- Loopback session и browser API: `mvp_runtime/server.py`.
- Ручной ввод учётных данных, проверка и redaction: `app.js`, `mvp_runtime/server.py`, `mvp_runtime/credentials.py`, `mvp_runtime/redaction.py`; прежний XLSX parser сохранён для совместимости.
- План, exact-IP allowlist, job и ACK: `mvp_runtime/polling.py`, `mvp_runtime/polling_job.py`.
- Подтверждённый Extron adapter: `mvp_runtime/adapters/extron.py`.
- Общий Huawei TE30/TE40/TE50/TE60 adapter: `mvp_runtime/adapters/huawei_te40.py`.
- Общий каталог устройств: `runtime/device-catalog.json`; CommonJS migration/reference loader: `runtime/model-catalog.js`.
- Архитектурное решение runtime: `docs/decisions/ADR-0014-python-runtime-migration.md`.

## Постоянные инструкции

- `AGENTS.md`
- `.specify/memory/constitution.md`
- `docs/development-workflow.md`

## Интерфейс и продукт

- UI/state/analytics/Dashboard, direct-file manual mode и Python automatic mode: `index.html`, `runtime-config.js`, `styles.css`, `app.js`.
- Product catalog/reference: `product-catalog.js`, `scripts/validate-reference.js`.
- XLSX browser runtime: `vendor/xlsx.full.min.js`, `vendor/LICENSE.sheetjs.txt`.
- Frontend regression/performance: `tests.js`, `tests.html`, `tests/fixtures/`, `benchmarks/import-performance.js`.
- Python contract/security/integration: `python_tests/`.
- Видение и архитектура: `docs/project-vision.md`, `docs/architecture.md`.

## Актуальные правила

- Production automatic runtime — Python 3.11+ standard library; Node.js только development/CI.
- `START_MVP_SPHERE_SR.py` — полный режим; прямой `index.html` — ручной режим.
- State, secrets, sessions и jobs — только память. Готовые JSON — только выбранная папка.
- Внешних API, package manager, CDN и telemetry нет.
- Подтверждены локальный динамический HTTPS web contract Extron controller/panel, отдельный exact TLS 1.1 web-CGI contract Huawei TE20, общий guarded HTTPS web-CGI contract Huawei TE30/40/50/60, три отдельных HTTPS contract Huawei Bar 310/Box 310/Box 610 и read-only HTTPS web contract Polycom RealPresence Group 300/310/500/700 на проверенных устройствах. Обычный `/v1`-опрос Huawei 310 подтверждён эксплуатацией; отдельная opt-in HTTP-only задача Huawei Box 310/610 пока provisional. У Group 300 старая HTTP-only прошивка остаётся несовместимой с защищённым опросом; HDX и остальные неподтверждённые модели остаются `protocol_required`.
- Прежняя opt-in задача disable_insecure_management_services retired по feature 066 / ADR-0070. Её исторические контракты/JSON читаются, новые launch/probe/resume запрещены. Только отдельные explicit TE20 port controls сохраняют свои прежние ограничения; другие vendor port writes не добавлены.
- Модули/Справочник меняются через `product-catalog.js`; device manifests — через `runtime/device-catalog.json`.

## История

- Feature 013 и ADR-0013 документируют заменённый Node/PowerShell loopback runtime.
- Feature 011–012 документируют происхождение Extron contract и plan v2.
- Feature 008–010 описывают ручную общую папку, производительность импорта и единое оборудование.
- Исторические runtime-файлы Node/PowerShell удалены после Python parity; ссылки на них в старых ADR/specs являются историческими, не рабочими инструкциями.
