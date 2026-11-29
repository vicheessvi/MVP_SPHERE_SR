"""Safe scalar execution reports. No device requests, source payloads or retries."""
from __future__ import annotations

import json
import re

from .workspace import WorkspaceError

STATUSES = {"success", "partial", "failed", "unsupported", "save_failed", "review_required", "not_started", "pending", "not_requested", "unknown"}
PARTS = {"success", "already_compliant", "partial", "failed", "unsupported", "review_required", "not_started", "not_requested", "unknown", "saved"}
STAGES = {"ping", "adapter", "validation", "identity", "authorization", "authentication", "auth", "login", "logout", "transport", "log_collection", "management_action", "read", "save"}
CODES = set("""no_ping_response ping_process_failed authorization_failed authentication_failed no_credentials_accepted
certificate_failed tls_certificate_rejected tls_handshake_failed tls_profile_invalid transport_error transport_failed request_timeout
target_model_mismatch stable_identity_missing preauth_contract_unconfirmed unsupported_web_contract web_bundle_unavailable
verified_protocol_contract_required adapter_unsupported adapter_failed invalid_or_missing_ip invalid_or_forbidden_ip invalid_or_unsupported_target
configuration_read_failed configuration_write_failed configuration_verification_failed configuration_write_unconfirmed management_action_failed
management_action_unsupported polling_prerequisite_failed selected_management_not_completed selected_log_not_completed log_contract_required
log_download_failed log_save_failed log_sink_unavailable log_metadata_invalid result_save_failed recovery_save_failed result_save_timeout resource_http_error
resource_json_invalid resource_envelope_invalid resource_request_failed session_request_failed session_change_failed logout_failed configuration_combination_invalid
management_options_invalid ntp_changes_invalid power_changes_invalid unsupported_answer_action unsupported_answer_target unsupported_te20_port_action
unsupported_te20_ssh_action protocol_required polling_cancelled local_runtime_error interrupted not_processed legacy_details_missing
unclassified_error json_parse_failed device_unmatched result_inconsistent not_requested settings_incomplete""".split())
ACTION = re.compile(r"(?:collect_json|collect_logs|disable_insecure_management_services|set_(?:te20|te_family|huawei_310|huawei_300)_auto_answer_(?:automatic|manual)|set_polycom_group_auto_answer|disable_te20_auto_update|set_te20_(?:http|telnet)_(?:open|closed)|set_te20_ssh_(?:enabled|disabled)|set_te20_(?:ntp|power)_settings)\Z")
TEXT_FIELDS = {"id", "runId", "source", "folder", "capturedAt", "deviceId", "deviceName", "ip", "category", "manufacturer", "model", "domain", "locationId", "locationName", "address"}
DIAG_FIELDS = {"version", "overall", "jsonStatus", "logStatus", "managementStatus", "jsonCode", "logCode", "managementCode", "primaryCode", "failedStage", "networkAttempted", "writeAttempted", "notRequested", "actions"}
FIELDS = TEXT_FIELDS | DIAG_FIELDS | {"requestedActions", "saveStatus", "saveCode"}


def validate_row(row):
    if (not isinstance(row, dict) or set(row) != FIELDS or type(row.get("version")) is not int or row.get("version") != 1
            or any(type(row.get(key)) is not str for key in ("overall","jsonStatus","logStatus","managementStatus","saveStatus"))
            or any(row.get(key) is not None and type(row[key]) is not str for key in ("jsonCode","logCode","managementCode","primaryCode","saveCode","failedStage"))
            or row.get("source") != "execution" or row.get("overall") not in STATUSES
            or row.get("saveStatus") not in PARTS or any(row.get(key) not in PARTS for key in ("jsonStatus", "logStatus", "managementStatus"))
            or row.get("failedStage") is not None and row["failedStage"] not in STAGES
            or any(row.get(key) is not None and row[key] not in CODES for key in ("jsonCode", "logCode", "managementCode", "primaryCode", "saveCode"))
            or any(not isinstance(row.get(key), str) or len(row[key]) > 512 or re.search(r"[\x00-\x1f]", row[key]) for key in TEXT_FIELDS)
            or not re.fullmatch(r"[0-9a-f]{64}", row["runId"]) or not re.fullmatch(re.escape(row["runId"]) + r":\d{1,16}", row["id"])
            or type(row.get("notRequested")) is not bool
            or any(row.get(key) is not None and type(row[key]) is not bool for key in ("networkAttempted", "writeAttempted"))):
        raise WorkspaceError("db_polling_report_invalid")
    if (not isinstance(row["requestedActions"], list) or len(row["requestedActions"]) > 16
            or any(not isinstance(item, str) or not ACTION.fullmatch(item) for item in row["requestedActions"])
            or not isinstance(row["actions"], list) or len(row["actions"]) > 16):
        raise WorkspaceError("db_polling_report_invalid")
    for action in row["actions"]:
        if (not isinstance(action, dict) or set(action) != {"id", "status", "code"}
                or not isinstance(action["id"], str) or not ACTION.fullmatch(action["id"])
                or type(action["status"]) is not str or action["code"] is not None and type(action["code"]) is not str
                or action["status"] not in PARTS or action["code"] is not None and action["code"] not in CODES):
            raise WorkspaceError("db_polling_report_invalid")


def safe_row(row):
    value = dict(row)
    for key in TEXT_FIELDS:
        value[key] = str(value.get(key) or "")[:512]
    value["overall"] = value.get("overall") if value.get("overall") in STATUSES else "unknown"
    for key in ("jsonStatus", "logStatus", "managementStatus", "saveStatus"):
        value[key] = value.get(key) if value.get(key) in PARTS else "unknown"
    for key in ("jsonCode", "logCode", "managementCode", "primaryCode", "saveCode"):
        value[key] = value[key] if value.get(key) in CODES else "unclassified_error" if value.get(key) else None
    value["failedStage"] = value.get("failedStage") if value.get("failedStage") in STAGES else None
    for key in ("networkAttempted","writeAttempted"):
        value[key]=True if value.get(key)==1 else False if value.get(key)==0 else None
    for key in ("actions", "requestedActions"):
        try:
            raw = json.loads(value.get(key) or "[]")
        except (TypeError, ValueError):
            raw = []
        value[key] = []
        for item in raw[:16] if isinstance(raw, list) else []:
            if key == "requestedActions" and isinstance(item, str) and ACTION.fullmatch(item):
                value[key].append(item)
            elif key == "actions" and isinstance(item, dict) and isinstance(item.get("id"), str) and ACTION.fullmatch(item["id"]):
                value[key].append({"id": item["id"], "status": item.get("status") if item.get("status") in PARTS else "unknown",
                                   "code": item.get("code") if item.get("code") in CODES else "unclassified_error" if item.get("code") else None})
    if value.get("source")=="json":
        value["requestedActions"]=["collect_json",*(["collect_logs"] if value["logStatus"]!="not_requested" else []),*(action["id"] for action in value["actions"])]
    return value


def view(c, filters, page, size):
    source = filters.get("source", "execution")
    if source not in ("execution", "json"):
        raise WorkspaceError("db_filter_invalid")
    for key in ("search", "run", "status", "action"):
        if key in filters and (not isinstance(filters[key], str) or len(filters[key]) > 256):
            raise WorkspaceError("db_filter_invalid")
    status, action = filters.get("status") or "issues", filters.get("action") or "all"
    if status not in STATUSES | {"all", "issues"} or action not in ("all", "json", "log", "management", "save"):
        raise WorkspaceError("db_filter_invalid")
    diagnostic = "$.normalizedData.pollingDiagnostics."
    if source == "execution":
        columns = ["r.key id", "r.stamp capturedAt"] + [f"json_extract(r.payload,'$.{key}') {key}" for key in
            (TEXT_FIELDS - {"id", "capturedAt"}) | {"overall", "jsonStatus", "logStatus", "managementStatus", "saveStatus", "jsonCode", "logCode", "managementCode", "primaryCode", "saveCode", "failedStage", "actions", "requestedActions", "networkAttempted", "writeAttempted"}]
        base = "SELECT " + ",".join(columns) + " FROM rm_records r WHERE r.label='pollingReports'"
    else:
        fallback = "CASE r.status WHEN 'success' THEN 'success' WHEN 'unknown' THEN 'unknown' ELSE 'failed' END"
        diag = lambda key: f"json_extract(r.payload,'{diagnostic}{key}')"
        columns = ["r.key id", "r.stamp capturedAt", "'json' source", "json_extract(r.payload,'$.runId') runId",
                   "coalesce(json_extract(run.payload,'$.folderPath'),json_extract(run.payload,'$.folderName'),json_extract(r.payload,'$.filename'),'Импорт JSON') folder",
                   "r.device deviceId", "d.name deviceName", "r.ip ip", "coalesce(nullif(r.category,''),d.category,'') category",
                   "coalesce(nullif(r.maker,''),d.maker,'') manufacturer", "coalesce(nullif(r.model,''),d.model,'') model", "d.domain domain", "d.loc locationId",
                   "json_extract(loc.payload,'$.name') locationName", "json_extract(loc.payload,'$.address') address", "'unknown' saveStatus", "NULL saveCode",
                   f"CASE WHEN r.status='unmatched' THEN 'failed' WHEN r.status='processing_error' AND json_extract(r.payload,'$.parseStatus')!='parsed' THEN 'failed' ELSE coalesce({diag('overall')},{fallback}) END overall",
                   f"coalesce({diag('jsonStatus')},{fallback}) jsonStatus", f"coalesce({diag('logStatus')},'not_requested') logStatus",
                   f"coalesce({diag('managementStatus')},'not_requested') managementStatus",
                   f"CASE WHEN r.status='unmatched' THEN 'device_unmatched' WHEN json_extract(r.payload,'$.parseStatus')!='parsed' THEN 'json_parse_failed' ELSE coalesce({diag('jsonCode')},CASE r.status WHEN 'authorization_error' THEN 'authorization_failed' WHEN 'network_unreachable' THEN 'no_ping_response' WHEN 'success' THEN NULL ELSE 'legacy_details_missing' END) END jsonCode",
                   f"{diag('logCode')} logCode", f"{diag('managementCode')} managementCode", f"{diag('primaryCode')} primaryCode", f"{diag('failedStage')} failedStage", f"{diag('actions')} actions", f"{diag('networkAttempted')} networkAttempted", f"{diag('writeAttempted')} writeAttempted", "'[\"collect_json\"]' requestedActions"]
        base = "SELECT " + ",".join(columns) + """ FROM rm_records r
            LEFT JOIN rm_records d ON d.label='inventoryDevices' AND d.key=r.device
            LEFT JOIN rm_records loc ON loc.label='locations' AND loc.key=d.loc
            LEFT JOIN rm_records run ON run.label='pollingRuns' AND run.key=json_extract(r.payload,'$.runId')
            WHERE r.label='pollingResults'"""
    sql = "WITH reports AS (" + base + ") "
    conditions, args = [], []
    if filters.get("run"):
        conditions.append("runId=?"); args.append(filters["run"])
    if action != "all":
        conditions.append(f"{action}Status!='not_requested'")
    if filters.get("search"):
        conditions.append("norm(ip||' '||coalesce(deviceName,'')||' '||coalesce(model,'')||' '||coalesce(manufacturer,'')||' '||coalesce(domain,'')||' '||coalesce(locationName,'')||' '||coalesce(address,'')) LIKE ? ESCAPE '\\'")
        needle = filters["search"].replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        args.append("%" + needle.casefold() + "%")
    scope = " AND ".join(conditions) or "1=1"
    summary = [dict(row) for row in c.execute(sql + "SELECT overall,count(*) total FROM reports WHERE " + scope + " GROUP BY overall", args)]
    if status == "issues":
        conditions.append("overall NOT IN ('success','not_requested','pending')")
    elif status != "all":
        conditions.append("overall=?"); args.append(status)
    where = " AND ".join(conditions) or "1=1"
    total = c.execute(sql + "SELECT count(*) FROM reports WHERE " + where, args).fetchone()[0]
    rows = c.execute(sql + "SELECT * FROM reports WHERE " + where + " ORDER BY capturedAt DESC,id LIMIT ? OFFSET ?", [*args, size + 1, page * size]).fetchall()
    runs = [dict(row) for row in c.execute("""SELECT json_extract(payload,'$.runId') id,max(stamp) stamp,
        coalesce(max(json_extract(payload,'$.folder')),max(json_extract(payload,'$.runId'))) folder FROM rm_records WHERE label=?
        GROUP BY json_extract(payload,'$.runId') ORDER BY stamp DESC LIMIT 100""", ("pollingReports" if source == "execution" else "pollingResults",))]
    safe_summary={}
    for item in summary:
        key=item["overall"] if item["overall"] in STATUSES else "unknown"
        safe_summary[key]=safe_summary.get(key,0)+item["total"]
    return {"rows": [safe_row(row) for row in rows[:size]], "hasNext": len(rows) > size, "total": total,
            "summary":[{"overall":key,"total":count} for key,count in safe_summary.items()],
            "runs":[{key:str(value or "")[:512] for key,value in item.items()} for item in runs]}
