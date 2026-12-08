"""Network Host Name prefix evidence. No network, source files, or device writes."""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path

from .catalog import resolve_manifest
from .workspace import WorkspaceError


def load_policy():
    script=(Path(__file__).resolve().parent.parent/"runtime/hostname-policy.js").read_text(encoding="utf-8")
    value=json.loads(script.split("/* HOSTNAME_POLICY_JSON_START */",1)[1].split("/* HOSTNAME_POLICY_JSON_END */",1)[0])
    categories={"vcs","controller","child_controller","panel","switch","matrix_switch","scaler","audio_processor"}
    if (value.get("schemaVersion")!=1 or type(value.get("caseSensitive")) is not bool
            or type(value.get("trimOuterWhitespace")) is not bool or not re.fullmatch(r"[a-z0-9_-]{1,80}",value.get("ruleVersion",""))
            or set(value.get("prefixes",{}))!=categories or any(not re.fullmatch(r"[A-Z][A-Z0-9]{0,15}",item) for item in value["prefixes"].values())):
        raise ValueError("hostname_policy_invalid")
    for transport,source in value.get("sources",{}).items():
        if not re.fullmatch(r"[a-z0-9_]{1,80}",transport) or not isinstance(source,dict):raise ValueError("hostname_policy_invalid")
        if "allowResultEnvelope" in source and type(source["allowResultEnvelope"]) is not bool:raise ValueError("hostname_policy_invalid")
        if any(not isinstance(item,str) or not re.fullmatch(r"[a-z0-9_]{1,80}",item) for item in source.get("canonicalSources",[])):raise ValueError("hostname_policy_invalid")
        if any(not isinstance(path,list) or not 1<=len(path)<=5 or any(not isinstance(part,str) or not part or len(part)>80 for part in path) for path in source.get("legacyPaths",[])):raise ValueError("hostname_policy_invalid")
    return value


POLICY=load_policy()
STATES=("correct","prefix_missing","missing","unconfirmed","not_supported")
PAYLOAD_TIME_SOURCES={"payload_captured_at","payload_uptime_observed_at"}


def lookup(value,path):
    for part in path:
        if not isinstance(value,dict):return False,None,False
        keys=[key for key in value if isinstance(key,str) and key.casefold()==part.casefold()]
        if not keys:return False,None,False
        if len(keys)>1 and any(value[key]!=value[keys[0]] for key in keys[1:]):return False,None,True
        value=value[keys[0]]
    return True,value,False


def valid_name(value):
    return isinstance(value,str) and len(value)<=512 and not re.search(r"[\x00-\x1f\x7f]",value)


def source_string(raw,allow_envelope=False):
    if isinstance(raw,str):return {"valid":bool(valid_name(raw)),"value":raw,"wrapped":False,"conflict":False}
    invalid={"valid":False,"value":None,"wrapped":False,"conflict":False}
    if not allow_envelope or not isinstance(raw,dict) or any(not isinstance(key,str) or key.casefold() not in ("result","meta") for key in raw):return invalid
    present,value,conflict=lookup(raw,["result"]);meta_present,meta,meta_conflict=lookup(raw,["meta"])
    if conflict or meta_conflict:return {**invalid,"conflict":True}
    if meta_present and not isinstance(meta,dict):return invalid
    return {"valid":True,"value":value,"wrapped":True,"conflict":False} if present and valid_name(value) else invalid


def normalized_at(value):
    if not isinstance(value,str) or not value.strip():return ""
    try:
        stamp=datetime.fromisoformat(value.replace("Z","+00:00"))
        if stamp.tzinfo is None:return ""
        return stamp.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
    except (ValueError,TypeError,OverflowError):return ""


def snapshot_time(record):
    source=(record or {}).get("observationAtSource")
    at=normalized_at((record or {}).get("observationAt"))
    if isinstance(source,str) and source in PAYLOAD_TIME_SOURCES and at:return 1,at,source
    at=normalized_at((record or {}).get("capturedAt"))
    return (0,at,"file_last_modified") if at else (0,"","unavailable")


@lru_cache(maxsize=256)
def capability(category,maker,model):
    return resolve_manifest({"category":category,"manufacturer":maker,"model":model})


def canonical_projection(raw,policy=POLICY):
    unavailable={"schemaVersion":1,"meaning":"network_hostname","status":"unavailable","value":None,"source":"unconfirmed"}
    allowed={source for item in policy["sources"].values() for source in item.get("canonicalSources",[])}
    if (not isinstance(raw,dict) or type(raw.get("schemaVersion")) is not int or raw.get("schemaVersion")!=1
            or raw.get("meaning")!="network_hostname" or not isinstance(raw.get("source"),str) or raw.get("source") not in allowed
            or raw.get("status") not in ("read","empty","unavailable")):
        return unavailable
    status=raw["status"];value=raw.get("value")
    if status!="unavailable" and (not valid_name(value) or (status=="empty")!= (not value.strip())):return unavailable
    result={"schemaVersion":1,"meaning":"network_hostname","status":status,"value":None if status=="unavailable" else value,"source":raw["source"]}
    at=normalized_at(raw.get("observedAt"))
    if at:result["observedAt"]=at
    return result


def assess(device,record,manifest=None,policy=POLICY):
    category=device.get("category") or "";maker=device.get("manufacturer") or device.get("manufacturerRaw") or device.get("manufacturerNormalized") or "";model=device.get("model") or device.get("modelRaw") or device.get("modelNormalized") or ""
    cap=manifest if manifest is not None else capability(category,maker,model)
    required=policy["prefixes"].get(category,"")+"-"
    def result(state,code,value=None,source=""):
        signature=json.dumps([state,value.strip() if isinstance(value,str) else None,code if state in ("unconfirmed","not_supported") else None],ensure_ascii=False,separators=(",",":"))
        return {"state":state,"code":code,"value":value,"source":source,"requiredPrefix":required,"ruleVersion":policy["ruleVersion"],"signature":signature}
    supported=(cap.get("protocolStatus")=="supported" or cap.get("support")=="implemented") and bool(cap.get("transport"))
    if category not in policy["prefixes"] or not supported or category=="vcs" and cap.get("knownModel") is False:return result("not_supported","polling_contract_missing")
    if record is None:return result("unconfirmed","no_poll")
    data=record.get("normalizedData") if isinstance(record.get("normalizedData"),dict) else {}
    if record.get("parseStatus")!="parsed" or record.get("matchStatus")!="matched":return result("unconfirmed","unusable_snapshot")
    diagnostics=data.get("pollingDiagnostics") if isinstance(data.get("pollingDiagnostics"),dict) else {}
    complete=record.get("pollStatus")=="success" or record.get("operationalStatus")=="success" or data.get("ok") is True or diagnostics.get("jsonStatus") in ("success","partial")
    if not complete:return result("unconfirmed","latest_failed")
    source_policy=policy["sources"].get(cap.get("transport"))
    if not source_policy:return result("unconfirmed","network_field_unconfirmed")
    adapter=data.get("adapterKey")
    if adapter and adapter!=cap.get("key") and adapter not in source_policy.get("adapterKeyAliases",{}).get(cap.get("key"),[]):return result("unconfirmed","adapter_mismatch")
    model_present,observed,ambiguous=lookup(data,["webBlocks","Device Info","Model"])
    model_value=source_string(observed,source_policy.get("allowResultEnvelope") is True)
    token=lambda value:re.sub(r"[^a-z0-9]","",str(value).casefold())
    if ambiguous or model_present and (not model_value["valid"] or model_value["value"].strip() and token(model_value["value"])!=token(model)):return result("unconfirmed","model_mismatch")
    canonical_present,raw,conflict=lookup(data,["hostName"])
    if conflict:return result("unconfirmed","conflicting_values")
    legacy=[]
    for path in source_policy.get("legacyPaths",[]):
        present,value,conflict=lookup(data,path)
        if conflict:return result("unconfirmed","conflicting_values")
        if present:
            decoded=source_string(value,source_policy.get("allowResultEnvelope") is True)
            if decoded["conflict"]:return result("unconfirmed","conflicting_values")
            if not decoded["valid"]:return result("unconfirmed","invalid_value")
            legacy.append((decoded["value"]," → ".join([*path,*(["result"] if decoded["wrapped"] else [])])))
    if canonical_present:
        canonical=canonical_projection(raw,policy)
        if canonical["source"] not in source_policy.get("canonicalSources",[]):return result("unconfirmed","source_unconfirmed")
        if canonical["status"]=="unavailable":return result("unconfirmed","name_read_failed")
        value=canonical["value"];source="hostName.value"
        if any(item.strip()!=value.strip() for item,_ in legacy):return result("unconfirmed","conflicting_values")
    elif legacy:
        value,source=legacy[0]
        if any(item.strip()!=value.strip() for item,_ in legacy[1:]):return result("unconfirmed","conflicting_values")
    else:return result("unconfirmed","field_unreported")
    compare=value.strip() if policy["trimOuterWhitespace"] else value
    if not compare:return result("missing","empty_value",value,source)
    matches=compare.startswith(required) if policy["caseSensitive"] else compare.casefold().startswith(required.casefold())
    return result("correct" if matches else "prefix_missing","prefix_valid" if matches else "prefix_missing",value,source)


def evaluate_latest(device,records,manifest=None,policy=POLICY):
    if not records:return {**assess(device,None,manifest,policy),"snapshotId":None,"at":"","timeBasis":"unavailable"}
    order=lambda record:(snapshot_time(record)[1],snapshot_time(record)[0])
    best=max(order(record) for record in records)
    candidates=[record for record in records if order(record)==best]
    chosen=sorted(candidates,key=lambda record:str(record.get("id") or ""))[-1]
    assessed=[assess(device,record,manifest,policy) for record in candidates]
    result=assessed[candidates.index(chosen)];_,at,basis=snapshot_time(chosen)
    if result["state"]!="not_supported" and (not at or len({item["signature"] for item in assessed})>1):
        result={**result,"state":"unconfirmed","code":"unknown_time" if not at else "conflicting_latest","value":None,"source":""}
        result["signature"]=json.dumps([result["state"],None,result["code"]],separators=(",",":"))
    return {**result,"snapshotId":chosen.get("id"),"at":at,"timeBasis":basis}


def _literal(value):
    return "'"+str(value).replace("'","''")+"'"


def _json_path(parts):
    return "$"+"".join("."+json.dumps(part,ensure_ascii=False) for part in parts)


def _valid_date_sql(value):
    return f"({value} GLOB '????-??-??T??:??:??*' AND (substr({value},-1)='Z' OR (substr({value},-6,1) IN ('+','-') AND substr({value},-3,1)=':')) AND strftime('%Y-%m-%dT%H:%M:%fZ',{value}) IS NOT NULL)"


def strength_sql(alias):
    observed=f"json_extract({alias}.payload,'$.observationAt')"
    return f"CASE WHEN json_extract({alias}.payload,'$.observationAtSource') IN ('payload_captured_at','payload_uptime_observed_at') AND {_valid_date_sql(observed)} THEN 1 ELSE 0 END"


def time_sql(alias):
    observed=f"json_extract({alias}.payload,'$.observationAt')"
    return f"CASE WHEN ({strength_sql(alias)})=1 THEN strftime('%Y-%m-%dT%H:%M:%fZ',{observed}) WHEN {_valid_date_sql(alias+'.stamp')} THEN strftime('%Y-%m-%dT%H:%M:%fZ',{alias}.stamp) ELSE '' END"


def init_indexes(c):
    strength=strength_sql('rm_records').replace('rm_records.','');stamp=time_sql('rm_records').replace('rm_records.','')
    c.execute(f"CREATE INDEX IF NOT EXISTS rm_idx_hostname_latest ON rm_records(device,({stamp}) DESC,({strength}) DESC,key DESC) WHERE label='pollingResults'")


def _typed_json(alias):
    return f"CASE WHEN {alias}.type IN ('object','array') THEN json({alias}.value) WHEN {alias}.type='true' THEN json('true') WHEN {alias}.type='false' THEN json('false') WHEN {alias}.type='null' THEN json('null') ELSE {alias}.value END"


def compact_sql(alias):
    # Keep case variants for conflict detection, but exclude Project Info/other large branches.
    paths=[path for source in POLICY["sources"].values() for path in source.get("legacyPaths",[])]
    roots={path[0].casefold() for path in paths}|{"ok","adapterkey","hostname","webblocks"}
    blocks={path[1].casefold() for path in paths if len(path)>1 and path[0].casefold()=="webblocks"}|{"device info"}
    block_doc=f"coalesce((SELECT json_group_object(b.key,{_typed_json('b')}) FROM json_each(n.value) b WHERE lower(b.key) IN ({','.join(_literal(key) for key in sorted(blocks))})),'{{}}')"
    root_doc=f"coalesce((SELECT json_group_object(n.key,CASE WHEN lower(n.key)='webblocks' AND n.type='object' THEN json({block_doc}) ELSE {_typed_json('n')} END) FROM json_each({alias}.payload,'$.normalizedData') n WHERE lower(n.key) IN ({','.join(_literal(key) for key in sorted(roots))})),'{{}}')"
    diagnostics=f"json_object('pollingDiagnostics',json_object('jsonStatus',json_extract({alias}.payload,'$.normalizedData.pollingDiagnostics.jsonStatus')))"
    return f"CASE WHEN {alias}.key IS NULL THEN NULL ELSE json_object('parseStatus',json_extract({alias}.payload,'$.parseStatus'),'matchStatus',json_extract({alias}.payload,'$.matchStatus'),'pollStatus',{alias}.status,'normalizedData',json(json_patch({root_doc},{diagnostics}))) END"


def _sql_assess(category,maker,model,document):
    record=json.loads(document) if document is not None else None
    result=assess({"category":category,"manufacturer":maker,"model":model},record)
    return json.dumps(result,ensure_ascii=False,separators=(",",":"))


def _sql_resolve(document,variations,at,snapshot):
    result=json.loads(document)
    if result["state"]!="not_supported" and snapshot is not None and (not at or variations>1):
        code="unknown_time" if not at else "conflicting_latest"
        result={**result,"state":"unconfirmed","code":code,"value":None,"source":"","signature":json.dumps(["unconfirmed",None,code],separators=(",",":"))}
    return json.dumps(result,ensure_ascii=False,separators=(",",":"))


def register_functions(c):
    c.create_function("hostname_eval",4,_sql_assess,deterministic=True)
    c.create_function("hostname_resolve",4,_sql_resolve,deterministic=True)


def view(c,device_sql,args,filters,page,size,overview=False):
    group=filters.get("hostnameGroup") or "all"
    if not isinstance(group,str) or group not in (*STATES,"all","non_target"):raise WorkspaceError("db_filter_invalid")
    if filters.get("category") and filters["category"] not in POLICY["prefixes"]:raise WorkspaceError("db_filter_invalid")
    category_list=",".join(_literal(key) for key in POLICY["prefixes"])
    c.execute("CREATE TEMP TABLE rm_hostname_latest AS "+device_sql+f""" SELECT d.key device,d.name,d.category,d.maker manufacturer,d.model,d.ip,d.domain,d.loc locationId,
        d.location_name locationName,d.location_address address,d.is_vip vip,
        coalesce(json_extract(d.payload,'$.macNormalized'),json_extract(d.payload,'$.macRaw'),'') mac,
        r.key snapshotId,({time_sql('r')}) at,({strength_sql('r')}) timeStrength,
        CASE WHEN ({strength_sql('r')})=1 THEN json_extract(r.payload,'$.observationAtSource') WHEN ({time_sql('r')})<>'' THEN 'file_last_modified' ELSE 'unavailable' END timeBasis,
        substr(coalesce(json_extract(r.payload,'$.sourceRelativePath'),json_extract(r.payload,'$.filename'),''),1,512) filename,r.status pollStatus
        FROM devices d LEFT JOIN rm_records r ON r.label='pollingResults' AND r.key=(SELECT p.key FROM rm_records p INDEXED BY rm_idx_hostname_latest
            WHERE p.label='pollingResults' AND p.device=d.key ORDER BY ({time_sql('p')}) DESC,({strength_sql('p')}) DESC,p.key DESC LIMIT 1)
        WHERE d.category IN ({category_list})""",args)
    c.execute("CREATE INDEX rm_hostname_latest_device ON rm_hostname_latest(device)")
    c.execute(f"""CREATE TEMP TABLE rm_hostname_candidates AS SELECT l.device,r.key snapshotId,hostname_eval(l.category,l.manufacturer,l.model,{compact_sql('r')}) audit
        FROM rm_hostname_latest l LEFT JOIN rm_records r INDEXED BY rm_idx_hostname_latest ON r.label='pollingResults' AND r.device=l.device
        AND ({strength_sql('r')})=l.timeStrength AND ({time_sql('r')})=l.at""")
    c.execute("CREATE INDEX rm_hostname_candidate_device ON rm_hostname_candidates(device,snapshotId)")
    c.execute("""CREATE TEMP TABLE rm_hostname_scope AS WITH variants AS (
        SELECT device,count(DISTINCT json_extract(audit,'$.signature')) variations FROM rm_hostname_candidates GROUP BY device)
        SELECT l.*,hostname_resolve(c.audit,v.variations,l.at,l.snapshotId) audit FROM rm_hostname_latest l
        JOIN variants v ON v.device=l.device JOIN rm_hostname_candidates c ON c.device=l.device
        AND (c.snapshotId=l.snapshotId OR c.snapshotId IS NULL AND l.snapshotId IS NULL)""")
    counts={state:0 for state in STATES}
    for row in c.execute("SELECT json_extract(audit,'$.state') state,count(*) total FROM rm_hostname_scope GROUP BY json_extract(audit,'$.state')"):counts[row["state"]]=row["total"]
    counts["non_target"]=counts["prefix_missing"]+counts["missing"]
    categories=[]
    for category,prefix in POLICY["prefixes"].items():
        values={state:0 for state in STATES}
        for row in c.execute("SELECT json_extract(audit,'$.state') state,count(*) total FROM rm_hostname_scope WHERE category=? GROUP BY json_extract(audit,'$.state')",(category,)):values[row["state"]]=row["total"]
        categories.append({"category":category,"requiredPrefix":prefix+"-","total":sum(values.values()),"counts":{**values,"non_target":values["prefix_missing"]+values["missing"]}})
    result={"denominator":sum(counts[state] for state in STATES),"counts":counts,"categories":categories,"ruleVersion":POLICY["ruleVersion"],"caseSensitive":POLICY["caseSensitive"]}
    if overview:return {**result,"rows":[],"total":0,"hasNext":False}
    where="1=1" if group=="all" else "json_extract(audit,'$.state') IN ('prefix_missing','missing')" if group=="non_target" else "json_extract(audit,'$.state')=?"
    values=[] if group in ("all","non_target") else [group]
    total=c.execute("SELECT count(*) FROM rm_hostname_scope WHERE "+where,values).fetchone()[0]
    rows=[dict(row) for row in c.execute("""SELECT device id,name,category,manufacturer,model,ip,mac,domain,locationId,locationName,address,vip,
        snapshotId,at,timeBasis,filename,pollStatus,json_extract(audit,'$.state') state,json_extract(audit,'$.code') code,
        json_extract(audit,'$.value') value,json_extract(audit,'$.source') source,json_extract(audit,'$.requiredPrefix') requiredPrefix
        FROM rm_hostname_scope WHERE """+where+" ORDER BY name,device LIMIT ? OFFSET ?",[*values,size+1,page*size])]
    return {**result,"rows":rows[:size],"total":total,"hasNext":len(rows)>size}
