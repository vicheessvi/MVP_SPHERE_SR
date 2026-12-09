# ADR-0077: Shared isolated firmware analytics

Date: 2026-12-09. Status: accepted by administrator requirements; implemented.

## Context

Firmware screen previously displayed successful observation history with seven
columns. Administrator requested project-style header filters, hidden optional
metadata/wrench toggles, clickable rings and all-row XLSX, and explicitly confirmed
one row/current SR device with device-based denominators.

## Decision

1. Reuse shared readonly version engine/view through explicit project/firmware kind,
   but separate controller instances, filters, visibility, caches and cancellation.
2. Firmware reads only typed Firmware.Version from preserved safe payload, independent
   of project content; generic currentVersion/latestVersion, project aliases remain
   project-only. All current SR types including unclassified are eligible. No source
   rewriting, new import/network/vendor API, ID/rebinding or classification changes.
3. Source selection precedes pair selection. Latest readable firmware compares with
   prior complete firmware read; latest missing/failed retains last-known/date but
   unknown comparison and visible actual status. One value is not unchanged.
   Equal-time same firmware/different project is not a conflict. Firmware four-part
   .0 names remain intact; balanced build parentheses/associated marker ignored for
   display/grouping, originals and source references remain unchanged.
4. Domain/category/maker/model/location/address cascade uses current metadata and
   normalized manufacturer key/raw label. Four whitelisted header options use literal
   search and pages<=100, own filter excluded, other conditions retained.
5. Common SVG rings show changes/categories/versions with one selected-device scope.
   Fixed palette data attributes/styles keep legends CSP-safe; no CSP relaxation.
   Left wrench toggles location/address/MAC default hidden, local DOM/session state
   only. Table minimum width uses stylesheet/data state, not inline style attributes.
6. Firmware XLSX has own captions/mapper, all selected rows, hidden metadata,
   summary/conditions/provenance, literal cells, Worker ZIP/progress/cancel. Server
   binds kind from route; prepared key/signature includes kind so equal export IDs
   cannot collide/close another module. Release main read lock and final revision
   verification unchanged. Two active contexts is resource protection, not row/DB cap.
7. New readonly firmware-* query names plus native/manual app dispatch reuse existing
   static files/Worker. Legacy generic APIs/helpers retained, not used by new screen.

## Validation / consequence

Synthetic unit/parity, all categories and firmware-only sources, source fingerprints,
failure/partial/duplicate/late/replacement, normalized aliases, four header filters,
ring↔table↔XLSX agreement, cancellation/revision and same-ID export kind isolation.
Real isolated DB/API/browser and file://; project regression preserved and operational
polling/actions not expanded. Scale 26k devices +1m unrelated events, bounded pages.

Existing stored projections suffice; no DB migration/original-file read required.
Update complete project and restart Python after saves/jobs. New screen shows latest
device state, not every historical transition; administrator chose that scope.
