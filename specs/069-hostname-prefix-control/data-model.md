# Data model

- **Policy**: schemaVersion, ruleVersion, caseSensitive=true, trimOuterWhitespace,
  prefix per seven categories, approved canonical sources/legacy paths per transport.
  Extron additionally declares allowResultEnvelope: one-level string result with
  optional object meta; applies only to approved Host Name/Model fields, not URIs.
- **Name observation**: schemaVersion=1, meaning=network_hostname, status read/empty/
  unavailable, value string or null, source enum, observedAt optional normalized UTC.
  Read requires nonblank string, empty requires explicit blank string; invalid type,
  missing source or failed read cannot become empty. Host Name only, no Site Name.
- **Latest candidate**: logical deviceId, pollingResultId/source file/checksum,
  chosen acquisition timestamp, basis confirmed/limited/unknown, parse/match/read status.
- **Audit result**: requiredPrefix, ruleVersion, state correct/prefix_missing/missing/
  unconfirmed/not_supported, bounded reason/source/value, selected timestamp and basis.
  non_target is derived prefix_missing+missing; it is not a third stored state.
- **View**: denominator, counts including grey groups, optional per-category totals,
  rows <=100, total matching drilldown and hasNext. Current SR only, no Учёт restriction.

Transitions are derived at read time: new snapshot changes selected observation;
policy update changes versioned assessment without source rewrite; future confirmed
contract changes eligibility/source mapping without new routes.
