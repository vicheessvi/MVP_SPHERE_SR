# SpecKit-lite hotfix: project scope read failure

2026-12-09; administrator reports persistent «Расчёт не подтверждён», urgent fix.

Reproduced: valid stored JSON record with normalizedData containing a legacy error
string (or empty string), rather than an object. json_extract yields unquoted SQL
text; passing it to json_each raises malformed JSON, translated to db_query_failed.
One record aborts the whole device scope. No actual user DB is available in this
workspace (no locator); do not claim independent confirmation of the user's dataset.

Fix: narrow source document is the normalizedData object only; other JSON types
become unavailable for assessment. Preserve the original record/payload/checksum,
actual latest failure and known predecessor; unknown comparison, never unchanged.
Malformed database JSON/corruption and other errors are NOT silently swallowed.
No schema/index migration, reimport, network requests or vendor changes.

UI: allowlisted safe error code/HTTP status, targeted runtime/revision/timeout
guidance, no raw exception strings, filters and explicit Retry remain available.

Acceptance/tests: legacy text/empty/null/list/bool/number/object shapes do not abort
other devices or firmware view; failed latest stays visible and last-known retained;
source fingerprint unchanged. Mock API error code visible/raw marker absent; Retry
recovers. Native browser fixture includes legacy error record; existing regressions.
