# Read model and UI contract

Authenticated POST /api/workspace/db keeps existing admin/session/Origin/CSRF gates.

Firmware readonly names: firmware-analytics, firmware-facets,
firmware-column-options, firmware-export, firmware-export-verify,
firmware-export-close. Handler binds analysisKind=firmware; project names bind project.
Options whitelist change/currentVersion/previousVersion/ip, literal search, <=100.

firmware-analytics: one row/current SR device, currentVersion/firmwareVersion,
previousVersion, latestVersion/latestAt/latestStatus/latestFilename, source/provenance.
Summary changes/categories/versionGroups counts unique selected devices; denominator
after applied filters. Unknown comparison and unknown firmware independent.
Project aliases are not populated with firmware values.

Metadata cascade: domain/category/manufacturer/model/location/address, search+VIP;
normalize unavailable descendants before data query. Current/previous versions use
firmware name validation, retain real four-component .0 versions.

Firmware UI exact table title Анализ версий прошивок, four icons right of headings,
wrench left, optional fields default hidden; toggles local DOM only. Separate mode
instances and data-version-kind marker prevent stale response/navigation mixing.

XLSX all filtered rows, complete hidden metadata, summary/conditions/source refs;
literal cells, fixed revision/source/asOf, progress/cancel. Prepared kind identity
separate; close tolerates stale revision but not workspace/auth mismatch.
