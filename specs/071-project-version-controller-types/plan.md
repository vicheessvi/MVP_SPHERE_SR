# Implementation Plan: Достоверные версии и типы контроллеров

**Branch**: `codex/secure-local-runtime` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

## Summary

Исправить feature070 по уточнениям администратора. Последние две пригодные версии
одного устройства, единая таблица/сфера фильтров, firmware display cleanup,
bounded column popovers. Глобальный child_controller использует только существующий
Extron read-only transport. Derived category migration не меняет source payload.

## Technical Context

- Language/Version: Python 3.11+ stdlib; Vanilla JavaScript/HTML/CSS.
- Dependencies: существующие SQLite, vendored SheetJS CE; Node/Playwright dev only.
- Storage: SQLite normalized rm_records; derived scalar migration only.
- Testing: unittest, node tests.js, parity/real isolated API/browser/scale checks.
- Platform/type: локальный Windows browser + authorized Python loopback.
- Performance: SQL scopes и страницы/варианты <=100; 26k controllers, миллион
  несвязанных событий; без full restore и event history scan.
- Constraints: no new vendor API/write permissions/source copies; file:// reference.
- Scope: project analytics + global controller classification/catalog/polling context.

## Constitution Check

PASS до/после design: source immutability, explicit actions, TLS/admin/source gates,
stdlib/no CDN, role dictionary, tests, bounded DB-first, backward IDs preserved.
Новое явное требование supersedes только module-only ограничения feature070.

## Project Structure

```text
runtime/project-version-{policy,audit,view}.js
mvp_runtime/project_versions.py
app.js; product-catalog.js; styles.css
runtime/device-catalog.json; runtime/hostname-policy.js
mvp_runtime/read_model.py; mvp_runtime/hostname_audit.py
python_tests/test_project_versions.py; scripts/test-project-versions.js
scripts/check-project-versions-ui.py; scripts/check-project-versions-ui.js
specs/071-project-version-controller-types/{research,data-model,quickstart,tasks}.md
specs/071-project-version-controller-types/contracts/read-model.md
```

## Phases

Research resolved by two readonly research tasks; findings in research.md.
US1 known pair → US2 unified filters → US3 global child type → US4 popovers;
tests first, integration/scale/security and documentation last. No unjustified
constitution exceptions or new production dependencies.
