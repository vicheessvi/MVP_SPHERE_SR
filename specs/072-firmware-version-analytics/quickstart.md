# Validation guide

1. `node scripts/test-firmware-versions.js`: all categories, firmware-only sources,
   source normalization/unknown/latest-failure, four filters, toggles, full XLSX.
2. `python -m unittest python_tests.test_firmware_versions -v`: SQL/reference parity,
   bound routes, cached export kind separation and source fingerprints.
3. Existing `node tests.js` / `python -m unittest discover -s python_tests -v` and
   `node scripts/validate-reference.js`: project and operational regression guards.
4. `python scripts/check-firmware-versions-ui.py`: isolated synthetic DB/API/browser
   and file://, header/ring/filter/XLSX agreement, project↔firmware isolation, no vendor.
5. Same harness `--scale --events 1000000`: 26k devices, <=100 response, no event
   dependence/source changes; prepared all-row export and display no-query behavior.
6. User update: finish saves/jobs, replace full project, restart Python runtime;
   keep existing workspace DB and originals, no reimport/network required.
