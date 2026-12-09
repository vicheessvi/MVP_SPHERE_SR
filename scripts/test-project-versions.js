"use strict";
const assert=require("assert/strict"),cases=require("../tests/fixtures/project-version-cases.json"),audit=require("../runtime/project-version-audit");
async function run(){
  for(const item of cases.roles)assert.equal(audit.controllerRole(item.device),item.role,item.id);
  for(const item of cases.values)assert.equal(audit.versionValue(item.raw),item.value,item.id);
  assert.equal(audit.versionValue("x".repeat(161)),null);assert.equal(audit.versionValue("bad\nvalue"),null);
  const devices=[{id:"a",nameRaw:"Synthetic main",category:"controller",equipmentTypeRaw:"controller",manufacturerRaw:"Extron",modelRaw:"Model A",domain:"A",locationId:"room",ipNormalized:"192.0.2.10",macRaw:"02-00-00-00-00-10",inCurrentSr:true},{id:"b",nameRaw:"Synthetic child",category:"other",equipmentTypeRaw:"device",modelTypeRaw:"Контроллер",manufacturerRaw:"Extron",modelRaw:"Model B",domain:"B",locationId:"room",ipNormalized:"192.0.2.11",inCurrentSr:true}];
  const poll=(id,deviceId,day,version,firmware="3.0",ok=true)=>({id,deviceId,parseStatus:"parsed",matchStatus:"matched",pollStatus:ok?"success":"processing_error",capturedAt:`2026-12-${String(day).padStart(2,"0")}T10:00:00Z`,observationAt:`2026-12-${String(day).padStart(2,"0")}T10:00:00Z`,observationAtSource:"payload_captured_at",filename:"synthetic.json",normalizedData:{ok,webBlocks:{"Project Info":{Version:version},Firmware:{Version:firmware}}}});
  const data={devices,locations:[{id:"room",name:"Current room",address:"Current address"}],pollingResults:[poll("a-old","a",1,"1.0"),poll("a-new","a",3,{result:"1.1"},"3.1"),poll("b-old","b",2,"2.0"),poll("b-new","b",4,"2.0")]};
  const result=audit.buildView(data,{filters:{period:"all"},page:0,size:50});assert.equal(result.denominator,2);assert.equal(result.rows.find(row=>row.id==="a").change,"changed");assert.equal(result.rows.find(row=>row.id==="b").change,"unchanged");
  const period=audit.buildView(data,{filters:{period:"custom",dateFrom:"2026-12-03",dateTo:"2026-12-04"}});assert.equal(period.rows.find(row=>row.id==="a").previousVersion,"1.0");
  const firmware=audit.buildView(data,{filters:{firmwareVersion:"3.0"}});assert.equal(firmware.denominator,1,"Latest is chosen before firmware");assert.equal(firmware.rows[0].id,"b");
  const failed=audit.buildView({...data,pollingResults:[...data.pollingResults,poll("a-failed","a",5,null,"3.1",false)]},{filters:{model:"model a",referenceProjectVersion:"1.1"}});assert.equal(failed.rows[0].change,"unknown");assert.equal(failed.rows[0].latestStatus,"processing_error");assert.equal(failed.rows[0].projectVersion,"1.1");
  const exact=audit.buildView(data,{filters:{projectVersion:"1.1"}});assert.equal(exact.total,1);
  assert.equal(audit.buildView(data,{filters:{previousVersion:"1.0"}}).total,1);
  assert.equal(audit.buildView(data,{filters:{search:"020000000010"}}).denominator,1);
  const copy={...data.pollingResults[1],id:"copy"};assert.equal(audit.buildView({...data,pollingResults:[...data.pollingResults,copy]},{filters:{mode:"history"}}).rows.length,2);
  const conflict={...copy,id:"conflict",normalizedData:{ok:true,webBlocks:{"Project Info":{Version:"9.0"}}}};assert.equal(audit.buildView({...data,pollingResults:[...data.pollingResults,conflict]},{}).rows.find(row=>row.id==="a").change,"unknown");
  const sourceOnly={...poll("config-only","a",5,null),normalizedData:{ok:true,controllerConfig:{result:{projfilevers:"0.0.304.0"}}}};const fallback=audit.buildView({...data,pollingResults:[...data.pollingResults,sourceOnly]});assert.equal(fallback.rows.find(r=>r.id==="a").projectVersion,"0.0.304");assert(fallback.rows.find(r=>r.id==="a").sourcePath.includes("controllerConfig"));
  const partial={...sourceOnly,id:"partial",pollStatus:"processing_error",normalizedData:{ok:false,controllerConfig:{projfilevers:"1.2"}}};const partialView=audit.buildView({...data,pollingResults:[...data.pollingResults,partial]});assert.equal(partialView.rows.find(r=>r.id==="a").previousVersion,"1.1");assert.equal(partialView.rows.find(r=>r.id==="a").latestStatus,"processing_error");
  const view=require("../runtime/project-version-view"),XLSX=require("../vendor/xlsx.full.min.js");global.XLSX=XLSX;
  let controller,markup="",downloaded=null;const requests=[];
  const render=()=>{markup=controller.render({route:"project-versions",renderer:"project-versions",title:"Анализ версий проектов"});};
  controller=view.createController({render,request:async(_action,query)=>{requests.push(query);return query.name==="project-export-verify"?{verified:true}:query.name==="project-export-close"?{closed:true}:query.name==="project-facets"?audit.buildFacets(data,query.filters):audit.buildView(data,query);},download:bytes=>{downloaded=bytes;},sourceIdentity:()=>"synthetic-workspace"});
  controller.setRevision({revision:"synthetic:1"});render();await new Promise(resolve=>setTimeout(resolve,30));
  for(const label of ["Главный контроллер","Дочерний контроллер","Текущая версия","Предыдущая версия","Локация","Адрес","MAC","Версия прошивки","Текущая версия проекта"])assert(markup.includes(label),label);
  assert(markup.indexOf('data-pv-column="previousVersion"')<markup.indexOf('data-pv-column="projectVersion"'));assert(!markup.includes('name="category"'));assert(!markup.includes("data-db-export"));
  assert(markup.indexOf('data-pv-display-settings')<markup.indexOf('<h2>Версии проектов устройств</h2>'));assert.equal((markup.match(/role="switch"/g)||[]).length,3);
  assert.deepEqual(controller.state.displayColumns,{locationId:false,address:false,mac:false});
  for(const key of ["locationId","address","mac"])assert(markup.includes(`data-pv-optional-column="${key}" hidden`));
  const beforeColumns=requests.length;
  for(const key of ["locationId","address","mac"])controller.handleClick({closest:()=>({dataset:{pvDisplayColumn:key},checked:true})});
  assert.deepEqual(controller.state.displayColumns,{locationId:true,address:true,mac:true});assert.equal(requests.length,beforeColumns,"Display preferences must not query or change filters");
  for(const key of ["locationId","address","mac"])controller.handleClick({closest:()=>({dataset:{pvDisplayColumn:key},checked:false})});
  controller.handleClick({closest:()=>({dataset:{pvChange:"changed"}})});await new Promise(resolve=>setTimeout(resolve,30));assert.equal(controller.state.filters.change,"changed");
  assert(requests.some(query=>query.name==="project-analytics"&&query.filters.change==="changed"));
  assert(!markup.includes("data-pv-mode="));assert(!markup.includes("Эталон"));assert.equal((markup.match(/data-pv-column=/g)||[]).length,6);
  controller.handleClick({closest:()=>({dataset:{pvReset:""}})});await new Promise(resolve=>setTimeout(resolve,30));
  controller.handleClick({closest:()=>({dataset:{pvExport:""}})});for(let n=0;!downloaded&&n<60;n++)await new Promise(resolve=>setTimeout(resolve,10));
  assert(downloaded);const book=XLSX.read(downloaded,{type:"array"});assert(book.Sheets["Устройства"]);assert(book.Sheets["Сводка"]);assert(book.Sheets["Условия"]);
  const exported=XLSX.utils.sheet_to_json(book.Sheets["Устройства"],{header:1});assert.equal(exported[0][4],"Локация");assert.equal(exported[0][5],"Адрес");assert.equal(exported[0][8],"MAC");assert.equal(exported[1][4],"Current room");assert.equal(exported[1][5],"Current address");assert(exported.some(row=>row[8]==="02-00-00-00-00-10"));
  assert(requests.filter(query=>query.size===100).every(query=>!query.filters.accounted));controller.deactivate();
  await exportChecks(view,XLSX,devices[0],data.pollingResults[0]);
  await intentChecks(view,data);
  await queryErrorChecks(view,data);
  workerChecks(XLSX);
  console.log("PASS: controller roles and project/firmware scalar/result sources");
}
async function queryErrorChecks(view,data){
  let ctrl,markup="",fail=true;const render=()=>{markup=ctrl.render({route:"project-versions",renderer:"project-versions",title:"Projects"});};
  ctrl=view.createController({render,request:async(_action,query)=>{
    if(query.name==="project-facets")return audit.buildFacets(data,query.filters);
    if(fail)throw Object.assign(new Error("SYNTHETIC_PRIVATE_ERROR_DO_NOT_SHOW"),{safeCode:"db_query_failed",status:500});
    return audit.buildView(data,query);
  }});
  ctrl.setRevision({revision:"query-error:1"});render();await new Promise(r=>setTimeout(r,25));
  assert(markup.includes("Код: db_query_failed"));assert(markup.includes("HTTP 500"));assert(!markup.includes("SYNTHETIC_PRIVATE_ERROR_DO_NOT_SHOW"));assert(markup.includes('name="domain"'));
  fail=false;ctrl.handleClick({closest:()=>({dataset:{pvRetry:""}})});await new Promise(r=>setTimeout(r,25));assert(markup.includes('data-pv-total="2"'));assert(!markup.includes("Расчёт не подтверждён"));ctrl.deactivate();
}
async function intentChecks(view,data){
  let ctrl,resolveMain;const render=()=>ctrl.render({route:"project-versions",renderer:"project-versions",title:"Projects"});
  ctrl=view.createController({render,request:async(_action,query)=>{
    if(query.name==="project-facets"&&query.filters.controllerRole==="main")return new Promise(resolve=>{resolveMain=()=>resolve(audit.buildFacets(data,query.filters));});
    return query.name==="project-facets"?audit.buildFacets(data,query.filters):audit.buildView(data,query);
  }});
  ctrl.setRevision({revision:"intent:1"});render();await new Promise(resolve=>setTimeout(resolve,20));
  ctrl.handleClick({closest:()=>({dataset:{pvRole:"main"}})});await new Promise(resolve=>setTimeout(resolve,5));
  ctrl.handleClick({closest:()=>({dataset:{pvRole:"child"}})});await new Promise(resolve=>setTimeout(resolve,20));assert.equal(ctrl.state.filters.controllerRole,"child");
  resolveMain();await new Promise(resolve=>setTimeout(resolve,20));assert.equal(ctrl.state.filters.controllerRole,"child","Late earlier apply must not overwrite the latest intent");
  ctrl.deactivate();
}
async function exportChecks(view,XLSX,device,poll){
  const devices=Array.from({length:205},(_,index)=>({...device,id:"bulk-"+index,nameRaw:index?"Bulk "+index:"=1+1"}));
  const data={devices,locations:[],pollingResults:devices.map((d,index)=>({...poll,id:"bulk-poll-"+index,deviceId:d.id,normalizedData:{ok:true,webBlocks:{"Project Info":{Version:index?"1.0":"=1+1"},Firmware:{Version:"3.1"}}}}))};
  let ctrl,source="one",download=null,cancelMode=false,verifyFailure=false;const calls=[];
  const render=()=>ctrl.render({route:"project-versions",renderer:"project-versions",title:"Projects"});
  ctrl=view.createController({render,sourceIdentity:()=>source,download:bytes=>{download=bytes;},request:async(_action,query)=>{
    calls.push(query);
    if(query.name==="project-export-close")return {closed:true};
    if(query.name==="project-export-verify"){if(verifyFailure)throw Object.assign(new Error("changed"),{safeCode:"workspace_revision_conflict"});return {verified:true};}
    if(query.name==="project-facets")return audit.buildFacets(data,query.filters);
    if(cancelMode&&query.name==="project-export")await new Promise(resolve=>setTimeout(resolve,30));
    return audit.buildView(data,query);
  }});
  ctrl.setRevision({revision:"bulk:1"});render();await new Promise(resolve=>setTimeout(resolve,30));
  const click=dataset=>ctrl.handleClick({closest:()=>({dataset})}),finish=async()=>{for(let n=0;ctrl.state.exporting&&n<200;n++)await new Promise(resolve=>setTimeout(resolve,5));assert.equal(ctrl.state.exporting,null);};
  click({pvExport:""});await finish();assert(download);
  const book=XLSX.read(download,{type:"array"}),rows=XLSX.utils.sheet_to_json(book.Sheets["Устройства"],{header:1});assert.equal(rows.length,206);assert.equal(book.Sheets["Устройства"].A2.t,"s");assert(!book.Sheets["Устройства"].A2.f);assert.equal(book.Sheets["Устройства"].M2.t,"s");assert(!book.Sheets["Устройства"].M2.f);
  const pages=calls.filter(q=>q.name==="project-export");assert.equal(pages.length,3);assert(pages.every(q=>q.revision==="bulk:1"&&q.size===100&&q.filters.asOf===pages[0].filters.asOf));
  download=null;cancelMode=true;click({pvExport:""});click({pvCancelExport:""});await finish();assert.equal(download,null);assert(ctrl.state.notice.includes("отменён"));
  cancelMode=false;verifyFailure=true;click({pvExport:""});await finish();assert.equal(download,null);assert(ctrl.state.notice.includes("не завершён"));
  verifyFailure=false;download=null;click({pvExport:""});source="two";await finish();assert.equal(download,null);ctrl.deactivate();
  assert.equal(typeof view.dataRow({name:{v:"not a cell descriptor",f:"=1+1"}},"")[0],"string");
}
function workerChecks(XLSX){
  const vm=require("vm"),fs=require("fs"),path=require("path"),messages=[];
  const context={XLSX,ArrayBuffer,Uint8Array,importScripts:source=>assert.equal(source,"../vendor/xlsx.full.min.js"),self:{postMessage:value=>messages.push(value)}};
  const script=fs.readFileSync(path.join(__dirname,"../runtime/project-xlsx-worker.js"),"utf8").replace("MAX_ROWS=1048576","MAX_ROWS=3");
  vm.runInNewContext(script,context);const send=data=>context.self.onmessage({data});
  send({id:1,kind:"init",mode:"latest",headers:["Literal","Version"]});send({id:2,kind:"append",rows:[["=1+1","1.0"],["second","1.1"],["third","1.2"],["fourth","1.3"],["fifth","1.4"]]});send({id:3,kind:"finish",summary:[["Count",5]],terms:[["Rule","Synthetic"]]});
  const bytes=messages.find(item=>item.id===3).bytes,book=XLSX.read(bytes,{type:"array"});assert(book.Sheets["Устройства 3"],"Excel row capacity splits sheets, not data");assert.equal(book.Sheets["Устройства"].A2.t,"s");assert(!book.Sheets["Устройства"].A2.f);
  send({id:4,kind:"init",headers:["Data"]});send({id:5,kind:"append",rows:[[{f:"=1+1"}]]});assert(messages.find(item=>item.id===5).error);
}
module.exports={run};if(require.main===module)run().catch(error=>{console.error(error.stack);process.exitCode=1;});
