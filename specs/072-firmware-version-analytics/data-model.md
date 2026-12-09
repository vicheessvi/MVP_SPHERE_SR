# Data model

- Analysis kind: project or firmware, immutable per UI instance and server-bound
  route; separate caches, filters, visibility and export contexts.
- Device: stable current-SR ID/name/category/maker/model/domain/location/address/
  IP/MAC/VIP. Firmware scope all types; project role constraints unchanged.
- Observation: currentVersion, source path, date/basis, readState/completeRead,
  general poll status. Firmware value only from Firmware.Version.
- Pair: previousVersion/time/id and current source, latest poll/date/status/file/
  value. Missing latest version retains known value but unknown comparison.
- Legacy project aliases: projectVersion/latestProjectVersion remain project-only.
- Filters: metadata/category/period + currentVersion/previousVersion/change/IP;
  source-specific validation/normalization. Exclude own header field from options.
- Prepared export: kind/store/workspace/exportId identity + revision/filter signature,
  scalar TEMP rows and bounded pages, no persistent token/source rewrite.
- Presentation: displayColumns locationId/address/mac, default false, session-only;
  affects neither filters nor fixed export schema.
