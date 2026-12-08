(function(root){
  "use strict";
  const POLICY=root.MVP_HOSTNAME_POLICY||(typeof module==="object"&&module.exports?require("./hostname-policy"):null);
  const LABELS={correct:"Корректный Host Name",prefix_missing:"Префикс не проставлен",missing:"Значение отсутствует",unconfirmed:"Нет подтверждённых данных",not_supported:"Нет контракта опроса"};
  const REASONS={polling_contract_missing:"Для модели пока нет реализованного контракта опроса JSON.",no_poll:"Нет сопоставленного JSON-опроса устройства.",unusable_snapshot:"Последний файл не разобран или не сопоставлен однозначно.",latest_failed:"Последний JSON не подтвердил чтение; более старое успешное имя не подставляется.",network_field_unconfirmed:"В текущем контракте пока не подтверждён сетевой Host Name. Site Name/System Name не заменяют его.",adapter_mismatch:"Контракт последнего JSON не совпадает с текущей моделью.",model_mismatch:"Модель в выбранном JSON отличается от текущей SR.",source_unconfirmed:"Источник Host Name не подтверждён контрактом.",name_read_failed:"Чтение сетевого Host Name не подтверждено.",field_unreported:"Поле Host Name не содержится в выбранном JSON. Это не доказательство пустого имени устройства.",invalid_value:"Не принят тип или структура значения Host Name.",conflicting_values:"Подтверждённые поля имени противоречат друг другу.",unknown_time:"Время последнего наблюдения не подтверждено.",conflicting_latest:"Опросы с одинаковым последним временем содержат разные значения или статусы.",empty_value:"Получена пустая строка Host Name.",prefix_valid:"Соответствует правилу префикса.",prefix_missing:"Нет требуемого префикса и ASCII-дефиса в начале значения."};
  const has=(value,key)=>value&&typeof value==="object"&&Object.prototype.hasOwnProperty.call(value,key);
  const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==="object"?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])])):value;
  function lookup(value,path){
    for(const part of path){
      if(!value||typeof value!=="object"||Array.isArray(value))return {present:false,value:null,conflict:false};
      const keys=Object.keys(value).filter(key=>key.toLocaleLowerCase("ru-RU")===part.toLocaleLowerCase("ru-RU"));
      if(!keys.length)return {present:false,value:null,conflict:false};
      if(keys.length>1&&keys.slice(1).some(key=>JSON.stringify(stable(value[key]))!==JSON.stringify(stable(value[keys[0]]))))return {present:false,value:null,conflict:true};
      value=value[keys[0]];
    }
    return {present:true,value,conflict:false};
  }
  const validName=value=>typeof value==="string"&&value.length<=512&&!/[\x00-\x1f\x7f]/.test(value);
  function sourceString(raw,allowEnvelope=false){
    if(typeof raw==="string")return {valid:validName(raw),value:raw,wrapped:false,conflict:false};
    const invalid={valid:false,value:null,wrapped:false,conflict:false};
    if(!allowEnvelope||!raw||typeof raw!=="object"||Array.isArray(raw)||Object.keys(raw).some(key=>!["result","meta"].includes(key.toLowerCase())))return invalid;
    const result=lookup(raw,["result"]),meta=lookup(raw,["meta"]);
    if(result.conflict||meta.conflict)return {...invalid,conflict:true};
    if(meta.present&&(!meta.value||typeof meta.value!=="object"||Array.isArray(meta.value)))return invalid;
    return result.present&&validName(result.value)?{valid:true,value:result.value,wrapped:true,conflict:false}:invalid;
  }
  function normalizedAt(value){if(typeof value!=="string"||!value.trim()||!/(?:Z|[+-]\d\d:\d\d)$/.test(value))return "";const number=Date.parse(value);return Number.isFinite(number)?new Date(number).toISOString():"";}
  function snapshotTime(record){
    let at=normalizedAt(record?.observationAt);
    if(["payload_captured_at","payload_uptime_observed_at"].includes(record?.observationAtSource)&&at)return {strength:1,at,basis:record.observationAtSource};
    at=normalizedAt(record?.capturedAt);return {strength:0,at,basis:at?"file_last_modified":"unavailable"};
  }
  function canonicalProjection(raw,policy=POLICY){
    const unavailable={schemaVersion:1,meaning:"network_hostname",status:"unavailable",value:null,source:"unconfirmed"};
    const allowed=new Set(Object.values(policy.sources).flatMap(source=>source.canonicalSources||[]));
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||raw.schemaVersion!==1||raw.meaning!=="network_hostname"||!allowed.has(raw.source)||!["read","empty","unavailable"].includes(raw.status))return unavailable;
    if(raw.status!=="unavailable"&&(!validName(raw.value)||(raw.status==="empty")!==!raw.value.trim()))return unavailable;
    const result={schemaVersion:1,meaning:"network_hostname",status:raw.status,value:raw.status==="unavailable"?null:raw.value,source:raw.source},at=normalizedAt(raw.observedAt);if(at)result.observedAt=at;return result;
  }
  function assess(device,record,capability,policy=POLICY){
    const category=device.category||"",model=device.model||device.modelRaw||device.modelNormalized||"",cap=capability||{},required=(policy.prefixes[category]||"")+"-";
    const result=(state,code,value=null,source="")=>({state,code,value,source,requiredPrefix:required,ruleVersion:policy.ruleVersion,signature:JSON.stringify([state,typeof value==="string"?value.trim():null,["unconfirmed","not_supported"].includes(state)?code:null])});
    const supported=(cap.protocolStatus==="supported"||cap.support==="implemented")&&!!cap.transport;
    if(!has(policy.prefixes,category)||!supported||category==="vcs"&&cap.knownModel===false)return result("not_supported","polling_contract_missing");
    if(!record)return result("unconfirmed","no_poll");
    const data=record.normalizedData||{};
    if(record.parseStatus!=="parsed"||record.matchStatus!=="matched")return result("unconfirmed","unusable_snapshot");
    const complete=record.pollStatus==="success"||record.operationalStatus==="success"||data.ok===true||["success","partial"].includes(data.pollingDiagnostics?.jsonStatus);
    if(!complete)return result("unconfirmed","latest_failed");
    const sourcePolicy=policy.sources[cap.transport];if(!sourcePolicy)return result("unconfirmed","network_field_unconfirmed");
    if(data.adapterKey&&data.adapterKey!==cap.key&&!(sourcePolicy.adapterKeyAliases?.[cap.key]||[]).includes(data.adapterKey))return result("unconfirmed","adapter_mismatch");
    const observed=lookup(data,["webBlocks","Device Info","Model"]),modelValue=sourceString(observed.value,sourcePolicy.allowResultEnvelope===true),token=value=>String(value).toLocaleLowerCase("ru-RU").replace(/[^a-z0-9]/g,"");
    if(observed.conflict||observed.present&&(!modelValue.valid||modelValue.value.trim()&&token(modelValue.value)!==token(model)))return result("unconfirmed","model_mismatch");
    const canonical=lookup(data,["hostName"]);if(canonical.conflict)return result("unconfirmed","conflicting_values");
    const legacy=[];
    for(const path of sourcePolicy.legacyPaths||[]){const candidate=lookup(data,path);if(candidate.conflict)return result("unconfirmed","conflicting_values");if(candidate.present){const decoded=sourceString(candidate.value,sourcePolicy.allowResultEnvelope===true);if(decoded.conflict)return result("unconfirmed","conflicting_values");if(!decoded.valid)return result("unconfirmed","invalid_value");legacy.push({value:decoded.value,source:[...path,...(decoded.wrapped?["result"]:[])].join(" → ")});}}
    let value,source;
    if(canonical.present){const name=canonicalProjection(canonical.value,policy);if(!(sourcePolicy.canonicalSources||[]).includes(name.source))return result("unconfirmed","source_unconfirmed");if(name.status==="unavailable")return result("unconfirmed","name_read_failed");value=name.value;source="hostName.value";if(legacy.some(item=>item.value.trim()!==value.trim()))return result("unconfirmed","conflicting_values");}
    else if(legacy.length){({value,source}=legacy[0]);if(legacy.slice(1).some(item=>item.value.trim()!==value.trim()))return result("unconfirmed","conflicting_values");}
    else return result("unconfirmed","field_unreported");
    const compare=policy.trimOuterWhitespace?value.trim():value;if(!compare)return result("missing","empty_value",value,source);
    const matches=policy.caseSensitive?compare.startsWith(required):compare.toLocaleLowerCase("ru-RU").startsWith(required.toLocaleLowerCase("ru-RU"));
    return result(matches?"correct":"prefix_missing",matches?"prefix_valid":"prefix_missing",value,source);
  }
  function evaluateLatest(device,records,capability,policy=POLICY){
    if(!records.length)return {...assess(device,null,capability,policy),snapshotId:null,at:"",timeBasis:"unavailable"};
    const ordered=records.map(record=>({record,time:snapshotTime(record)})).sort((a,b)=>a.time.at.localeCompare(b.time.at)||a.time.strength-b.time.strength||String(a.record.id||"").localeCompare(String(b.record.id||"")));
    const chosen=ordered.at(-1),candidates=ordered.filter(item=>item.time.strength===chosen.time.strength&&item.time.at===chosen.time.at),assessed=candidates.map(item=>assess(device,item.record,capability,policy));
    let result=assessed[candidates.indexOf(chosen)];
    if(result.state!=="not_supported"&&(!chosen.time.at||new Set(assessed.map(item=>item.signature)).size>1)){const code=chosen.time.at?"conflicting_latest":"unknown_time";result={...result,state:"unconfirmed",code,value:null,source:"",signature:JSON.stringify(["unconfirmed",null,code])};}
    return {...result,snapshotId:chosen.record.id,at:chosen.time.at,timeBasis:chosen.time.basis};
  }
  function buildView(devices,records,locations,resolveCapability,filters={},page=0,size=50,overview=false){
    const histories=new Map(),bySnapshot=new Map(),byLocation=new Map((locations||[]).map(item=>[item.id,item]));
    for(const record of records||[]){bySnapshot.set(record.id,record);if(!histories.has(record.deviceId))histories.set(record.deviceId,[]);histories.get(record.deviceId).push(record);}
    const counts=Object.fromEntries(Object.keys(LABELS).map(key=>[key,0])),categories=Object.keys(POLICY.prefixes).map(category=>({category,requiredPrefix:POLICY.prefixes[category]+"-",total:0,counts:Object.fromEntries(Object.keys(LABELS).map(key=>[key,0]))}));
    const rows=[];
    for(const device of devices){if(device.inCurrentSr===false||!has(POLICY.prefixes,device.category))continue;
      const evaluated=evaluateLatest(device,histories.get(device.id)||[],resolveCapability(device)),snapshot=bySnapshot.get(evaluated.snapshotId),location=byLocation.get(device.locationId)||{};
      counts[evaluated.state]+=1;const category=categories.find(item=>item.category===device.category);category.total+=1;category.counts[evaluated.state]+=1;
      rows.push({id:device.id,name:device.nameRaw||device.modelRaw||"Без имени",category:device.category,manufacturer:device.manufacturerRaw||device.manufacturerNormalized||"",model:device.modelRaw||device.model||"",ip:device.ipNormalized||device.ipRaw||"",mac:device.macNormalized||device.macRaw||"",domain:device.domain||"",locationId:device.locationId||"",locationName:location.name||device.roomName||"",address:location.address||device.roomAddress||"",vip:!!(device.deviceVip||location.vip),state:evaluated.state,code:evaluated.code,value:evaluated.value,source:evaluated.source,requiredPrefix:evaluated.requiredPrefix,snapshotId:evaluated.snapshotId,at:evaluated.at,timeBasis:evaluated.timeBasis,filename:snapshot?.sourceRelativePath||snapshot?.filename||"",pollStatus:snapshot?.operationalStatus||snapshot?.pollStatus||""});
    }
    counts.non_target=counts.prefix_missing+counts.missing;for(const item of categories)item.counts.non_target=item.counts.prefix_missing+item.counts.missing;
    const group=filters.hostnameGroup||"all",selected=rows.filter(row=>group==="all"||(group==="non_target"?["prefix_missing","missing"].includes(row.state):row.state===group)).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:String(a.id).localeCompare(String(b.id)));
    return {denominator:rows.length,counts,categories,ruleVersion:POLICY.ruleVersion,caseSensitive:POLICY.caseSensitive,rows:overview?[]:selected.slice(page*size,(page+1)*size),total:overview?0:selected.length,hasNext:!overview&&selected.length>(page+1)*size};
  }
  const api={POLICY,LABELS,REASONS,lookup,validName,sourceString,normalizedAt,snapshotTime,canonicalProjection,assess,evaluateLatest,buildView};
  root.MVP_HOSTNAME_AUDIT=api;if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
