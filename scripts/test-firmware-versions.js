"use strict";
const assert=require("node:assert/strict"),audit=require("../runtime/project-version-audit");
const devices=[{id:"vcs",category:"vcs",nameRaw:"Synthetic VCS",modelRaw:"Model A",ipNormalized:"192.0.2.1",locationId:"room",macRaw:"02-00-00-00-00-01",inCurrentSr:true},{id:"panel",category:"panel",nameRaw:"Synthetic panel",inCurrentSr:true},{id:"other",category:"other",inCurrentSr:true}];
const poll=(id,day,value,ok=true)=>({id,deviceId:"vcs",parseStatus:"parsed",matchStatus:"matched",pollStatus:ok?"success":"processing_error",observationAt:`2026-12-0${day}T10:00:00Z`,observationAtSource:"payload_captured_at",normalizedData:{ok,webBlocks:{Firmware:{Version:value}}}});
const data={devices,locations:[{id:"room",name:"Synthetic room",address:"Synthetic address"}],pollingResults:[poll("old",1,"1.0"),poll("new",3,{meta:{},result:"1.2.3.0 (build 8)"})]};
async function run(){
  const filters={analysisKind:"firmware"},result=audit.buildView(data,{filters});assert.equal(result.total,3);const row=result.rows.find(r=>r.id==="vcs");assert.equal(row.currentVersion,"1.2.3.0");assert.equal(row.previousVersion,"1.0");assert.equal(row.projectVersion??null,null);
  const failed=audit.buildView({...data,pollingResults:[...data.pollingResults,poll("failed",5,null,false)]},{filters}).rows.find(r=>r.id==="vcs");assert.equal(failed.currentVersion,"1.2.3.0");assert.equal(failed.change,"unknown");assert.equal(failed.latestStatus,"processing_error");
  assert.equal(audit.buildView(data,{filters:{...filters,category:"vcs",currentVersion:"1.2.3.0 (build 9)"}}).total,1);
  const view=require("../runtime/project-version-view"),XLSX=require("../vendor/xlsx.full.min.js");global.XLSX=XLSX;let ctrl,markup="",download=null;const queries=[];
  const render=()=>{markup=ctrl.render({route:"firmware-versions",renderer:"firmware-versions",title:"Анализ версий прошивок"});};
  ctrl=view.createController({render,request:async(_action,q)=>{queries.push(q);if(q.name.endsWith("-verify"))return {verified:true};if(q.name.endsWith("-close"))return {closed:true};return q.name.endsWith("-facets")?audit.buildFacets(data,q.filters):audit.buildView(data,q);},download:bytes=>{download=bytes;}},{kind:"firmware"});
  ctrl.setRevision({revision:"firmware:1"});render();await new Promise(r=>setTimeout(r,30));
  assert(markup.includes('data-version-kind="firmware"'));assert(markup.includes('<h2>Анализ версий прошивок</h2>'));assert.equal((markup.match(/data-pv-column=/g)||[]).length,4);assert(!markup.includes('name="controllerRole"'));assert(markup.includes('name="category"'));assert(!markup.includes('name="projectVersion"'));
  assert.deepEqual(ctrl.state.displayColumns,{locationId:false,address:false,mac:false});const before=queries.length;ctrl.handleClick({closest:()=>({dataset:{pvDisplayColumn:"mac"},checked:true})});assert.equal(queries.length,before);
  ctrl.handleClick({closest:()=>({dataset:{pvExport:""}})});for(let n=0;!download&&n<100;n++)await new Promise(r=>setTimeout(r,10));assert(download);
  const book=XLSX.read(download,{type:"array"}),rows=XLSX.utils.sheet_to_json(book.Sheets["Устройства"],{header:1});for(const name of ["Локация","Адрес","MAC","Текущая версия","Предыдущая версия"])assert(rows[0].includes(name));assert.equal(rows.length,4);assert(!rows[0].some(s=>s.includes("проекта")));ctrl.deactivate();
  console.log("PASS: firmware-only sources/all categories, isolated view, four filters, toggles and full XLSX");
}
module.exports={run,data,poll};if(require.main===module)run().catch(e=>{console.error(e.stack);process.exitCode=1;});
