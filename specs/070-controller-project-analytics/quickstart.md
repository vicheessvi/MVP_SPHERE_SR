# Validation guide

1. Shared JS/Python fixtures: current main/child roles including category=other,
   unknown/contradictory roles, other equipment and historical SR exclusions.
2. Version observations: scalar/result/numeric, failures and read-part proof,
   empty/missing/conflicts, equal-time duplicates, late import and unknown time.
3. Latest/history: before-period predecessor, latest-before-firmware selection,
   no old-success fallback, first separate from unchanged, MAC separator searches.
4. Model baseline: match/different/unknown, require model, clear on model change.
5. Real isolated API/SQLite/browser with temporary admin/workspace: all filters,
   required columns/order/current SR metadata, rings/clicks/latest/history/paging.
6. XLSX >100 rows: Data/Summary/Conditions, fixed revision/source/period, literal
   formula-looking strings, progress/cancel and source-change abort.
7. Route project→firmware→hostname→upload and file:// manual SR+JSON: no cross-state
   pollution, no hidden network or changes to operational plan parameters.
8. Scale 26k controllers + large JSON history + unrelated events: bounded responses,
   indexed time seeks, unchanged records fingerprint, no original-file reread.
9. Full JS/Python/reference/syntax/safety checks. Update whole project and restart
   runtime after active jobs/save complete; do not delete the working database.

No real device, source credentials or user's working database belongs in these tests.

## Executed validation — 2026-12-08

- `node tests.js`: 265/265; `python -m unittest discover -s python_tests -q`:314/314.
- `node scripts/validate-reference.js`:25 modules/cards; syntax/compile/diff passed.
- `scripts/test-project-versions.js`: shared policy/reference, current/previous,
  actual JSON import, baseline/mode/drilldown, all205-row XLSX, literal formulas,
  worker sheet-capacity simulation/descriptor rejection, cancel/late source verify,
  stale earlier role intent cannot overwrite the latest choice.
- `test_project_versions.py`: SQL/reference parity, source fingerprint, wrappers/
  types/precision/read proof, pre-period predecessor, latest-before-firmware,
  rejected child guard, stable replacement ID, prepared scope reuse/close,
  native publication while scope open in owned DELETE-mode DB, stale revision verify.
- `check-project-versions-ui.py`: real isolated authenticated API/SQLite/Chrome,
  240 controllers, all requested columns/role/domain/MAC/model/reference/period/
  firmware, page2/page3, rings, latest/history,240-row XLSX/cancel; file:// SR+JSON
  import includes bound child category=other. No vendor calls or record changes.
- Test contexts block external HTTP. Environmental Kaspersky web injection is
  recorded as blocked, not an application request or a production security change.
- `--scale --events 1000000`:26k controllers/39k observations, ~4.0s latest/~3.3s
  history/~1.8s subset, ~44KB response, unrelated events never part of project scope.
  Final26k export check: ~6.1s total including preparation, later SQL pages~0.56s
  combined. Fingerprint unchanged. Measurement is not a product/data limit.
- Python loopback/browser checks require normal local-socket permissions. Playwright
  is development-only; production remains installed Python3.11+ stdlib.

No Git commit/push is implied by validation. Full project + runtime restart applies
the change without deleting/reimporting the working database. Rejected historical
bindings are not repaired by guessed IP.
