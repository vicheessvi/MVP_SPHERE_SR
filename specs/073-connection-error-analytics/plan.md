# Implementation Plan: Интерактивные ошибки при подключении

**Branch**: codex/secure-local-runtime | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

## Summary

Сохранить строки устройство+подтверждённый тип ошибки; добавить общий период,
9 header filters, три live rings с разными единицами, полный XLSX и скрытые
Локация/Адрес/MAC. Отдельный connection engine, не третий version mode.

## Technical Context

- Language/Version: Python 3.11+ stdlib, Vanilla JS/HTML/CSS.
- Dependencies: существующий SQLite, vendored SheetJS CE 0.20.3, local XLSX Worker.
- Storage: readonly source + TEMP scalar scope; только производный partial index.
- Testing: unittest, Node regression/reference, synthetic loopback/file browser.
- Target: Windows, Python loopback; прямой file:// session reference.
- Performance: страницы/options <=100; 26k SR devices/1m records; no event scan.
- Constraints: без originals reread, full browser restore, device requests или writes.

## Constitution Check

Pre-research PASS (5.0.0): исходники/привязки неизменны; только current SR IDs;
две прежние классификации, неизвестные не выдаются за ошибки подключения;
case/device единицы явно разделены; локальные authenticated readonly queries.
Post-design PASS: shared metadata/time helpers, namespace-bound prepared export,
атомарный source/revision guard и literal XLSX сохраняют прежние гарантии.
Нет исключений и новых runtime dependencies.

## Project Structure

- runtime/connection-error-policy.js — versioned statuses/columns.
- runtime/connection-errors-audit.js — pure manual/reference aggregates.
- runtime/connection-errors-view.js — own lifecycle, filters, rings/table/XLSX.
- mvp_runtime/connection_errors.py — SQL scope/facets/options/export scalars.
- runtime/project-version-view.js — shared pure widgets/writer only.
- mvp_runtime/project_versions.py — shared current SR metadata helper.
- mvp_runtime/project_exports.py — trusted connection namespace.
- mvp_runtime/read_model.py — index and protected routing.
- app.js, runtime/db-views.js — native/manual lifecycle integration.
- python_tests/test_connection_errors.py, scripts/test-connection-errors.js.
- scripts/check-connection-errors-ui.py/.js — isolated browser verification.

## Implementation sequence

Fixtures/assertions first; SQL/reference parity; bounded UI and lifecycle; prepared
export; browser/scale/source immutability; docs. No unrelated vendor fixes.

## Complexity Tracking

Нет нарушений. Generic event renderer отвергнут: нет aggregate header filters и
разных единиц. Version engine отвергнут: другая семантика строк/времени.
