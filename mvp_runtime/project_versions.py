"""Readonly project/firmware analytics. No source rewriting or vendor access."""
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
CHANGES=("changed","unchanged","unknown")
COLUMNS={"change":"Изменение","currentVersion":"Текущая версия","previousVersion":"Предыдущая версия","locationId":"Локация","ip":"IP","mac":"MAC"}
FIRMWARE_COLUMNS={"change","currentVersion","previousVersion","ip"}
FIRMWARE_RULE=POLICY["firmwareRuleVersion"]


def norm(value):
    return " ".join(value.strip().casefold().replace("ё","е").split()) if isinstance(value,str) else ""


def _declared(device,fields,headers,aliases=None):
    values=[]
    for path in ([key] for key in fields):
        present,value,conflict=hostname_audit.lookup(device,path)
        if conflict:return None
        if present and norm(value):values.append(norm(value))
    for key in headers:
        present,value,conflict=hostname_audit.lookup(device,["rawRow",key])
        if conflict:return None
        if present and norm(value):values.append(norm(value))
    values=[(aliases or {}).get(value,value) for value in values]
    return None if len(set(values))>1 else values[0] if values else ""


def controller_role(device):
    if not isinstance(device,dict):return ""
    cls=_declared(device,POLICY["classFields"],POLICY["classHeaders"],POLICY["classAliases"])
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


def project_version_value(raw):
    value=version_value(raw)
    return value[:-2] if value and re.fullmatch(r"\d+\.\d+\.\d+\.0",value) else value


def config_lookup(data,path):
    value=data;trace=[]
    for key in path:
        for _ in range(2):
            if not isinstance(value,dict) or any(k.casefold()==key.casefold() for k in value):break
            if any(k.casefold() not in ("result","meta") for k in value):break
            present,result,conflict=hostname_audit.lookup(value,["result"]);mp,meta,mc=hostname_audit.lookup(value,["meta"])
            if conflict or mc:return False,None,True,""
            if not isinstance(result,dict) or mp and not isinstance(meta,dict):break
            value=result;trace.append("result")
        present,value,conflict=hostname_audit.lookup(value,[key])
        if conflict or not present:return present,value,conflict,""
        trace.append(key)
    return True,value,False," → ".join(trace)+(" → result" if isinstance(value,dict) else "")


def project_observation(data):
    _,raw,conflict=hostname_audit.lookup(data,POLICY["projectPath"])
    value=project_version_value(raw) if not conflict else None
    primary=" → ".join(POLICY["projectPath"])+(" → result" if isinstance(raw,dict) else "")
    if conflict or value is not None:return value,conflict,primary
    for path in POLICY["projectFallbackPaths"]:
        _,raw,conflict,source=config_lookup(data,path)
        value=project_version_value(raw) if not conflict else None
        if value is not None:return value,False,source
    return None,False,primary


def assess_record(record,kind="project"):
    data=record.get("normalizedData") if isinstance(record.get("normalizedData"),dict) else {}
    diagnostics=data.get("pollingDiagnostics") if isinstance(data.get("pollingDiagnostics"),dict) else {}
    matched=record.get("parseStatus")=="parsed" and record.get("matchStatus")=="matched"
    read=matched and (record.get("pollStatus")=="success" or record.get("operationalStatus")=="success" or data.get("ok") is True or diagnostics.get("jsonStatus") in ("success","partial"))
    _,firmware,fw_conflict=hostname_audit.lookup(data,POLICY["firmwarePath"])
    if kind=="firmware":raw=firmware_name(firmware) if not fw_conflict else None;conflict=fw_conflict;source=" → ".join(POLICY["firmwarePath"])+(" → result" if isinstance(firmware,dict) else "")
    else:raw,conflict,source=project_observation(data)
    value=raw if matched and not conflict else None;fw=firmware_name(firmware) if matched and not fw_conflict else None
    reason="unusable_snapshot" if not matched else "conflicting_versions" if conflict else ("known" if read else "known_partial") if value is not None else "read_failed" if not read else "version_unavailable"
    status=record.get("operationalStatus") or record.get("pollStatus") or "unknown"
    return {"readState":"unknown" if value is None else "known","completeRead":bool(read and value is not None),"pollStatus":status if status in POLICY["pollStatuses"] else "unknown","reason":reason,"currentVersion":value,"firmwareVersion":fw,
            "projectVersion":value if kind=="project" else None,"signature":json.dumps([reason,value] if kind=="firmware" else [reason,value,fw],ensure_ascii=False,separators=(",",":")),
            "sourcePath":source}


def firmware_name(raw):
    value=version_value(raw)
    if value is None:return None
    while re.search(r"\([^()]*\)",value):value=re.sub(r"\*?\s*\([^()]*\)"," ",value)
    return " ".join(value.split()) or None


def compact_mac(raw):return re.sub(r"[^a-f0-9]","",str(raw or "").lower())


def filters_for(raw,reference=True):
    if not isinstance(raw,dict):raise WorkspaceError("db_filter_invalid")
    f={**raw,"analysisKind":raw.get("analysisKind") or "project","controllerRole":raw.get("controllerRole") or "all","period":raw.get("period") or "all","change":raw.get("change") or "all","versionSelection":raw.get("versionSelection") or "all"}
    if f["analysisKind"] not in ("project","firmware"):raise WorkspaceError("db_filter_invalid")
    if f["analysisKind"]=="project" and raw.get("projectVersion"):f["currentVersion"]=raw["projectVersion"]
    if f.get("column")=="projectVersion" and f["analysisKind"]=="project":f["column"]="currentVersion"
    for key in ("mode","referenceGroup","referenceProjectVersion","detailChange"):f.pop(key,None)
    if any(value is not None and (not isinstance(value,str) or len(value)>512) for value in f.values()):raise WorkspaceError("db_filter_invalid")
    if f.get("vip")=="all":f.pop("vip")
    if f.get("vip") and f["vip"] not in ("yes","no"):raise WorkspaceError("db_filter_invalid")
    for key,allowed in (("controllerRole",("all","main","child")),("period",("all","today","7d","30d","90d","180d","365d","custom")),("change",("all",*CHANGES)),("versionSelection",("all","exact","other","unknown"))):
        if f[key] not in allowed:raise WorkspaceError("db_filter_invalid")
    for key in ("firmwareVersion","currentVersion","previousVersion"):
        if f.get(key):
            value=firmware_name(f[key]) if f["analysisKind"]=="firmware" else version_value(f[key]) if key=="firmwareVersion" else project_version_value(f[key])
            if value is None:raise WorkspaceError("db_filter_invalid")
            f[key]=value
    if f["versionSelection"]=="exact" and not f.get("currentVersion"):raise WorkspaceError("db_filter_invalid")
    if f.get("mac"):
        f["mac"]=compact_mac(f["mac"])
        if not re.fullmatch(r"[a-f0-9]{12}",f["mac"]):raise WorkspaceError("db_filter_invalid")
    if f.get("column") and f["column"] not in (FIRMWARE_COLUMNS if f["analysisKind"]=="firmware" else COLUMNS):raise WorkspaceError("db_filter_invalid")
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
    c.create_function("project_compact_mac",1,compact_mac,deterministic=True)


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


def _devices(model,c,f,controller_only=None):
    controller_only=f.get("analysisKind")!="firmware" if controller_only is None else controller_only
    base={key:f[key] for key in ("domain","category","manufacturer","model","locationId","address","vip") if f.get(key)}
    sql,args=model.cte(c,{**base,"current":"yes"})
    role="project_controller_role(d.payload)" if controller_only else "CASE d.category WHEN 'controller' THEN 'main' WHEN 'child_controller' THEN 'child' ELSE '' END"
    c.execute("CREATE TEMP TABLE pv_devices AS "+sql+""" SELECT d.key id,coalesce(nullif(d.name,''),nullif(d.model,''),'Без имени') name,d.maker manufacturerKey,coalesce(nullif(json_extract(d.payload,'$.manufacturerRaw'),''),d.maker) manufacturer,
        coalesce(json_extract(d.payload,'$.modelRaw'),d.model) model,d.domain,d.loc locationId,
        coalesce(d.location_name,'') locationName,coalesce(d.location_address,'') address,d.ip,
        coalesce(nullif(json_extract(d.payload,'$.macNormalized'),''),json_extract(d.payload,'$.macRaw'),'') mac,
        d.is_vip vip,coalesce(json_extract(d.payload,'$.serialNumber'),'') serial,
        coalesce(json_extract(d.payload,'$.inventoryNumber'),'') inventory,
        """+role+""" role,coalesce(nullif(d.category,''),'other') category FROM devices d""",args)
    if controller_only:c.execute("DELETE FROM pv_devices WHERE role=''")
    if controller_only and f.get("controllerRole") not in (None,"all"):c.execute("DELETE FROM pv_devices WHERE role!=?",(f["controllerRole"],))
    if f.get("search"):c.execute("DELETE FROM pv_devices WHERE NOT project_search(name||' '||model||' '||manufacturer||' '||ip||' '||domain||' '||locationName||' '||address||' '||serial||' '||inventory||' |mac|'||mac,?)",(f["search"],))
    if f.get("ip"):c.execute("DELETE FROM pv_devices WHERE ip!=?",(f["ip"],))
    if f.get("mac"):c.execute("DELETE FROM pv_devices WHERE project_compact_mac(mac)!=?",(f["mac"],))
    c.execute("CREATE UNIQUE INDEX pv_device_key ON pv_devices(id)")


def device_scope(model,c,f):
    """Current SR metadata for non-version consumers, without controller semantics."""
    _devices(model,c,f,controller_only=False)


def metadata_facets(c,f,include_category=False,limit=None):
    result={};selected=({"controllerRole":f["controllerRole"]} if f.get("controllerRole") else {});where=[];args=[]
    chain=[("domain","domains"),*([("category","categories")] if include_category else []),("manufacturer","manufacturers"),("model","models"),("locationId","locations"),("address","addresses")]
    for key,name in chain:
        column="manufacturerKey" if key=="manufacturer" else key;label="locationName" if key=="locationId" else "manufacturer" if key=="manufacturer" else column
        scoped="norm("+column+")!=''"+(" AND "+" AND ".join(where) if where else "")
        query=f"SELECT norm({column}) value,min({label}) label,min(address) address FROM pv_devices WHERE "+scoped+f" GROUP BY norm({column}) ORDER BY label"
        rows=[dict(row) for row in c.execute(query+(" LIMIT ?" if limit else ""),[*args,limit] if limit else args)]
        chosen=norm(f.get(key))
        if limit and chosen and not any(row["value"]==chosen for row in rows):
            found=c.execute(query.replace(" GROUP BY",f" AND norm({column})=? GROUP BY"),[*args,chosen]).fetchone()
            if found:rows=rows[:max(0,limit-1)]+[dict(found)]
        result[name]=[{k:v for k,v in row.items() if k!="address" or key=="locationId"} for row in rows]
        if chosen and any(row["value"]==chosen for row in rows):where.append(f"norm({column})=?");args.append(chosen);selected[key]=chosen
    return {**result,"selected":selected}


def facets(model,c,raw):
    f=filters_for(raw,False);_devices(model,c,{"analysisKind":f["analysisKind"],"controllerRole":f["controllerRole"],"search":f.get("search"),"vip":f.get("vip")})
    return metadata_facets(c,f,include_category=f["analysisKind"]=="firmware")


def _narrow_rules(tree):
    """Finite approved-path states, not SQL nested once per source/envelope.

    Intermediate objects are emitted as empty nodes, leaves retain their typed
    value. Unrelated safe payload branches never leave SQLite for assessment.
    """
    states={};rules=[]
    def visit(branch,wrappers=0):
        signature=(json.dumps(branch,sort_keys=True),wrappers)
        if signature in states:return states[signature]
        state=len(states);states[signature]=state
        for key,child in branch.items():
            target=visit(child,2 if key.lower() in ('controllerconfig','tlp project') else 0) if child else -1
            rules.append((state,key.lower(),target,0))
        if wrappers:
            rules.append((state,'result',visit(branch,wrappers-1),0))
            rules.append((state,'meta',-1,1))
        return state
    visit(tree)
    return ','.join('('+str(state)+','+hostname_audit._literal(key)+','+str(target)+','+str(blank)+')' for state,key,target,blank in rules)


def _narrow_sql(document,tree):
    # SQLite 3.40 has a fixed parser stack: the former 12k nested expression
    # overflowed even for {}. A shallow recursive CTE walks only finite approved
    # transitions; it does not recursively search arbitrary JSON or add sources.
    return """(WITH RECURSIVE pv_rules(state,name,target,blank) AS (VALUES """+_narrow_rules(tree)+"""),
        pv_nodes(id,parent,name,type,value,state,blank) AS (
            SELECT '0',NULL,'','object',"""+document+""",0,0 UNION ALL
            SELECT n.id||'.'||j.id,n.id,j.key,j.type,j.value,p.target,p.blank
            FROM pv_nodes n JOIN pv_rules p ON p.state=n.state
            JOIN json_each(CASE WHEN n.type='object' THEN n.value ELSE '{}' END) j ON lower(j.key)=p.name)
        SELECT json_group_array(json_object('id',n.id,'parent',n.parent,'name',n.name,
            'value',CASE WHEN n.type='object' AND (n.state>=0 OR n.blank=1) THEN json('{}')
            ELSE """+hostname_audit._typed_json('n')+""" END)) FROM pv_nodes n WHERE n.parent IS NOT NULL)"""


@lru_cache(maxsize=4)
def _compact_sql(alias,kind="project"):
    tree={}
    paths=[POLICY["firmwarePath"]] if kind=="firmware" else [POLICY["projectPath"],POLICY["firmwarePath"],*POLICY["projectFallbackPaths"]]
    for path in paths:
        node=tree
        for key in path:node=node.setdefault(key,{})
    # json_extract returns unquoted SQL text for legacy string projections.
    # Passing it to json_each would raise malformed JSON and fail the whole scope.
    # Non-object projections are unavailable data, never a successful version.
    document=f"CASE WHEN json_type({alias}.payload,'$.normalizedData')='object' THEN json_extract({alias}.payload,'$.normalizedData') ELSE '{{}}' END"
    nodes=_narrow_sql(document,tree)
    diagnostics=f"json_object('ok',CASE json_type({alias}.payload,'$.normalizedData.ok') WHEN 'true' THEN json('true') WHEN 'false' THEN json('false') ELSE NULL END,'pollingDiagnostics',json_object('jsonStatus',json_extract({alias}.payload,'$.normalizedData.pollingDiagnostics.jsonStatus')))"
    return f"json_object('parseStatus',CASE WHEN {alias}.status='success' THEN 'parsed' ELSE json_extract({alias}.payload,'$.parseStatus') END,'matchStatus',CASE WHEN {alias}.status='success' THEN 'matched' ELSE json_extract({alias}.payload,'$.matchStatus') END,'pollStatus',{alias}.status,'normalizedData',json({diagnostics}),'sourceNodes',json({nodes}))"


@lru_cache(maxsize=16)
def _record_query(start,end,descending,kind="project"):
    stamp=hostname_audit.time_sql('r');strength=hostname_audit.strength_sql('r');where=["r.label='pollingResults'","r.device=?"]
    if start:where.append(f"({stamp})>=?")
    if end:where.append(f"({stamp})<?")
    order="DESC" if descending else "ASC"
    evidence=_compact_sql("r",kind) if kind=="firmware" else f"CASE WHEN r.status='success' AND project_fast_values(r.project,r.fw) THEN NULL ELSE {_compact_sql('r')} END"
    return f"SELECT r.key,({stamp}) at,({strength}) strength,r.project,r.fw,r.status,{evidence} evidence FROM rm_records r INDEXED BY rm_idx_hostname_latest WHERE "+" AND ".join(where)+f" ORDER BY ({stamp}) {order},({strength}) {order},r.key {order}"


def _records(c,device,start=None,end=None,descending=False,kind="project"):
    return c.execute(_record_query(bool(start),bool(end),descending,kind),[device,*([start] if start else []),*([end] if end else [])])


@lru_cache(maxsize=2048)
def _assess_evidence(document,kind="project"):return _decode_evidence(document,kind)


def _decode_evidence(document,kind="project"):
    evidence=json.loads(document)
    if 'sourceNodes' in evidence:
        # Two passes avoid relying on recursive-CTE output order. Original key
        # spelling/case conflicts and approved envelope shape are preserved.
        nodes=evidence.pop('sourceNodes');values={'0':{}}
        for node in nodes:values[node['id']]=node['value']
        for node in nodes:
            parent=values.get(node['parent'])
            if isinstance(parent,dict):parent[node['name']]=values[node['id']]
        values['0'].update(evidence['normalizedData']);evidence['normalizedData']=values['0']
    return assess_record(evidence,kind)


def _observation(row,kind="project"):
    if row["evidence"] is None:
        assessment={"readState":"known","completeRead":True,"pollStatus":"success","reason":"known","currentVersion":project_version_value(row["project"]),"firmwareVersion":firmware_name(row["fw"]),"signature":json.dumps(["known",project_version_value(row["project"]),firmware_name(row["fw"])],ensure_ascii=False,separators=(",",":")),"sourcePath":" → ".join(POLICY["projectPath"])}
    else:assessment=_assess_evidence(row["evidence"],kind) if len(row["evidence"])<=16384 else _decode_evidence(row["evidence"],kind)
    return {**assessment,"snapshotId":row["key"],"at":row["at"],"timeBasis":"payload_observation" if row["strength"] else "file_last_modified" if row["at"] else "unavailable","sourceCount":1}


def _groups(cursor,kind="project"):
    key=None;chosen=None;signature=None;conflict=False;strength=-1;count=0
    def finish():
        result={**chosen,"sourceCount":count}
        if conflict or not result["at"]:result.update(readState="unknown",completeRead=False,pollStatus="unknown",reason="conflicting_versions" if result["at"] else "unknown_time",currentVersion=None,firmwareVersion=None)
        return result
    for raw in cursor:
        group=raw["at"] or "unknown:"+raw["key"]
        if group!=key:
            if chosen is not None:yield finish()
            key=group;chosen=None;signature=None;conflict=False;strength=-1;count=0
        item=_observation(raw,kind)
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


FRAME_COLS=("device","snapshotId","at","timeBasis","currentVersion","firmwareVersion","readState","reason","sourcePath","sourceCount","previousVersion","previousAt","previousSnapshotId","change","withinPeriod","newerUnusable","completeRead","latestAt","latestSnapshotId","latestStatus","latestVersion","latestReason","selectedIsLatest")


def _compared(frame,previous,period):
    within=bool(frame.get("at") and (not period["from"] or frame["at"]>=period["from"]))
    return {**frame,"previousVersion":previous["currentVersion"] if previous else None,"previousAt":previous["at"] if previous else "","previousSnapshotId":previous["snapshotId"] if previous else None,
            "change":"unknown" if frame["readState"]!="known" or not previous or not within else "unchanged" if frame["currentVersion"]==previous["currentVersion"] else "changed","withinPeriod":within}


def _frames(c,f,period):
    definitions=",".join(key+(" INTEGER" if key in ("sourceCount","withinPeriod","newerUnusable","completeRead","selectedIsLatest") else " TEXT") for key in FRAME_COLS)
    c.execute(f"CREATE TEMP TABLE pv_latest({definitions})")
    batch=[]
    def write():
        if batch:c.executemany("INSERT INTO pv_latest VALUES("+",".join("?" for _ in FRAME_COLS)+")",[tuple(row.get(key) for key in FRAME_COLS) for row in batch]);batch.clear()
    for device in c.execute("SELECT id FROM pv_devices").fetchall():
        chosen=previous=last=None;skipped=0;reason="no_poll"
        for frame in _groups(_records(c,device["id"],end=period["toExclusive"],descending=True,kind=f["analysisKind"]),f["analysisKind"]):
            if last is None:
                last=frame;reason=frame["reason"]
                if frame["readState"]=="known":chosen=frame;continue
            if frame["completeRead"]:
                if chosen is None:chosen=frame
                else:previous=frame;break
            elif chosen is None:skipped+=1
        empty={"snapshotId":None,"at":"","timeBasis":"unavailable","currentVersion":None,"firmwareVersion":None,"readState":"unknown","completeRead":False,"reason":reason,"sourcePath":" → ".join(POLICY["firmwarePath"] if f["analysisKind"]=="firmware" else POLICY["projectPath"]),"sourceCount":0}
        selected=bool(chosen and last and chosen["snapshotId"]==last["snapshotId"])
        compared=_compared(chosen or empty,previous,period)
        if not selected:compared["change"]="unknown"
        batch.append({**compared,"device":device["id"],"newerUnusable":skipped,"latestAt":last["at"] if last else "","latestSnapshotId":last["snapshotId"] if last else None,"latestStatus":last["pollStatus"] if last else "unknown","latestVersion":last["currentVersion"] if last else None,"latestReason":last["reason"] if last else "no_poll","selectedIsLatest":selected})
        if len(batch)>=500:write()
    write();c.execute("CREATE UNIQUE INDEX pv_latest_device ON pv_latest(device)")


def prepare_scope(model,c,raw):
    f=filters_for(raw);period=resolve_period(f);_devices(model,c,f);_frames(c,f,period)
    firmware=[{"value":r[0],"label":r[0]} for r in c.execute("SELECT DISTINCT firmwareVersion FROM pv_latest WHERE firmwareVersion IS NOT NULL ORDER BY firmwareVersion")]
    versions=[r[0] for r in c.execute("SELECT currentVersion FROM pv_latest WHERE readState='known'"+(" AND firmwareVersion=?" if f.get("firmwareVersion") else "")+" GROUP BY currentVersion ORDER BY count(*) DESC,currentVersion LIMIT 6",[f["firmwareVersion"]] if f.get("firmwareVersion") else [])]
    where=[];values=[]
    for key in ("firmwareVersion","currentVersion","previousVersion"):
        if f.get(key):where.append("p."+key+"=?");values.append(f[key])
    if f["change"]!="all":where.append("p.change=?");values.append(f["change"])
    if f["versionSelection"]=="unknown":where.append("p.readState='unknown'")
    elif f["versionSelection"]=="other":
        where.append("p.readState='known'")
        if versions:where.append("p.currentVersion NOT IN ("+",".join("?" for _ in versions)+")");values.extend(versions)
    conditions=" AND ".join(where) or "1=1"
    c.execute(f"CREATE TEMP TABLE pv_selected AS SELECT row_number() OVER(ORDER BY p.at DESC,d.name,p.device,p.snapshotId) position,p.* FROM pv_latest p JOIN pv_devices d ON d.id=p.device WHERE {conditions}",values)
    c.execute("CREATE UNIQUE INDEX pv_selected_position ON pv_selected(position)")
    counts={key:0 for key in CHANGES};roles={key:0 for key in ROLES}
    for r in c.execute("SELECT change,count(*) n FROM pv_selected GROUP BY change"):counts[r["change"]]=r["n"]
    for r in c.execute("SELECT d.role,count(*) n FROM pv_selected p JOIN pv_devices d ON d.id=p.device WHERE d.role IN ('main','child') GROUP BY d.role"):roles[r["role"]]=r["n"]
    categories={r["category"]:r["n"] for r in c.execute("SELECT d.category,count(*) n FROM pv_selected p JOIN pv_devices d ON d.id=p.device GROUP BY d.category")}
    version_rows=[dict(r) for r in c.execute("SELECT currentVersion value,count(*) devices FROM pv_selected WHERE readState='known' GROUP BY currentVersion ORDER BY devices DESC,currentVersion")]
    top=[r["value"] for r in version_rows[:6]];groups=[{"selection":"exact","value":r["value"],"label":r["value"],"devices":r["devices"]} for r in version_rows[:6]]
    if len(version_rows)>6:groups.append({"selection":"other","value":"","label":"Другие версии","devices":sum(r["devices"] for r in version_rows[6:])})
    unknown=c.execute("SELECT count(*) FROM pv_selected WHERE readState='unknown'").fetchone()[0]
    if unknown:groups.append({"selection":"unknown","value":"","label":"Версия не прочитана","devices":unknown})
    total=sum(counts.values())
    return {"analysisKind":f["analysisKind"],"ruleVersion":FIRMWARE_RULE if f["analysisKind"]=="firmware" else POLICY["ruleVersion"],"period":period,"denominator":total,"baseControllers":c.execute("SELECT count(*) FROM pv_devices").fetchone()[0],"summary":{"changes":counts,"roles":roles,"categories":categories,"versionGroups":groups,"topVersions":top,"versionUnknown":unknown},"firmwareVersions":firmware,"total":total,"matchedDevices":total}


def column_options(model,c,raw,page,size):
    f=filters_for(raw);column=f.get("column")
    if column not in (FIRMWARE_COLUMNS if f["analysisKind"]=="firmware" else COLUMNS):raise WorkspaceError("db_filter_invalid")
    f.pop(column,None)
    if column=="currentVersion":f["versionSelection"]="all";f.pop("projectVersion",None)
    metadata_only=column in ("locationId","ip","mac") and f["change"]=="all" and f["versionSelection"]=="all" and not any(f.get(k) for k in ("currentVersion","previousVersion","firmwareVersion"))
    if metadata_only:_devices(model,c,f)
    else:prepare_scope(model,c,f)
    if column=="change":
        rows=sorted((r for r in _change_options(c) if norm(f.get("columnSearch")) in norm(r["label"]+" "+r["value"])),key=lambda r:r["label"])
        return {"options":rows[page*size:(page+1)*size],"hasNext":len(rows)>(page+1)*size}
    # Column SQL is selected only from a fixed whitelist, never request text.
    value={"change":"p.change","currentVersion":"p.currentVersion","previousVersion":"p.previousVersion","locationId":"d.locationId","ip":"d.ip","mac":"project_compact_mac(d.mac)"}[column]
    label="d.locationName" if column=="locationId" else "d.mac" if column=="mac" else value
    query=norm(f.get("columnSearch"));where=f"{value} IS NOT NULL AND {value}!=''"
    args=[]
    if query:
        if column=="mac" and re.fullmatch(r"[a-f0-9:.\-\s]+",query) and compact_mac(query):
            where+=f" AND (instr(norm(({label})||' '||({value})),?)>0 OR instr(({value}),?)>0)";args.extend([query,compact_mac(query)])
        else:where+=f" AND instr(norm(({label})||' '||({value})),?)>0";args.append(query)
    source="pv_devices d" if metadata_only else "pv_selected p JOIN pv_devices d ON d.id=p.device"
    rows=[dict(r) for r in c.execute(f"SELECT {value} value,min({label}) label,count(*) count FROM {source} WHERE {where} GROUP BY {value} ORDER BY label LIMIT ? OFFSET ?",[*args,size+1,page*size])]
    return {"options":rows[:size],"hasNext":len(rows)>size}


def _change_options(c):
    labels={"changed":"Изменилось","unchanged":"Без изменений","unknown":"Нет данных для сравнения"}
    return [{"value":r[0],"label":labels[r[0]],"count":r[1]} for r in c.execute("SELECT change,count(*) FROM pv_selected GROUP BY change ORDER BY change")]


def read_page(c,meta,page,size):
    # Only selected page keys join source payload for provenance, never all history.
    row_sql="""WITH chosen AS (SELECT * FROM pv_selected WHERE position>? AND position<=? ORDER BY position)
        SELECT d.*,p.snapshotId,p.at,p.timeBasis,p.currentVersion,p.firmwareVersion,p.readState,p.reason,p.sourcePath,p.sourceCount,
        p.previousVersion,p.previousAt,p.previousSnapshotId,p.change,p.withinPeriod,p.newerUnusable,p.completeRead,p.latestAt,p.latestSnapshotId,p.latestStatus,p.latestVersion,p.latestReason,p.selectedIsLatest,
        substr(coalesce(json_extract(r.payload,'$.sourceRelativePath'),json_extract(r.payload,'$.filename'),''),1,512) filename,
        substr(coalesce(json_extract(pr.payload,'$.sourceRelativePath'),json_extract(pr.payload,'$.filename'),''),1,512) previousFilename,
        substr(coalesce(json_extract(lr.payload,'$.sourceRelativePath'),json_extract(lr.payload,'$.filename'),''),1,512) latestFilename
        FROM chosen p JOIN pv_devices d ON d.id=p.device
        LEFT JOIN rm_records r ON r.label='pollingResults' AND r.key=p.snapshotId AND r.device=p.device
        LEFT JOIN rm_records pr ON pr.label='pollingResults' AND pr.key=p.previousSnapshotId AND pr.device=p.device
        LEFT JOIN rm_records lr ON lr.label='pollingResults' AND lr.key=p.latestSnapshotId AND lr.device=p.device ORDER BY p.at DESC,d.name,p.device,p.snapshotId"""
    rows=[dict(row) for row in c.execute(row_sql,[page*size,page*size+size+1])]
    for row in rows:row["vip"]=bool(row["vip"]);row["withinPeriod"]=bool(row["withinPeriod"]);row["completeRead"]=bool(row["completeRead"]);row["selectedIsLatest"]=bool(row["selectedIsLatest"])
    for row in rows:
        row["projectVersion"]=row["currentVersion"] if meta["analysisKind"]=="project" else None
        row["latestProjectVersion"]=row["latestVersion"] if meta["analysisKind"]=="project" else None
    return {**meta,"rows":rows[:size],"hasNext":len(rows)>size}


def freeze_export(c):
    # Freeze only selected scalar columns/provenance, then the owner can release its
    # main-database read transaction. No long snapshot lock during browser XLSX work.
    c.execute("""CREATE TEMP TABLE pv_export_rows AS SELECT p.position,d.*,p.snapshotId,p.at,p.timeBasis,
        p.currentVersion,p.firmwareVersion,p.readState,p.reason,p.sourcePath,p.sourceCount,
        p.previousVersion,p.previousAt,p.previousSnapshotId,p.change,p.withinPeriod,p.newerUnusable,p.completeRead,p.latestAt,p.latestSnapshotId,p.latestStatus,p.latestVersion,p.latestReason,p.selectedIsLatest,
        substr(coalesce(json_extract(r.payload,'$.sourceRelativePath'),json_extract(r.payload,'$.filename'),''),1,512) filename,
        substr(coalesce(json_extract(pr.payload,'$.sourceRelativePath'),json_extract(pr.payload,'$.filename'),''),1,512) previousFilename,
        substr(coalesce(json_extract(lr.payload,'$.sourceRelativePath'),json_extract(lr.payload,'$.filename'),''),1,512) latestFilename
        FROM pv_selected p JOIN pv_devices d ON d.id=p.device
        LEFT JOIN rm_records r ON r.label='pollingResults' AND r.key=p.snapshotId AND r.device=p.device
        LEFT JOIN rm_records pr ON pr.label='pollingResults' AND pr.key=p.previousSnapshotId AND pr.device=p.device
        LEFT JOIN rm_records lr ON lr.label='pollingResults' AND lr.key=p.latestSnapshotId AND lr.device=p.device""")
    c.execute("CREATE UNIQUE INDEX pv_export_row_position ON pv_export_rows(position)")


def export_page(c,meta,page,size):
    rows=[dict(row) for row in c.execute("SELECT * FROM pv_export_rows WHERE position>? AND position<=? ORDER BY position",(page*size,page*size+size+1))]
    for row in rows:row.pop("position",None);row["vip"]=bool(row["vip"]);row["withinPeriod"]=bool(row["withinPeriod"]);row["completeRead"]=bool(row["completeRead"]);row["selectedIsLatest"]=bool(row["selectedIsLatest"])
    for row in rows:
        row["projectVersion"]=row["currentVersion"] if meta["analysisKind"]=="project" else None
        row["latestProjectVersion"]=row["latestVersion"] if meta["analysisKind"]=="project" else None
    return {**meta,"rows":rows[:size],"hasNext":len(rows)>size}


def view(model,c,name,raw,page,size):
    if name=="project-facets":return facets(model,c,raw)
    if name=="project-column-options":return column_options(model,c,raw,page,size)
    return read_page(c,prepare_scope(model,c,raw),page,size)
