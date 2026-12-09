# ADR-0078: Readonly interactive connection-case analytics

Date: 2026-12-09. Status: accepted administrator requirements; implemented.

## Context

Administrator requested header filters, live rings, XLSX and optional metadata
columns like project/firmware modules. Explicitly retained one device+error-type
row with case count, not one row/device; case/device units must remain separate.

## Decision

1. Dedicated connection engine and controller. Reuse current-SR metadata/time
   helpers and pure ring/wrench/literal workbook widgets, not version semantics.
2. Only existing stored auth/network statuses with accepted current SR ID bindings.
   No raw error inference, processing-error promotion, IP reassociation or vendor
   requests. Count stored attempts; do not collapse different attempts by time/body.
3. Apply selected UTC period before grouping. Trusted observation time, otherwise
   limited valid file time. Never importedAt. Undated cases explicit/all-period only.
   Deterministic last source by time/strength/key. History is not current health.
4. Nine whitelisted header filters, literal option search/pages<=100, count exact/
   range. Current SR metadata cascade bounded. Draft controls survive disabled
   pending selects; abort/epoch/revision checks reject late responses and navigation.
5. Same selected rows for all visuals/export. Error ring counts cases; exclusive
   auth_only/network_only/both cohorts and category ring count unique devices.
   Cohorts are relative to selected rows, not an unfiltered-history assertion.
6. Table exact title, left wrench switches3 default hidden. Visibility local DOM
   session-only, no filtering/query/storage mutation. Full XLSX always includes all
   metadata, rows, summary/conditions/last-source provenance; literal text, local
   Worker, progress/cancel/final revision check. No partial download after abort.
7. Force trusted connection namespace in read_model/prepared manager; same-ID
   cross-module scopes cannot collide/close each other. Owning thread, released
   main read lock, idle cleanup/admin/Origin/CSRF preserved. Resource guard2 is not
   a database/row limit. New partial error-only index, no source/payload migration.
8. Native DB-first pages; file:// reference over already imported session only.
   Legacy generic API/helpers retained. Operational polling/actions untouched.

## Consequences / validation

No original reread/reimport required. Update complete project/restart Python after
current saves/jobs; existing normalized evidence is sufficient, derived index only.
Synthetic unit/parity/browser/native/file/XLSX/scale/fingerprint and existing
project/firmware/operational regression checks; no live user devices/DB accessed.
