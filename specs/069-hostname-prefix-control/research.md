# Research

## Confirmed sources and empty evidence

Decision: Extron approved paths are webBlocks.LAN Settings.Host Name and mirrored
Device Info.Host Name (`mvp_runtime/adapters/extron.py`). `_first_defined` discards
empty strings before `_compact`; preserve explicit direct string presence for new
observations. Missing old property/null/error is unknown, not empty. Reject conflicting
approved values; do not broaden recursive deep_find in analytics.

Alternatives rejected: treating any absent property as empty; scanning arbitrary
hostname-like keys/resources; adding unverified vendor requests.

## VCS

Decision: no network Host Name source found in current Huawei/Polycom projections.
Site Name/System Name do not qualify. Administrator explicitly selected network name
only and separate unconfirmed status, so existing VCS remain visible but not graded
without source evidence. Strict upper-case VAC-/VKS- also explicitly confirmed.

## Time

Decision: existing app `capturedAt` is file.lastModified (`resolvePollingResultTimestamp`),
whereas observationAt/source preserve payload capture/uptime observation. Host audit
uses its own acquisition basis, with labelled limited file-time fallback when no
payload basis exists. Sort the resulting effective times (confirmed basis only
breaks a tie); do not globally rank every old payload above newer legacy failures.
Never order by importedAt; never success-filter candidates first.
Do not silently change other modules' ordering. Matching latest duplicates collapse;
contradictory latest evidence is unknown.

## Registry/navigation

Decision: buildNavigation already groups arbitrary parents. Add independent Host Name
expansion/action; preserve Equipment lifecycle. buildInventoryRoutes currently accepts
all category descriptors: restrict it to renderer=inventory so new children don't
become Equipment routes. Both app DB render paths must preserve descriptor.category.
Filters need a host profile at initial and async facet render sites.

## Scale

Decision: only current SR and latest pollingResults participate. Use narrow partial
acquisition indexes and TEMP scalar scopes; events/log history never enters this query.
UI gets aggregates and <=100 rows. Avoid SQLite LIKE for strict prefix: classify with
case-sensitive startsWith/startswith, do not lowercase name as old diff normalizer does.

## Shared policy

Decision: one local JS wrapper contains a marked valid-JSON data region for Python
json.loads and browser/Node loading. No JS execution by Python. This avoids duplicate
prefix declarations and avoids forbidden file:// JSON fetch dependency/build runtime.
Future sources register by contract transport, not per-model lists in the audit UI.

Research phase used two read-only agents as required by speckit-plan; main agent
reviewed skill/constitution itself. No files/devices were modified by research agents.
