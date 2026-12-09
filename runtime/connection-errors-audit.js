(function(root){"use strict";
  const P=root.MVP_CONNECTION_ERROR_POLICY||(typeof require==="function"?require("./connection-error-policy"):null);
  const shared=root.MVP_PROJECT_VERSION_AUDIT||(typeof require==="function"?require("./project-version-audit"):null);
  const {norm}=shared,COLUMNS=P.columns,STATUSES=P.statuses,COHORTS=P.cohorts;
  const compact=value=>String(value||"").toLowerCase().replace(/[^a-f0-9]/g,"");
  const invalid=()=>{const e=new Error("db_filter_invalid");e.safeCode="db_filter_invalid";throw e;};
  function filtersFor(raw={}){
    const allowed=["analysisKind","domain","category","manufacturer","model","locationId","address","vip","search","period","dateFrom","dateTo","asOf","deviceId","ip","mac","lastDate","status","cases","minCases","maxCases","cohort","column","columnSearch"];
    if(!raw||Array.isArray(raw)||typeof raw!=="object"||Object.entries(raw).some(([k,v])=>!allowed.includes(k)||v!=null&&(typeof v!=="string"||v.length>512)))return invalid();
    const f={...Object.fromEntries(Object.entries(raw).filter(([,v])=>v!==""&&v!=null)),analysisKind:"connection",period:raw.period||"all",cohort:raw.cohort||"all"};
    if(f.vip==="all")delete f.vip;
    if(f.vip&&!["yes","no"].includes(f.vip)||!["all","today","7d","30d","90d","180d","365d","custom"].includes(f.period)||f.status&&!Object.hasOwn(STATUSES,f.status)||!Object.hasOwn(COHORTS,f.cohort)&&f.cohort!=="all"||f.column&&!Object.hasOwn(COLUMNS,f.column))return invalid();
    for(const key of ["cases","minCases","maxCases"])if(f[key]&&(!/^[1-9][0-9]{0,14}$/.test(f[key])||!Number.isSafeInteger(Number(f[key]))))return invalid();
    if(Number(f.minCases||1)>Number(f.maxCases||Number.MAX_SAFE_INTEGER))return invalid();
    if(f.mac){f.mac=compact(f.mac);if(!/^[a-f0-9]{12}$/.test(f.mac))return invalid();}
    if(f.lastDate&&f.lastDate!=="unknown"&&(!/^\d{4}-\d{2}-\d{2}$/.test(f.lastDate)||!Number.isFinite(Date.parse(f.lastDate))||new Date(f.lastDate).toISOString().slice(0,10)!==f.lastDate))return invalid();
    shared.periodBounds(f);return f;
  }
  const resolvePeriod=f=>shared.periodBounds(filtersFor(f));
  function collect(data,f){
    const period=resolvePeriod(f),devices=shared.metadata(data,f,false),byId=new Map(devices.map(d=>[d.id,d])),groups=new Map();
    for(const record of data.pollingResults||[]){
      const status=record.operationalStatus||record.pollStatus;
      if(record.parseStatus!=="parsed"||record.matchStatus!=="matched"||!Object.hasOwn(STATUSES,status)||!byId.has(record.deviceId))continue;
      const time=shared.observationTime(record);if(period.from&&(!time.at||time.at<period.from)||period.toExclusive&&(!time.at||time.at>=period.toExclusive))continue;
      const key=JSON.stringify([record.deviceId,status]),old=groups.get(key),row={...byId.get(record.deviceId),status,lastAt:time.at,timeBasis:time.strength?"payload_observation":time.at?"file_last_modified":"unavailable",strength:time.strength,snapshotId:record.id,filename:(record.sourceRelativePath||record.filename||"").slice(0,512),rawSha256:(record.rawSha256||"").slice(0,64)};
      const newer=!old||row.lastAt>old.lastAt||row.lastAt===old.lastAt&&(row.strength>old.strength||row.strength===old.strength&&String(row.snapshotId)>String(old.snapshotId));
      groups.set(key,{...(newer?row:old),cases:(old?.cases||0)+1,unknownDateCases:(old?.unknownDateCases||0)+(time.at?0:1)});
    }
    const rows=[...groups.values()].filter(r=>(!f.deviceId||r.id===f.deviceId)&&(!f.status||r.status===f.status)&&(!f.lastDate||(r.lastAt.slice(0,10)||"unknown")===f.lastDate)&&(!f.cases||r.cases===Number(f.cases))&&(!f.minCases||r.cases>=Number(f.minCases))&&(!f.maxCases||r.cases<=Number(f.maxCases)));
    const masks=new Map();for(const r of rows)masks.set(r.id,(masks.get(r.id)||0)|(r.status==="authorization_error"?1:2));
    for(const r of rows)r.cohort={1:"auth_only",2:"network_only",3:"both"}[masks.get(r.id)];
    return {period,rows:rows.filter(r=>f.cohort==="all"||r.cohort===f.cohort)};
  }
  function buildView(data,query={}){
    const f=filtersFor(query.filters||{}),{period,rows}=collect(data,f),summary={statuses:Object.fromEntries(Object.keys(STATUSES).map(k=>[k,0])),cohorts:Object.fromEntries(Object.keys(COHORTS).map(k=>[k,0])),categories:{}},seen=new Set();let cases=0,unknownDateCases=0;
    for(const r of rows){cases+=r.cases;unknownDateCases+=r.unknownDateCases;summary.statuses[r.status]+=r.cases;if(!seen.has(r.id)){seen.add(r.id);summary.cohorts[r.cohort]++;summary.categories[r.category]=(summary.categories[r.category]||0)+1;}}
    rows.sort((a,b)=>b.cases-a.cases||(a.lastAt>b.lastAt?-1:a.lastAt<b.lastAt?1:0)||(a.name<b.name?-1:a.name>b.name?1:0)||(String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0)||(a.status<b.status?-1:1));
    const page=query.page||0,size=query.size||50;if(!Number.isSafeInteger(page)||page<0||!Number.isSafeInteger(size)||size<1||size>100)return invalid();
    return {analysisKind:"connection",ruleVersion:P.ruleVersion,period,total:rows.length,matchedDevices:seen.size,denominator:seen.size,cases,unknownDateCases,summary,rows:rows.slice(page*size,(page+1)*size).map(({strength,...r})=>r),hasNext:rows.length>(page+1)*size};
  }
  function columnOptions(data,query={},pageArg=0,sizeArg=50){
    if(!query.filters)query={filters:query,page:pageArg,size:sizeArg};const f=filtersFor(query.filters),column=f.column;if(!COLUMNS[column])return invalid();delete f[column];if(column==="cases"){delete f.minCases;delete f.maxCases;}
    const rows=collect(data,f).rows,values=new Map(),search=norm(f.columnSearch),page=query.page||0,size=query.size||50;
    if(!Number.isSafeInteger(page)||page<0||!Number.isSafeInteger(size)||size<1||size>100)return invalid();
    for(const r of rows){const value=column==="deviceId"?r.id:column==="lastDate"?r.lastAt.slice(0,10)||"unknown":column==="mac"?compact(r.mac):String(r[column]??"");const label=column==="deviceId"?[r.name,r.ip,r.id].join(" · "):column==="status"?STATUSES[value]:column==="locationId"?r.locationName||value:column==="lastDate"&&value==="unknown"?"Дата не подтверждена":column==="mac"?r.mac:value;
      if(!value||!norm(label+" "+value).includes(search)&&!(column==="mac"&&compact(search)&&value.includes(compact(search))))continue;const old=values.get(value);values.set(value,{value,label:old&&old.label<label?old.label:label,count:(old?.count||0)+1});}
    const list=[...values.values()].sort((a,b)=>a.label<b.label?-1:a.label>b.label?1:a.value<b.value?-1:1);return {options:list.slice(page*size,(page+1)*size),hasNext:list.length>(page+1)*size,total:list.length};
  }
  function buildFacets(data,raw={}){
    const f=filtersFor(raw),dims=[["domain","domains"],["category","categories"],["manufacturer","manufacturers"],["model","models"],["locationId","locations"],["address","addresses"]],base={...f};for(const [k]of dims)delete base[k];
    let rows=collect(data,base).rows;const unique=new Map(rows.map(r=>[r.id,r]));rows=[...unique.values()];const result={},selected={};
    for(const [key,name]of dims){const values=new Map();for(const r of rows){const value=norm(key==="manufacturer"?r.manufacturerKey:r[key]);if(value)values.set(value,{value,label:key==="locationId"?r.locationName||r[key]:r[key],...(key==="locationId"?{address:r.address}:{})});}let choices=[...values.values()].sort((a,b)=>a.label<b.label?-1:a.label>b.label?1:0).slice(0,100);const chosen=norm(f[key]);if(chosen&&values.has(chosen)){selected[key]=chosen;if(!choices.some(r=>r.value===chosen))choices=[...choices.slice(0,99),values.get(chosen)];rows=rows.filter(r=>norm(key==="manufacturer"?r.manufacturerKey:r[key])===chosen);}result[name]=choices;}
    return {...result,selected,optionsLimit:100};
  }
  const api={POLICY:P,COLUMNS,STATUSES,COHORTS,norm,filtersFor,resolvePeriod,buildView,columnOptions,buildFacets};root.MVP_CONNECTION_ERRORS_AUDIT=api;if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
