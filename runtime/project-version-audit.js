(function(root){
  "use strict";
  const POLICY=root.MVP_PROJECT_VERSION_POLICY||(typeof require==="function"?require("./project-version-policy"):null);
  const timeSource=root.MVP_HOSTNAME_AUDIT||(typeof require==="function"?require("./hostname-audit"):null);
  const lookup=timeSource.lookup;
  const norm=value=>typeof value==="string"?value.trim().toLowerCase().replace(/ё/g,"е").replace(/\s+/g," "):"";
  const plain=value=>!!value&&typeof value==="object"&&!Array.isArray(value);
  const ROLES={main:"Главный контроллер",child:"Дочерний контроллер"};
  const CHANGES={changed:"Изменилось",unchanged:"Без изменений",unknown:"Нет данных для сравнения"};
  const REASONS={no_poll:"Нет сопоставленного опроса устройства.",no_observation_in_period:"Нет сопоставленного опроса в выбранном периоде.",unusable_snapshot:"Опрос не разобран или связь с устройством не подтверждена.",read_failed:"Последний опрос не подтвердил чтение данных.",version_unavailable:"Версия проекта отсутствует или имеет неподтверждённый формат.",conflicting_versions:"Источники с одинаковым временем содержат разные значения или статусы.",unknown_time:"Время наблюдения не подтверждено.",known_partial:"Версия присутствует в JSON, но опрос в целом неуспешен.",known:"Версия прочитана из JSON."};
  function declared(device,fields,headers,aliases={}){
    const values=[];
    for(const key of fields){const item=lookup(device,[key]);if(item.conflict)return null;if(item.present&&norm(item.value))values.push(norm(item.value));}
    for(const key of headers){const item=lookup(device,["rawRow",key]);if(item.conflict)return null;if(item.present&&norm(item.value))values.push(norm(item.value));}
    const canonical=values.map(value=>aliases[value]||value);return new Set(canonical).size>1?null:canonical[0]||"";
  }
  function controllerRole(device){
    if(!plain(device))return "";
    const cls=declared(device,POLICY.classFields,POLICY.classHeaders,POLICY.classAliases);if(cls===POLICY.mainClass)return "main";
    return cls===POLICY.childClass&&declared(device,POLICY.typeFields,POLICY.typeHeaders)===POLICY.childType?"child":"";
  }
  function versionValue(raw){
    if(plain(raw)){
      if(Object.keys(raw).some(key=>!["result","meta"].includes(key.toLowerCase())))return null;
      const meta=lookup(raw,["meta"]),result=lookup(raw,["result"]);
      if(meta.conflict||meta.present&&!plain(meta.value)||result.conflict||!result.present)return null;
      raw=result.value;
    }
    if(typeof raw==="number"){if(!Number.isFinite(raw)||Number.isInteger(raw)&&!Number.isSafeInteger(raw))return null;raw=String(raw);}
    if(typeof raw!=="string")return null;
    raw=raw.trim();return raw&&raw.length<=POLICY.maxVersionLength&&!/[\x00-\x1f\x7f]/.test(raw)?raw:null;
  }
  function projectVersionValue(raw){const value=versionValue(raw);return value&&/^\d+\.\d+\.\d+\.0$/.test(value)?value.slice(0,-2):value;}
  function configLookup(data,path){
    let value=data;const trace=[];
    for(const key of path){
      for(let n=0;n<2&&plain(value)&&!Object.keys(value).some(k=>k.toLowerCase()===key.toLowerCase());n++){
        if(Object.keys(value).some(k=>!["result","meta"].includes(k.toLowerCase())))break;
        const result=lookup(value,["result"]),meta=lookup(value,["meta"]);if(result.conflict||meta.conflict)return {conflict:true};if(!plain(result.value)||meta.present&&!plain(meta.value))break;value=result.value;trace.push("result");
      }
      const item=lookup(value,[key]);if(item.conflict||!item.present)return item;value=item.value;trace.push(key);
    }
    return {present:true,value,conflict:false,sourcePath:trace.join(" → ")+(plain(value)?" → result":"")};
  }
  function projectObservation(data){
    const primary=lookup(data,POLICY.projectPath),value=primary.conflict?null:projectVersionValue(primary.value);
    if(primary.conflict||value!==null)return {value,conflict:primary.conflict,sourcePath:POLICY.projectPath.join(" → ")+(plain(primary.value)?" → result":"")};
    for(const path of POLICY.projectFallbackPaths){const item=configLookup(data,path),fallback=item.conflict?null:projectVersionValue(item.value);if(fallback!==null)return {value:fallback,conflict:false,sourcePath:item.sourcePath};}
    return {value:null,conflict:false,sourcePath:POLICY.projectPath.join(" → ")};
  }
  function assessRecord(record,kind="project"){
    const data=plain(record?.normalizedData)?record.normalizedData:{};
    const read=record?.parseStatus==="parsed"&&record?.matchStatus==="matched"&&(record.pollStatus==="success"||record.operationalStatus==="success"||data.ok===true||["success","partial"].includes(data.pollingDiagnostics?.jsonStatus));
    const firmware=lookup(data,POLICY.firmwarePath),project=kind==="firmware"?{value:firmware.conflict?null:firmwareName(firmware.value),conflict:firmware.conflict,sourcePath:POLICY.firmwarePath.join(" → ")+(plain(firmware.value)?" → result":"")}:projectObservation(data);
    const matched=record?.parseStatus==="parsed"&&record?.matchStatus==="matched",value=matched&&!project.conflict?project.value:null,fw=matched&&!firmware.conflict?firmwareName(firmware.value):null;
    const reason=!matched?"unusable_snapshot":project.conflict?"conflicting_versions":value!==null?read?"known":"known_partial":!read?"read_failed":"version_unavailable",status=record.operationalStatus||record.pollStatus||"unknown";
    return {readState:value===null?"unknown":"known",completeRead:read&&value!==null,pollStatus:POLICY.pollStatuses.includes(status)?status:"unknown",reason,currentVersion:value,firmwareVersion:fw,projectVersion:kind==="project"?value:null,signature:JSON.stringify(kind==="firmware"?[reason,value]:[reason,value,fw]),sourcePath:project.sourcePath};
  }
  function firmwareName(raw){let value=versionValue(raw);if(value===null)return null;while(/\([^()]*\)/.test(value))value=value.replace(/\*?\s*\([^()]*\)/g," ");return value.replace(/\s+/g," ").trim()||null;}
  const compactMac=value=>String(value||"").toLowerCase().replace(/[^a-f0-9]/g,"");
  const COLUMNS={change:"Изменение",projectVersion:"Текущая версия",previousVersion:"Предыдущая версия",locationId:"Локация",ip:"IP",mac:"MAC"};
  const FIRMWARE_COLUMNS={change:"Изменение",currentVersion:"Текущая версия",previousVersion:"Предыдущая версия",ip:"IP"};
  const columnsFor=kind=>kind==="firmware"?FIRMWARE_COLUMNS:{...COLUMNS,currentVersion:COLUMNS.projectVersion};
  const invalid=()=>{throw Object.assign(new Error("db_filter_invalid"),{safeCode:"db_filter_invalid"});};
  function filtersFor(input={}){
    if(!plain(input))return invalid();
    const f={...input,analysisKind:input.analysisKind||"project",controllerRole:input.controllerRole||"all",period:input.period||"all",change:input.change||"all",versionSelection:input.versionSelection||"all"};
    if(!["project","firmware"].includes(f.analysisKind))return invalid();
    if(f.analysisKind==="project"&&input.projectVersion)f.currentVersion=input.projectVersion;
    if(f.analysisKind==="project"&&f.column==="projectVersion")f.column="currentVersion";
    for(const key of ["mode","referenceGroup","referenceProjectVersion","detailChange"])delete f[key];
    for(const value of Object.values(f))if(value!==undefined&&value!==null&&(typeof value!=="string"||value.length>512))return invalid();
    if(f.vip==="all")delete f.vip;if(f.vip&&!["yes","no"].includes(f.vip))return invalid();
    for(const [key,allowed]of [["controllerRole",["all","main","child"]],["change",["all","changed","unchanged","unknown"]],["versionSelection",["all","exact","other","unknown"]],["period",["all","today","7d","30d","90d","180d","365d","custom"]]])if(!allowed.includes(f[key]))return invalid();
    for(const key of ["firmwareVersion","currentVersion","previousVersion"])if(f[key]){const value=f.analysisKind==="firmware"?firmwareName(f[key]):key==="firmwareVersion"?versionValue(f[key]):projectVersionValue(f[key]);if(value===null)return invalid();f[key]=value;}
    if(f.versionSelection==="exact"&&!f.currentVersion)return invalid();
    if(f.mac){f.mac=compactMac(f.mac);if(!/^[a-f0-9]{12}$/.test(f.mac))return invalid();}
    if(f.column&&!Object.hasOwn(columnsFor(f.analysisKind),f.column))return invalid();
    return f;
  }
  function resolvePeriod(filters={}){
    return periodBounds(filtersFor(filters));
  }
  function periodBounds(f){
    const asOf=timeSource.normalizedAt(f.asOf||new Date().toISOString());if(!asOf)return invalid();
    let from=null,toExclusive=null;
    if(f.period==="custom"){
      const date=value=>{if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return invalid();const number=Date.parse(value+"T00:00:00Z");if(!Number.isFinite(number)||new Date(number).toISOString().slice(0,10)!==value)return invalid();return number;};
      const first=date(f.dateFrom),last=date(f.dateTo);if(first>last)return invalid();from=new Date(first).toISOString();toExclusive=new Date(last+86400000).toISOString();
    }else if(f.period!=="all"){
      const now=Date.parse(asOf);from=new Date(f.period==="today"?Date.parse(asOf.slice(0,10)+"T00:00:00Z"):now-Number(f.period.slice(0,-1))*86400000).toISOString();toExclusive=asOf;
    }
    return {id:f.period,from,toExclusive,asOf,timeZone:"UTC"};
  }
  function metadata(data,f,controllerOnly=f.analysisKind!=="firmware"){
    const locations=new Map((data.locations||[]).map(row=>[row.id,row]));
    return (data.devices||data.inventoryDevices||[]).filter(device=>device.inCurrentSr!==false&&(!controllerOnly||controllerRole(device))).map(device=>{
      const location=locations.get(device.locationId)||{},role=controllerRole(device),category=role==="main"?"controller":role==="child"?"child_controller":norm(device.category)||"other";
      return {id:device.id,name:device.nameRaw||device.modelRaw||"Без имени",role,category,manufacturerKey:norm(device.manufacturerNormalized||device.manufacturerRaw),manufacturer:device.manufacturerRaw||device.manufacturerNormalized||"",model:device.modelRaw||device.model||"",domain:device.domain||"",locationId:device.locationId||"",locationName:location.name||"",address:location.address||"",ip:device.ipNormalized||device.ipRaw||"",mac:device.macNormalized||device.macRaw||"",vip:!!(device.deviceVip||location.vip),serial:device.serialNumber||"",inventory:device.inventoryNumber||""};
    }).filter(row=>matchesMetadata(row,f));
  }
  function matchesMetadata(row,f){
    if(f.analysisKind!=="firmware"&&f.controllerRole&&f.controllerRole!=="all"&&row.role!==f.controllerRole)return false;
    if(["domain","category","manufacturer","model","locationId","address"].some(key=>f[key]&&norm(key==="manufacturer"?row.manufacturerKey:row[key])!==norm(f[key])))return false;
    if(f.ip&&row.ip!==f.ip||f.mac&&compactMac(row.mac)!==f.mac)return false;
    if(f.vip&&row.vip!==(f.vip==="yes"))return false;
    if(f.search){const search=norm(f.search),haystack=norm([row.name,row.model,row.manufacturer,row.ip,row.mac,row.domain,row.locationName,row.address,row.serial,row.inventory].join(" ")),compact=search.replace(/[^a-f0-9]/g,"");if(!haystack.includes(search)&&!(/^[a-f0-9:.\-\s]{4,32}$/.test(search)&&compact.length>=4&&String(row.mac).toLowerCase().replace(/[^a-f0-9]/g,"").includes(compact)))return false;}
    return true;
  }
  function frames(records,kind="project"){
    const groups=new Map();
    for(const record of records){const time=timeSource.snapshotTime(record),key=time.at||"unknown:"+record.id;const item={record,time,audit:assessRecord(record,kind)};if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
    const output=[];
    for(const candidates of groups.values()){
      const strength=Math.max(...candidates.map(item=>item.time.strength)),best=candidates.filter(item=>item.time.strength===strength).sort((a,b)=>String(a.record.id)<String(b.record.id)?-1:1),chosen=best.at(-1);
      let state={...chosen.audit};if(!chosen.time.at||new Set(best.map(item=>item.audit.signature)).size>1)state={...state,readState:"unknown",completeRead:false,pollStatus:"unknown",reason:chosen.time.at?"conflicting_versions":"unknown_time",currentVersion:null,firmwareVersion:null};
      output.push({...state,completeRead:state.readState==="known"&&state.completeRead,at:chosen.time.at,timeBasis:chosen.time.strength?"payload_observation":chosen.time.basis,snapshotId:chosen.record.id,filename:chosen.record.sourceRelativePath||chosen.record.filename||"",sourceCount:best.length});
    }
    output.sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:String(a.snapshotId)<String(b.snapshotId)?-1:1);
    let previous=null;
    for(const row of output){Object.assign(row,{previousVersion:previous?.currentVersion??null,previousAt:previous?.at||"",previousSnapshotId:previous?.snapshotId||null,previousFilename:previous?.filename||"",change:row.readState!=="known"||!previous?"unknown":previous.currentVersion===row.currentVersion?"unchanged":"changed"});if(row.completeRead)previous=row;}
    return output;
  }
  const inPeriod=(row,period)=>!period.from&&!period.toExclusive||!!row.at&&(!period.from||row.at>=period.from)&&(!period.toExclusive||row.at<period.toExclusive);
  function collect(data,f,period){
    const devices=metadata(data,f),histories=new Map(),latest=[];
    for(const row of data.pollingResults||[]){if(!row.deviceId)continue;if(!histories.has(row.deviceId))histories.set(row.deviceId,[]);histories.get(row.deviceId).push(row);}
    for(const device of devices){const found=frames(histories.get(device.id)||[],f.analysisKind).filter(row=>!period.toExclusive||row.at&&row.at<period.toExclusive),last=found.at(-1),chosen=last?.readState==="known"?last:found.filter(row=>row.completeRead).at(-1),withinPeriod=!!chosen&&inPeriod(chosen,period),selectedIsLatest=!!chosen&&chosen.snapshotId===last?.snapshotId;
      latest.push({...device,...(chosen||{at:"",timeBasis:"unavailable",snapshotId:null,filename:"",sourceCount:0,completeRead:false,currentVersion:null,firmwareVersion:null,previousVersion:null,previousAt:"",previousSnapshotId:null,previousFilename:"",change:"unknown",readState:"unknown",reason:last?.reason||"no_poll",sourcePath:(f.analysisKind==="firmware"?POLICY.firmwarePath:POLICY.projectPath).join(" → ")}),withinPeriod,newerUnusable:chosen?found.filter(row=>row.at>chosen.at).length:found.length,latestAt:last?.at||"",latestSnapshotId:last?.snapshotId||null,latestFilename:last?.filename||"",latestStatus:last?.pollStatus||"unknown",latestVersion:last?.currentVersion??null,latestReason:last?.reason||"no_poll",selectedIsLatest,...(!withinPeriod||!selectedIsLatest?{change:"unknown"}:{})});
      const row=latest.at(-1);row.projectVersion=f.analysisKind==="project"?row.currentVersion:null;row.latestProjectVersion=f.analysisKind==="project"?row.latestVersion:null;
    }
    return {baseControllers:devices.length,latest};
  }
  function summarize(latest,f){
    const counts=Object.fromEntries(Object.keys(CHANGES).map(key=>[key,0])),roles={main:0,child:0},categories=new Map(),versions=new Map();let versionUnknown=0;
    for(const row of latest){counts[row.change]+=1;if(Object.hasOwn(roles,row.role))roles[row.role]+=1;categories.set(row.category,(categories.get(row.category)||0)+1);if(row.readState==="known")versions.set(row.currentVersion,(versions.get(row.currentVersion)||0)+1);else versionUnknown++;}
    const sorted=[...versions].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)),top=sorted.slice(0,6),versionGroups=top.map(([value,devices])=>({selection:"exact",value,label:value,devices}));
    if(sorted.length>6)versionGroups.push({selection:"other",value:"",label:"Другие версии",devices:sorted.slice(6).reduce((sum,item)=>sum+item[1],0)});
    if(versionUnknown)versionGroups.push({selection:"unknown",value:"",label:"Версия не прочитана",devices:versionUnknown});
    return {changes:counts,roles,categories:Object.fromEntries(categories),versionGroups,topVersions:top.map(item=>item[0]),versionUnknown};
  }
  function rowMatches(row,f,topVersions){
    if(f.change!=="all"&&row.change!==f.change)return false;
    if(f.currentVersion&&row.currentVersion!==f.currentVersion||f.previousVersion&&row.previousVersion!==f.previousVersion||f.ip&&row.ip!==f.ip||f.mac&&compactMac(row.mac)!==f.mac)return false;
    if(f.versionSelection==="exact"&&row.currentVersion!==f.currentVersion||f.versionSelection==="unknown"&&row.readState!=="unknown"||f.versionSelection==="other"&&(row.readState!=="known"||topVersions.includes(row.currentVersion)))return false;
    return true;
  }
  function buildView(data,query={}){
    const f=filtersFor(query.filters||{}),period=resolvePeriod(f),scope=collect(data,f,period),latest=scope.latest.filter(row=>!f.firmwareVersion||row.firmwareVersion===f.firmwareVersion),summary=summarize(latest,f);
    const rows=latest.filter(row=>rowMatches(row,f,summary.topVersions)),selectedSummary=summarize(rows,f);
    rows.sort((a,b)=>a.at>b.at?-1:a.at<b.at?1:a.name<b.name?-1:a.name>b.name?1:String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:String(a.snapshotId||a.id)<String(b.snapshotId||b.id)?-1:1);
    const page=query.page||0,size=query.size||50;if(!Number.isSafeInteger(page)||page<0||!Number.isSafeInteger(size)||size<1||size>100)return invalid();
    const firmwareVersions=[...new Set(scope.latest.map(row=>row.firmwareVersion).filter(value=>value!==null))].sort().map(value=>({value,label:value}));
    return {analysisKind:f.analysisKind,ruleVersion:f.analysisKind==="firmware"?POLICY.firmwareRuleVersion:POLICY.ruleVersion,period,denominator:rows.length,baseControllers:scope.baseControllers,summary:selectedSummary,firmwareVersions,total:rows.length,matchedDevices:rows.length,rows:rows.slice(page*size,(page+1)*size).map(({signature,...row})=>row),hasNext:rows.length>(page+1)*size};
  }
  function buildFacets(data,filters={}){
    const f=filtersFor(filters),base={analysisKind:f.analysisKind,controllerRole:f.controllerRole,search:f.search||"",vip:f.vip||""},result={},selected={controllerRole:f.controllerRole};
    for(const [key,name]of [["domain","domains"],...(f.analysisKind==="firmware"?[["category","categories"]]:[]),["manufacturer","manufacturers"],["model","models"],["locationId","locations"],["address","addresses"]]){
      const values=new Map();for(const row of metadata(data,base)){const value=norm(key==="manufacturer"?row.manufacturerKey:row[key]);if(value)values.set(value,{value,label:key==="locationId"?row.locationName||row[key]:row[key],...(key==="locationId"?{address:row.address}:{})});}
      result[name]=[...values.values()].sort((a,b)=>a.label.localeCompare(b.label,"ru"));const choice=norm(f[key]);if(choice&&values.has(choice)){selected[key]=choice;base[key]=choice;}
    }
    return {...result,selected};
  }
  function columnOptions(data,query={}){
    const f=filtersFor(query.filters||{}),column=f.column;if(!columnsFor(f.analysisKind)[column])return invalid();delete f[column];if(column==="currentVersion"){f.versionSelection="all";delete f.projectVersion;}const page=query.page||0,size=query.size||50;
    if(!Number.isSafeInteger(page)||page<0||!Number.isSafeInteger(size)||size<1||size>100)return invalid();
    const period=resolvePeriod(f),raw=collect(data,f,period).latest,top=summarize(raw.filter(row=>!f.firmwareVersion||row.firmwareVersion===f.firmwareVersion),f).topVersions,values=new Map();
    for(const row of raw){if(f.firmwareVersion&&row.firmwareVersion!==f.firmwareVersion||!rowMatches(row,f,top))continue;const value=column==="mac"?compactMac(row.mac):row[column],label=column==="change"?CHANGES[value]:column==="locationId"?row.locationName:column==="mac"?row.mac:value,query=norm(f.columnSearch);if(!value||!norm(label+" "+value).includes(query)&&!(column==="mac"&&/^[a-f0-9:.\-\s]+$/.test(query)&&compactMac(query)&&value.includes(compactMac(query))))continue;const old=values.get(value);values.set(value,{value,label:old&&old.label<label?old.label:label,count:(old?.count||0)+1});}
    const list=[...values.values()].sort((a,b)=>a.label<b.label?-1:a.label>b.label?1:0);return {options:list.slice(page*size,(page+1)*size),hasNext:list.length>(page+1)*size};
  }
  const api={POLICY,ROLES,CHANGES,COLUMNS,FIRMWARE_COLUMNS,columnsFor,REASONS,norm,controllerRole,versionValue,projectVersionValue,configLookup,projectObservation,firmwareName,assessRecord,observationTime:timeSource.snapshotTime,filtersFor,resolvePeriod,periodBounds,metadata,matchesMetadata,frames,buildView,buildFacets,columnOptions};
  root.MVP_PROJECT_VERSION_AUDIT=api;if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
