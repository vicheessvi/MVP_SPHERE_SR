# SpecKit-lite — controllerConfig project version / latest poll

2026-12-09; follow-up requested by administrator after db668fe.

Goal: read projfilevers from the device's own controllerConfig when Project Info
Version is absent; restore producer duplication; expose latest poll even on failure.

Scope: existing Extron reads only, fixed safe payload paths and one-level result
containers, JS/SQL parity, current SR binding, shared filters/table/rings/XLSX.
No arbitrary recursive search into other connected devices, new endpoints, device
writes, source JSON/DB payload rewrite, old rejected rebinding, or separate
Version/version conflict fix (explicitly declined by administrator).

Acceptance:
- Old/new direct and meta/result controllerConfig yield a project version and
  source path, with producer-compatible project version formatting.
- Existing usable Project Info.Version takes priority; fallback never turns
  a transport/schema/read failure into a successful poll.
- Latest poll time/status/file are always visible. Compare readable latest
  project data against prior complete read; latest missing version gives unknown
  comparison while retaining last-known version and its true source date.
- Collector duplicates existing controllerConfig.projfilevers into Project Info
  Version without new reads, including supported wrapped/nested responses.
- SQL projections/pages remain bounded; no source/event-history restore or new network.

Checks: failing regressions first; projection/import retention; producer mocked
requests; JS/SQL parity, latest-failure/no-value and value-present; XLSX and browser;
existing regression suites and synthetic scale.

Risk: a field already discarded by an earlier import projection cannot be recovered
from SQLite alone. Report that case; do not invent values or silently reread files.
