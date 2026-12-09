# AGENTS.md

## Статус проекта

Проект подготовлен к дальнейшему редактированию через ИИ-агента и GitHub SpecKit.

- Видение: `docs/project-vision.md`. Текущая feature: `specs/073-connection-error-analytics/`; DB-first архитектура feature 061 сохраняется.
- Интерфейс: Windows, HTML5, CSS3, Vanilla JavaScript, browser File/System Access API, vendored SheetJS CE 0.20.3.
- Production runtime автоматического опроса: установленный Python 3.11+ и только стандартная библиотека; `START_MVP_SPHERE_SR.py` открывает авторизованную loopback-сессию.
- Node.js используется только при разработке для JavaScript regression/reference checks и не требуется пользователю.
- Прямой `file://index.html` — ручной импорт и аналитика без сетевого опроса.
- Хранение: после явного выбора рабочей папки безопасная проекция SR/JSON и индексы логов пишутся в локальную SQLite-базу для восстановления; полный сырой текст, логи и пароли в неё не копируются. Прямой `file://` остаётся сеансовым; `localStorage`/`IndexedDB` не используются.
- Роль: только «Администратор МЦТП».
- Constitution: версия 5.0.0 в `.specify/memory/constitution.md`.
- Аналитика feature 059 / ADR-0062 использует только категорию ВКС и статус оборудования «Учёт» в актуальной SR. Подтверждённые перезагрузки, штатные выключения и предполагаемые паузы без логов считать раздельно; предположение не доказывает аварийного отключения или текущего состояния устройства. Кольца, отдельные TOP-5, карта 7×24 и два локальных XLSX работают по общим фильтрам и уже проверенным Huawei TE/310/300 индексам. Polycom TGZ остаётся метаданными, без событийного вывода; серый сектор не означает исправность. Текст XLSX — буквальные строки без формул, исходные логи/JSON не переписывать.
- Feature 061: миллион событий — контрольный масштаб, не лимит.

## Правила работы агента

- Feature 073 / ADR-0078: connection-errors uses its own readonly connection-*
  engine/view, not version-pair semantics. Only stored authorization_error and
  network_unreachable for accepted bindings/current SR; device+status rows/count(*)
  retained by explicit administrator confirmation. Cases/row groups/unique devices
  are separate. Period before grouping, trusted observation else limited file time;
  undated included only all-period, never importedAt. Cohorts auth_only/network_only/
  both refer to selected area and are mutually exclusive. No current-health claim.
  Nine bounded header filters, literal search/pages<=100, count exact/range,
  same table/rings/full literal XLSX selection; hidden loc/address/MAC default off,
  wrench before title, local DOM-only visibility. Own lifecycle/cache/abort/stale
  guards native and file://; pending disabled selects retain chosen draft.
  Shared current-SR metadata helper and pure version ring/wrench/XLSX widgets only;
  project/firmware semantics unchanged. Error-only partial index is derived,
  no source/record/checksum/rebinding/import/vendor request changes. Prepared export
  trusted connection namespace retains owning-thread/revision/final verify/admin/
  Origin/CSRF/cancel/idle guards. Legacy generic route/helpers remain compatible.

- Feature 072 / ADR-0077: firmware-versions screen uses shared mode-aware readonly
  Hotfix: _compact_sql must pass only an object normalizedData document to
  json_each; legacy text/empty/scalar projections are unavailable, not a fatal
  scope error. Original payload/checksum remains; latest error visible, prior
  known retained and comparison unknown. Never mask corrupt DB JSON/SQL failures.
  Compatibility follow-up: never reintroduce deeply nested correlated JSON
  subqueries. SQLite3.40 parser stack overflow was reproduced on a synthetic
  record. Approved paths now use finite-state shallow recursive CTE nodes; only
  narrow typed leaves/envelope shape leave SQLite, no whole safe-payload restore.
  Rebuild assessment nodes in two passes; large uncached evidence uses the same
  decoder. Preserve source casing/conflicts, policy and comparison semantics.
  Regression must include real old SQLite (explicit dev-only library, never
  shipped/installed into runtime), conservative expression depth and source parity.
  Query UI displays only allowlisted safe code/HTTP, never raw exception text.
  version engine with independent firmware/project controller instances. Firmware
  includes ALL current SR device types (including other), one row/device; only
  Firmware.Version is assessed, no Project Info/controllerConfig dependency.
  currentVersion/latestVersion generic; projectVersion/latestProjectVersion remain
  project-only compatibility aliases, never filled with firmware values. Firmware
  uses firmware_name, not project trailing .0 normalization: 1.2.3.0 remains intact.
  Parenthetical build details and associated * marker do not create false changes.
  Latest failed/no value retains known value/date but comparison unknown; latest
  failed/value-present compares to preceding complete read with visible failure.
  Firmware signature ignores unrelated project values. All unknowns stay explicit.
  Four header filters change/currentVersion/previousVersion/ip are bounded and
  right-aligned; wrench left of exact table title toggles loc/address/MAC default
  hidden. Visibility is local session-only, no queries/storage and full XLSX always.
  Rings/table/all-row XLSX share filters; metadata manufacturer keys use normalized
  SR maker with raw label. No event scans/source rewrite/vendor calls/new adapters.
  Server binds kind from query names; export key/signature includes kind, same ID
  across modules cannot close/reuse the other scope. Existing revision/source/
  own-thread prepared export/literal Worker/cancel/admin/CSRF gates unchanged.
  Legacy generic version APIs remain for compatibility, not the new screen. file://
  uses same bounded shared UI/reference by current session. No new static assets.

- Feature 071 / ADR-0075 по уточнению администратора заменяет semantics070:
  Follow-up 2026-12-09 / ADR-0076 уточняет: Project Info.Version primary, при
  отсутствии usable значения — own controllerConfig.projfilevers по фиксированным
  approved paths (включая result containers/TLP Project), без поиска в connected
  devices. Reader JS/SQL + новая safe projection root leaf; source payload не менять.
  В таблице и XLSX обязательно latest poll time/status/file/version независимо от
  общего исхода. Сравнение — latest readable value против предшествующего complete
  JSON; failed value-present явно partial, не success. Если свежей версии нет,
  retain last-known с реальной датой, comparison unknown, ошибку не скрывать.
  Producer восстанавливает дублирование из existing config/TLP reads, без новой
  сети; meta.uri только exact выбранный resource URI, не новый request target.
  Ниже прежнее описание двух known уточнено этими правилами. Отдельный fix
  Version/version-conflict администратор отклонил, не включать в эту доработку.
  project-analytics показывает одну пару двух последних пригодных полных JSON с
  прочитанной версией одного устройства, НЕ требует того же имени проекта.
  Новые ошибки/пустые/конфликтные группы не стирают last-known. Дата реальная;
  верхняя граница периода ограничивает поиск, нижняя не удаляет known. Старое
  наблюдение не доказывает changed/unchanged в периоде. Один full read даёт known
  current, но unknown comparison; серый сектор версий только для unknown readState.
  Нет эталона, latest/history разделения или First sector. Самостоятельный exact
  projectVersion; firmware display без сбалансированных скобок, source не менять.
  Header popovers change/current/previous/location/IP/MAC — whitelist/search/
  страницы<=100, общие table/rings/XLSX filters, Escape/focus/abort/stale guards.
  Project table display: wrench before table title toggles only location/address/
  MAC; all three default hidden, per-controller session state separate from filters.
  Visibility updates local DOM only, never queries/changes data or XLSX headers;
  XLSX always includes all three. No localStorage/IndexedDB or settings DB write.
  Главный controller сохраняет код/ID; новый child_controller — Класс оборудования
  Дочернее устройство + Тип/Тим Контроллер; главный — Класс Контроллер. Technical
  controller/device совместимые aliases в shared policy. Каждый SR device только
  в одной группе, без копий/дублей. Legacy fallback component сохраняется для
  child и localized main. Atomic versioned migration только rm_records.category,
  response-only capability/category, source payload/checksum/key не менять.
  Новый child Extron JSON использует прежний dynamic HTTPS read-only transport;
  не новые API/writes. Primary Controller JSON совместим с explicit child SR после
  прежних IP/model gates. Rejected старые bindings не чинить по IP. Host Name child
  VAC-, old accepted controller/extron key совместим только с child Extron transport.
  Prepared export/revision/admin/TLS/source/action guards070 и других features прежние.

- Feature 070 / ADR-0074: project-versions renderer использует отдельный readonly
  project-analytics/project-facets контур, не generic event/inventory фильтры/export.
  Только текущая SR: main=equipmentType controller, child=device + modelType
  Контроллер; rawRow aliases включая Тип/Тим в shared project-version-policy.js.
  Глобальную category (у child она может быть other), polling и writes не менять.
  Rejected category_conflict/candidateIds/IP не дают принятой привязки: no_data,
  без переассоциации старых JSON. Уже bound child анализируется нормально.
  Project/Firmware Version scalar или one-level meta/result читаются из safe payload;
  old empty r.project/r.fw не доказательство отсутствия. Latest выбирается до успеха/
  firmware, previous known до row filters и может предшествовать периоду. Payload
  observation UTC, иначе limited file time; equal-time conflict unknown, duplicates
  collapse. Failed read не заменяется старым успехом; first/unknown != unchanged.
  Эталон — проект одной модели, фильтр прошивки отдельно; model reset снимает эталон.
  Rings считают latest devices до drilldown, история — наблюдения, области подписаны.
  SQL TEMP scopes/partial time index/pages<=100, никакого full restore/event scan.
  XLSX: all rows + summary/conditions/provenance, fixed workspace/revision/asOf,
  incremental sheets/literal strings, Worker compression/cancel/progress. Prepared
  export uses own-thread SQLite TEMP scalar cache, releases main read transaction;
  pages and final verify check current revision, close survives stale revision but
  keeps workspace/admin/Origin/CSRF gates. Two concurrent cached exports is a
  resource guard, not a row/database limit; idle120s/source switch/server close
  removes them. Excel row capacity splits sheets, not data. No source/record writes.

- Feature 069 / ADR-0073: контроль только сетевого Host Name по последнему JSON
  текущего SR-устройства, не Site Name/System Name/имени SR. Для ВКС строго VKS-,
  для остальных шести категорий VAC- (ASCII-дефис, case-sensitive, outer trim).
  Нецелевой = непустое имя без префикса + явно прочитанная пустая строка; нет поля,
  JSON/чтения/контракта, null/конфликт/ошибка — отдельные серые группы, не empty.
  Shared policy runtime/hostname-policy.js задаёт версию/префиксы/источники по
  transport, eligibility берётся из общего каталога; UI не дублирует model lists.
  Extron сохраняет direct empty и optional safe hostName observation из тех же
  существующих reads. У ВКС сетевой источник пока не подтверждён: показывать
  unconfirmed, не подменять site/system name. Для каждого кандидата используется
  payload observation time либо явно ограниченный file-mtime fallback; сначала
  последнее effective time, затем успех. Новая ошибка не прячется за старым успехом.
  Equal-time конфликт неизвестен, дубли не умножают SR. SQL partial latest index,
  compact TEMP scope и <=100 строк; без чтения event history/оригиналов/новой сети.
  Семь независимых Host Name routes не входят в Equipment inventory route map;
  filters/rings/table имеют общий denominator до status drilldown. file:// — только
  сеансовый reference fallback. Никаких rename/DNS/vendor/write-команд.
  Уточнение 2026-12-02: пользователь подтвердил Extron Host Name в meta/result
  envelope в обоих approved paths. allowResultEnvelope разрешён только источнику
  Extron, result должен быть строкой, optional meta — объектом; URI не значение.
  Та же оболочка Model распаковывается перед прежней модельной сверкой. Явный
  failed typed read не обходится, ошибки/null/конфликты остаются неизвестными.
  Producer распаковывает exact meta/result только при meta.uri == уже выбранному
  resource URI текущего bundle; не следовать URI из метаданных. Старые records
  переоцениваются readonly без переписывания JSON/БД и без повторного опроса.

- Feature 068 / ADR-0072: offhours показывает applied source/cohort/calendar/period/
  domain и дополнительные metadata filters. Заголовок — количество текущей выборки,
  denominator колец после domain/прочих фильтров. Additive domainSummary — общий SR
  current/vcs/Учёт и breakdown по normalized domain ДО остальных ограничений;
  администратор подтвердил оба домена в одной актуальной SR. Не смешивать прежние SR.
  Карточки доменов меняют domain и снимают event drilldown; допустимые прочие
  условия сохраняются, недоступные нормализуются metadata cascade ДО event query;
  stale/cancelled intent не перезаписывает навигацию/новые filters. Обычный select
  тоже работает. Unknown переименован в «Терминалы ВКС в статусе «Учёт», не отвечающие
  условиям фильтров», но cohort/rules неизменны: это не внешне исключённые устройства.
  Rings/map/TOP/table/XLSX сохраняют единые filters, XLSX фиксирует обе области итогов.
  Без нового backend summary текущий denominator не выдавать за общий SR.
  Только SQL aggregates, без новых записей/переимпорта/XML/vendor requests.

- Feature 067 / ADR-0071: отчёт выбранных действий охватывает JSON/logs/management
  при любом источнике целей, а также сохранение/прерывание/no-change. Только safe
  diagnostic enum/codes, без raw errors/credentials; первичная причина отказа не
  заменяется общим strict-actions сообщением. jsonCollection — метаданные уже
  выполненного JSON-чтения, не новый vendor request. Recovery outcomes всех режимов
  имеют optional diagnostics; old journals читаются, отсутствующие сведения unknown.
  Полностью успешные JSON/read-only результаты хранят компактный successfulReadIndices
  proof, не дублируют diagnostics на десятки тысяч строк; proof не разрешён в write
  планах и не пересекается с error outcomes. Это не вывод успеха из savedIndices.
  Журналы метаданных не отбрасываются скрытыми byte ceilings 16/32 MiB; лимиты
  отдельных файлов JSON-результатов и HTTP-порций не менялись, общего лимита БД нет.
  Журнал можно открыть только для отчёта, без выбора resume/нового job. Row scope
  diagnostics обязан совпадать с device binding. Портовые guards 066 не ослаблены;
  retired ID допустим только как историческая подпись в отчёте, не для исполнения.
  Native mode polling пишет только typed pollingReports атомарным upsert run/index;
  архив/импортированные JSON читаются SQL-страницами <=100, не полным restore.
  Существующие подтверждённые реквизиты источника не стираются пустым context при
  повторном открытии того же journal. report-discard удаляет только неопубликованный
  reporting token, не SR/JSON/log staging и не опубликованные доказательства.
  Неясная DB write остаётся блокером; ошибка отчёта не повторяет vendor write.
  XLSX — все строки фильтров, literal text, progress/cancel, fixed revision/source.
  Ошибки файла JSON и служебного журнала различаются; ошибка сохранения не доказывает
  неуспех изменения параметра. Последний operational job не заменяет историческую БД.

- Feature 066 / ADR-0070 по явному требованию администратора отменяет общую
  disable_insecure_management_services: нет checkbox/port counters, launch/probe/
  resume любого schema с этим ID запрещены до сети. Старые отчёты читаются, не
  переписываются; старый bulk job не переигрывать. Только существующие отдельные
  explicit port controls/IDs (подтверждённые TE20 open/closed/Не менять), без
  расширения контрактов остальных моделей. Загрузка любой таблицы сбрасывает
  действия/сборы, не меняет порты. Автоматический rollback/open запрещён.
  Для известных Huawei LogModule полный успешный byte-read может дать
  sourceCompleteness=fragment без штатного XML EOF: прежние строгие записи
  анализируются, sourceFragment хранится с событиями, warning не блокирует
  публикацию. Это не полный XML/журнал и не основание отрицательного вывода:
  only-fragment observed coverage не даёт offhours none. Полный дубликат источника
  сильнее fragment quality. Ошибка/короткое чтение и неизвестный формат НЕ
  превращаются во фрагмент и сохраняют прежние safety guards. Исходники не
  чинить/не дописывать; current complete checkpoints совместимы и переиспользуются.
  Это уточняет прежний XML EOF запрет feature 064 только для полностью прочитанного
  известного формата; event grammar, SRC/IP/model gates и vendor API не меняются.

- Feature 065 / ADR-0069 по явному одобрению администратора разрешает смешанные
  Answer mode планы v5 (managementRouting=per_device_answer): root содержит до
  одного направления каждой из пяти существующих групп, каждый device — явный
  managementTasks=[] либо [один ID его exact контракта]. Runtime сверяет binding
  с root/catalog/source до сети; неизвестные модели/подмена/другие write-задачи
  запрещены. Это заменяет global one-action запрет ниже только для v5 Answer mode;
  v3/v4 и другие writes сохраняют прежние ограничения. «Не менять» не создаёт write,
  а без глобально выбранных JSON/logs не вызывает ping/login/паузы. notRequested
  учитывается отдельно от успешных изменений. Preview/общее согласие показывают
  группы, значения и число устройств. Job/recovery фиксируют bindings; outcomes
  принимают только action данного устройства, не любой root ID. Неясный write
  не повторяется автоматически, но No-change строки не требуют write-review.
  Vendor API/TLS/model/identity/bundle/pre-read/one-write/post-read не расширялись;
  новые права на реальные live-записи в ходе разработки не подразумеваются.

- Feature 064 / ADR-0068: полная перепроверка логов не останавливает остальные
  файлы на первой файловой ошибке. Готовые scans сохраняются checkpoints; ошибки
  — bounded path/reason metadata (<=100 в UI, блокирующие первыми), без raw строк.
  Старые metadata/явно не разобранные файлы не блокируют замену отсутствующих
  событий и не создают бесконечный rules-upgrade. Неизвестный legacy registry
  трактуется консервативно. При ошибке файла с прежней аналитикой публикация
  по-прежнему запрещена: после обхода всей папки остаётся прежняя ревизия,
  показываются причины и готовые checkpoints. Повреждённый файл не считается
  успешно прочитанным. Worker после аварии заменяется для следующего файла;
  DB/checkpoint failure и cancel — глобальные stops. analysisComplete=false
  исключает ложный upgrade banner, не фальсифицирует событийную версию. XML tail
  допускает длинный пробельный хвост, сохраняет разделитель между chunks и не
  принимает незавершённый/посторонний хвост. Event rules/версии не менялись.
  Завершённая файловая проверка/отмена до finish снимает только UI lock от
  неопубликованного log staging; неполная SR/неясная DB write остаются блокерами.

- Feature 063 / ADR-0067: раздел 4 явно выбирает источник `sr` или отдельный
  `device_list` существующей XLSX/SR-структуры для любых уже разрешённых действий.
  Несколько листов требуют явного выбора, дубли IP/неверные выбранные листы
  блокируют весь список; источник не заменяет SR/аналитику и не имеет fallback.
  Новая форма начинает без действий; смена файла/источника сбрасывает выбор.
  Plan v4 фиксирует sheets/digest/sourceTargetIps, boolean JSON/logs, exact
  selectedActions и snapshot целей. Runtime проверяет согласованность, membership
  и совместимость до сети; значения колонок XLSX никогда не становятся командами.
  При JSON=false разрешены только прежние auth/model/identity/bundle gates и
  выбранные logs/write pre-read/one-write/post-read, не полный опрос/Site name.
  Write-only сохраняет явно выбранный служебный polling-recovery.json, без файлов
  JSON-опросов/логов. Resume сохраняет исходные действия/листы и не повторяет
  неясный write. Legacy v3 совместим, новый источник требует v4 либо v5. Это расширяет
  только способ выбора целей: одноточечные и групповые ограничения write,
  TLS/admin/Origin/CSRF/allowlist и vendor-контракты не ослабляются.

- Feature 062 / ADR-0066: по явному одобрению администратора 2026-11-24 команды
  Shut down всего терминала учитываются независимо от инициатора во всех известных
  Huawei TE/310/300 форматах. Это заменяет прежнее требование только Web/пульта
  для выключений, но не расширяет vendor API, модельные/IP/SR gates или правила
  подтверждённого reboot. Общий `runtime/vcs-shutdown.js` исключает явные ошибки,
  отмену, настройки/меню и выключение компонентов; произвольное упоминание слов
  не является событием. Канал не равен инициатору, неизвестный инициатор не
  угадывается. registered_terminal_shutdown — учтённая команда, не доказательство
  аварийного снятия напряжения. Новые версии parser/registry/checkpoints требуют
  полной перепроверки оригинальных логов со staging/atomic finish; уже готовые
  scans текущей версии восстанавливаются после сбоя без повторного чтения тела.
  Межфайловая связь неизвестного запуска с командой обратима при поздних данных.
  Администратор отдельно отложил Polycom RPG до будущего подключения: TGZ пока
  остаётся metadata-only, неизвестные форматы не получают выдуманный парсер.

- Feature 061 / ADR-0064: локальные рабочие экраны используют `mvp_runtime/read_model.py` и защищённый `/api/workspace/db`. Не восстанавливать всю историю SR/JSON/событий в браузер. Миграция прежних порций возобновляется по next_part и не читает оригиналы. Источник текущих данных — нормализованные SQLite записи; UI получает SQL-агрегаты и страницы <=100. Для плана/импорта допускается временный operational context инвентаря/SR/метаданных запусков, но не полной истории JSON/логов. Native импорты — staging + atomic finish, старый replacement-save после native записи запрещён. JSON сравнения получают только предшественника/преемника и pair-tombstones; сохранённые пары нельзя терять на границе партий. Параметры/transport/подтверждения опросов и writes не ослабляются; запуск и продолжение блокируются при неполном operational context или непубликованной SR. Никаких фоновых сетевых опросов из аналитики. Прямой file:// сохраняет сеансовый fallback.

- Feature 060 / ADR-0063 заменяет общий потолок снапшота feature 058: текущий клиент отправляет и восстанавливает безопасную историю порциями, неизменные порции переиспользуются по SHA-256, новая ревизия публикуется атомарно. Ограничение HTTP относится только к одной порции, не к суммарной БД. Legacy-маршрут оставлен для совместимости старых клиентов; клиент новой версии его для сохранения не использует. В выбранной БД отдельно хранятся контрольные точки успешно разобранных файлов: область SR+версия/режим, ключ путь/size/mtime/prefix SHA-256/format/device/model. После сбоя администратор выбирает папку заново; тело неизменённого готового файла не читается, сохраняются исходные event rules. Полный незавершённый импорт не заменяет опубликованную аналитику. До двух Worker, 1 МиБ чтение, скорость только по фактическим байтам. В `file://` нет постоянного восстановления.

- Правило v3/v4 feature 047 / ADR-0049 заменяет прежний предел «один IP» только для Answer mode exact TE20, TE30/40/50/60 и Bar 310/Box 310/Box 610: допустим один IP либо фильтры актуальной SR. Один план содержит один action ID, все выбранные устройства обязаны его поддерживать; смешанная группа блокируется до сети. UI показывает число целей и требует отдельное согласие. Runtime повторно проверяет SR digest, уникальность IP и модели; каждый write остаётся per-device pre-read/максимум one-write/post-read без автоматического повтора неясного исхода. Остальные write-задачи сохраняют single-IP/модельные ограничения. Администратор подтвердил оба направления в одиночном и массовом режимах на всех восьми моделях.

- Сначала прочитать этот файл и использовать `docs/context-map.md`.
- Feature 058 / ADR-0061: при локальном запуске рабочая база выбирается администратором явно и хранится только в этой папке; Python runtime запоминает вне Git лишь путь. Доступ к `/api/workspace/*` требует session/admin gate, Origin/CSRF для записи. База содержит только валидированную безопасную проекцию без `rawText`, паролей, токенов и копий полных логов; завершённая ревизия заменяется атомарно, конфликт двух вкладок и повреждение блокируют запись. Huawei XML разбирается порционно в Worker, `file://` использует безопасный fallback; Polycom TGZ и неизвестные модели входят в registry только как метаданные до отдельного подтверждения событийного парсера. Инкрементальный пропуск прежнего файла опирается на путь/размер/mtime/хэш префикса как cache-оптимизацию; содержательные события дедуплицируются по существующим правилам. Полная перепроверка доступна явно. Никаких скрытых копий источников или внешней передачи.
- Не загружать весь репозиторий без необходимости и не менять несвязанные файлы.
- Не выдумывать vendor API, команды, transport или схемы ответов; неизвестное отмечать `TBD`/`protocol_required`.
- Для Extron controller/panel разрешён только подтверждённый контракт `mvp_runtime/adapters/extron.py`: HTTPS/443, dynamic URI из текущего bundle и exact resource URL.
- Для exact Huawei TE20 разрешён отдельный transport `huawei_te20_web_cgi_v1` в `mvp_runtime/adapters/huawei_te40.py`: HTTPS/443, точный TLS 1.1 только для этой модели, подтверждённая legacy pre-auth схема, проверка exact TE20 сразу после входа и фиксированный action allowlist. Для точных Huawei TE30/TE40/TE50/TE60 разрешён общий guarded transport `huawei_te_web_cgi_v1` с проверкой модели до credentials и после входа. Все пять моделей подтверждены контролируемыми опросами реальных устройств. Дополнительное read-only чтение Site Name выполняется только после post-auth проверки модели/идентичности: при двух mailbox action-маркерах принимается только `state.sitename`; для exact TE20 и exact TE40, когда mailbox-подписка отсутствует, контролируемым опросом каждой модели подтверждён fallback `WEB_GetCfgParamAPI` с единственным `CfgIDString=["sitename"]` и строгой строковой схемой. Отсутствие подтверждённого метода или ответа сохраняет `protocol_required`/`unavailable`. Для exact TE30/TE50/TE60 после отдельного evidence review общего read-only контракта этот же fallback включён условно по маркерам текущего bundle и строгой строковой схеме; его эксплуатационный статус предварительный до проверки администратором на каждой модели.
- Exact Huawei Bar 310, Box 310 и Box 610 используют один transport `huawei_310_rest_v1` и contract ID `huawei-310-rest-v1` на базе проверенного Bar 310; три model-key в SR/JSON остаются отдельными для истории. Общий dispatcher до сети выбирает только exact модель, guarded core `mvp_runtime/adapters/huawei_bar310.py` выполняет HTTPS/443, pre-auth model/bundle gates до credentials, session/account с `X-Access-Token`, bounded ресурсы и post-auth модель плюс SN/ESN либо MAC. Обычный опрос трёх моделей подтверждён эксплуатацией и остаётся read-only. Администратор отдельно подтвердил названия и значения настроек и Site name на обеих Box; новые read-only результаты имеют `confirmed_user_validation`, исторические предварительные JSON не переписывать. Отдельные write-задачи: HTTP `enable_http=0` с post-read и Answer mode `autoreply=1|0`; HTTP write Box ещё ожидает проверки, а оба направления Answer mode в одиночном и массовом режимах подтверждены администратором на всех трёх моделях. Telnet не читается/не пишется; `not_exposed` не доказывает закрытый TCP/23. Суффиксные и иные варианты остаются `protocol_required`. Решения ADR-0046/0047/0048/0049.
- Для exact Huawei 310 после model/identity gates разрешены узкие `POST /v1/om/config` + `CfgIDString` для `sitename`, `autoreply`, `synSerTime/ntpGetMode/ntpServerAddr`, `enableWifi/apEnable/isWifiPriority`, `enable_ssh`, `suppotReboot/sleepTime/autoReboot/sleepCloseAPP/autoRebootVal/savePowerMode`. Текущий bundle и строгая схема обязательны, читать только эти ID, не запрашивать Wi‑Fi пароль/SSID. SSH кодирует `1=включён`, `2=выключен`; автоответ после контролируемого цикла Bar «Авто → Вручную → Авто» кодирует `1=автоматический`, `0=ручной`, вопреки статической подписи в части bundle. Неизвестные расписания питания и очистку после перезагрузки не подменять `autoReboot`. Администратор отдельно подтвердил названия и значения новых read-only полей Box 310/610; новые результаты имеют `confirmed_user_validation`, исторические provisional JSON не переписывать. Решения ADR-0045/0046.
- Для exact Huawei 310 `autoUpdate` отражает подтверждённую администратором возможность обновления прошивки по «Сервер → Основные службы → Тип сервера»: «Вручную» = `disabled`, другой доступный в текущем меню сервер = `enabled`. Это доказательство возможности обновления, но не факт уже выполненного обновления. Read-only `GET /v1/om/config/service` и при `serverType=-1` `GET /v1/om/config/auto-config` выполняются только после model/identity/bundle gates; UI fallback `-1 → Вручную` подтверждён на Bar, Box 310/610 администратор проверил отдельно. Не использовать `cloudType` или `autoUpgFlag`, не декодировать неизвестные/невидимые коды. В JSON обязательны `basis=server_type_audit_rule`, `ruleVersion=bar310-server-type-audit-v1`, `meaning=firmware_update_capability`.
- Для exact Bar 310/Box 310/Box 610 отдельные `set_huawei_310_auto_answer_automatic/manual` доступны одному IP либо совместимому набору по фильтрам SR и не сочетаются с HTTP или другими write-задачами. «Не менять» не создаёт action. После model/identity и текущих read/save bundle markers читается только `autoreply` в `{0,1}` (`1=automatic`, `0=manual`), при необходимости отправляется максимум один PUT с одним `CfgItemInt` на устройство, затем точный post-read; неясный write не повторять автоматически. На Bar 310 оба направления подтверждены контролируемо; администратор отдельно подтвердил оба направления и оба способа выбора на Box 310/610, их Answer mode write теперь `confirmed_user_validation`. Обычный опрос остаётся read-only, статус HTTP write не меняется. Решения ADR-0048/0049.
- Для exact Huawei CloudLink Bar 300, Box 300 и Box 600 остаются три отдельных read-only transport через `mvp_runtime/adapters/huawei_300.py`: HTTPS/443, текущий legacy CGI bundle, собственный numeric pre-auth model до credentials, post-auth exact модель плюс serial/MAC, шесть фиксированных ресурсов и точное чтение `sitename`. Общий узкий reader новых настроек после тех же модельных gates подтверждён администратором по значениям обеих Box; новые `deviceSettings` и их прочитанные поля имеют `confirmed_user_validation`, исторические provisional JSON не переписывать. Никакой management write, HTTP fallback или перенос REST-контракта 310 не разрешены; суффиксные варианты остаются `protocol_required`. ADR-0054.
- Узкое исключение ADR-0056 заменяет прежний запрет management write серии 300 только для отдельных `set_huawei_300_auto_answer_automatic/manual`. Exact Bar 300/Box 300/Box 600 допускают один IP или совместимую группу текущей SR с одним action ID и отдельным подтверждением; смешанная группа/другие write-задачи блокируются до записи. После собственных pre/post-auth model/identity и текущих read/save bundle-маркеров читается только `autoreply` `{0,1}` (`0=automatic`, `1=manual`), при необходимости отправляется максимум один `WEB_SaveCfgParamAPI` с единственным `CfgItemInt` и пустым `CfgItemString`, затем точный post-read. Неясный write не повторять. Bar 300 ранее проверен контролируемым циклом `0→1→0` с подтверждением web-меню и восстановлением «Авто». 2026-11-24 администратор отдельно подтвердил Answer mode Bar 300/Box 300/Box 600 в обоих направлениях, по одному IP и массово; новые write-результаты всех трёх моделей имеют `confirmed_user_validation`, исторические JSON не переписывать. Обычный опрос остаётся read-only, HTTP/Telnet/SSH/NTP и другие write-контракты не расширяются.
- Актуальная эксплуатационная проверка 2026-11-13: администратор подтвердил успешное формирование опросов и логов exact Bar 300, Box 300, Box 600 и совпадение значений новых настроек Box 300/600 с меню. Новые `deviceSettings` Box и `logCollection` всех трёх моделей получают `confirmed_user_validation`; исторические provisional JSON не переписывать. Эта проверка заменяет предварительный статус в более ранних пунктах ADR-0054/0055, но не ослабляет exact model/identity/bundle gates и не разрешает команды записи или событийную аналитику логов.
- Для Bar 300 подтверждены узкие read-only `WEB_GetCfgParamAPI`: отдельно `enable_http`, `enabletelnet`, `enable_ssh`, `autoreply` и тройка `synSerTime,ntpGetMode,timeServer`, только при маркерах текущих web-форм. HTTP/Telnet проверены циклами `0→1→0`, SSH — `1→0→1`, автоответ — `0=Авто→1=Вручную→0=Авто`, NTP — двумя циклами `1→0→1`. Wi‑Fi читается через `WEB_GetWifiStatModeAPI` с CSRF; циклы клиента `0→2→0` и точки доступа `0→1→0` подтверждены, код 3 пока лишь по bundle. Широкий `WEB_GetWifiCfgAPI` и соседние поля паролей/email не запрашивать. Для Box 300/600 тот же reader действует только после их точных model/identity gates и текущих маркеров; администратор подтвердил совпадение новых значений с меню, но циклы Bar на них не переносить. Обычный опрос не отправляет команд записи; отдельный opt-in Answer mode регулируется ADR-0056. Feature 051, ADR-0053/0054.
- Администратор подтвердил отсутствие SNMP v2 в меню Bar 300, Box 300 и Box 600 и SNMP v3 по умолчанию. Для этих трёх exact моделей `snmpV2` получает `not_exposed/version_not_supported`; не выводить из этого состояние SNMP v3, службы или сетевого порта. Feature 051, ADR-0053/0054.
- Для exact серии 300 `autoUpdate` означает возможность обновления прошивки по подтверждённому пункту «Сервер → Основные службы → Тип сервера»: локализованное «Руководство» = «Вручную» = выключено, другой вариант текущего списка = включено. Bundle связывает пункт с `cloudType`, код ручного режима 7 подтверждён узким read-only `WEB_GetCfgParamAPI` на Bar 300; другие допустимые коды только `{2,5,6,8,10,11}`. Не запрашивать соседние `cloudCfgType`, `HwCloudName`, регистрационные логины/пароли. В JSON обязательны `basis=server_type_audit_rule`, `ruleVersion=bar300-cloud-type-audit-v1`, `meaning=firmware_update_capability` и код. Администратор сверил фактические значения Box 300/600 с меню; агент не переносит на них свои Bar-циклы. REST-контракт серии 310 не переносить. ADR-0053/0054.
- Для exact Bar 300 первым в питании прочитан `sleepTime` после model/identity и маркеров текущего bundle, узким `WEB_GetCfgParamAPI` с единственным ID. Код 10 подтвердили живой обычный опрос и администратор как 10 минут; `{0,1,5,10,15,30,60}` следует web-форме, другие коды неизвестны. Не запрашивать широкую базовую группу с пользователями/email. Box 300/600 используют тот же reader только после собственных gates и bundle; администратор сверил их текущие значения с меню, но Bar-кодовые циклы на них не переносить. Feature 051, ADR-0053/0054.
- Для exact серии 300 после подтверждённого `sleepTime` отдельными узкими read-only запросами при собственных radio-маркерах читаются `enable_wol`, `faceWakeUp`, `sleepCloseAPP`, `autoReboot`. На Bar 300 все четыре кода 0 совпали со снимком «Запрещать» и контрольным JSON; 1 пока следует только форме без реального включения. Администратор отдельно сверил текущие значения обеих Box с меню. Ошибка одного запроса не отменяет подтверждённый сон или соседние значения, но оставляет этот параметр в `unconfirmedFields`. При `autoReboot=1` период `autoRebootVal` остаётся неподтверждённым до отдельного контракта; при выключенном режиме неактивен. Скрытый `suppotReboot` не подменять автоперезапуском. Feature 051, ADR-0053/0054.
- Для exact Polycom RealPresence Group 310/300/500/700 разрешены четыре отдельных guarded transport через `mvp_runtime/adapters/polycom_group.py`: обычный опрос остаётся read-only по HTTPS/443 с текущими Polycom login/main bundle markers, сеансовым `/rest/session`, exact post-auth моделью плюс serial либо MAC, фиксированными чтениями `/rest/system`, `/rest/system/status`, `/rest/system/time`, `/rest/system/uptime` и узкими `POST /rest/config` с одним именем за раз. Group 310 проверен контролируемым и эксплуатационным опросом; администратор отдельно подтвердил Group 300, 500 и 700. Новые успешные обычные опросы четырёх exact моделей имеют `confirmed_user_validation`; исторические provisional-файлы сохраняют прежний статус. Причина более раннего `target_model_mismatch` на одном запуске Group 500 не установлена; exact model gate сохраняется. Pre-auth exact модель на проверенной прошивке недоступна (неавторизованный `/rest/system` даёт 403), поэтому credentials отправляются только по явно выбранному IP после Polycom bundle gate и с TLS-проверкой по умолчанию; самоподписанный сертификат требует явного разрешения текущего запуска. Никакого HTTP/Telnet/SSH fallback; HDX и суффиксные Group-варианты остаются `protocol_required`.
- Узкое исключение feature 057 / ADR-0060 разрешает exact Group 300/310/500/700 только отдельный opt-in `set_polycom_group_auto_answer` с двумя nullable целями `pointToPoint` и `multipoint` (`automatic=Yes`, `manual=No`, `null=Не менять`). Один IP либо только совместимая группа актуальной SR, один action ID, без совмещения с другими write. После Polycom model/identity и текущих read/save bundle gates pre-read обоих полей требует только Yes/No; Do Not Disturb/неизвестное значение запрещает запись. Максимум один `POST /rest/config` с одним или двумя изменяемыми `vars`, строгий ответ `NOERROR` на каждое поле и ограниченные повторные **только чтения** до двух последовательных совпадений целевой пары; неясный исход не повторяет POST. На exact Group 310 оба отдельных направления и парный переход `Yes/No → No/Yes → Yes/No` подтверждены администратором и web-меню; исходные значения восстановлены. 2026-11-24 администратор подтвердил изменение Answer mode Group 300/310/500/700 в обоих направлениях, по одному IP и массово; новые write-результаты четырёх моделей имеют `confirmed_user_validation`. Это пользовательская эксплуатационная проверка, не независимый live-тест агента всех моделей; исторические JSON и ограничение старого HTTPS-несовместимого Group 300 сохраняются. Обычный JSON-опрос и лог-выгрузка не отправляют write.
- Актуализация feature 055 / ADR-0058: после exact Polycom model/identity и двух маркеров текущего bundle на каждое поле разрешены только whitelisted read-only имена `/rest/config` для Telnet, Web Access/HTTPS-only/порта, SNMP service+versiontwo, Automatic Software Updates, двух режимов автоответа, NTP mode/address/address1, Legacy API over SSH и действия длительного нажатия кнопки отбоя. Соседние community, пароли, trap-target и широкая config-группа запрещены. На Group 310 администратор по одному подтвердил все видимые значения, затем отдельно подтвердил новые поля Group 300/500/700; успешные новые результаты всех четырёх моделей получают `confirmed_user_validation`, прежние provisional JSON не переписываются. SNMPv2 не объявлять работающим при выключенной службе, `httpsOnly=false` не достаточно без Web Access, пункт Legacy API over SSH не доказывает статус SSH service, долгое нажатие не доказывает режим сна. Wi-Fi — `not_exposed`; Group 300 не получает HTTP fallback. Ошибка отдельного чтения даёт `unavailable`, неизвестный код не превращается в disabled.
- Поздняя поправка SSH к feature 055 / ADR-0058 заменяет прежнее правило «только Legacy»: если текущие меню и web-bundle после exact model/identity однозначно показывают `Enable SSH Service` и его boolean config key, читать только его как основной источник `ssh_service_direct`; иначе при доказанном отсутствии пункта читать проверенный `Enable Legacy API Over SSH` как `legacy_api_fallback`. `True=Включено`, `False=Выключено` по выбранному источнику. Резервный результат обязан иметь явное основание и не доказывает фактический доступ к TCP/22. Если основной пункт виден, но схема/чтение не подтверждены, fallback запрещён и значение остаётся неизвестным. На текущем Group 310 fallback проверен read-only; основной путь не испытан на реальной прошивке и остаётся `provisional_user_validation`. Полное имя основного ключа не угадывать; получать только из точной связки текущего меню и bundle. Исторические JSON не переписывать, SSH write не добавлять.
- Для Group 300 версия 4.1.5-180072 дала `validation/transport_error` при HTTPS-опросе, хотя администратор открыл web-интерфейс по HTTP. По документации Poly TLS 1.2 для web-сервера появился в 5.0. Это историческое ограничение конкретной старой прошивки остаётся: успешная проверка другого Group 300 не подтверждает HTTPS-совместимость всех версий 5.0+ и не разрешает HTTP fallback с учётными данными.
- Актуализация feature 056 / ADR-0059: отдельный сбор логов exact Polycom Group 300/310/500/700 допускается только после существующих pre-auth bundle, post-auth exact model и serial/MAC gates и текущих маркеров `createDownloadLogsClickHandler` + `window.open("/a_getsyslog.cgi","_self")`. Только read-only `GET /a_getsyslog.cgi` через HTTPS/443 с session cookie; ответ требует HTTP 200, Content-Disposition `.tgz`, положительный bounded Content-Length, gzip magic и совместимый либо отсутствующий MIME. Никакого альтернативного URL, XML-переименования, HTTP fallback, server spool, распаковки архива или передачи сырых строк в JSON/status/аналитику. Файл `<IP>.tgz` передаётся существующему browser ACK и пишется только в выбранную timestamp-папку; импорт даёт лишь метаданные и точную SR-привязку, не Huawei reboot/power события. Group 310 сначала проверен полным in-memory экспортом действующего адаптера; затем администратор отдельно подтвердил успешное сохранение логов на всех четырёх exact моделях. Новые `logCollection` имеют `confirmed_user_validation`, исторические предварительные файлы не переписывать. Старый Group 300 с HTTPS-несовместимой прошивкой не получает лог по HTTP. Это уточняет прежнее «Иные модели» в общем пункте логов ниже.
- Таблица Site name в категории Терминалы ВКС использует текущие фильтры инвентаря и только самый новый результат опроса каждого устройства. Значение принимается из подтверждённого `siteName.value` либо `webBlocks.Device Info.Site Name`; если новый результат неуспешен или поле недоступно, старое значение не подставляется. XLSX создаётся локально через vendored SheetJS, семь текстовых столбцов совпадают с экраном, формулы из данных не исполняются. Не использовать внешние сервисы для экспорта.
- Администратор подтвердил семантическое правило только для exact Polycom RealPresence Group 300/310/500/700: `System Name` приравнивается к `Site name`. После post-auth exact model/identity gate текущий опрос добавляет `siteName.value` с `source=polycom_system_name` без нового сетевого чтения; при отсутствии System Name сохраняет `unavailable`. Таблица может извлекать System Name из ранее импортированного успешного JSON только при совпадении точной модели SR и модели в файле. Для HDX, иных Polycom и других производителей это правило запрещено; raw JSON не менять.
- Write-задача `disable_insecure_management_services` ограничена exact Huawei TE20/TE30/TE40/TE50/TE60/Bar 310/Box 310/Box 610, plan schema v3 и явным opt-in. Для TE20 безопасны только `enabletelnet=0` и `enable_http=0`, для TE30/TE40/TE50/TE60 — `enabletelnet=0` и `enable_http=1`; для точных 310-моделей — только `enable_http=0`, без чтения/записи Telnet. Успех определяется повторным чтением модельного значения; TCP listener не входит в критерий. Реальная write-проверка подтверждена для TE20 и TE40; TE30/TE50/TE60 и Box 310/610 сохраняют provisional-статус до контролируемой проверки пользователя, а model/identity/firmware/schema drift блокирует запись.
- Отдельные write-задачи `set_te20_auto_answer_automatic` и `set_te20_auto_answer_manual` допускаются для одного exact TE20 по IP либо совместимой группы TE20 из текущей SR, не совмещаются с другими write-задачами. После post-auth model/identity и bundle gates на каждом устройстве читается `autoreply` в `{0,1}`, при необходимости отправляется максимум одна запись 0/1 и проверяется точный post-read. Администратор подтвердил оба направления в одиночном и массовом режимах. Обычный опрос не меняет Answer mode; другие коды и модели остаются `protocol_required` для записи.
- Отдельные write-задачи `set_te_family_auto_answer_automatic/manual` доступны одному exact TE30/TE40/TE50/TE60 по IP либо совместимой группе по фильтрам SR, не сочетаются с другими write-задачами. После model/identity на каждом устройстве проверяются маркеры web-формы и точное отображение `autoreply`: `0=automatic`, `1=manual`; pre-read, максимум одна одноэлементная запись, post-read. Администратор подтвердил оба направления в одиночном и массовом режимах на всех четырёх моделях; новые write-результаты имеют `confirmed_user_validation`. Обычный опрос остаётся read-only, drift блокирует запись.
- Read-only настройки exact TE30/TE40/TE50/TE60: после model/identity отдельные поля конфигурации читаются только при маркерах текущего bundle и строгой схеме; SNMPv2 — через `WEB_GetSnmpCfgAPI` только `snmpv2`/`IsEnableSnmp`, Wi-Fi — через `WEB_GetWifiStatModeAPI` только `ucWifiMode` в `{0,1,2,3}` (0 выключен, 1 точка доступа, 2 клиент, 3 оба). CSRF обязателен для обоих POST на проверенном TE40. Community/пароли/SSID не включать в JSON. Отсутствующее расписание питания не трактовать как выключенное. TE40 проверен read-only опросом, администратор подтвердил корректные обычные опросы всех четырёх моделей. TE20 не менять.
- Питание exact TE30/TE40/TE50/TE60: на TE40 дополнительно подтверждены read-only поля `rp_shutdown`, `enable_poweron/off`, `poweron/off_hour/minute` в текущем `WEB_GetCfgParamAPI`. По уточнению администратора прежнее понятие «Плановый перезапуск» для этих моделей заменено двумя независимыми параметрами: `scheduledPowerOn` и `scheduledPowerOff`, каждый содержит `enabled` и время только при включении; `scheduledRestartCode` не читать и не выводить. В JSON отдельно сохранять `shutDownEnabled`. Неизвестный код времени или отсутствующий маркер не заменять нулём. TE20 не менять; обычные опросы TE30/50/60 подтверждены администратором.
- 2026-11-10 администратор подтвердил корректные обычные опросы exact TE30, TE40, TE50 и TE60 с текущими полями настроек и питания. Это пользовательская эксплуатационная проверка результатов, не отдельная проверка write-задач Answer Mode, HTTP/Telnet или сбора логов; их прежние ограничения сохраняются.
- Для одного exact TE20 по IP из текущей SR отдельные задачи `set_te20_http_open/closed` и `set_te20_telnet_open/closed` меняют только выбранный параметр после model/identity gates: `enable_http` либо `enabletelnet` в `{0,1}`, pre-read, максимум одна одноэлементная запись и post-read. `0` — закрыто, `1` — открыто; «Не менять» не создаёт задачу. Задачи могут сочетаться друг с другом только по одному действию на порт, но не с групповым закрытием или Answer mode. Администратор подтвердил эксплуатационную проверку открытия HTTP/Telnet на рабочем ПК; закрытие TE20 было подтверждено ранее. Остальные модели не наследуют этот write-контракт.
- Для одного exact TE20 по IP из текущей SR задача `disable_te20_auto_update` допускает только «Не менять» или «Отключить», не совмещается с другими write-задачами и после model/identity gates читает только `isenableautoupgrade` в `{0,1}`. При `0` запись не отправляется; при `1` допускается максимум одна запись `isenableautoupgrade=0` и точный post-read `0`. Чтение, семантика и эксплуатационная работа задачи на рабочем ПК подтверждены администратором. Другие модели и включение автообновления остаются `protocol_required`.
- Для одного exact TE20 по IP из текущей SR задачи `set_te20_ssh_enabled/disabled` предлагают «Не менять», «Включить», «Отключить» и не сочетаются с другими write-задачами. После model/identity gates читается только `enable_ssh` в `{0,1}`, при необходимости допускается максимум одна одноэлементная запись 1/0 и точный post-read. Администратор подтвердил эксплуатационную проверку включения и отключения SSH на рабочем ПК. Для иных моделей SSH write остаётся `protocol_required`.
- Для одного exact TE20 по IP из текущей SR задача `set_te20_ntp_settings` принимает три независимых выбора: синхронизация `null/true/false`, режим адреса `null/automatic/manual`, имя сервера `null/строка` до 41 символа. `null` означает «Без изменений». После model/identity gates читаются только `synSerTime`, `ntpGetMode`, `timeServer`, при необходимости отправляется максимум один `WEB_SaveCfgParamAPI` с изменёнными CfgItemInt/CfgItemString и точным post-read всех трёх полей. При итоговом отключении NTP режим/сервер не меняются; при режиме «Авто» сервер не меняется; ручной включённый режим требует непустой сервер. Нельзя сочетать с другими write-задачами. Администратор подтвердил корректное изменение всех трёх показателей на рабочем TE20; на другие модели этот результат не переносится.
- Для одного exact TE20 по IP из текущей SR задача `set_te20_power_settings` принимает отдельные nullable поля `suppotReboot`, `sleepTime`, `enableTimeReboot`, `rebootHour`, `rebootMinute`. Список sleepTime ограничен кодами текущего web-bundle `{0,1,5,10,15,30,60}`; `0` — «Никогда». Включение планового перезапуска требует явного времени 00:00–23:59, при выключении время не записывается. После model/identity gates — точное pre-read всех пяти полей, максимум один `WEB_SaveCfgParamAPI` только изменённых CfgItemInt и post-read. Обычный опрос read-only, совмещение с другими write-задачами запрещено. Администратор подтвердил корректную работу новых параметров питания на рабочем TE20; другие модели остаются `protocol_required`.
- Логи: plan schema v3 имеет независимые `collectJson` (default true) и `collectLogs` (default false), оба false запрещены. Папка логов выбирается отдельно в текущем browser-сеансе; exact TE20 после model/identity и bundle gates использует read-only GET `/log?actkn=<session-token>?rmd=<nonce>` через HTTPS/443/TLS1.1; exact TE30/40/50/60 используют только при маркерах текущего bundle отдельный GET `/log?Token=<session-token>?rmd=<nonce>` через HTTPS/443 с обычным модельным TLS-профилем. Администратор подтвердил запросы логов TE20/30/40/50/60. Exact Bar 310/Box 310/Box 610 после собственных pre/post-auth model/identity gates и двух bundle-маркеров могут использовать только `POST /v1/om/log/export`; администратор 2026-11-13 подтвердил корректный опрос и сбор логов каждой модели, новые logCollection результаты имеют `confirmed_user_validation`. XML `LogModule` потоково передаётся по same-origin loopback и пишется браузером только в выбранную timestamp-папку без серверного spool и без содержимого в JSON/status. Иные модели не получают log-запрос без отдельного контракта. В режиме только логов файлы опроса JSON не создаются, но видимый `polling-recovery.json` остаётся в папке логов. Импорт логов считывает только префикс, показывает метаданные и точное сопоставление IP, не исполняет XML и не распаковывает архивы. Администратор также подтвердил событийную аналитику Bar 310/Box 310/Box 610; Box используют отдельные точные версии правил. Подтверждение сбора/анализа не относится к HTTP write.
- Актуализация feature 052 / ADR-0055: exact Bar 300/Box 300/Box 600 после собственных pre/post-auth model/identity gates и двух маркеров текущего bundle используют отдельный read-only `GET /log?rmd=<nonce>` с cookie сеанса, не TE token URL и не REST 310. На Bar 300 агент проверил HTTP/MIME/XML-префикс и полный поток `LogModule` без сохранения; администратор затем подтвердил успешные опросы и файлы логов всех трёх моделей. Новые `logCollection.validationStatus=confirmed_user_validation`, исторические предварительные файлы не переписывать. Поток передаётся только существующему `on_log`, без server spool, raw JSON/status или нового UI; отсутствие маркеров даёт `protocol_required`. Событийные правила TE/310 на серию 300 не переносить. Это уточняет прежнюю фразу «Иные модели» выше.
- Событийная аналитика feature 054 / ADR-0057: для exact Bar 300 в read-only полном журнале подтверждён `LOG_MOD_MC/System boot` как запуск. После контролируемого web-перезапуска число запусков выросло с 12 до 13, а после отдельного web-выключения/включения — до 14. Общие строки `reboot`/`restart` сопровождали оба действия и не подтверждают перезагрузку. Зато только при выключении появилась отдельная успешная web-команда `LOG_MOD_WEB` / «web user shut down terminal», подтверждённая узким шаблоном; следующий boot — `start_after_shutdown`, не перезагрузка и не предполагаемая потеря питания. Формат строки: bracketed timestamp с долями секунды и offset, затем два bracketed поля и `LOG_MOD_*`; не формат TE. В отдельном `runtime/huawei-300-log-events.js` полный XML, точный единственный IP и exact модель актуальной SR обязательны; только пауза от 60 минут перед неизвестным запуском может дать низкодостоверное предположение об отключении питания. Подтверждённый счётчик перезагрузок серии 300 пока пуст. Администратор отдельно сообщил о проверке Box 300 и Box 600: их новые события имеют `confirmed_user_validation` и участвуют в сводных диаграммах вместе с Bar 300, сохраняя собственные exact model gates и версии правил. Исторические provisional JSON/логи не переписывать; сырые строки не сохранять.
- 2026-11-10 администратор подтвердил, что запросы по логам exact TE20/TE30/TE40/TE50/TE60 отрабатывают корректно на рабочем ПК. Это пользовательская эксплуатационная проверка сбора, а не независимое подтверждение агента каждой модели; разбор событий внутри логов и другие модели остаются вне подтверждённого контракта.
- Аналитика логов exact Huawei TE20/TE30/TE40/TE50/TE60: только после ручного импорта общей папки и однозначного точного IP в актуальной SR. Сканировать UTF-8 строки внутри `LogModule` потоково, не требуя корректности всего XML-дерева; сырые строки и секреты не помещать в state/аналитику/backup. Для TE30/40/50/60 `LOG_MOD_MC` + `System start` — запуск, подтверждённая перезагрузка требует соседнего явного `normal ... reboot`, `LOG_MOD_BSP` + `Terminal ... powered ... off` — зафиксированное отключение. Для exact TE20 действует отдельная схема с идентификатором потока: `LOG_MOD_MC` + `System ... boot` — запуск, только пара предшествующего `LOG_MOD_WEB` + `reboots` в пределах двух минут и нового boot подтверждает перезагрузку; `LOG_MOD_WEB` + `shut ... down ... terminal` подтверждает штатную web-команду отключения. Оба TE20-маркера выявлены после отдельных действий администратора; код проверяется на полном логе только в памяти. Никакое отключение не доказывает аварийную потерю электричества. Неясные запуски показывать отдельно, повторные выгрузки дедуплицировать по deviceId/типу/локальному времени, неизвестную схему и неоднозначный IP исключать. TE30/50/60 ожидают пользовательской проверки аналитики. Extron-правило не смешивать с Huawei.
- Аналитика логов exact Bar 310 использует отдельный `huawei-bar310-log-v2`: web-перезагрузка требует успешной web-команды `reboot terminal` и следующего `System boot` в пределах трёх минут; пультовая — двух отдельных `Remote control power button` в пределах 30 секунд и boot в пределах трёх минут без команды выключения. Web-выключение подтверждается своей командой `shut down terminal`; пультовое — `user shut down terminal` в пределах 10 секунд после кнопки пульта. Boot в пределах десяти минут после такой команды показывать как «Запуск после штатного выключения», не как новую перезагрузку. Это штатные действия, не доказательство аварийной потери питания. Внутренние `restart` компонентов, одиночное нажатие и boot без подтверждения не считать перезагрузкой; boot без причины показывать отдельно. Парсить только после однозначного IP в текущей SR и exact модели; сырые строки не сохранять, повторные выгрузки дедуплицировать. Box 310/610 не наследуют событийное правило до проверки их журналов. Решение ADR-0051.
- Администратор 2026-11-13 отдельно подтвердил корректность анализа Box 310 и Box 610. Их события входят в основной индекс Huawei 310 с точными модельными `huawei-box310-log-v1`/`huawei-box610-log-v1` и `confirmed_user_validation`, участвуют в таблицах, кольцевой диаграмме и тепловой карте. Exact модель, однозначный IP текущей SR, формат XML и дедупликация обязательны; прежние provisional результаты не переписывать. Подтверждение анализа не относится к HTTP write.
- Аналитика питания feature 050: внутренние разделы «Анализ перезагрузок» и «Анализ отключения питания» не смешивают события. Только перед неизвестным запуском точных Bar 310/Box 310/Box 610, как и TE20/30/40/50/60, завершённая пауза логов не менее 60 минут по умолчанию даёт низкодостоверное предположение, не подтверждённую потерю питания; известные команды исключают его. Box 310/610 участвуют после отдельного пользовательского подтверждения событийной аналитики. Кольцевая диаграмма берёт 100% от устройств текущего фильтра SR и одно максимальное завершённое наблюдение на устройство, остальные входят в серый сектор. Восемь непересекающихся интервалов длительности: до часа, суток, недели, месяца, 3 месяцев, 6 месяцев, года и более года; месяц = 30 суток, год = 365. Начальный интервал — более года. Подтверждённый интервал от команды выключения до следующего boot и предположительная тишина логов должны иметь разные подписи. Это не текущее состояние питания и не доказательство аварийного отключения. Решение ADR-0052.
- Тепловая карта feature 050: в разделе питания показывать 7×24 ячейки по уникальным устройствам текущих фильтров и выбранного периода. Подтверждённые штатные выключения и предполагаемые паузы переключаются отдельно; число событий и число устройств не смешивать. При нажатии раскрывать SR-устройства, локации, адреса и только метаданные файлов/строк, без сырого текста. День и час брать из локального времени каждого терминала без конверсии или предположения об общем часовом поясе. Совпадение времени не доказывает общую причину.
- После отдельного контролируемого выключения TE20 с пульта администратором подтверждён `LOG_MOD_RC` + `user ... shut ... down ... terminal`; это второй модельный маркер штатной команды отключения с `shutdownMethod=remote_control`, отличимый от `LOG_MOD_WEB` с `shutdownMethod=web`. Нажатия Power, сон, `OFFLINE` и последующий boot сами по себе не являются событием отключения. Полный лог проверен в памяти, реальные строки не сохранялись.
- Новый adapter регистрировать через `mvp_runtime/polling.py` и `runtime/device-catalog.json` только после evidence review, описанного в `docs/development-workflow.md`.
- Не изменять raw SR/JSON и внутренние enum-коды ради локализации; русские подписи брать из централизованного presentation dictionary в `app.js`.
- Термины SR, GCPlus и перезагрузок не трактовать без подтверждения; использовать «Требует уточнения» и «В разработке».
- Для exact Huawei TE20/30/40/50/60 длительная пауза в импортированном журнале перед неизвестным запуском даёт только отдельное низкодостоверное «Предполагаемое отключение питания» при настраиваемом пороге (60 минут по умолчанию). Это не подтверждение физической потери питания, не точное время её начала и не часть подтверждённых счётчиков; TE30/50/60 требуют проверки по реальным логам. Exact Bar 310 использует собственную схему такого предположения по feature 050; остальные модели правило не наследуют.
- Доступные модули, их названия, справочные описания, пользовательские статусы и подсказки изменять через `product-catalog.js`; после правки обязательно запускать `node scripts/validate-reference.js`.
- Не добавлять новый доступный маршрут в обход `MODULE_CATALOG` и не дублировать модульные карточки вручную в `app.js`.
- Никогда не помещать реальные логины, пароли, токены, ключи, IP-выгрузки или runtime data в Git, fixtures, логи, state, аналитику и ответы API.
- Учётные данные вводятся пользователем в форме текущей вкладки и передаются только в same-origin loopback runtime. После передачи поля очищаются; пары нельзя помещать в state, plan, browser storage или постоянное хранилище.
- Runtime сверяет SHA-256 переданных пар, очищает пул во всех terminal paths и выдаёт redacted JSON по одному до ACK записи. Vault и fallback credentials запрещены.
- Доступ к плану на каждом ПК настраивается при первом запуске: локальный scrypt-verifier хранится только в профиле текущего пользователя Windows вне Git, открытый пароль не сохраняется. Python runtime проверяет вход до любого `/api/polling/*`; браузерное скрытие формы не считается границей защиты. Пароли оборудования по-прежнему только в памяти задания.
- Не добавлять внешнюю передачу, CDN, телеметрию, third-party Python dependency или non-loopback bind без явного решения пользователя и security review.
- Не делать commit/push без явного указания пользователя.
- Значимые решения фиксировать в `docs/decisions`, этапы — в `docs/implementation-log.md`.
- При изменении архитектуры, workflow или поведения обновлять документацию и тесты.

## Workflow

Подробности находятся в `docs/development-workflow.md`.

- Full SpecKit — крупные, рискованные или неоднозначные задачи.
- SpecKit-lite — средние задачи.
- Короткий prompt — небольшие локальные правки.

## Проверки

- Python runtime/API/security: `python -m unittest discover -s python_tests -v`.
- Python syntax/import: `python -m compileall -q mvp_runtime python_tests START_MVP_SPHERE_SR.py`.
- Интерфейс и регрессия: `node tests.js`.
- Справочник: `node scripts/validate-reference.js`.
- Синтаксис изменённых `.js`: `node --check`.
- Secret/artifact/IP scan обязателен перед commit.
- Acceptance: `START_MVP_SPHERE_SR.py` проверяет полный автоматический workflow; прямой `index.html` — ручной пакетный импорт, сеансовую аналитику и блокировку сети.
