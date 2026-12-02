# Local view / observation contract

Existing protected POST `/api/workspace/db`, action=view, name=hostname (category
children) or hostname-overview (seven-category overview). Existing session/admin,
Origin/CSRF and workspace revision gates apply. No polling action is reachable here.

Filters: current forced yes, category from child (seven allowed), domain, manufacturer,
model, VIP, search, locationId, address, hostnameGroup. Groups: all, correct,
non_target, prefix_missing, missing, unconfirmed, not_supported. Group affects table,
not the denominator or aggregate counts of metadata filters. Pages <=100.

Response: revision/page/pageSize/hasNext, ruleVersion, caseSensitive, denominator, counts,
seven category summaries, rows with id/name/manufacturer/model/ip/mac/domain/
location/address, reported Host Name, required prefix, state/reason/source, timestamp/
basis, selected snapshotId/filename. Only bounded safe fields, not source payloads.

Optional polling JSON hostName observation uses network meaning, read/empty/unavailable,
safe source enum and string/null value. Only declared source for the selected ordinary
transport is accepted. New Extron observation consumes existing dynamic Host Name read;
ordinary polling URLs/model/TLS/auth/write behaviour and selected-only mode unchanged.

Extron legacy Host Name/Model may be a direct string or one-level object
`{"meta":{...},"result":"..."}` (meta optional). Only string result is consumed;
metadata URI is never a name or request target. Additional error/unrecognized
keys, null/nonstring result and conflicting values remain unconfirmed. Existing
explicit unavailable typed observation still blocks a legacy success fallback.
