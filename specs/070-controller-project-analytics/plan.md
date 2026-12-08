# Implementation Plan: Анализ версий проектов контроллеров

**Branch**: `codex/secure-local-runtime` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

## Summary

Переработать существующий project-versions renderer в отдельный readonly контур:
две роли из текущей SR, latest/history, независимый фильтр прошивки, модельный
эталон проекта, кольца и XLSX. Сохранить vendor/poll/write и прочую аналитику.

## Technical Context

**Language/Version**: Python3.11+ stdlib, HTML/CSS/Vanilla JS.
**Primary Dependencies**: существующий SQLite/loopback, vendored SheetJS CE0.20.3.
**Storage**: безопасные rm_records текущей рабочей БД; TEMP scalar scopes и
существующий partial observation-time index, без изменения исходных records.
**Testing**: unittest/Node parity, isolated real loopback/Chrome + file://, XLSX checks.
**Target Platform**: Windows/browser; installed Python; manual session fallback.
**Project Type**: локальный web-инструмент.
**Performance Goals**: 26k контроллеров, большая история JSON и миллион посторонних
событий без чтения этих событий; SQL aggregates/pages<=100, не full restore.
**Constraints**: no vendor requests, no source rewrite/rebind by IP, no secrets.
**Scale/Scope**: существующий маршрут project-versions; firmware module unchanged.

## Constitution Check

Pre-research PASS: I sources immutable; II current stable device binding before
comparison, rejected candidates not promoted; III explicit versioned deterministic
rules; IV unknown != unchanged/noncompliant; V device vs observation units labelled;
VI same authenticated local DB, no credentials/payloads restored or external traffic.

Post-design PASS: project-only SR role, dedicated UI/facets isolate other modules.
Read preserved version wrappers without rewriting denormalized columns; no schema/
vendor permission extension. XLSX literal strings, fixed revision/source/period,
cancel/progress. Baseline is user filter metadata, not changed source evidence.
No constitution deviation or new database/overall row-size ceiling.

## Project Structure

```text
runtime/project-version-policy.js    # shared data declaration/role aliases/version rules
runtime/project-version-audit.js     # JS reference roles/readers/latest/history/filter
runtime/project-version-view.js      # dedicated controller, facets/rings/table/XLSX
runtime/project-xlsx-worker.js        # incremental literal XLSX / off-main-thread ZIP
mvp_runtime/project_versions.py      # same policy, compact SQL scopes and bounded views
mvp_runtime/project_exports.py       # ephemeral owning-thread TEMP export scopes
mvp_runtime/read_model.py            # register readonly functions and new view names
runtime/db-views.js                  # project delegate lifecycle, not generic export
app.js                              # manual dispatch/session revision/update/event gates
product-catalog.js, styles.css       # current route/help and responsive visuals
index.html, tests.html               # local scripts only
mvp_runtime/server.py, launcher.py   # static/required scripts only
python_tests/test_project_versions.py
scripts/test-project-versions.js
scripts/check-project-versions-ui.py, scripts/check-project-versions-ui.js
```

## Decisions and sequencing

1. Single policy data region consumed by Python JSON parse and JS; role reads
   equipmentTypeRaw/Normalized + modelTypeRaw/Normalized and approved rawRow aliases.
   main=class controller, child=class device + type Контроллер; no category=controller
   restriction, model guessing or global classification change.
2. Old child category_conflict results have rejected candidate IDs but no confirmed
   binding/source SR digest. Do not recover from IP/candidates. Preserve SR child
   as no_data; already bound child results can be analysed normally.
3. Extract project/firmware Version from approved scalar or one-level result shape;
   do not trust empty old r.project/r.fw for wrappers. Prefer existing scalar columns
   as a fast path only with successful parsed/matched reading; compact payload
   projection handles wrappers/read-part proof. Never restore source history in UI.
4. Effective observation time from payload, otherwise labelled file timestamp;
   duplicate equal-time/signature observations collapse, conflicts become unknown.
   Latest selection precedes success/firmware filters. Comparison precedes row filters.
5. Latest query seeks current observation and previous known version per device;
   history scopes only requested range plus prior seed and computes comparison.
   Previous can precede period. Existing partial time index is reused; event tables
   are not involved. Period asOf is fixed for paging/export.
6. Outer filters: role/domain/maker/model/VIP/location/address/search/period/firmware.
   Charts count latest devices before change/reference/version drilldown; selected
   subset is labelled separately. History table counts observations, not devices.
   Chart clicks return latest-device detail; history stays a separate tab.
7. Baseline is a project version for a single selected model. Model change/automatic
   model reset clears baseline; no silent carry to another model. Exact trimmed
   comparison, no invented semver rank. Failed/no snapshot/empty/conflict is unknown.
8. Dedicated UI controller delegates through dbViews public API; separate metadata
   cache and new project-analytics/project-facets queries avoid generic category,
   event filters and unsafe power-export fallthrough. Existing route/catalog remain.
9. XLSX pages<=100 snapshot mode/applied filters/revision/workspace/asOf, all rows,
   explicit literal strings, Data/Summary/Conditions, source/time/previous proof.
   Prepared TEMP scalar scope on owning daemon thread avoids recalculating every
   page; main read transaction is released, idle/source/close cleanup. New export/
   verify/close view names retain existing authorization; two concurrent contexts
   limit resource use, not data. Worker incrementally builds sheets/splits Excel
   capacity and compresses off UI thread. Progress/cancel/final revision verify,
   no source/record writes or another device action.
10. Manual file:// uses same JS reference and UI via request dispatch, no network.
    Other firmware/hostname/equipment/operational views retain their lifecycle.

## Complexity Tracking

Dedicated project UI/reference+SQL are justified by different cohort/baseline/
export semantics. Reusing the generic event exporter was rejected: it adds Учёт
and power semantics to unknown kinds. No new framework/runtime dependency.
