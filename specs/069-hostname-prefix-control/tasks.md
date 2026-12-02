# Tasks: Host Name и контроль префиксов

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/hostname-view.md.
**Tests**: paired acceptance fixtures required by specification and constitution.

## Phase 1 — Setup

- [x] T001 Зафиксировать требования и ответы администратора в specs/069-hostname-prefix-control/spec.md.
- [x] T002 Завершить research/design/Constitution Check в specs/069-hostname-prefix-control/plan.md и research.md.

## Phase 2 — Foundation

- [x] T003 [P] Добавить общие synthetic cases и red tests в python_tests/test_hostname_audit.py и scripts/test-hostname-audit.js.
- [x] T004 Создать shared versioned policy в runtime/hostname-policy.js и безопасное чтение JSON region в mvp_runtime/hostname_audit.py.
- [x] T005 Реализовать source readers/classifier/latest reference с parity в runtime/hostname-audit.js и mvp_runtime/hostname_audit.py.

## Phase 3 — US1: актуальное имя Extron (P1 / MVP)

**Independent test**: API/reference fixtures без устройств: correct/wrong/empty/latest error/duplicate/conflict/time basis.

- [x] T006 [US1] Добавить red tests explicit empty/presence и latest query в python_tests/test_extron.py и python_tests/test_hostname_audit.py.
- [x] T007 [US1] Сохранить direct empty и optional safe Host Name observation из существующих reads в mvp_runtime/adapters/extron.py.
- [x] T008 [US1] Добавить строгую canonical projection без Site Name fallback в app.js.
- [x] T009 [US1] Подключить bounded hostname SQL views/partial latest indexes в mvp_runtime/read_model.py и mvp_runtime/hostname_audit.py.
- [x] T010 [US1] Проверить SQL/reference parity, chronology/status/identity и immutable records в python_tests/test_hostname_audit.py.

## Phase 4 — US2: семь подразделов и честные остатки (P1)

**Independent test**: семь routes/полный SR, VCS Site Name не оценён, unsupported виден, Equipment lifecycle прежний.

- [x] T011 [P] [US2] Добавить catalog/navigation/category regression cases в tests.js и scripts/test-hostname-audit.js.
- [x] T012 [US2] Зарегистрировать parent/семь children, независимую навигацию и Equipment-only route map в product-catalog.js и app.js.
- [x] T013 [US2] Подключить session-only file fallback и route/category wiring в app.js, index.html, tests.html.
- [x] T014 [US2] Подключить только локальные scripts/renderer views в mvp_runtime/server.py, launcher.py и runtime/db-views.js.

## Phase 5 — US3: фильтры, таблица и диаграммы (P2)

**Independent test**: domain/model/location, consistent counts/drilldown/page, grey residuals без ложной пустоты.

- [x] T015 [P] [US3] Добавить frontend count/filter/latest-state fixtures в scripts/test-hostname-audit.js и tests.js.
- [x] T016 [US3] Реализовать overview/table/кольца/причины и prefix rule context в runtime/db-views.js.
- [x] T017 [US3] Подключить host filter profile на обоих facet render paths и status clicks в runtime/db-views.js.
- [x] T018 [US3] Оформить адаптивную навигацию/таблицу/диаграммы в styles.css.

## Phase 6 — Polish / cross-cutting

- [x] T019 Проверить real loopback/API/browser и отсутствие vendor/job requests в scripts/check-hostname-ui.py и scripts/check-hostname-ui.js.
- [x] T020 Измерить 26k latest records + unrelated event history, EXPLAIN/fingerprint в scripts/check-hostname-ui.py или отдельном benchmark.
- [x] T021 Пройти полные JS/Python/reference/syntax/safety checks в tests.js, python_tests/ и scripts/validate-reference.js.
- [x] T022 Обновить README.md, product-catalog.js, AGENTS.md, docs/context-map.md, docs/implementation-log.md и docs/decisions/ADR-0073-hostname-prefix-control.md.

## Dependencies and execution

### Follow-up — result envelope regression

- [x] T023 Зафиксировать пользовательское доказательство и границы в result-envelope-fix.md без реальных значений.
- [x] T024 Добавить red fixtures и проверки Extron producer для meta/result в tests/fixtures/hostname-cases.json и python_tests/test_extron.py.
- [x] T025 Подключить approved envelope decoder с parity в runtime/hostname-audit.js и mvp_runtime/hostname_audit.py.
- [x] T026 Уточнить распаковку уже выбранного dynamic resource в mvp_runtime/adapters/extron.py без новых requests.
- [x] T027 Проверить wrappers в настоящем loopback UI/SQLite и file:// импорте, сохранив records fingerprint.
- [x] T028 Пройти полные регрессии/scale/safety и обновить ADR/README/context/implementation log.

Setup → Foundation → US1/US2 → US3 → Polish. Tests precede implementation in each
story. US1 data flow and US2 navigation can be inspected/tested separately, but the
complete screen needs both. [P] test files can run concurrently; shared app/db files
are edited sequentially. Research agents were read-only; implementation stays scoped.

## Implementation strategy

First establish source/empty/strict-case invariants, then SQL latest selection;
add module entry points without modifying Equipment/polling behaviour; finish
filters/graphs and validate browser plus scale. No live-device test or commit/push
is implied; user will separately approve publication if wanted.
