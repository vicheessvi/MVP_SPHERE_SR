"""Current-SR connection cases, readonly and separate from version semantics."""
from __future__ import annotations
import json
import re
from datetime import date
from pathlib import Path
from . import project_versions as shared,hostname_audit
from .workspace import WorkspaceError

_source=(Path(__file__).resolve().parent.parent/'runtime/connection-error-policy.js').read_text(encoding='utf-8')
POLICY=json.loads(_source.split('/* CONNECTION_ERROR_POLICY_JSON_START */',1)[1].split('/* CONNECTION_ERROR_POLICY_JSON_END */',1)[0])
if POLICY.get('schemaVersion')!=1 or set(POLICY.get('statuses',{}))!={'authorization_error','network_unreachable'} or set(POLICY.get('columns',{}))!={'deviceId','model','ip','lastDate','status','cases','locationId','address','mac'}:raise ValueError('connection_policy_invalid')
STATUSES=POLICY['statuses'];COHORTS=POLICY['cohorts'];COLUMNS=POLICY['columns']
STATUS_SQL="r.label='pollingResults' AND r.status IN ('authorization_error','network_unreachable')"


def filters_for(raw):
    allowed={'analysisKind','domain','category','manufacturer','model','locationId','address','vip','search','period','dateFrom','dateTo','asOf','deviceId','ip','mac','lastDate','status','cases','minCases','maxCases','cohort','column','columnSearch'}
    if not isinstance(raw,dict) or any(k not in allowed or v is not None and (not isinstance(v,str) or len(v)>512) for k,v in raw.items()):raise WorkspaceError('db_filter_invalid')
    f={k:v for k,v in raw.items() if v not in ('',None)};f['analysisKind']='connection';f.setdefault('period','all');f.setdefault('cohort','all')
    if f.get('vip')=='all':f.pop('vip')
    if f.get('vip') not in (None,'yes','no') or f['period'] not in ('all','today','7d','30d','90d','180d','365d','custom') or f.get('status') not in (None,*STATUSES) or f['cohort'] not in ('all',*COHORTS) or f.get('column') not in (None,*COLUMNS):raise WorkspaceError('db_filter_invalid')
    for key in ('cases','minCases','maxCases'):
        if key in f and (not re.fullmatch(r'[1-9][0-9]{0,14}',f[key]) or int(f[key])>=2**53):raise WorkspaceError('db_filter_invalid')
    if int(f.get('minCases','1'))>int(f.get('maxCases',str(2**53-1))):raise WorkspaceError('db_filter_invalid')
    if f.get('mac'):
        f['mac']=shared.compact_mac(f['mac'])
        if not re.fullmatch('[a-f0-9]{12}',f['mac']):raise WorkspaceError('db_filter_invalid')
    if f.get('lastDate') and f['lastDate']!='unknown':
        try:
            if date.fromisoformat(f['lastDate']).isoformat()!=f['lastDate']:raise ValueError()
        except ValueError:raise WorkspaceError('db_filter_invalid')
    shared.resolve_period(f)
    return f


def init_indexes(c):
    at=hostname_audit.time_sql('r').replace('r.','');strength=hostname_audit.strength_sql('r').replace('r.','')
    c.execute(f"CREATE INDEX IF NOT EXISTS rm_idx_connection_cases ON rm_records(device,status,({at}) DESC,({strength}) DESC,key DESC) WHERE label='pollingResults' AND status IN ('authorization_error','network_unreachable')")


def prepare_scope(model,c,raw):
    f=filters_for(raw);period=shared.resolve_period(f);shared.device_scope(model,c,f)
    where=[STATUS_SQL];args=[];at=hostname_audit.time_sql('r');strength=hostname_audit.strength_sql('r')
    for bound,op in (('from','>='),('toExclusive','<')):
        if period[bound]:where.append(f'({at}){op}?');args.append(period[bound])
    c.execute(f"""CREATE TEMP TABLE ce_groups AS WITH cases AS (
        SELECT r.device,r.status,r.key,{at} at,{strength} strength
        FROM pv_devices d CROSS JOIN rm_records r INDEXED BY rm_idx_connection_cases
        ON r.device=d.id WHERE {' AND '.join(where)}), ranked AS (
        SELECT *,count(*) OVER(PARTITION BY device,status) cases,
        sum(at='') OVER(PARTITION BY device,status) unknownDateCases,
        row_number() OVER(PARTITION BY device,status ORDER BY at DESC,strength DESC,key DESC) choice FROM cases)
        SELECT device,status,key snapshotId,at lastAt,CASE WHEN at='' THEN 'unavailable' WHEN strength=1 THEN 'payload_observation' ELSE 'file_last_modified' END timeBasis,cases,unknownDateCases FROM ranked WHERE choice=1""",args)
    where=[];args=[]
    for key,col,op in (('deviceId','device','='),('status','status','='),('cases','cases','='),('minCases','cases','>='),('maxCases','cases','<=')):
        if f.get(key):where.append(col+op+'?');args.append(int(f[key]) if 'Cases' in key or key=='cases' else f[key])
    if f.get('lastDate'):where.append("substr(lastAt,1,10)=?");args.append('' if f['lastDate']=='unknown' else f['lastDate'])
    if where:c.execute('DELETE FROM ce_groups WHERE NOT ('+' AND '.join(where)+')',args)
    c.execute("CREATE TEMP TABLE ce_devices AS SELECT device,CASE WHEN count(*)=2 THEN 'both' WHEN min(status)='authorization_error' THEN 'auth_only' ELSE 'network_only' END cohort FROM ce_groups GROUP BY device")
    c.execute('CREATE UNIQUE INDEX ce_device_key ON ce_devices(device)')
    c.execute("""CREATE TEMP TABLE ce_selected AS SELECT row_number() OVER(ORDER BY g.cases DESC,g.lastAt DESC,d.name,g.device,g.status) position,g.*,x.cohort FROM ce_groups g JOIN ce_devices x USING(device) JOIN pv_devices d ON d.id=g.device WHERE ?='all' OR x.cohort=?""",(f['cohort'],f['cohort']))
    c.execute('CREATE UNIQUE INDEX ce_selected_position ON ce_selected(position)')
    totals=c.execute('SELECT count(*),count(DISTINCT device),coalesce(sum(cases),0),coalesce(sum(unknownDateCases),0) FROM ce_selected').fetchone()
    summary={'statuses':{k:0 for k in STATUSES},'cohorts':{k:0 for k in COHORTS},'categories':{}}
    summary['statuses'].update({r[0]:r[1] for r in c.execute('SELECT status,sum(cases) FROM ce_selected GROUP BY status')})
    summary['cohorts'].update({r[0]:r[1] for r in c.execute('SELECT cohort,count(DISTINCT device) FROM ce_selected GROUP BY cohort')})
    summary['categories']={r[0]:r[1] for r in c.execute('SELECT d.category,count(DISTINCT p.device) FROM ce_selected p JOIN pv_devices d ON d.id=p.device GROUP BY d.category')}
    return {'analysisKind':'connection','ruleVersion':POLICY['ruleVersion'],'period':period,'total':totals[0],'matchedDevices':totals[1],'denominator':totals[1],'cases':totals[2],'unknownDateCases':totals[3],'summary':summary}


ROW_SQL="""SELECT p.position,d.*,p.status,p.cases,p.lastAt,p.timeBasis,p.unknownDateCases,p.cohort,p.snapshotId,
    substr(coalesce(json_extract(r.payload,'$.sourceRelativePath'),json_extract(r.payload,'$.filename'),''),1,512) filename,
    substr(coalesce(json_extract(r.payload,'$.rawSha256'),''),1,64) rawSha256
    FROM ce_selected p JOIN pv_devices d ON d.id=p.device
    LEFT JOIN rm_records r ON r.label='pollingResults' AND r.key=p.snapshotId AND r.device=p.device"""


def _page(c,meta,sql,args,size):
    rows=[dict(r) for r in c.execute(sql,args)]
    for row in rows:row.pop('position',None);row['vip']=bool(row['vip'])
    return {**meta,'rows':rows[:size],'hasNext':len(rows)>size}


def read_page(c,meta,page,size):
    return _page(c,meta,ROW_SQL+' WHERE p.position>? AND p.position<=? ORDER BY p.position',(page*size,page*size+size+1),size)


def freeze_export(c):
    c.execute('CREATE TEMP TABLE ce_export_rows AS '+ROW_SQL);c.execute('CREATE UNIQUE INDEX ce_export_position ON ce_export_rows(position)')


def export_page(c,meta,page,size):
    return _page(c,meta,'SELECT * FROM ce_export_rows WHERE position>? AND position<=? ORDER BY position',(page*size,page*size+size+1),size)


def column_options(model,c,raw,page,size):
    f=filters_for(raw);column=f.get('column')
    if column not in COLUMNS:raise WorkspaceError('db_filter_invalid')
    f.pop(column,None)
    if column=='cases':f.pop('minCases',None);f.pop('maxCases',None)
    prepare_scope(model,c,f)
    values={'deviceId':'d.id','model':'d.model','ip':'d.ip','lastDate':"CASE WHEN p.lastAt='' THEN 'unknown' ELSE substr(p.lastAt,1,10) END",'status':'p.status','cases':'cast(p.cases AS TEXT)','locationId':'d.locationId','address':'d.address','mac':'project_compact_mac(d.mac)'}
    value=values[column];label={'deviceId':"d.name||' · '||d.ip||' · '||d.id",'locationId':"coalesce(nullif(d.locationName,''),d.locationId)",'mac':'d.mac','status':"CASE p.status WHEN 'authorization_error' THEN 'Ошибка авторизации' ELSE 'Недоступно по сети' END",'lastDate':"CASE WHEN p.lastAt='' THEN 'Дата не подтверждена' ELSE substr(p.lastAt,1,10) END"}.get(column,value)
    where=f"{value}!='' AND instr(norm(({label})||' '||({value})),?)>0";args=[shared.norm(f.get('columnSearch'))]
    if column=='mac' and args[0] and shared.compact_mac(args[0]):where=f"{value}!='' AND (instr(norm(({label})||' '||({value})),?)>0 OR instr(({value}),?)>0)";args.append(shared.compact_mac(args[0]))
    source=' FROM ce_selected p JOIN pv_devices d ON d.id=p.device WHERE '+where+' GROUP BY '+value
    total=c.execute('SELECT count(*) FROM (SELECT '+value+source+')',args).fetchone()[0]
    rows=[dict(r) for r in c.execute(f'SELECT {value} value,min({label}) label,count(*) count'+source+' ORDER BY label,value LIMIT ? OFFSET ?',[*args,size+1,page*size])]
    return {'options':rows[:size],'hasNext':len(rows)>size,'total':total}


def facets(model,c,raw):
    f=filters_for(raw);base={k:v for k,v in f.items() if k not in ('domain','category','manufacturer','model','locationId','address')}
    prepare_scope(model,c,base)
    c.execute('DELETE FROM pv_devices WHERE id NOT IN (SELECT device FROM ce_selected)')
    result=shared.metadata_facets(c,f,include_category=True,limit=100)
    return {**result,'optionsLimit':100}


def view(model,c,name,raw,page,size):
    if name=='connection-facets':return facets(model,c,raw)
    if name=='connection-column-options':return column_options(model,c,raw,page,size)
    return read_page(c,prepare_scope(model,c,raw),page,size)
