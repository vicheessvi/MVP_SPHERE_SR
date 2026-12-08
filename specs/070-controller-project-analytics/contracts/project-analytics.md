# Protected local query contract

Existing POST /api/workspace/db action=view, same session/admin/Origin/CSRF/revision
gates. New names project-analytics and project-facets. No new network capability.
Legacy project-versions query remains compatible; new renderer uses new names.

Filters: controllerRole all/main/child, domain/manufacturer/model/VIP/locationId/
address/search, period all/today/7d/30d/custom (+ explicitly supported longer preset),
dateFrom/dateTo, asOf, firmwareVersion, change all/changed/unchanged,
referenceProjectVersion (requires model), referenceGroup all/match/different/unknown,
projectVersion drilldown, mode latest/history. Safe bounded values only.

project-facets returns cascading SR metadata options and normalized selected values.
Firmware options come in project-analytics for the chosen mode/period before firmware
filtering, avoiding a second full observation calculation just to load a dropdown.
Outer scope/mode changes clear the firmware choice until the new options arrive.
Role is module-only; child records are not excluded by global category=other.

project-analytics returns ruleVersion, period/asOf, scope denominator, selected
device/observation counts, latest change/reference/version/role groups, rows<=100,
total/hasNext. Each row has mandatory SR columns in requested order, snapshot
status/reason, current/previous project versions and source/time basis, firmware,
reference value/result and duplicate metadata. No raw payload or metadata URI.

Latest chooses snapshot before firmware/success tests. Previous known version is
computed before row filters and may be before period. Explicit unknown groups are
not folded into unchanged/different. Rejected bindings are never recovered by IP.

Export uses same mode/filters plus fixed revision/source/asOf for every page;
format XLSX local only, all strings literal, cancellation cannot issue vendor work.

Prepared export names: project-export (same filters plus non-authorizing correlation
exportId), project-export-verify (fresh revision before download) and
project-export-close (close scalar TEMP context). Close accepts stale revision for
cancel, but same workspace/session/admin/Origin/CSRF still required. Each owning
SQLite connection stays on one daemon thread; source read transaction is released
after scalar freeze. Idle120s/source switch/server close clean up. Two concurrent
contexts are a resource bound, not a row/database limit. Every page<=100; XLSX
worksheet capacity creates additional sheets instead of silently cutting rows.
