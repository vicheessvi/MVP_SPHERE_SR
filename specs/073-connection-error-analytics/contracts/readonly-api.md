# Readonly connection analytics contract

Existing protected `/api/workspace/db` view entrypoint; same workspace/admin gates.
Names: `connection-analytics`, `connection-facets`, `connection-column-options`,
`connection-export`, `connection-export-verify`, `connection-export-close`.
Server binds `analysisKind=connection`, never trusts client namespace overrides.

Filters: domain/category/manufacturer/model/locationId/address/vip/search,
period all/today/7d/30d/90d/180d/365d/custom + dateFrom/dateTo/asOf;
deviceId/ip/mac/lastDate/status/cases/minCases/maxCases/cohort.
Header columns whitelist: deviceId,model,ip,lastDate,status,cases,locationId,address,mac.
Options have bounded query/search and page/size<=100, exclude only own filter.
All scalar inputs bounded512; enum/date/count/MAC values validated.

Analytics returns period/ruleVersion/total row groups/matchedDevices/cases/summary,
rows<=100/hasNext. Summary explicitly separates cases and unique devices.
Undated cases are explicit; dated period excludes them. Provenance for last case
only, no raw payload/error bodies. Legacy `connection-errors` route remains.

Prepared export has fixed revision/source/asOf/filter signature and exportId;
rows include hidden metadata regardless of display. Close allowed after revision
change with existing workspace/auth gates; verify requires current revision.
No source/record writes or vendor requests. Error responses safe enum codes only.
