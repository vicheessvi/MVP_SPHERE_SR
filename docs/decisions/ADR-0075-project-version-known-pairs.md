# ADR-0075: Известные версии и единые типы контроллеров

Date: 2026-12-09. Status: accepted by administrator requirements; implemented.

## Context

Feature070 выбирала последний результат до проверки чтения. Ошибка/отсутствие
Version скрывали ранее известную версию. Администратор отменил эталон, историю
отдельным режимом и First sector; потребовал global main/child и header filters.
Уточнил: сравнение ПО УСТРОЙСТВУ независимо от имени проекта; last-known с реальной
датой сохранять и до выбранного периода. Классы SR могут быть русскими.

## Decision

1. Last two accepted known effective-time groups per device до upper bound.
   Equal-time conflicting group непригодна, не случайная копия. Lower bound только
   withinPeriod; старое current не выдаёт изменение в выбранном периоде. Singleton
   known current + unknown comparison. No first/reference/latest-history UI.
2. Exact manual projectVersion; firmware display strips balanced parenthetical
   details without rewriting original data. Unknown comparison и unknown version
   независимы, version rings всегда 100% своей выборки.
3. Global controller label Главный; child_controller — Дочернее устройство +
   Тип/Тим Контроллер. Technical controller/device aliases supported. Classification
   mutually exclusive, no second inventory row. Existing strong IDs и legacy
   fallback identity components retained. No merge of ambiguous identities.
4. Existing Extron transport catalog binding for child JSON only. No new vendor
   endpoints/management actions. Accepted child binds controller-family JSON only
   after existing IP/identity/category guards. Old rejected records not auto-healed.
5. Atomic idempotent derived category update only; original payload/checksum/ID
   untouched. Operational/inventory response category/capability reflects new type.
   Host Name child uses VAC and same transport, narrow accepted historical key alias.
6. Six fixed header filter dialogs, search/page <=100, own filter excluded from
   options, other constraints retained. Overlay outside scrolling table, keyboard,
   Escape/outside/focus, abort/revision/intent guards. IP/MAC/location metadata-only
   queries skip chronology when no version/comparison constraint needs it.
7. Table/rings/XLSX share all applied filters. Own-thread prepared scalar export,
   release source read-lock, fixed revision/asOf, final verify/literal strings/
   incremental sheets/Worker ZIP/cancel unchanged.

## Consequences / validation

No source reimport/network required for saved accepted project versions or derived
types. Restart Python runtime after completed saves/jobs; existing DB retained.
Unknown or rejected bindings remain explicit and require a new explicit import/read,
not an analytics network request. Newest bad Host Name still remains unknown:
last-known override applies only to project-version control, not Host Name rules.

Paired JS/Python tests, localized/legacy no-duplicate SR and child JSON routing,
source immutability/idempotent migration, 6 popovers and matching literal XLSX,
real isolated DB/API/browser/file://, 26k controllers +1m unrelated events.
