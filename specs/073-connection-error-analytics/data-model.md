# Data model — 073

- CurrentDevice: stable id, current SR name/model/category/domain/maker,
  ip/mac/locationName/address/VIP. Только принятая existing binding.
- Case: stored pollingResult status auth/network; effectiveAt (trusted observation
  else valid limited file time), basis; source record key. Не importedAt.
- AggregateRow: device+status, cases, lastAt, unknownDateCases, deterministic
  lastRecordId/file/checksum/sourceRelativePath; current SR metadata.
- Selection: metadata/search/VIP/period + deviceId/model/IP/lastDate/status/cases
  range/locationId/address/MAC + exclusive device cohort. All string whitelist.
- Summary: cases, unique devices, row groups; error cases by status; exclusive
  device cohorts auth_only/network_only/both; unique devices by category.
- DisplayState: locationId/address/mac booleans default false, session-only.
- ExportScope: source+revision+asOf+filters+connection namespace, scalar TEMP rows,
  <=100 per page; final verification; close/cancel/stale lifecycle.

Unknown date != no errors. Missing cases != current online state. A device with
two types has two aggregate rows but one device. Cohorts refer to selected area.
