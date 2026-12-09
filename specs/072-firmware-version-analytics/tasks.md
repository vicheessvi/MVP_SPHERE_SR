# Tasks: Интерактивный анализ прошивок

## Phase 1 — Setup

- [X] T001 Уточнить one-device semantics и подготовить specs/072-firmware-version-analytics/spec.md и checklist.
- [X] T002 Завершить research/design/contracts/quickstart и Constitution Check в specs/072-firmware-version-analytics/plan.md.

## Phase 2 — Foundation

- [X] T003 Зафиксировать failing firmware-only/all-category fixtures и parity expectations в python_tests/test_firmware_versions.py и scripts/test-firmware-versions.js.

## Phase 3 — US1 (P1, MVP)

Goal/test: one row/current SR device, correct firmware pair and uncertainty.

- [X] T004 [US1] Проверить ошибки/дубли/late/replacement/source fingerprint в python_tests/test_firmware_versions.py.
- [X] T005 [US1] Добавить explicit kind/generic current/latest fields в runtime/project-version-audit.js и runtime/project-version-policy.js, сохранив project aliases.
- [X] T006 [US1] Добавить firmware-only typed SQL scope/category facets в mvp_runtime/project_versions.py без изменения source records.
- [X] T007 [US1] Привязать query kind к readonly routes/export identity в mvp_runtime/read_model.py и mvp_runtime/project_exports.py.

## Phase 4 — US2 (P1)

Goal/test: four header filters + optional fields default hidden, no extra requests.

- [X] T008 [US2] Добавить failing UI/mode/header/toggle assertions в scripts/test-firmware-versions.js.
- [X] T009 [US2] Параметризовать shared view по kind/labels/metadata/header fields в runtime/project-version-view.js.
- [X] T010 [US2] Подключить независимый firmware instance и bounded manual dispatch в runtime/db-views.js и app.js.

## Phase 5 — US3 (P1)

Goal/test: rings/table/all-row XLSX one selection and fixed source.

- [X] T011 [US3] Добавить ring/filter/XLSX/revision/cancel tests в scripts/test-firmware-versions.js и python_tests/test_firmware_versions.py.
- [X] T012 [US3] Добавить firmware category/version rings и собственные XLSX captions/mapper в runtime/project-version-view.js.
- [X] T013 [US3] Проверить одновременные kind-separated scopes/close/final verify в python_tests/test_firmware_versions.py.
- [X] T014 [US3] Проверить native/file/browser/project isolation в scripts/check-firmware-versions-ui.py и scripts/check-firmware-versions-ui.js.

## Phase 6 — Polish

- [X] T015 Прогнать регрессии/scale/security/source checks через tests.js, python_tests/, scripts/check-firmware-versions-ui.py.
- [X] T016 Обновить AGENTS.md, README.md, docs/context-map.md, docs/implementation-log.md, product-catalog.js и docs/decisions/ADR-0077-firmware-version-analytics.md.

## Dependencies / parallel examples / strategy

Setup→Foundation→US1→US2→US3→Polish. Python and JS regression runs can execute
in parallel; edits to shared files sequential. Research was parallel readonly;
implementation stays with main agent. MVP is US1, final delivery includes all three.
Within each story tests precede implementation, existing project expectations stay.
