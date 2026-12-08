"""Readonly controller-project analytics. No source rewriting or vendor access."""
from __future__ import annotations

import json
import math
import re
from decimal import Decimal
from pathlib import Path
from datetime import datetime,timezone,timedelta,date
from functools import lru_cache
from . import hostname_audit
from .workspace import WorkspaceError


def load_policy():
    source=(Path(__file__).resolve().parent.parent/"runtime/project-version-policy.js").read_text(encoding="utf-8")
    policy=json.loads(source.split("/* PROJECT_VERSION_POLICY_JSON_START */",1)[1].split("/* PROJECT_VERSION_POLICY_JSON_END */",1)[0])
    if policy.get("schemaVersion")!=1 or policy.get("maxVersionLength")!=160:raise ValueError("project_policy_invalid")
    for key in ("classFields","typeFields","classHeaders","typeHeaders","projectPath","firmwarePath"):
        if not isinstance(policy.get(key),list) or not policy[key] or any(not isinstance(item,str) or not item or len(item)>80 for item in policy[key]):raise ValueError("project_policy_invalid")
    return policy


POLICY=load_policy()
ROLES=("main","child")
CHANGES=("changed","unchanged","first","unknown")
REFERENCES=("match","different","unknown")


def norm(value):
    return " ".join(value.strip().casefold().replace("ё","е").split()) if isinstance(value,str) else ""


def _declared(device,fields,headers):
    values=[]
    for path in ([key] for key in fields):
        present,value,conflict=hostname_audit.lookup(device,path)
        if conflict:return None
        if present and norm(value):values.append(norm(value))
    for key in headers:
        present,value,conflict=hostname_audit.lookup(device,["rawRow",key])
        if conflict:return None
        if present and norm(value):values.append(norm(value))
    return None if len(set(values))>1 else values[0] if values else ""


def controller_role(device):
    if not isinstance(device,dict):return ""
    cls=_declared(device,POLICY["classFields"],POLICY["classHeaders"])
    if cls==POLICY["mainClass"]:return "main"
    return "child" if cls==POLICY["childClass"] and _declared(device,POLICY["typeFields"],POLICY["typeHeaders"])==POLICY["childType"] else ""


def version_value(raw):
    if isinstance(raw,dict):
        if any(not isinstance(key,str) or key.casefold() not in ("result","meta") for key in raw):return None
        present,value,conflict=hostname_audit.lookup(raw,["result"]);meta_present,meta,meta_conflict=hostname_audit.lookup(raw,["meta"])
        if conflict or meta_conflict or not present or meta_present and not isinstance(meta,dict):return None
        raw=value
    if type(raw) in (int,float):
        try:
            if not math.isfinite(raw) or float(raw).is_integer() and abs(raw)>9007199254740991:return None
        except OverflowError:return None
        absolute=abs(raw)
        if not raw:raw="0"
        elif 0.000001<=absolute<1e21:
            raw=format(Decimal(str(raw)),"f")
            if "." in raw:raw=raw.rstrip("0").rstrip(".")
        else:
            mantissa,exponent=str(float(raw)).split("e");exponent=int(exponent)
            raw=mantissa.rstrip("0").rstrip(".")+"e"+("+" if exponent>=0 else "")+str(exponent)
    if not isinstance(raw,str):return None
    raw=raw.strip()
    return raw if raw and len(raw)<=POLICY["maxVersionLength"] and not re.search(r"[\x00-\x1f\x7f]",raw) else None


def assess_record(record):
    data=record.get("normalizedData") if isinstance(record.get("normalizedData"),dict) else {}
    diagnostics=data.get("pollingDiagnostics") if isinstance(data.get("pollingDiagnostics"),dict) else {}
    matched=record.get("parseStatus")=="parsed" and record.get("matchStatus")=="matched"
    read=matched and (record.get("pollStatus")=="success" or record.get("operationalStatus")=="success" or data.get("ok") is True or diagnostics.get("jsonStatus") in ("success","partial"))
    _,raw,conflict=hostname_audit.lookup(data,POLICY["projectPath"]);_,firmware,fw_conflict=hostname_audit.lookup(data,POLICY["firmwarePath"])
    value=version_value(raw) if read and not conflict else None;fw=version_value(firmware) if read and not fw_conflict else None
    reason="unusable_snapshot" if not matched else "read_failed" if not read else "conflicting_versions" if conflict else "version_unavailable" if value is None else "known"
    return {"readState":"unknown" if value is None else "known","reason":reason,"projectVersion":value,"firmwareVersion":fw,
            "signature":json.dumps([reason,value,fw],ensure_ascii=False,separators=(",",":")),
            "sourcePath":" → ".join(POLICY["projectPath"])+(" → result" if isinstance(raw,dict) else "")}


def filters_for(raw,reference=True):
    if not isinstance(raw,dict):raise WorkspaceError("db_filter_invalid")
    f={**raw,"controllerRole":raw.get("controllerRole") or "all","period":raw.get("period") or "all","mode":raw.get("mode") or "latest","change":raw.get("change") or "all","referenceGroup":raw.get("referenceGroup") or "all","versionSelection":raw.get("versionSelection") or "all"}
    if any(value is not None and (not isinstance(value,str) or len(value)>512) for value in f.values()):raise WorkspaceError("db_filter_invalid")
    if f.get("vip")=="all":f.pop("vip")
    if f.get("vip") and f["vip"] not in ("yes","no") or f.get("detailChange") and f["detailChange"]!="first":raise WorkspaceError("db_filter_invalid")
    for key,allowed in (("controllerRole",("all","main","child")),("period",("all","today","7d","30d","90d","180d","365d","custom")),("mode",("latest","history")),("change",("all","changed","unchanged")),("referenceGroup",("all",*REFERENCES)),("versionSelection",("all","exact","other","unknown"))):
        if f[key] not in allowed:raise WorkspaceError("db_filter_invalid")
    for key in ("firmwareVersion","projectVersion","referenceProjectVersion"):
        if f.get(key):
            value=version_value(f[key])
            if value is None:raise WorkspaceError("db_filter_invalid")
            f[key]=value
    if reference and (f.get("referenceProjectVersion") and not norm(f.get("model")) or f["referenceGroup"]!="all" and not f.get("referenceProjectVersion")):raise WorkspaceError("db_filter_invalid")
    if f["versionSelection"]=="exact" and not f.get("projectVersion"):raise WorkspaceError("db_filter_invalid")
    return f


def resolve_period(f):
    stamp=hostname_audit.normalized_at(f.get("asOf") or datetime.now(timezone.utc).isoformat())
    if not stamp:raise WorkspaceError("db_filter_invalid")
    now=datetime.fromisoformat(stamp.replace("Z","+00:00"));first=last=None;period=f.get("period") or "all"
    try:
        if period=="custom":
            start=date.fromisoformat(f.get("dateFrom") or "");end=date.fromisoformat(f.get("dateTo") or "")
            if start>end:raise ValueError()
            first=datetime.combine(start,datetime.min.time(),timezone.utc);last=datetime.combine(end+timedelta(days=1),datetime.min.time(),timezone.utc)
        elif period!="all":first=now.replace(hour=0,minute=0,second=0,microsecond=0) if period=="today" else now-timedelta(days=int(period[:-1]));last=now
    except (ValueError,TypeError,OverflowError):raise WorkspaceError("db_filter_invalid")
    iso=lambda value:value.isoformat(timespec="milliseconds").replace("+00:00","Z") if value else None
    return {"id":period,"from":iso(first),"toExclusive":iso(last),"asOf":stamp,"timeZone":"UTC"}


def register_functions(c):
    c.create_function("project_controller_role",1,lambda payload:controller_role(json.loads(payload)),deterministic=True)
    c.create_function("project_search",2,_search,deterministic=True)
    c.create_function("project_fast_values",2,_fast_values,deterministic=True)


def _fast_values(project,firmware):
    for value in (project,firmware):
        if not value or version_value(value)!=value:return 0
        # Large numeric originals must be decoded from their original type rather
        # than trusting a legacy string column which may hide precision loss.
        if len(value)>15 and re.fullmatch(r"[+-]?\d+",value) or re.fullmatch(r"[+-]?\d+(?:\.\d+)?e\+\d+",value,re.I):return 0
    return 1


def _search(haystack,query):
    haystack=norm(haystack);query=norm(query)
    if not query or query in haystack:return 1
    if re.fullmatch(r"[a-f0-9:.\-\s]{4,32}",query):
        compact=re.sub(r"[^a-f0-9]","",query)
        if len(compact)>=4:
            # MAC is included as a separately marked suffix in the compact scope.
            mac=haystack.rsplit("|mac|",1)[-1]
            if compact in re.sub(r"[^a-f0-9]","",mac):return 1
    return 0


def _devices(model,c,f):
    base={key:f[key] for key in ("domain","manufacturer","model","locationId","address","vip") if f.get(key)}
    sql,args=model.cte(c,{**base,"current":"yes"})
    c.execute("CREATE TEMP TABLE pv_devices AS "+sql+""" SELECT d.key id,d.name,coalesce(nullif(json_extract(d.payload,'$.manufacturerRaw'),''),d.maker) manufacturer,
        coalesce(json_extract(d.payload,'$.modelRaw'),d.model) model,d.domain,d.loc locationId,
        coalesce(d.location_name,'') locationName,coalesce(d.location_address,'') address,d.ip,
        coalesce(nullif(json_extract(d.payload,'$.macNormalized'),''),json_extract(d.payload,'$.macRaw'),'') mac,
        d.is_vip vip,coalesce(json_extract(d.payload,'$.serialNumber'),'') serial,
        coalesce(json_extract(d.payload,'$.inventoryNumber'),'') inventory,
        project_controller_role(d.payload) role FROM devices d""",args)
    c.execute("DELETE FROM pv_devices WHERE role=''" )
    if f.get("controllerRole") not in (None,"all"):c.execute("DELETE FROM pv_devices WHERE role!=?",(f["controllerRole"],))
    if f.get("search"):c.execute("DELETE FROM pv_devices WHERE NOT project_search(name||' '||model||' '||manufacturer||' '||ip||' '||domain||' '||locationName||' '||address||' '||serial||' '||inventory||' |mac|'||mac,?)",(f["search"],))
    c.execute("CREATE UNIQUE INDEX pv_device_key ON pv_devices(id)")


def facets(model,c,raw):
    f=filters_for(raw,False);_devices(model,c,{"controllerRole":f["controllerRole"],"search":f.get("search"),"vip":f.get("vip")})
    result={};selected={"controllerRole":f["controllerRole"]};where=[];args=[]
    for key,name in (("domain","domains"),("manufacturer","manufacturers"),("model","models"),("locationId","locations"),("address","addresses")):
        column=key;label="locationName" if key=="locationId" else column
        rows=[dict(row) for row in c.execute(f"SELECT norm({column}) value,min({label}) label,min(address) address FROM pv_devices WHERE norm({column})!=''"+(" AND "+" AND ".join(where) if where else "")+f" GROUP BY norm({column}) ORDER BY label",args)]
        result[name]=[{k:v for k,v in row.items() if k!="address" or key=="locationId"} for row in rows]
        chosen=norm(f.get(key))
        if chosen and any(row["value"]==chosen for row in rows):where.append(f"norm({column})=?");args.append(chosen);selected[key]=chosen
    return {**result,"selected":selected}


@lru_cache(maxsize=4)
def _compact_sql(alias):
    typed=hostname_audit._typed_json
    # Only two Version properties are decoded. Project graphs/raw response metadata
    # never cross this SQL projection. Existing scalar columns are the common fast path.
    sections=f"coalesce((SELECT json_group_object(s.key,CASE WHEN s.type='object' THEN json(coalesce((SELECT json_group_object(v.key,{typed('v')}) FROM json_each(s.value) v WHERE lower(v.key)='version'),'{{}}')) ELSE {typed('s')} END) FROM json_each({alias}.payload,'$.normalizedData.webBlocks') s WHERE lower(s.key) IN ('project info','firmware')),'{{}}')"
    return f"json_object('parseStatus',CASE WHEN {alias}.status='success' THEN 'parsed' ELSE json_extract({alias}.payload,'$.parseStatus') END,'matchStatus',CASE WHEN {alias}.status='success' THEN 'matched' ELSE json_extract({alias}.payload,'$.matchStatus') END,'pollStatus',{alias}.status,'normalizedData',json_object('ok',json_extract({alias}.payload,'$.normalizedData.ok'),'pollingDiagnostics',json_object('jsonStatus',json_extract({alias}.payload,'$.normalizedData.pollingDiagnostics.jsonStatus')),'webBlocks',json({sections})))"


@lru_cache(maxsize=8)
def _record_query(start,end,descending):
    stamp=hostname_audit.time_sql('r');strength=hostname_audit.strength_sql('r');where=["r.label='pollingResults'","r.device=?"]
    if start:where.append(f"({stamp})>=?")
    if end:where.append(f"({stamp})<?")
    order="DESC" if descending else "ASC"
    return f"SELECT r.key,({stamp}) at,({strength}) strength,r.project,r.fw,r.status,CASE WHEN r.status='success' AND project_fast_values(r.project,r.fw) THEN NULL ELSE {_compact_sql('r')} END evidence FROM rm_records r INDEXED BY rm_idx_hostname_latest WHERE "+" AND ".join(where)+f" ORDER BY ({stamp}) {order},({strength}) {order},r.key {order}"


def _records(c,device,start=None,end=None,descending=False):
    return c.execute(_record_query(bool(start),bool(end),descending),[device,*([start] if start else []),*([end] if end else [])])


def _observation(row):
    if row["evidence"] is None:
        assessment={"readState":"known","reason":"known","projectVersion":row["project"],"firmwareVersion":row["fw"],"signature":json.dumps(["known",row["project"],row["fw"]],ensure_ascii=False,separators=(",",":")),"sourcePath":" → ".join(POLICY["projectPath"])}
    else:assessment=assess_record(json.loads(row["evidence"]))
    return {**assessment,"snapshotId":row["key"],"at":row["at"],"timeBasis":"payload_observation" if row["strength"] else "file_last_modified" if row["at"] else "unavailable","sourceCount":1}


def _groups(cursor):
    key=None;chosen=None;signature=None;conflict=False;strength=-1;count=0
    def finish():
        result={**chosen,"sourceCount":count}
        if conflict or not result["at"]:result.update(readState="unknown",reason="conflicting_versions" if result["at"] else "unknown_time",projectVersion=None,firmwareVersion=None)
        return result
    for raw in cursor:
        group=raw["at"] or "unknown:"+raw["key"]
        if group!=key:
            if chosen is not None:yield finish()
            key=group;chosen=None;signature=None;conflict=False;strength=-1;count=0
        item=_observation(raw)
        if raw["strength"]>strength:chosen=item;strength=raw["strength"];signature=item["signature"];conflict=False;count=1
        elif raw["strength"]==strength:
            count+=1;conflict=conflict or item["signature"]!=signature
            if item["snapshotId"]>chosen["snapshotId"]:chosen=item
    if chosen is not None:yield finish()


def _previous(c,device,before):
    if not before:return None
    for row in _groups(_records(c,device,end=before,descending=True)):
        if row["readState"]=="known":return row
    return None


FRAME_COLS=("device","snapshotId","at","timeBasis","projectVersion","firmwareVersion","readState","reason","sourcePath","sourceCount","previousVersion","previousAt","previousSnapshotId","change","referenceStatus")


def _compared(frame,previous,reference):
    return {**frame,"previousVersion":previous["projectVersion"] if previous else None,"previousAt":previous["at"] if previous else "","previousSnapshotId":previous["snapshotId"] if previous else None,
            "change":"unknown" if frame["readState"]!="known" else "first" if not previous else "unchanged" if frame["projectVersion"]==previous["projectVersion"] else "changed",
            "referenceStatus":"not_configured" if not reference else "unknown" if frame["readState"]!="known" else "match" if frame["projectVersion"]==reference else "different"}


def _empty(period):
    return {"snapshotId":None,"at":"","timeBasis":"unavailable","projectVersion":None,"firmwareVersion":None,"readState":"unknown","reason":"no_poll" if period["id"]=="all" else "no_observation_in_period","sourcePath":" → ".join(POLICY["projectPath"]),"sourceCount":0}


def _frames(c,f,period):
    definitions=",".join(key+(" INTEGER" if key=="sourceCount" else " TEXT") for key in FRAME_COLS)
    for table in ("pv_latest","pv_history"):c.execute(f"CREATE TEMP TABLE {table}({definitions})")
    history=[];latest=[]
    def write(table,rows):
        if rows:c.executemany(f"INSERT INTO {table} VALUES("+",".join("?" for _ in FRAME_COLS)+")",[tuple(row.get(key) for key in FRAME_COLS) for row in rows]);rows.clear()
    for device in c.execute("SELECT id FROM pv_devices").fetchall():
        identifier=device["id"];last=None
        if f["mode"]=="history":
            previous=None;seeded=False
            for frame in _groups(_records(c,identifier,period["from"],period["toExclusive"])):
                if not seeded:previous=_previous(c,identifier,period["from"]);seeded=True
                last={**_compared(frame,previous,f.get("referenceProjectVersion")),"device":identifier};history.append(last)
                if frame["readState"]=="known":previous=frame
                if len(history)>=500:write("pv_history",history)
        else:
            frame=next(_groups(_records(c,identifier,period["from"],period["toExclusive"],True)),None)
            if frame:last={**_compared(frame,_previous(c,identifier,frame["at"]),f.get("referenceProjectVersion")),"device":identifier}
        latest.append(last or {**_compared(_empty(period),None,f.get("referenceProjectVersion")),"device":identifier})
        if len(latest)>=500:write("pv_latest",latest)
    write("pv_latest",latest);write("pv_history",history)
    for table in ("pv_latest","pv_history"):c.execute(f"CREATE INDEX {table}_device ON {table}(device)")


def prepare_scope(model,c,raw):
    f=filters_for(raw);period=resolve_period(f);_devices(model,c,f);_frames(c,f,period)
    outer="firmwareVersion=?" if f.get("firmwareVersion") else "1=1";outer_args=[f["firmwareVersion"]] if f.get("firmwareVersion") else []
    counts={key:0 for key in CHANGES};refs={key:0 for key in REFERENCES};roles={key:0 for key in ROLES}
    for row in c.execute("SELECT change,count(*) n FROM pv_latest WHERE "+outer+" GROUP BY change",outer_args):counts[row["change"]]=row["n"]
    if f.get("referenceProjectVersion"):
        for row in c.execute("SELECT referenceStatus,count(*) n FROM pv_latest WHERE "+outer+" GROUP BY referenceStatus",outer_args):refs[row["referenceStatus"]]=row["n"]
    for row in c.execute("SELECT d.role,count(*) n FROM pv_latest p JOIN pv_devices d ON d.id=p.device WHERE "+outer+" GROUP BY d.role",outer_args):roles[row["role"]]=row["n"]
    versions=[dict(row) for row in c.execute("SELECT projectVersion value,count(*) devices FROM pv_latest WHERE "+outer+" AND readState='known' GROUP BY projectVersion ORDER BY devices DESC,projectVersion",outer_args)]
    top=[row["value"] for row in versions[:6]];groups=[{"selection":"exact","value":row["value"],"label":row["value"],"devices":row["devices"]} for row in versions[:6]]
    if len(versions)>6:groups.append({"selection":"other","value":"","label":"Другие версии","devices":sum(row["devices"] for row in versions[6:])})
    if counts["unknown"]:groups.append({"selection":"unknown","value":"","label":"Не подтверждено","devices":counts["unknown"]})
    table="pv_history" if f["mode"]=="history" else "pv_latest";where=[outer];values=outer_args[:]
    if f["change"]!="all":where.append("change=?");values.append(f["change"])
    if f.get("detailChange"):where.append("change=?");values.append(f["detailChange"])
    if f["referenceGroup"]!="all":where.append("referenceStatus=?");values.append(f["referenceGroup"])
    if f["versionSelection"]=="exact":where.append("projectVersion=?");values.append(f["projectVersion"])
    elif f["versionSelection"]=="unknown":where.append("readState='unknown'")
    elif f["versionSelection"]=="other":
        where.append("readState='known'")
        if top:where.append("projectVersion NOT IN ("+",".join("?" for _ in top)+")");values.extend(top)
    conditions=" AND ".join(where)
    total=c.execute(f"SELECT count(*),count(DISTINCT device) FROM {table} WHERE "+conditions,values).fetchone()
    c.execute(f"CREATE TEMP TABLE pv_selected AS SELECT row_number() OVER(ORDER BY p.at DESC,d.name,p.device,p.snapshotId) position,p.* FROM {table} p JOIN pv_devices d ON d.id=p.device WHERE {conditions}",values)
    c.execute("CREATE UNIQUE INDEX pv_selected_position ON pv_selected(position)")
    firmware=[{"value":row[0],"label":row[0]} for row in c.execute(f"SELECT DISTINCT firmwareVersion FROM {table} WHERE firmwareVersion IS NOT NULL ORDER BY firmwareVersion")]
    return {"ruleVersion":POLICY["ruleVersion"],"mode":f["mode"],"period":period,"denominator":sum(counts.values()),"baseControllers":c.execute("SELECT count(*) FROM pv_devices").fetchone()[0],"summary":{"changes":counts,"references":refs,"roles":roles,"versionGroups":groups,"topVersions":top},"firmwareVersions":firmware,"referenceVersion":f.get("referenceProjectVersion") or "","total":total[0],"matchedDevices":total[1]}


def read_page(c,meta,page,size):
    # Only selected page keys join source payload for provenance, never all history.
    row_sql="""WITH chosen AS (SELECT * FROM pv_selected WHERE position>? AND position<=? ORDER BY position)
        SELECT d.*,p.snapshotId,p.at,p.timeBasis,p.projectVersion,p.firmwareVersion,p.readState,p.reason,p.sourcePath,p.sourceCount,
        p.previousVersion,p.previousAt,p.previousSnapshotId,p.change,p.referenceStatus,
        substr(coalesce(json_extract(r.payload,'$.sourceRelativePath'),json_extract(r.payload,'$.filename'),''),1,512) filename,
        substr(coalesce(json_extract(pr.payload,'$.sourceRelativePath'),json_extract(pr.payload,'$.filename'),''),1,512) previousFilename
        FROM chosen p JOIN pv_devices d ON d.id=p.device
        LEFT JOIN rm_records r ON r.label='pollingResults' AND r.key=p.snapshotId AND r.device=p.device
        LEFT JOIN rm_records pr ON pr.label='pollingResults' AND pr.key=p.previousSnapshotId AND pr.device=p.device ORDER BY p.at DESC,d.name,p.device,p.snapshotId"""
    rows=[dict(row) for row in c.execute(row_sql,[page*size,page*size+size+1])]
    for row in rows:row["vip"]=bool(row["vip"])
    return {**meta,"rows":rows[:size],"hasNext":len(rows)>size}


def freeze_export(c):
    # Freeze only selected scalar columns/provenance, then the owner can release its
    # main-database read transaction. No long snapshot lock during browser XLSX work.
    c.execute("""CREATE TEMP TABLE pv_export_rows AS SELECT p.position,d.*,p.snapshotId,p.at,p.timeBasis,
        p.projectVersion,p.firmwareVersion,p.readState,p.reason,p.sourcePath,p.sourceCount,
        p.previousVersion,p.previousAt,p.previousSnapshotId,p.change,p.referenceStatus,
        substr(coalesce(json_extract(r.payload,'$.sourceRelativePath'),json_extract(r.payload,'$.filename'),''),1,512) filename,
        substr(coalesce(json_extract(pr.payload,'$.sourceRelativePath'),json_extract(pr.payload,'$.filename'),''),1,512) previousFilename
        FROM pv_selected p JOIN pv_devices d ON d.id=p.device
        LEFT JOIN rm_records r ON r.label='pollingResults' AND r.key=p.snapshotId AND r.device=p.device
        LEFT JOIN rm_records pr ON pr.label='pollingResults' AND pr.key=p.previousSnapshotId AND pr.device=p.device""")
    c.execute("CREATE UNIQUE INDEX pv_export_row_position ON pv_export_rows(position)")


def export_page(c,meta,page,size):
    rows=[dict(row) for row in c.execute("SELECT * FROM pv_export_rows WHERE position>? AND position<=? ORDER BY position",(page*size,page*size+size+1))]
    for row in rows:row.pop("position",None);row["vip"]=bool(row["vip"])
    return {**meta,"rows":rows[:size],"hasNext":len(rows)>size}


def view(model,c,name,raw,page,size):
    if name=="project-facets":return facets(model,c,raw)
    return read_page(c,prepare_scope(model,c,raw),page,size)
