# Tasks: Достоверные версии и типы контроллеров

## Phase 1 — Setup

- [X] T001 Уточнить semantics и записать spec/research в specs/071-project-version-controller-types/.
- [X] T002 Подготовить design/contracts/quickstart и проверить Constitution в specs/071-project-version-controller-types/plan.md.

## Phase 2 — Foundation

- [X] T003 Зафиксировать failing regressions новых правил в python_tests/test_project_versions.py и scripts/test-project-versions.js.

## Phase 3 — US1 (P1, MVP)

Goal/test: late failure/singleton/period/duplicates → known current и правильная пара.

- [X] T004 [US1] Изменить JS/Python known pair и comparison semantics в runtime/project-version-audit.js и mvp_runtime/project_versions.py.
- [X] T005 [US1] Проверить SQL/reference parity, source fingerprint и carry-forward в python_tests/test_project_versions.py.

## Phase 4 — US2 (P1)

Goal/test: одна таблица, manual version, firmware grouping, нет эталона/first.

- [X] T006 [US2] Упростить policy/filter/summary и firmware display в runtime/project-version-policy.js, runtime/project-version-audit.js, mvp_runtime/project_versions.py.
- [X] T007 [US2] Обновить unified UI/XLSX в runtime/project-version-view.js с fixed revision/cancel/literal safety.

## Phase 5 — US3 (P1)

Goal/test: primary/child глобально и безопасный JSON план; old source hashes stable.

- [X] T008 [US3] Добавить failing classification/migration/routing тесты в tests.js и python_tests/.
- [X] T009 [US3] Включить shared controller classification/catalog/labels и stable fallback в app.js, product-catalog.js, runtime/device-catalog.json.
- [X] T010 [US3] Добавить atomic derived migration/response overrides в mvp_runtime/read_model.py и child Host Name policy в runtime/hostname-policy.js, mvp_runtime/hostname_audit.py.
- [X] T011 [US3] Проверить new child JSON binding и existing action/recovery guards в tests.js и python_tests/test_polling.py.

## Phase 6 — US4 (P2)

Goal/test: все 6 popover фильтров одинаковы с таблицей/диаграммами/XLSX.

- [X] T012 [US4] Добавить bounded column-options SQL/reference route в mvp_runtime/read_model.py, mvp_runtime/project_versions.py, app.js, runtime/project-version-audit.js.
- [X] T013 [US4] Реализовать accessible header popovers/search/paging/clear в runtime/project-version-view.js и styles.css.
- [X] T014 [US4] Проверить six filters, stale responses и exported selection в scripts/check-project-versions-ui.js и scripts/test-project-versions.js.

## Phase 7 — Polish

- [X] T015 Прогнать регрессии, synthetic browser/file/scale и security/source checks через tests.js, python_tests/, scripts/check-project-versions-ui.py.
- [X] T016 Обновить AGENTS.md, docs/context-map.md, docs/decisions/ADR-0075-project-version-known-pairs.md, README.md, docs/implementation-log.md и отметить tasks.

## Dependencies / parallel examples

Setup→Foundation→US1→US2→US4; US3 имеет независимые classification/migration tests,
но app.js и общие UI dictionaries редактируются последовательно. JS и Python
проверки одной истории можно запускать параллельно; один исполнитель не создаёт
агентов реализации. MVP — US1, поставка включает все истории.
