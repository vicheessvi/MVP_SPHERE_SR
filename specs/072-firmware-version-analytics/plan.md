# Implementation Plan: Интерактивный анализ прошивок

**Branch**: `codex/secure-local-runtime` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

## Summary

Один current-SR device, предыдущая/текущая прошивка, общие metadata/header/ring
filters, wrench display toggles, all-row XLSX. Переиспользовать проверенный
bounded DB-first контур проектов с изолированным режимом прошивок, не копировать UI.

## Technical Context

- Language/Version: Python 3.11+ stdlib, Vanilla JavaScript/HTML/CSS.
- Dependencies: SQLite, vendored SheetJS, existing export Worker; Node/Playwright dev only.
- Storage: существующие normalized rm_records, TEMP scalar scopes, no source writes.
- Testing: unittest, Node parity/regression, isolated synthetic DB/API/browser/file://.
- Platform/type: Windows browser + authorized Python loopback.
- Performance: 26k devices, million unrelated events, page/options <=100; fixed export
  scope, no full history/event restore, no new total DB/row limits.
- Constraints: no vendor API/writes/rebinding; project mode compatibility;
  per-module filters/display/export/revision lifecycle isolation.
- Research questions: безопасная общая абстракция firmware vs project values;
  независимые UI/filter/export contexts и shared manual routing.

## Constitution Check

PASS before research: immutable sources/checksums/stable IDs, current SR binding,
explicit uncertainty, no source/network mutations, stdlib/local-only, bounded UI.
Post-design PASS: independent source/kind, immutable payloads, current/unknown
separation, bounded scoped SQL and isolated export/lifecycle retain all gates.
No justified exceptions needed.

## Project Structure

```text
runtime/project-version-{policy,audit,view}.js   # shared mode-aware bounded engine
runtime/db-views.js; app.js; product-catalog.js
mvp_runtime/project_versions.py; mvp_runtime/project_exports.py; read_model.py
python_tests/test_firmware_versions.py; scripts/test-firmware-versions.js
scripts/check-firmware-versions-ui.py; scripts/check-firmware-versions-ui.js
specs/072-firmware-version-analytics/{spec,plan,research,data-model,quickstart,tasks}.md
specs/072-firmware-version-analytics/contracts/read-model.md
```

Structure decision: extend shared readonly primitives through explicit kind,
independent instances and query names. Final interface chosen after research;
legacy project response fields preserved. Generic currentVersion/latestVersion
additive, no project .0 normalization on firmware. No new production dependencies.

## Complexity Tracking

No constitutional violations; shared configuration preferable to duplicate engines.
