# Data model

- Policy: ruleVersion, main/child role source fields/aliases, approved Version
  source paths, scalar/result rules, strict trimmed baseline comparison.
- Current controller: stable SR ID, role, current name/maker/model/domain/VIP,
  location ID/name/address/IP/MAC. Unknown class/type is outside confirmed cohort.
- Observation: bound device ID, source snapshot/file, effective time/basis,
  project/firmware values, read state/reason, duplicate count/signature.
- Comparison: previous known observation (may precede period), current value,
  changed/unchanged/first/unknown. Never infer absence as unchanged.
- Reference: one explicit model + expected project version; match/different/unknown
  or not_configured. Not a source mutation or automatic semver recommendation.
- Scope: metadata filters/period/asOf/firmware define latest controller denominator;
  row change/reference/version drilldowns define table/export subset. History mode
  uses the same controls but counts observations and labels this distinction.
- Export: fixed revision/workspace/filters/asOf/mode, safe scalar rows and terms,
  progress/cancel; no source payload, credential or device command.

Main records remain immutable. TEMP/query projections are disposable. No new global
classification, binding repair, polling eligibility or device-management transition.
