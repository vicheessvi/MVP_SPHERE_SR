# Validation guide

1. `node tests.js` and `node scripts/validate-reference.js`.
2. `node scripts/test-project-versions.js`: known+late fail, singleton, pair,
   period carry-forward, firmware, six filter fields, XLSX and stale intent.
3. `python -m unittest discover -s python_tests -v`: SQL parity, derived migration,
   source hashes/ID stable, child synthetic read-only routing and existing guards.
4. `python scripts/check-project-versions-ui.py`: isolated synthetic DB and
   file://, six header popovers/search/clear/Escape, unified table/rings/XLSX.
5. Same harness `--scale --events 1000000`: bounded response, 26k controllers;
   original payload fingerprint unchanged, no vendor network.
6. User installation: wait save/jobs, replace project code and restart Python
   runtime; existing DB prepares derived metadata without original JSON/XML reads.
