# Research

## Shared explicit kind

Decision: common engine with project/firmware kind, generic currentVersion and
latestVersion; legacy projectVersion/latestProjectVersion aliases only for project.
Rationale: preserve project schema/logic without duplicating popup/export lifecycle.
Alternative: copying the controller/SQL engine rejected as divergence-prone.

## Firmware source and scope

Decision: Firmware.Version only, scalar/strict one-level result, firmware_name
cleanup; no project_version_value trailing .0 stripping, no project dependency.
All current SR categories plus unclassified, derive child consistently in reference.
Firmware signature ignores project fields, complete-read proof depends on firmware.
Firmware SQL compact only firmware subtree; no unsafe legacy fw string fast path
which could hide conflicting originals. Project fast path/declined conflict fix untouched.

## UI and boundaries

Decision: two separate controller instances in db-views, mode-specific metadata
dimension/category, four firmware header filters, shared local-only wrench toggles.
app dispatch/manual route/panel-update guards include firmware. Old firmware helper
may remain for compatibility, but new screen uses bounded dedicated queries.
Reuse existing shared files/registered Worker, no new static loading dependencies.

## Export isolation

Decision: server binds kind from query name. Prepared key/signature includes kind;
same exportId cannot close or reuse another module scope. Fixed workspace/revision/
asOf, owning-thread SQLite TEMP scalar scope, pages<=100 and final verify preserved.
Firmware XLSX has its own captions/current firmware fields, full hidden metadata.

## Evidence

Two readonly research agents confirmed exact integration points in project_versions,
project_exports, read_model, project-version-view/audit, db-views and app. No source
or device changed. Existing firmware UI used all history and lacks category scope/
header/ring/export controls; project selector excluded noncontrollers, so parameterizing
the source alone is insufficient. No unresolved technical unknowns remain.
