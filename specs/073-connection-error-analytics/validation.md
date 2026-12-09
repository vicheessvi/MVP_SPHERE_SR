# Validation / delivery — 073

Date: 2026-12-09. Branch: codex/secure-local-runtime. Administrator requested
commit/push after validation. Constitution5.0.0 pre/post design PASS, no
exceptions. Full SpecKit spec→clarification→plan/research→tasks→implementation;
requirements checklist16/16, no extension hooks configured.

## Итог

«Ошибки при подключении»: current SR device+error-type rows retained. Separate
case/row/unique-device units. Nine header filters (search/pages/reset; cases exact
or range); effective UTC period before grouping. Three clickable rings: types by
cases, exclusive cohorts and categories by unique devices. Wrench before exact
table title, default-hidden location/address/MAC, DOM-only session visibility.
Full filtered literal XLSX always includes all metadata, summary/conditions/last
source provenance, progress/ETA/cancel and final revision validation.

Only existing auth/network classifications, no processing-error promotion,
unmatched/history reassociation or current-health assertion. Unknown dates remain
explicit and do not enter a dated period. Polling, logs and management writes
unchanged. No real user database/device access in development.

## Изменённые файлы

- New policy/reference/controller: runtime/connection-error-policy.js,
  connection-errors-audit.js, connection-errors-view.js.
- SQL: mvp_runtime/connection_errors.py; current SR helper in project_versions.py,
  trusted export namespace in project_exports.py, readonly routes/index in read_model.py.
- Pure shared widgets/writer in project-version-view.js, pure metadata/time helper
  exports in project-version-audit.js; version semantics preserved.
- Native/manual lifecycle app.js/db-views.js; static includes/allowlist/launcher,
  scoped styles, centralized product-catalog descriptions.
- Unit/API/browser/scale checks and this feature's docs/ADR-0078/context/agent rules.

## Проверки

- `node tests.js`: **268/268 PASS** (includes new reference/controller/export suite).
- `python -m unittest discover -s python_tests -q`: **343/343 PASS**.
- `node scripts/validate-reference.js`: PASS,27 modules; no catalog drift.
- Changed JS syntax, Python compileall and git diff --check: PASS.
- New7 Python tests: all9 options, count ranges, auth/network/processing/unmatched,
  current SR replacement, operational status priority, real observation/file basis,
  deterministic last provenance,125 options/limit100/literal wildcard search,
  SQL↔JS parity, index plan, same-ID namespace isolation, revision/stale close,
  key/payload/checksum immutability.
- New Node checks: distinct units,9headers/3rings, optional columns without queries,
  pending disabled select draft preserved, literal all-row XLSX, safe error redaction
  and stale deactivation. Initial red test failed on missing engine before code.
- `check-connection-errors-ui.py`: PASS with actual isolated loopback API/SQLite
  and headless browser,240 groups/180 devices/300 cases. All9 header selections,
  pages/search/Escape/focus/count range/period, rings→table, default-hidden fields,
  active hidden filter retained, XLSX240 rows including literal `=1+1`, all metadata,
  cancellation/no partial download, narrow viewport/no horizontal page overflow,
  module isolation, file:// import/export, no vendor network, DB fingerprint unchanged.
- `check-project-versions-ui.py` and `check-firmware-versions-ui.py`: PASS native/
  file/XLSX/cancel/isolation; synthetic fingerprints unchanged. Shared widgets
  visually inspected: balanced three-ring layout with CSP-safe colors.

## Scale

Synthetic26k current devices,1m unrelated events. All source/checksum fingerprint
assertions passed, no event-history restore into browser. Measurements on this PC:

| Operation | Time | Bound |
|---|---:|---|
| All selected error groups | 0.328s | 50 rows,35,062 bytes |
| Auth filter | 0.250s | 50 rows |
| Both-types cohort | 0.266s | 50 rows |
| Custom period | 0.266s | 50 rows |
| IP column options | 0.375s | 100 values,hasNext |
| Prepared export read | 1.000s | all26k scalar rows,100/page |

Export timing is server-side preparation/paging, not a promise of XLSX ZIP speed
on user hardware. The large temporary-test process was stopped only after its
final success/fingerprint output while the Windows temporary cleanup lingered;
all test assertions completed. Actual user DB performance is not measured here.

## Обновление docs/specs

Feature073 complete, ADR-0078, AGENTS/context-map/implementation-log and centralized
module help updated. No source/schema/rule migration or original-file reimport.

## Риски / применение

Update the complete project, wait for current saves/jobs, restart Python runtime
and reopen the tool. F5 alone does not load new Python code. Existing DB is retained;
prepare adds only a derived partial index of the two error statuses. Do not delete
the DB or reimport SR/JSON/logs for this feature. Device+type histories and UTC date
limitations are explicit; absence of errors is not current availability proof.
