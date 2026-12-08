# Tasks: Анализ версий проектов контроллеров

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/project-analytics.md.
**Tests**: paired acceptance and regression checks required by specification/constitution.

## Phase 1 — Setup

- [x] T001 Зафиксировать требования и два ответа администратора в specs/070-controller-project-analytics/spec.md и checklists/requirements.md.
- [x] T002 Завершить research/design/Constitution Check в specs/070-controller-project-analytics/plan.md, research.md, data-model.md и contracts/project-analytics.md.
- [x] T003 Проверить существующие ignore/template/hook настройки проекта без несвязанных изменений в .gitignore и .specify/.

## Phase 2 — Foundation

- [x] T004 [P] Добавить shared synthetic role/version fixtures и red tests в tests/fixtures/project-version-cases.json, scripts/test-project-versions.js и python_tests/test_project_versions.py.
- [x] T005 Создать shared versioned policy и paired source/role/time readers в runtime/project-version-policy.js, runtime/project-version-audit.js и mvp_runtime/project_versions.py.

## Phase 3 — US1: контроллеры и текущие реквизиты (P1)

Independent test: current main/child/category=other, aliases, metadata, rejected binding without IP repair.

- [x] T006 [US1] Реализовать module-only role/SR scope и MAC search в runtime/project-version-audit.js и mvp_runtime/project_versions.py.
- [x] T007 [US1] Подключить readonly project query functions/scope через mvp_runtime/read_model.py без изменения generic categories/records.
- [x] T008 [US1] Проверить актуальные SR-реквизиты, исторические исключения, unbound child и fingerprint в python_tests/test_project_versions.py.

## Phase 4 — US2: период, версии и история (P1)

Independent test: latest-before-firmware, predecessor-before-period, scalar/result/read failure/duplicate/conflict/time parity.

- [x] T009 [US2] Добавить chronology/filter red cases в scripts/test-project-versions.js и python_tests/test_project_versions.py.
- [x] T010 [US2] Реализовать JS reference latest/history/previous и фильтры в runtime/project-version-audit.js.
- [x] T011 [US2] Реализовать indexed compact SQL latest/history scopes и bounded project-analytics в mvp_runtime/project_versions.py.
- [x] T012 [US2] Проверить firmware filtering после выбора latest, previous до row filters и read-part proof в python_tests/test_project_versions.py.

## Phase 5 — US3: эталон, фильтры, таблица и диаграммы (P2)

Independent test: model baseline, applied/draft, denominator/detail, mode switch and other-module isolation.

- [x] T013 [P] [US3] Добавить red controller/filter/chart/navigation cases в scripts/test-project-versions.js.
- [x] T014 [US3] Реализовать dedicated controller/cascade и project-facets в runtime/project-version-view.js и mvp_runtime/project_versions.py.
- [x] T015 [US3] Реализовать model-scoped baseline и обязательную таблицу latest/history в runtime/project-version-view.js.
- [x] T016 [US3] Добавить интерактивные rings/drilldown и responsive styles в runtime/project-version-view.js и styles.css.
- [x] T017 [US3] Делегировать project lifecycle через runtime/db-views.js, добавить manual dispatch/session/events в app.js.
- [x] T018 [US3] Подключить локальные assets и обновить описание модуля в index.html, tests.html, mvp_runtime/server.py, launcher.py и product-catalog.js.

## Phase 6 — US4: XLSX (P2)

Independent test: all-page rows, Data/Summary/Conditions, literal text, fixed revision/source/asOf, progress/cancel.

- [x] T019 [US4] Добавить XLSX/cancel/source-change red tests в scripts/test-project-versions.js.
- [x] T020 [US4] Реализовать bounded all-page export/summary/conditions/Worker в runtime/project-version-view.js, runtime/project-xlsx-worker.js и mvp_runtime/project_exports.py.

## Phase 7 — Polish / cross-cutting

- [x] T021 Проверить real API/SQLite/browser и file:// в scripts/check-project-versions-ui.py и scripts/check-project-versions-ui.js.
- [x] T022 Измерить 26k контроллеров/историю и независимость от event history в scripts/check-project-versions-ui.py --scale.
- [x] T023 Зарегистрировать regression entry и пройти полные JS/Python/reference/syntax/safety checks в tests.js, python_tests/ и scripts/validate-reference.js.
- [x] T024 Обновить README.md, AGENTS.md, docs/context-map.md, docs/implementation-log.md, docs/decisions/ADR-0074-controller-project-analytics.md и feature quickstart.

## Dependencies and execution

Setup → Foundation → US1 → US2 → US3 → US4 → Polish. Tests precede implementation
in each story. [P] fixture/controller test work has isolated files; all shared app/
SQL/controller files are edited sequentially. Research agents were read-only and
are complete; implementation is not delegated.

## Implementation strategy

Establish cohort/source/unknown invariants, then latest/history queries and parity;
add dedicated UI without generic filter/export leakage; finish XLSX and real
browser/scale validation. No real device, production DB mutation, commit or push
is implied by this implementation request.
