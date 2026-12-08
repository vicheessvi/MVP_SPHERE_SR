# Data model

- Controller category: controller (Главный), child_controller (Дочерний).
  Source class/type неизменны; derived scalar and response-only override.
- Pair: device, snapshotId/at/timeBasis/projectVersion/firmwareVersion,
  previousSnapshotId/previousAt/previousVersion, withinPeriod, readState/change.
  Один accepted full read даёт known current, unknown comparison.
- Filter state: metadata/role/period, firmwareVersion, projectVersion,
  previousVersion, change, ip, mac. No reference or mode.
- Column request: whitelist column, literal query, page/size; options value/label/count.
- Revision: derived category migration atomic and idempotent; bumps data revision
  only for changed scalar metadata, source checksums and IDs stable.
- Export: fixed revision/asOf, own-thread TEMP prepared scope, page <=100,
  literal cell strings, final verify/cancel. No source mutation.
