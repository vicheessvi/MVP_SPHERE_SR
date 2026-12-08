# Read model/UI contract

Existing authenticated POST /api/workspace/db query routes preserved.
project-analytics returns one pair per current SR controller. known current comes
from latest accepted full observation at/before period upper bound; withinPeriod
is explicit. No evidence means unknown, not empty/unchanged.

project-column-options filters.column in change/projectVersion/previousVersion/
locationId/ip/mac only; columnSearch literal bounded, pageSize <=100.
Response options[{value,label,count}], hasNext. Exclude own column filter, retain
all others. Shared denominator for table/rings/XLSX after all selection filters.

Six table header buttons toggle popover, active marker/clear; loading/error/retry;
keyboard focus, Escape/outside, no stale result overriding newer intent.
Top projectVersion text input exact trimmed value; no baseline/model prerequisite.

Derived inventory category affects inventory, filters and new polling target
snapshot. Original payload/binding historical rejected records unchanged.
Unknown child transports remain protocol_required, no implicit actions.
