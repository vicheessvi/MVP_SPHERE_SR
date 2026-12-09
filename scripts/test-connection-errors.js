"use strict";
const assert=require("node:assert/strict");
const audit=require("../runtime/connection-errors-audit");
const data={devices:[{id:"a",inCurrentSr:true,category:"controller",modelRaw:"Model",ipNormalized:"192.0.2.1",nameRaw:"=1+1",macRaw:"02-00-00-00-00-01"}],pollingResults:[...Array.from({length:3},(_,i)=>({id:String(i),deviceId:"a",parseStatus:"parsed",matchStatus:"matched",pollStatus:i===2?"network_unreachable":"authorization_error",capturedAt:`2026-12-0${i+1}T10:00:00Z`}))]};
const view=audit.buildView(data,{filters:{asOf:"2026-12-09T10:00:00Z"}});
assert.equal(view.total,2);assert.equal(view.cases,3);assert.equal(view.matchedDevices,1);assert.equal(view.summary.cohorts.both,1);
assert.equal(audit.buildView(data,{filters:{cases:"2"}}).cases,2);
for(const column of Object.keys(audit.COLUMNS))assert.ok(audit.columnOptions(data,{column},0,1).options.length<=1);
assert.throws(()=>audit.filtersFor({status:"processing_error"}));
assert.throws(()=>audit.filtersFor({column:"payload"}));
async function run(){
  const view=require('../runtime/connection-errors-view'),XLSX=require('../vendor/xlsx.full.min.js');global.XLSX=XLSX;let ctrl,markup='',download=null;const queries=[];
  const render=()=>{markup=ctrl.render({renderer:'connection-errors',route:'connection-errors',title:'Ошибки при подключении'});};
  const request=async(_action,q)=>{queries.push(q);if(q.name.endsWith('-verify'))return {verified:true};if(q.name.endsWith('-close'))return {closed:true};const filters={...q.filters};delete filters.exportId;return q.name.endsWith('-facets')?audit.buildFacets(data,filters):audit.buildView(data,{...q,filters});};
  ctrl=view.createController({render,request,download:bytes=>{download=bytes;}});ctrl.setRevision({revision:'synthetic:1',manual:true});render();await new Promise(r=>setTimeout(r,25));
  assert(markup.includes('<h2>Ошибки при подключении</h2>'));assert.equal((markup.match(/data-ce-column=/g)||[]).length,9);assert.equal((markup.match(/class="pv-ring-card"/g)||[]).length,3);assert.deepEqual(ctrl.state.displayColumns,{locationId:false,address:false,mac:false});
  const before=queries.length;ctrl.handleClick({closest:()=>({dataset:{pvDisplayColumn:'mac'},checked:true})});assert.equal(queries.length,before);
  const priorFormData=global.FormData;
  try{global.FormData=class{*[Symbol.iterator](){}};ctrl.state.draft={...ctrl.state.filters,domain:'draft-domain'};ctrl.handleSubmit({matches:()=>true});assert.equal(ctrl.state.filters.domain,'draft-domain','disabled pending select must keep chosen draft');}finally{global.FormData=priorFormData;}
  ctrl.handleClick({closest:()=>({dataset:{ceReset:''}})});await new Promise(r=>setTimeout(r,25));ctrl.handleClick({closest:()=>({dataset:{ceExport:''}})});
  for(let n=0;!download&&n<100;n++)await new Promise(r=>setTimeout(r,10));assert(download);const book=XLSX.read(download,{type:'array'}),matrix=XLSX.utils.sheet_to_json(book.Sheets['Устройства'],{header:1});assert.equal(matrix.length,3);for(const field of ['Локация','Адрес','MAC'])assert(matrix[0].includes(field));assert.equal(book.Sheets['Устройства'].A2.t,'s');assert(!book.Sheets['Устройства'].A2.f);ctrl.deactivate();
  const safe=view.safeError({safeCode:'RAW-SENSITIVE-MARKER',message:'RAW-SENSITIVE-MARKER',status:500});assert.equal(safe.code,'connection_query_failed');assert(!JSON.stringify(safe).includes('RAW-SENSITIVE-MARKER'));
  let release,late,lateMarkup='';const lateRequest=()=>new Promise(r=>{release=r;}),lateRender=()=>{lateMarkup=late.render({renderer:'connection-errors'});};late=view.createController({request:lateRequest,render:lateRender});late.setRevision({revision:'old'});lateRender();await new Promise(r=>setTimeout(r,0));late.deactivate();release?.(audit.buildView(data));await new Promise(r=>setTimeout(r,0));assert(!lateMarkup.includes('class="ce-table"'));
  console.log('PASS: connection cases/devices, nine filters, hidden columns, pending draft, literal full XLSX and safe/stale guards');
}
module.exports={run,data};if(require.main===module)run().catch(e=>{console.error(e.stack);process.exitCode=1;});
