"use strict";
const assert=require("assert/strict"),cases=require("../tests/fixtures/hostname-cases.json"),audit=require("../runtime/hostname-audit"),catalog=require("../runtime/model-catalog");
function sample(item){
  const device={category:item.category||"controller",manufacturer:item.manufacturer||"Extron",model:item.model||"IPCP Pro 250"};
  const info={Model:item.observedModel||device.model};if("deviceValue"in item)info["Host Name"]=item.deviceValue;
  if(item.siteName){info["Site Name"]=item.siteName;info["System Name"]=item.siteName;}
  return {device,record:{id:item.id,parseStatus:"parsed",matchStatus:"matched",pollStatus:item.error?"processing_error":"success",capturedAt:"2026-12-01T10:00:00Z",observationAt:"2026-12-01T10:00:00Z",observationAtSource:"payload_captured_at",normalizedData:{ok:!item.error,webBlocks:{"LAN Settings":item.omit?{}:{"Host Name":item.value},"Device Info":info}}}};
}
async function run(){
  for(const item of cases){const {device,record}=sample(item),result=audit.assess(device,record,catalog.resolveManifest(device));assert.equal(result.state,item.state,item.id);assert(!JSON.stringify(result).includes("synthetic private data"));}
  const {device,record}=sample(cases[0]),cap=catalog.resolveManifest(device);
  const older={...record,id:"old",capturedAt:"2026-12-02T10:00:00Z",observationAt:"2026-12-01T10:00:00Z"};
  const newer={...record,id:"newer",capturedAt:"2026-12-01T09:00:00Z",observationAt:"2026-12-02T09:00:00Z",pollStatus:"processing_error",normalizedData:{ok:false}};
  assert.equal(audit.evaluateLatest(device,[older,newer],cap).snapshotId,"newer");assert.equal(audit.evaluateLatest(device,[older,newer],cap).state,"unconfirmed");
  assert.equal(audit.evaluateLatest(device,[older,{...older,id:"copy"}],cap).state,"correct");
  const conflicting={...older,id:"conflict",normalizedData:{ok:true,webBlocks:{"LAN Settings":{"Host Name":"VAC-OTHER"}}}};
  assert.equal(audit.evaluateLatest(device,[older,conflicting],cap).state,"unconfirmed");
  assert.equal(audit.evaluateLatest(device,[{...older,capturedAt:"",observationAtSource:"unknown"}],cap).code,"unknown_time");
  assert.equal(audit.assess(device,{...record,parseStatus:null},cap).state,"unconfirmed");
  const legacyFailure={...newer,id:"legacy-failure",capturedAt:"2026-12-03T10:00:00Z",observationAt:"",observationAtSource:"file_last_modified"};
  assert.equal(audit.evaluateLatest(device,[older,legacyFailure],cap).snapshotId,"legacy-failure","A newer failed legacy file must not disappear behind an older successful payload");
  const inv=cases.map((item,index)=>({id:item.id,nameRaw:"Synthetic "+String(index).padStart(3,"0"),category:item.category||"controller",manufacturerRaw:item.manufacturer||"Extron",modelRaw:item.model||"IPCP Pro 250",domain:index%2?"B":"A",locationId:"room",inCurrentSr:true}));
  const observations=cases.map(item=>({...sample(item).record,deviceId:item.id}));
  const resolve=device=>catalog.resolveManifest({category:device.category,manufacturer:device.manufacturerRaw,model:device.modelRaw});
  const full=audit.buildView(inv,observations,[{id:"room",name:"Synthetic room"}],resolve,{},0,100);
  assert.equal(full.denominator,cases.length);assert.equal(full.counts.non_target,full.counts.prefix_missing+full.counts.missing);
  assert.equal(full.denominator,full.counts.correct+full.counts.non_target+full.counts.unconfirmed+full.counts.not_supported);
  const selected=audit.buildView(inv,observations,[],resolve,{hostnameGroup:"non_target"},0,100);
  assert.equal(selected.denominator,full.denominator);assert.equal(selected.total,full.counts.non_target);
  assert(selected.rows.every(row=>["prefix_missing","missing"].includes(row.state)));
  require("../app");const api=global.MvpSphereSR,product=api.PRODUCT_CATALOG;
  const canonical={schemaVersion:1,meaning:"network_hostname",status:"read",source:"extron_host_name_resource_v1",value:"VAC-SYNTHETIC",observedAt:"2026-12-01T10:00:00Z",privateField:"must-not-persist"};
  const projected=api.pollingPayloadProjection({ok:true,hostName:canonical});assert.equal(projected.hostName.value,"VAC-SYNTHETIC");assert(!JSON.stringify(projected).includes("must-not-persist"));
  assert.equal(api.pollingPayloadProjection({ok:true,hostName:{...canonical,source:"invented"}}).hostName.status,"unavailable");
  assert(!api.pollingPayloadProjection({ok:true,siteName:{value:"VKS-NOT-HOST"}}).hostName);
  assert.equal(api.diffAnalyzedParameters(inv[0],projected,{...projected,hostName:{...projected.hostName,observedAt:"2026-12-02T10:00:00Z"}}).length,0,"Observation metadata is not a configuration change");
  const wrapped=sample(cases.find(item=>item.id==="wrapped-both-same")),wrappedDevice={id:"synthetic-wrapper",category:"controller",manufacturerRaw:"Extron",modelRaw:"IPCP Pro 250",ipNormalized:"192.0.2.25",nameRaw:"Synthetic wrapper",inCurrentSr:true};
  let stateForImport=api.createDemoState();stateForImport.inventoryDevices=[wrappedDevice];stateForImport.pollingResults=[];stateForImport.pollingRuns=[];
  const imported=await api.ingestPollingResultText(stateForImport,{folderName:"2026-12-01_10-00-00",name:"192.0.2.25.json",lastModified:1796119200000,text:JSON.stringify({ok:true,ip:"192.0.2.25",webBlocks:wrapped.record.normalizedData.webBlocks})});
  const importedRow=imported.state.pollingResults[0];assert.equal(importedRow.matchStatus,"matched");assert.equal(audit.evaluateLatest(wrappedDevice,[importedRow],api.resolvePollingCapability(wrappedDevice)).state,"correct");
  assert(audit.assess(wrapped.device,wrapped.record,catalog.resolveManifest(wrapped.device)).source.endsWith(" → result"));
  const failedName={...wrapped.record,normalizedData:{...wrapped.record.normalizedData,hostName:{...canonical,status:"unavailable",value:null}}};
  assert.equal(audit.assess(wrapped.device,failedName,catalog.resolveManifest(wrapped.device)).code,"name_read_failed","A real explicit name-read failure still blocks fallback");
  const parent=product.MODULE_CATALOG.find(item=>item.route==="hostname-control");assert(parent,"Host Name parent must be registered");
  const children=product.MODULE_CATALOG.filter(item=>item.parentRoute==="hostname-control");assert.equal(children.length,7);assert.equal(new Set(children.map(item=>item.category)).size,7);
  assert.equal(Object.keys(product.buildInventoryRoutes()).length,7,"Host routes must not become Equipment routes");
  let navigation=api.createNavigationState({route:"controllers",equipmentExpanded:true});
  navigation=api.reduceNavigationState(navigation,{type:"toggle_hostname"});assert(navigation.hostnameExpanded);assert(navigation.equipmentExpanded);
  navigation=api.reduceNavigationState(navigation,{type:"navigate",route:children[0].route});assert(navigation.hostnameExpanded);assert(navigation.equipmentExpanded);
  navigation=api.reduceNavigationState(navigation,{type:"toggle_equipment"});assert.equal(navigation.equipmentExpanded,false);assert(navigation.hostnameExpanded);
  const active=navigation.route;navigation=api.reduceNavigationState(navigation,{type:"toggle_hostname"});assert.equal(navigation.route,active);assert.equal(navigation.hostnameExpanded,false);
  const item=product.buildNavigation().find(item=>item.route==="hostname-control"),markup=api.renderEquipmentNavigationGroup(item,navigation);
  assert(markup.includes("data-hostname-toggle"));assert(!markup.includes("data-equipment-toggle"));
  const db=require("../runtime/db-views"),descriptor={route:"hostname-controllers",renderer:"hostname",category:"controller",title:"Контроллеры"};
  let controller,rendered="";const requests=[];
  const render=()=>{rendered=controller.render(descriptor);};
  controller=db.createController({render,request:async(_action,query)=>{
    requests.push(query);
    if(query.name==="facets")return {domains:[{value:"a",label:"A"},{value:"b",label:"B"}],categories:[{value:"controller",label:"Контроллеры"}],manufacturers:[{value:"extron",label:"Extron"}],models:[],locations:[],addresses:[],selected:{category:"controller",...(query.filters.domain?{domain:query.filters.domain}:{})}};
    const devices=inv.filter(row=>row.category==="controller"&&(!query.filters.domain||row.domain.toLowerCase()===query.filters.domain));
    return audit.buildView(devices,observations,[],resolve,query.filters,query.page,query.size);
  }});
  controller.setRevision({revision:"synthetic:1"});render();await new Promise(resolve=>setTimeout(resolve,30));
  for(const label of ["Количество оборудования","Корректный Host Name","Нецелевой Host Name","Нет подтверждённых данных","Нет контракта опроса"])assert(rendered.includes(label),label);
  assert.equal((rendered.match(/data-db-hostname-group=/g)||[]).length,7);
  for(const field of ["domain","manufacturer","model","locationId","address","hostnameGroup"])assert(rendered.includes('name="'+field+'"'));
  assert(!rendered.includes('name="period"'));assert(!rendered.includes('name="current"'));assert(!rendered.includes("data-db-device="));
  controller.handleClick({closest:()=>({dataset:{dbHostnameGroup:"non_target"}})});await new Promise(resolve=>setTimeout(resolve,30));
  const state=controller.stateFor(descriptor.route);assert.equal(state.filters.hostnameGroup,"non_target");assert(requests.some(query=>query.name==="hostname"&&query.filters.hostnameGroup==="non_target"));
  state.filters.domain="b";controller.refresh();await new Promise(resolve=>setTimeout(resolve,30));
  assert(requests.some(query=>query.name==="hostname"&&query.filters.domain==="b"));
  controller.handleClick({closest:()=>({dataset:{dbReset:""}})});await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal(state.filters.domain,undefined);assert.equal(state.filters.hostnameGroup,"all");
  controller.deactivate();
  console.log("PASS: strict Host Name prefix/source fixtures, unknown vs empty, acquisition latest, duplicates and conflict");
}
module.exports={run,sample};if(require.main===module)run().catch(error=>{console.error(error.stack);process.exitCode=1;});
