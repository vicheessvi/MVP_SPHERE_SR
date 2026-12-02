# Validation guide

1. Run isolated unit/reference tests for Host Name policy/readers/selector and the
   usual JS/Python/reference suites. All data synthetic; no live devices.
2. Start the isolated browser harness with temporary admin profile/SQLite. Verify
   new module + seven children, independent Equipment expansion and responsive layout.
3. Extron: VAC-ROOM correct; ROOM/vac-ROOM/VKS-ROOM/VAC_ROOM prefix_missing;
   explicit blank is missing; no JSON/failed last read/omitted or null field unknown.
4. VCS: Site Name/System Name VKS-ROOM alone still unconfirmed; never a false correct.
5. Filter one domain and model; click each ring/subgroup and compare rows/counts.
   Grey groups explain residuals; non_target equals its two causes. No new job/request
   to any equipment during these actions.
6. Import older/duplicate/new failed observations and verify latest acquisition ordering,
   no old-success fallback and no doubled inventory. Conflicting same-time data unknown.
7. Benchmark 26k devices with many unrelated events; inspect plan for latest index,
   verify published records unchanged and UI paging, no source files reopened.
8. In file://, equivalent manual-session fixtures give the same rule outcomes without
   network polling. Deployment requires complete project and Python restart, not F5;
   do not delete/reimport the working database for the new read view.

This module controls names from files. It does not rename devices, check DNS, or
replace VCS network name with Site Name/System Name.

## Executed validation — 2026-12-02

- `node tests.js`: 264/264.
- `python -m unittest discover -s python_tests -q`: 298/298 (isolated loopback
  tests require normal local-socket permissions, no real equipment).
- `node scripts/validate-reference.js`: 25 modules / 25 help cards.
- `python scripts/check-hostname-ui.py`: real authorized API/SQLite/browser and
  file:// manual SR+JSON; all seven categories, domain/model/location, ring/status
  clicks, pages50, wide/420px. Source records/revision unchanged, no vendor/job calls.
  Playwright is a development-only dependency (`SPHERE_PLAYWRIGHT_MODULE` may point
  to the installed development module); end users do not need Node/Playwright.
- `python scripts/check-hostname-ui.py --scale --events 1000000`: 26k current
  devices/latest records + unrelated events. ~4.6s full / ~2.3s one domain,
  <=32KB response, <=50 rows, covering latest index, records fingerprint unchanged.
  Final chronology query rechecked with 26k and `--events 0`: ~4.5/4.6/2.3s.
- Syntax/compile/diff checks passed; added-line/new-file secret/IP/artifact scan:
  no secret material, unexpected infrastructure IPs or generated runtime artifacts.

No live device connection and no production data were needed. Git publication is
performed separately on explicit administrator request. Extension hooks are absent.

Follow-up result-envelope-fix: shared fixtures include 14 wrapper cases; current
producer is tested with meta/result resource responses and URI/request guards.
UI harness imports wrapped fields and opens existing wrapped SQL records. Latest
regression: JS264/Python301, 26k wrapped records ~5.2/4.9/2.5s, <=33KB response.
