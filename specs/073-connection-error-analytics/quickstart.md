# Validation — 073

1. `node scripts/test-connection-errors.js` and `python -m unittest python_tests.test_connection_errors -v`.
2. `node tests.js`, `node scripts/validate-reference.js`, full Python unittest suite.
3. `python scripts/check-connection-errors-ui.py` (synthetic isolated DB + headless
   browser; optional `--scale --events 1000000`). No user originals/devices.
4. Open Ошибки при подключении: verify6 base headers,9 filter buttons after switches,
   separate cases/devices, three clickable rings, unified filtered XLSX.
5. Verify long options/search/paging/Escape/focus, hidden active filters, zero rows,
   retry/stale/cancel/module switching; file:// stays session-only and offline.
6. XLSX includes all rows and Локация/Адрес/MAC, summary/conditions/provenance; text
   beginning `=` remains literal. Compare DB source fingerprint before/after.
