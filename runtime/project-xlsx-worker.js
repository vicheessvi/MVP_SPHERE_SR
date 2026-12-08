/* Local XLSX generation: no source access, requests, credentials or persistence. */
"use strict";
importScripts("../vendor/xlsx.full.min.js");
let book=null,sheet=null,headers=[],base="Устройства",part=0,count=0;
const MAX_ROWS=1048576;
function safeMatrix(matrix){
  if(!Array.isArray(matrix)||matrix.some(row=>!Array.isArray(row)||row.length>64||row.some(value=>value!==null&&!["string","number","boolean","undefined"].includes(typeof value))))throw new Error("matrix_invalid");
  return matrix.map(row=>row.map(value=>value??""));
}
function literalSheet(matrix){
  const result=XLSX.utils.aoa_to_sheet(safeMatrix(matrix));
  for(const key of Object.keys(result))if(!key.startsWith("!")&&typeof result[key].v==="string"){result[key].t="s";delete result[key].f;}
  return result;
}
function nextSheet(){
  sheet=literalSheet([headers]);count=1;part+=1;
  sheet["!cols"]=headers.map((_,index)=>({wch:[32,24,20,24,30,40,22,18,22,10][index]||27}));
  XLSX.utils.book_append_sheet(book,sheet,base+(part>1?" "+part:""));
}
self.onmessage=event=>{
  const {id,kind}=event.data||{};
  try{
    if(kind==="init"){
      headers=safeMatrix([event.data.headers])[0];base=event.data.mode==="history"?"История":"Устройства";part=0;book=XLSX.utils.book_new();nextSheet();self.postMessage({id,ok:true});return;
    }
    if(!book)throw new Error("not_initialized");
    if(kind==="append"){
      const rows=safeMatrix(event.data.rows);
      for(const row of rows){if(count>=MAX_ROWS)nextSheet();XLSX.utils.sheet_add_aoa(sheet,[row],{origin:count});
        for(let col=0;col<row.length;col++){const cell=sheet[XLSX.utils.encode_cell({r:count,c:col})];if(cell&&typeof cell.v==="string"){cell.t="s";delete cell.f;}}
        count+=1;
      }
      sheet["!autofilter"]={ref:sheet["!ref"]};self.postMessage({id,ok:true});return;
    }
    if(kind==="finish"){
      const summary=literalSheet(event.data.summary),terms=literalSheet(event.data.terms);summary["!cols"]=[{wch:58},{wch:25}];terms["!cols"]=[{wch:48},{wch:110}];
      XLSX.utils.book_append_sheet(book,summary,"Сводка");XLSX.utils.book_append_sheet(book,terms,"Условия");
      const bytes=XLSX.write(book,{type:"array",bookType:"xlsx",compression:true}),buffer=bytes instanceof ArrayBuffer?bytes:bytes.buffer;book=null;sheet=null;self.postMessage({id,bytes:buffer},[buffer]);return;
    }
    throw new Error("operation_invalid");
  }catch{self.postMessage({id,error:"project_xlsx_failed"});}
};
