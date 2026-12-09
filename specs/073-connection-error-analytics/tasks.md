# Tasks: Интерактивные ошибки при подключении

## Phase 1 — Setup

- [x] T001 Зафиксировать spec/clarification/plan/research/contracts в specs/073-connection-error-analytics/.
- [x] T002 Проверить Constitution и .gitignore; прежние source/vendor guards не менять.

## Phase 2 — Foundation

- [x] T003 Подготовить synthetic red fixtures/assertions в python_tests/test_connection_errors.py и scripts/test-connection-errors.js.
- [x] T004 Выделить explicit current SR helper в mvp_runtime/project_versions.py и чистые widgets в runtime/project-version-view.js.

## Phase 3 — US1 (P1): честная история ошибок

Goal: device+status rows, period, cases vs unique devices. Independent test: оба
типа/неизвестное время/другие исходы/прежний SR, исходники неизменны.

- [x] T005 [US1] Создать shared policy и JS reference в runtime/connection-error-policy.js и runtime/connection-errors-audit.js.
- [x] T006 [US1] Реализовать SQL aggregates/index/routing в mvp_runtime/connection_errors.py и mvp_runtime/read_model.py.
- [x] T007 [US1] Проверить SQL/reference parity, dates/provenance в python_tests/test_connection_errors.py.

## Phase 4 — US2 (P1): filters и компактная таблица

Goal:9 header filters,6 base columns,3 hidden switches. Independent test: each
filter affects same result; visibility never changes request/export/filters.

- [x] T008 [US2] Реализовать bounded facets/options в обоих connection engines.
- [x] T009 [US2] Реализовать independent controller/header dialogs/table/switches в runtime/connection-errors-view.js.
- [x] T010 [US2] Подключить native/manual lifecycle/static assets в runtime/db-views.js, app.js, index.html, tests.html, mvp_runtime/server.py и launcher.py.

## Phase 5 — US3 (P1): rings и Excel

Goal:3 live rings + all-row literal XLSX. Independent test: ring→table→XLSX same
selection, cases/device units, hidden fields, no partial download after cancel.

- [x] T011 [US3] Подключить trusted export namespace в mvp_runtime/project_exports.py и frozen scalar provenance в connection_errors.py.
- [x] T012 [US3] Добавить live rings/summary/export/progress/cancel в runtime/connection-errors-view.js.
- [x] T013 [US3] Проверить browser/native/file/XLSX/lifecycle в scripts/check-connection-errors-ui.py и .js.

## Phase 6 — Polish

- [x] T014 Выполнить full JS/Python/reference/syntax и scale/source fingerprint проверки; результаты в specs/073-connection-error-analytics/validation.md.
- [x] T015 Обновить product-catalog.js, AGENTS.md, docs/context-map.md, docs/implementation-log.md и docs/decisions/ADR-0078-connection-error-analytics.md.

## Dependencies and execution

T001→T002→T003→T004; US1→US2→US3 integration→Polish. Tests precede implementation.
MVP=US1; deliver all3 user stories in this request. Parallel opportunities: JS/Python
fixtures and read-only research independent; same-file implementation sequential.
No additional implementation agents. All15 tasks have IDs/checkboxes/file paths.
