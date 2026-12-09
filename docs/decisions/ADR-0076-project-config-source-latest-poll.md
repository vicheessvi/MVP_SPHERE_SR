# ADR-0076: controllerConfig version fallback and visible latest poll

Date: 2026-12-09. Status: administrator-requested follow-up to ADR-0075.

## Decision

Project Info.Version remains primary. If unavailable, read projfilevers only from
own controllerConfig at approved root/webBlocks/Project Info/TLP Project paths.
Scalar and bounded result containers supported; no recursive search in connected
devices or arbitrary payload branches. Producer's existing four-component trailing
.0 presentation rule applies consistently to project sources and version filters.
No new version ordering/up-/downgrade interpretation.

Latest poll time/status/file/value is additive, not hidden behind an older success.
If the latest matched/parsed JSON contains a readable value, compare it with the
preceding complete read, even if overall polling failed; mark that value partial
and retain actual failure status. A failed poll never becomes a successful read
solely through this comparison. With no fresh version, keep last-known/source date,
but comparison is unknown. Administrator explicitly approved this presentation.

Existing Extron producer selected an empty direct controllerConfig before a usable
nested TLP configuration and did not decode its result container. Synthetic full
request reproduction demonstrates a missing Project Info.Version despite an
available nested projfilevers. Fix selects usable own config, unwraps metadata
only against already selected exact bundle resource URI, and duplicates the safe
leaf into Project Info.Version and Project Info.controllerConfig.projfilevers.
Network resource set/auth/model/TLS/write policy unchanged. No live-device diagnosis
is claimed without the actual failing file/device.

## Storage/performance

Existing preserved fields are reevaluated read-only with narrow SQL projections;
no raw JSON/DB payload/checksum rewrite or log/SR reimport. Root config leaf is now
retained for new explicit imports; if an older projection discarded it entirely,
SQLite cannot reconstruct it: explicit original JSON recheck is needed for those
records only. Never invent data or automatically reopen original files.

Small repeated scalar assessments use a bounded ephemeral LRU. Larger assessments
are still fully evaluated, not dropped. Limits apply only to cache reuse, not
database size or analysis scope. Pages/prepared export/revision/literal XLSX
safeguards remain. New fields are scalar and provenance joins use only page keys.

## Out of scope

Administrator explicitly declined the separate conflicting Version/version fix.
No new vendor API, device writes, IP-based rejected-record healing or full browser
history restore. Host Name latest-failure semantics remain unchanged.
