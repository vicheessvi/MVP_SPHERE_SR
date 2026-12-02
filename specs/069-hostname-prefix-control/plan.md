# Implementation Plan: Host Name и контроль префиксов

**Branch**: `codex/secure-local-runtime` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

## Summary

Readonly модуль с независимой группой навигации и семью категориями. Текущие
устройства SR, последнее наблюдение сетевого имени, строгие VAC-/VKS-, отдельные
unknown/not-supported. Shared policy, общий каталог контрактов, SQL aggregates и
страницы; file:// reference fallback без сети. Site Name ВКС запрещён как замена.

## Technical Context

**Language/Version**: Python 3.11+ stdlib, HTML/CSS/Vanilla JavaScript.
**Primary Dependencies**: существующий SQLite/loopback runtime; без новых пакетов/CDN.
**Storage**: существующие безопасные pollingResults; additive partial indexes и TEMP
scalar scopes, не копия JSON/логов и не новая история снимков.
**Testing**: unittest, Node regressions/reference, isolated Playwright + real Python/SQLite.
**Target Platform**: Windows/browser; installed Python; file:// manual session fallback.
**Project Type**: локальный web-инструмент.
**Performance Goals**: 26k текущих устройств, bounded pages <=100, responsive navigation,
измеренный synthetic benchmark; миллион событий не читается для этой аналитики.
**Constraints**: no vendor requests/writes/DNS, no older-success fallback, no secrets.
**Scale/Scope**: семь категорий; обычные Extron JSON и 15 ВКС-контрактов (network name
в них пока не подтверждён), автоматическая eligibility через общий каталог.

## Constitution Check

До исследования — PASS: I источники неизменны; II только связанный deviceId/current
SR и проверка модели/контракта; III case-sensitive policy с версией; IV отсутствие
чтения/ошибка/конфликт не становятся empty; V prefix compliance не network health;
VI только локальные данные, существующий admin/Origin/CSRF, без credentials/raw.

После design — PASS. Новые поля — safe observation сетевого имени из уже прочитанного
Extron resource, не расширение endpoints/transport. Hostname acquisition selector
отдельный: существующие mtime-based сравнения/модули не меняются. Unknown остаток
виден в denominator; source model списки в UI не дублируются. Отклонений нет.

## Project Structure

```text
runtime/hostname-policy.js       # JSON data region: shared version/prefix/source policy
runtime/hostname-audit.js        # pure reference classifier/readers/latest + file fallback
mvp_runtime/hostname_audit.py    # same policy; compact SQL eval/query helpers
mvp_runtime/read_model.py        # narrow indexes and hostname views
mvp_runtime/adapters/extron.py   # preserve explicit empty; safe observation, same requests
product-catalog.js               # parent/seven children/help/renderer registry
app.js                          # independent nav state, safe projection, route wiring
runtime/db-views.js              # host filters/table/rings/overview via bounded queries
styles.css                      # responsive host audit view
index.html, tests.html           # local modules
mvp_runtime/server.py, launcher.py # static/required scripts only
python_tests/test_hostname_audit.py
scripts/test-hostname-audit.js
scripts/check-hostname-ui.py, scripts/check-hostname-ui.js
```

## Design and sequencing

1. Single policy data region (valid JSON between fixed markers in local JS wrapper):
   Python parses JSON, never executes JS; browser file:// can load the same declaration.
   Prefixes, strict case, ruleVersion, approved sources by transport live here.
2. Resolve ordinary polling eligibility through shared catalog (generic Extron does
   not gain an accidental knownModel restriction). A source mapping is part of a
   future contract; no manual model list in this module. Unsupported JSON transport
   and supported JSON without network-name evidence are different grey groups.
3. New Extron projection preserves a directly read string `hostName`, including "",
   before `_first_defined` can discard it. Optional canonical hostName observation
   has network meaning/source/status; no new request. An explicit failed observation
   does not fall back to another legacy property or old snapshot.
4. Legacy Extron reads only two approved Host Name paths, no recursive keyword
   search. Disagreement/type/null is unconfirmed. VCS site/system-name is never read.
5. Each candidate uses confirmed observation/acquisition timestamp already stored
   from its payload, otherwise file modification time with limited basis; never
   importedAt. Effective time orders candidates; confirmed basis breaks a time tie,
   but an older successful payload cannot hide a newer failed legacy file.
   It selects before checking success. Equal latest timestamps with
   conflicting names/statuses are unconfirmed, matching duplicates count once.
6. SQLite materializes compact latest candidates/results for filtered current SR
   only, aggregates before status drilldown, returns <=100 rows. Partial expression
   indexes scoped to pollingResults prevent per-device full-history scans. No event
   rows or source-file rereads. Missing timestamp is unconfirmed.
7. JS reference uses identical policy/fixtures for file://; DB mode never restores
   the polling history into the browser. Root overview shows seven category cards;
   children use own filter state, table and clickable counts/rings.
8. Equipment navigation/route registry remains unchanged in scope; new parent has
   independent expansion. Preserve descriptor.category rather than overwriting it
   through the Equipment-only inventory map.

## Complexity Tracking

No constitution violations. Two classifier implementations are justified by DB-first
runtime and existing manual fallback; one shared policy and parity fixtures guard
drift. No framework, package, persistent source copy or vendor action is added.
