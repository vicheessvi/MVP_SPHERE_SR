# Research

## Role and rejected binding

Decision: derive module-only role from equipmentTypeRaw/Normalized (Класс) and
modelTypeRaw/Normalized (Тип), with explicit rawRow aliases. Current classifier
maps device+Контроллер to other. Category-only scoping would omit children.
Do not edit classifySrDevice or polling/management catalogs.

Rejected child imports can have deviceId=null/category_conflict. inventoryIssues
only retains rejected candidateIds, not an accepted binding/SR digest/identity.
Keep no_data, never silently rebind by IP or by candidate IDs.

## Version compatibility and chronology

Existing denormalized r.project/r.fw drop object Version fields but preserved safe
payload keeps them. New module reads scalar/result values from this projection;
no rm_records checksum/revision rewrite or original-file reread is required.
Use the existing observation-time partial index and compact scalar projections.
Parsed/matched JSON read-part proof may remain valid when a separate write failed.

Latest selection must precede firmware/read-success filters. Predecessor must be
computed before firmware/change/reference row filters and may be outside period.
Equal-time conflicting evidence is unknown; repeats do not multiply controllers.

## UI and XLSX

Dedicated project controller delegated by dbViews is safer than extending generic
facet/export semantics. Generic facet keys omit role/period/profile and generic
export treats unrecognized kinds as power/Учёт; neither is reused for this feature.
Reuse only public lifecycle, bounded DB request and updateFilters/updatePanel hooks.
Polling-report provides the cancel/fixed-source export pattern.

Manual dispatch must cover new query names and four click/form/change/input gates;
otherwise file:// renders controls that do not work. Current session revision helper
can be generalized for both bounded manual analytics modules.

## Scope decisions

Administrator confirmed: firmware filter distinct from project reference; latest
per controller in period drives rings/default table, full history separately.
Reference input applies to one selected model; absent reading is never compliant
or noncompliant. Chart denominator is latest scope before row drilldown, visibly
separate from selected table total; history units explicitly observations.

Two read-only research agents were dispatched as explicitly required by the plan
skill. Main agent read skill/constitution itself. Agents edited no files and used
no real devices or user database.
