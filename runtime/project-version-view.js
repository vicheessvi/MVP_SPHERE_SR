(function(root){
  "use strict";
  const audit=root.MVP_PROJECT_VERSION_AUDIT||(typeof require==="function"?require("./project-version-audit"):null);
  const escape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  const number=value=>Number(value||0).toLocaleString("ru-RU");
  const plural=(n,one,few,many)=>n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
  const date=value=>value?String(value).replace("T"," ").replace(/\.000Z$/," UTC").replace(/Z$/," UTC"):"Нет времени";
  const now=()=>new Date().toISOString();
  const product=root.MVP_PRODUCT_CATALOG||(typeof require==="function"?require("../product-catalog"):null);
  const pollLabel=value=>product?.UI_TERMS?.pollStatuses?.[value]||product?.UI_TERMS?.pollStatuses?.unknown||"Данные отсутствуют";
  const DEFAULTS=()=>({controllerRole:"all",period:"all",change:"all",versionSelection:"all",asOf:now()});
  const BASE_DIMS=["domain","manufacturer","model","locationId","address"];
  const DISPLAY_COLUMNS={locationId:"Локация",address:"Адрес",mac:"MAC"};
  const RING_COLORS=["#2c997b","#d58b51","#4c8db0","#acb8c5","#8a82b0","#bd846f","#679ba3","#a9b5c3","#cfb65e","#847f7b"];
  const DATA_HEADERS=["Устройство","Тип контроллера","Производитель","Модель","Локация","Адрес","Домен","IP","MAC","VIP","Дата опроса UTC","Предыдущая версия","Текущая версия","Изменение","Версия прошивки","Опрос в периоде","Более новых непригодных опросов","Причина / основание","Основание времени","Файл опроса","ID опроса","Предыдущее время UTC","Предыдущий файл","Предыдущий ID опроса","Источников наблюдения","ID оборудования SR","Серийный номер SR","Инвентарный номер SR","Проверяемый путь версии JSON","Последний опрос UTC","Статус последнего опроса","Версия в последнем опросе","Файл последнего опроса","ID последнего опроса","Основание последнего опроса","Полное чтение версии"];
  const dataRow=r=>[r.name,audit.ROLES[r.role],r.manufacturer,r.model,r.locationName,r.address,r.domain,r.ip,r.mac,r.vip?"Да":"Нет",r.at,r.previousVersion??"",r.projectVersion??"",audit.CHANGES[r.change],r.firmwareVersion??"",r.withinPeriod?"Да":"Нет",r.newerUnusable||0,audit.REASONS[r.reason]||r.reason,r.timeBasis==="payload_observation"?"Время наблюдения JSON":r.timeBasis==="file_last_modified"?"Дата файла: ограниченное основание":"Не подтверждено",r.filename,r.snapshotId||"",r.previousAt,r.previousFilename,r.previousSnapshotId||"",r.sourceCount,r.id,r.serial,r.inventory,r.sourcePath,r.latestAt,pollLabel(r.latestStatus),r.latestProjectVersion??"",r.latestFilename,r.latestSnapshotId,audit.REASONS[r.latestReason]||r.latestReason,r.completeRead?"Да":"Нет"].map((value,index)=>[16,24].includes(index)?(Number.isSafeInteger(value)?value:0):String(value??""));

  const FIRMWARE_DATA_HEADERS=["Устройство","Тип устройства","Производитель","Модель","Локация","Адрес","Домен","IP","MAC","VIP","Дата версии UTC","Предыдущая версия","Текущая версия","Изменение","Последний опрос UTC","Статус последнего опроса","Версия в последнем опросе","Основание","Основание времени","Файл версии","ID версии","Дата предыдущей версии UTC","Предыдущий файл","ID предыдущего опроса","Источников наблюдения","ID оборудования SR","Серийный номер SR","Инвентарный номер SR","Путь версии JSON","Файл последнего опроса","ID последнего опроса","Версия правил"];
  const firmwareDataRow=(r,label,rule)=>[r.name,label(r.category),r.manufacturer,r.model,r.locationName,r.address,r.domain,r.ip,r.mac,r.vip?"Да":"Нет",r.at,r.previousVersion??"",r.currentVersion??"",audit.CHANGES[r.change],r.latestAt,pollLabel(r.latestStatus),r.latestVersion??"",(audit.REASONS[r.reason]||r.reason||"").replaceAll("проекта","прошивки"),r.timeBasis==="payload_observation"?"Время наблюдения JSON":r.timeBasis==="file_last_modified"?"Дата файла: ограниченное основание":"Не подтверждено",r.filename,r.snapshotId,r.previousAt,r.previousFilename,r.previousSnapshotId,r.sourceCount,r.id,r.serial,r.inventory,r.sourcePath,r.latestFilename,r.latestSnapshotId,rule].map((value,index)=>index===24?(Number.isSafeInteger(value)?value:0):String(value??""));

  function displaySettings(displayColumns){return `<details class="pv-display-settings" data-pv-display-settings><summary aria-label="Настройки отображения таблицы" title="Настройки отображения таблицы"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94Z"/></svg></summary><fieldset><legend>Отображение столбцов</legend>${Object.entries(DISPLAY_COLUMNS).map(([key,label])=>`<label><span>${label}</span><input type="checkbox" role="switch" aria-label="Показывать столбец ${label}" data-pv-display-column="${key}"${displayColumns[key]?" checked":""}></label>`).join("")}<small>Только экран. В XLSX эти столбцы включены всегда.</small></fieldset></details>`;}
  function setColumnVisibility(section,displayColumns,base=8){
    if(!section?.querySelectorAll)return false;
    for(const cell of section.querySelectorAll("[data-pv-optional-column]"))cell.hidden=!displayColumns[cell.dataset.pvOptionalColumn];
    const count=Object.values(displayColumns).filter(Boolean).length;section.dataset.pvVisibleExtra=String(count);
    const empty=section.querySelector("[data-pv-empty]");if(empty)empty.colSpan=base+count;return true;
  }
  function ringMarkup(title,groups,total,attrs,unit="devices"){
    let offset=0;
    const arcs=groups.map((g,i)=>{const count=g.count||0,fraction=total?count/total*100:0,arc=`<circle cx="60" cy="60" r="47" pathLength="100" fill="none" stroke="${g.color||RING_COLORS[i%RING_COLORS.length]}" stroke-width="10" stroke-dasharray="${fraction} ${100-fraction}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)" ${attrs(g,i)}><title>${escape(g.label)}: ${number(count)}</title></circle>`;offset+=fraction;return arc;}).join("");
    const label=unit==="cases"?plural(total,"случай","случая","случаев"):plural(total,"устройство","устройства","устройств");
    return `<section class="pv-ring-card"><h3>${escape(title)}</h3><div class="pv-ring-body"><svg viewBox="0 0 120 120" class="pv-ring" aria-hidden="true"><circle cx="60" cy="60" r="47" fill="none" stroke="#e7edf1" stroke-width="10"/>${arcs}<text x="60" y="58" text-anchor="middle" class="pv-ring-total">${number(total)}</text><text x="60" y="76" text-anchor="middle" class="pv-ring-unit">${label}</text></svg><div class="pv-legend">${groups.map((g,i)=>`<button type="button" ${attrs(g,i)}><i data-pv-color="${g.color||RING_COLORS[i%RING_COLORS.length]}"></i><span>${escape(g.label)}</span><b>${number(g.count)}</b><small>${(total?g.count/total*100:0).toFixed(1)}%</small></button>`).join("")}</div></div></section>`;
  }

  function createController(options,config={}){
    const kind=config.kind==="firmware"?"firmware":"project",firmware=kind==="firmware",currentFilter=firmware?"currentVersion":"projectVersion",headerColumns=firmware?audit.FIRMWARE_COLUMNS:audit.COLUMNS;
    const DIMS=firmware?["domain","category","manufacturer","model","locationId","address"]:BASE_DIMS;
    const defaults=()=>({...DEFAULTS(),analysisKind:kind});
    const categoryLabel=value=>product?.UI_TERMS?.categories?.[value]||config.categoryLabels?.[value]||"Не классифицировано";
    const categoryColor=value=>{const index=(product?.EQUIPMENT_CATEGORY_CATALOG||[]).findIndex(item=>item.id===value);return index>=0?RING_COLORS[index%RING_COLORS.length]:"#aeb9c4";};
    const reasonLabel=value=>(audit.REASONS[value]||value||"").replaceAll("проекта",firmware?"прошивки":"проекта");
    const currentValue=row=>firmware?row.currentVersion:row.projectVersion;
    const latestValue=row=>firmware?row.latestVersion:row.latestProjectVersion;
    let revision=null,bootstrap=null,active=false,descriptor=null,epoch=0,applyGeneration=0,main=null,facetTimer=null,lastSource=null,exportSequence=0;
    const cache=new Map(),facets=new Map();
    const state={filters:defaults(),draft:null,page:0,applying:false,exporting:null,notice:"",displayColumns:{locationId:false,address:false,mac:false}};
    let columnPopup=null;
    function closeColumn(){
      const popup=columnPopup;if(!popup)return;columnPopup=null;clearTimeout(popup.timer);popup.controller?.abort();popup.dialog.close?.();popup.dialog.remove();popup.button?.setAttribute("aria-expanded","false");if(popup.button?.isConnected)popup.button.focus();
    }
    function openColumn(button){
      const column=button.dataset.pvColumn;if(!headerColumns[column]||!root.document)return;
      if(columnPopup?.column===column){closeColumn();return;}closeColumn();
      const dialog=root.document.createElement("dialog"),token=epoch,version=revision;
      dialog.className="pv-column-popover";dialog.setAttribute("aria-label","Фильтр: "+audit.COLUMNS[column]);
      dialog.innerHTML=`<header><strong>${escape(audit.COLUMNS[column])}</strong><button type="button" data-column-close aria-label="Закрыть фильтр">×</button></header><label><span>Поиск значений</span><input type="search" maxlength="160" placeholder="Введите часть значения" autocomplete="off"></label><div class="pv-column-values" aria-live="polite"></div><footer><button type="button" data-column-clear>Все значения · сбросить</button><button type="button" data-column-prev>←</button><span data-column-page></span><button type="button" data-column-next>→</button></footer>`;
      root.document.body.append(dialog);const popup={dialog,button,column,page:0,sequence:0,controller:null,timer:null};columnPopup=popup;button.setAttribute("aria-expanded","true");
      const input=dialog.querySelector("input"),list=dialog.querySelector(".pv-column-values"),valid=()=>columnPopup===popup&&active&&epoch===token&&revision===version;
      const choose=value=>{const f={...state.filters};if(column===currentFilter)f.versionSelection=value?"exact":"all";if(value)f[column]=value;else if(column==="change")f.change="all";else delete f[column];closeColumn();void apply(f);};
      async function load(){
        popup.controller?.abort();popup.controller=new root.AbortController();const sequence=++popup.sequence;
        list.innerHTML='<p role="status">Загрузка значений…</p>';dialog.querySelectorAll("[data-column-prev],[data-column-next]").forEach(el=>el.disabled=true);
        const controller=popup.controller,timer=setTimeout(()=>controller.abort(),15000);
        try{
          const result=await request("view",{name:kind+"-column-options",revision:version,page:popup.page,size:50,filters:{...state.filters,column,columnSearch:input.value}},{signal:popup.controller.signal});
          if(!valid()||sequence!==popup.sequence)return;
          if(!Array.isArray(result.options)||result.options.length>50)throw new Error("column_response_invalid");
          list.innerHTML=result.options.length?result.options.map(row=>`<button type="button" data-column-value="${escape(row.value)}"${String(state.filters[column]||"")===row.value?' aria-pressed="true"':''}><span>${escape(row.label||row.value)}</span><small>${number(row.count)}</small></button>`).join(""):'<p>Значения не найдены. Уточните поиск или сбросьте фильтр.</p>';
          dialog.querySelector("[data-column-prev]").disabled=!popup.page;dialog.querySelector("[data-column-next]").disabled=!result.hasNext;dialog.querySelector("[data-column-page]").textContent=String(popup.page+1);
        }catch{if(valid()&&sequence===popup.sequence)list.innerHTML='<p>Не удалось получить значения.</p><button type="button" data-column-retry>Повторить</button>';}
        finally{clearTimeout(timer);}
      }
      dialog.addEventListener("click",event=>{
        if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){closeColumn();return;}}
        const pick=event.target.closest("[data-column-value]");if(pick){choose(pick.dataset.columnValue);return;}
        if(event.target.closest("[data-column-close]"))closeColumn();else if(event.target.closest("[data-column-clear]"))choose("");else if(event.target.closest("[data-column-next]")){popup.page++;void load();}else if(event.target.closest("[data-column-prev]")){popup.page=Math.max(0,popup.page-1);void load();}else if(event.target.closest("[data-column-retry]"))void load();
      });
      input.addEventListener("input",()=>{clearTimeout(popup.timer);popup.page=0;popup.controller?.abort();popup.sequence++;popup.timer=setTimeout(()=>void load(),250);});
      dialog.addEventListener("cancel",event=>{event.preventDefault();closeColumn();});
      dialog.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closeColumn();}},true);
      const rect=button.getBoundingClientRect();dialog.style.left=Math.max(12,Math.min(rect.left,root.innerWidth-380))+"px";dialog.style.top=Math.max(12,Math.min(rect.bottom+8,root.innerHeight-470))+"px";
      dialog.showModal();input.focus();void load();
    }
    const request=(action,data,settings)=>options.request(action,{...data,filters:{...(data.filters||{}),analysisKind:kind}},settings);
    const source=()=>options.sourceIdentity?.()??null;
    const keyOf=f=>JSON.stringify([revision,...["controllerRole","vip","search",...DIMS].map(key=>f[key]||"")]);
    const queryKey=()=>JSON.stringify([revision,state.filters,state.page]);
    function cancelExport(){if(state.exporting){state.exporting.cancelled=true;state.exporting.controller?.abort();state.exporting.writer?.abort();}}
    function setRevision(info){
      cancelExport();main?.controller?.abort();for(const entry of facets.values()){entry.cancelled=true;entry.controller?.abort();}
      epoch+=1;applyGeneration+=1;revision=info.revision;bootstrap=info;cache.clear();facets.clear();main=null;state.applying=false;
      closeColumn();if(lastSource!==null&&source()!==lastSource)state.draft=null;
      lastSource=source();state.filters.asOf=now();
    }
    function deactivate(){closeColumn();active=false;epoch+=1;applyGeneration+=1;state.applying=false;main?.controller?.abort();main=null;for(const [key,entry]of cache)if(entry.loading)cache.delete(key);for(const entry of facets.values())if(entry.loading){entry.cancelled=true;entry.controller?.abort();}if(facetTimer)clearTimeout(facetTimer);facetTimer=null;cancelExport();}
    function publish(){if(!active)return;if(options.update?.()!==true)options.render();}
    function normalize(f,data){
      const result={...f};for(const key of DIMS){if(data.selected?.[key])result[key]=data.selected[key];else delete result[key];}
      return result;
    }
    function ensureFacets(f){
      const key=keyOf(f),old=facets.get(key);if(old&&!old.cancelled)return old;
      const entry={loading:true,controller:typeof root.AbortController==="function"?new root.AbortController():null};facets.set(key,entry);while(facets.size>10)facets.delete(facets.keys().next().value);
      const version=revision,token=epoch;let timedOut=false;const timer=entry.controller?setTimeout(()=>{timedOut=true;entry.controller.abort();},options.facetTimeoutMs||10000):null;
      entry.promise=Promise.resolve().then(()=>request("view",{name:kind+"-facets",revision:version,page:0,size:50,filters:Object.fromEntries(["controllerRole","search","vip",...DIMS].filter(key=>f[key]).map(key=>[key,f[key]]))},{signal:entry.controller?.signal}))
        .then(data=>{if(entry.cancelled||facets.get(key)!==entry)return;if(!data||!["domains",...(firmware?["categories"]:[]),"manufacturers","models","locations","addresses"].every(name=>Array.isArray(data[name])))throw new Error("metadata_response_invalid");entry.data=data;})
        .catch(error=>{if(entry.cancelled||error?.name==="AbortError"&&!timedOut)return;entry.error=timedOut?"Превышено ожидание списков. Поиск остаётся доступен.":"Не удалось загрузить списки. Поиск остаётся доступен; можно повторить загрузку.";})
        .finally(()=>{if(timer)clearTimeout(timer);entry.loading=false;if(!active||token!==epoch||version!==revision||entry.cancelled||facets.get(key)!==entry||keyOf(state.draft||state.filters)!==key)return;
          if(entry.data){if(state.draft)state.draft=normalize(state.draft,entry.data);else state.filters=normalize(state.filters,entry.data);facets.set(keyOf(state.draft||state.filters),entry);}
          if(!state.applying)publish();});
      return entry;
    }
    function ensureData(meta){
      const key=queryKey();if(cache.has(key))return cache.get(key);
      if(state.applying||meta.loading)return {loading:true};
      if(main?.loading)cache.delete(main.key);main?.controller?.abort();const entry={key,loading:true,controller:typeof root.AbortController==="function"?new root.AbortController():null};main=entry;cache.set(key,entry);while(cache.size>8)cache.delete(cache.keys().next().value);
      const version=revision,token=epoch,filters={...state.filters},page=state.page;
      Promise.resolve().then(()=>{audit.filtersFor(filters);audit.resolvePeriod(filters);return request("view",{name:kind+"-analytics",revision:version,filters,page,size:50},{signal:entry.controller?.signal});})
        .then(data=>{if(main!==entry||token!==epoch||revision!==version)return;entry.data=data;})
        .catch(error=>{
          if(error?.name==="AbortError")return;
          const codes=["db_query_failed","db_query_timeout","db_filter_invalid","db_query_invalid","workspace_revision_conflict","workspace_not_selected","workspace_unavailable","workspace_corrupt","admin_login_required","session_required"];
          entry.errorCode=codes.includes(error?.safeCode)?error.safeCode:"version_query_failed";
          entry.errorStatus=Number.isInteger(error?.status)&&error.status>=400&&error.status<=599?error.status:null;
          entry.error=entry.errorCode==="workspace_revision_conflict"?"База обновилась. Получите актуальную ревизию и повторите расчёт.":entry.errorCode==="db_filter_invalid"?"Проверьте период и значения фильтров.":entry.errorCode==="db_query_timeout"?"Расчёт превысил срок ожидания. Сохранённые данные не изменены; можно повторить запрос.":entry.errorCode==="db_query_invalid"?"Runtime не распознал запрос. Обновите проект целиком и перезапустите Python runtime.":[401,403].includes(entry.errorStatus)?"Сеанс доступа завершён. Войдите в локальный runtime заново.":"Расчёт не завершён. Можно повторить запрос; сохранённые данные не изменены.";
        })
        .finally(()=>{entry.loading=false;if(main!==entry||token!==epoch||version!==revision)return;publish();});
      return entry;
    }
    const selected=(actual,value)=>actual===value?" selected":"";
    function form(meta,data){
      const f=state.draft||state.filters,info=meta.data,changed=keyOf(f)!==keyOf(state.filters)||f.period!==state.filters.period||f.dateFrom!==state.filters.dateFrom||f.dateTo!==state.filters.dateTo;
      const choice=(name,list,all)=>`<select name="${name}"${info?"":" disabled"}><option value="">${info?all:meta.error?"Списки недоступны":"Загрузка значений…"}</option>${(info?.[list]||[]).map(row=>`<option value="${escape(row.value)}"${selected(audit.norm(f[name]),row.value)}>${escape(name==="category"?categoryLabel(row.value):row.label)}${name==="locationId"&&row.address?" — "+escape(row.address):""}</option>`).join("")}</select>`;
      const opts=(name,values)=>`<select name="${name}">${values.map(([value,label])=>`<option value="${value}"${selected(f[name]||"all",value)}>${label}</option>`).join("")}</select>`;
      return `<form class="pv-filters db-filter-bar" data-db-filters data-project-filters aria-busy="${state.applying}"><fieldset${state.applying?" disabled":""}>
        <label class="pv-search"><span>Поиск устройства</span><input type="search" name="search" value="${escape(f.search)}" placeholder="Название, модель, IP или MAC"></label>
        <label><span>Домен</span>${choice("domain","domains","Все домены")}</label>
        <label><span>Тип устройства</span>${firmware?choice("category","categories","Все типы"):opts("controllerRole",[["all","Все"],["main","Главный контроллер"],["child","Дочерний контроллер"]])}</label>
        <label><span>Производитель</span>${choice("manufacturer","manufacturers","Все производители")}</label>
        <label><span>Модель</span>${choice("model","models","Все модели")}</label>
        <label><span>VIP</span>${opts("vip",[["all","Все"],["yes","VIP"],["no","Не VIP"]])}</label>
        <label><span>Период опросов · UTC</span>${opts("period",[["all","Вся история"],["today","Сегодня"],["7d","7 дней"],["30d","30 дней"],["90d","90 дней"],["180d","180 дней"],["365d","365 дней"],["custom","По датам"]])}</label>
        <div class="pv-custom"${f.period==="custom"?"":" hidden"}><label><span>Дата от</span><input name="dateFrom" type="date" value="${escape(f.dateFrom)}"${f.period==="custom"?" required":""}></label><label><span>Дата до · включительно</span><input name="dateTo" type="date" value="${escape(f.dateTo)}"${f.period==="custom"?" required":""}></label></div>
        ${firmware?"":`<label><span>Версия прошивки</span><select name="firmwareVersion"${!data||changed?" disabled":""}><option value="">${changed?"Примените новые условия":"Все версии прошивки"}</option>${(data?.firmwareVersions||[]).map(row=>`<option value="${escape(row.value)}"${selected(f.firmwareVersion,row.value)}>${escape(row.label)}</option>`).join("")}</select></label>`}
        <label><span>Изменение</span>${opts("change",[["all","Все"],["changed","Только изменившиеся"],["unchanged","Без изменений"],["unknown","Нет данных для сравнения"]])}</label>
        <label><span>Текущая версия ${firmware?"прошивки":"проекта"}</span><input name="${currentFilter}" type="text" maxlength="160" value="${escape(f[currentFilter])}" placeholder="Введите точную версию"></label>
        <details class="db-advanced"><summary>Локация и адрес</summary><div><label><span>Локация</span>${choice("locationId","locations","Все локации")}</label><label><span>Адрес</span>${choice("address","addresses","Все адреса")}</label></div></details>
        <div class="pv-filter-actions"><button class="button primary" type="submit">Применить</button><button type="button" class="text-button" data-pv-reset>Сбросить</button><button type="button" class="text-button" data-pv-retry>Обновить расчёт</button></div>
        <p class="db-filter-state" role="status">${escape(meta.error||state.draft?meta.error||"Изменения фильтров ещё не применены":meta.loading?"Загрузка доступных значений…":"")}</p>${meta.error?'<button type="button" class="text-button" data-pv-facets-retry>Повторить загрузку списков</button>':""}
      </fieldset></form>`;
    }
    function ring(title,groups,total,kind){
      const attrs=(group,index)=>kind==="version"?`data-pv-version-selection="${group.selection}" data-pv-version="${escape(group.value)}"`:kind==="role"?`data-pv-role="${group.value}"`:kind==="category"?`data-pv-category="${escape(group.value)}"`:kind==="reference"?`data-pv-reference="${group.value}"`:`data-pv-change="${group.value}"`;
      return ringMarkup(title,groups.map(g=>({...g,count:g.devices})),total,attrs);
    }
    function table(data){
      const optional={Локация:"locationId",Адрес:"address",MAC:"mac"},extraCount=Object.values(state.displayColumns).filter(Boolean).length;
      const columnAttrs=key=>` data-pv-optional-column="${key}"${state.displayColumns[key]?"":" hidden"}`;
      const settings=displaySettings(state.displayColumns);
      const headers=["Устройство","Модель","Локация","Адрес","IP","MAC","Дата опроса","Последний опрос","Предыдущая версия","Текущая версия","Изменение"],columns={...(firmware?{}:{Локация:"locationId",MAC:"mac"}),IP:"ip","Предыдущая версия":"previousVersion","Текущая версия":currentFilter,Изменение:"change"};
      const rows=(data.rows||[]).map(row=>`<tr><td><strong>${escape(row.name)}</strong><small>${escape(firmware?categoryLabel(row.category):audit.ROLES[row.role])}</small></td><td>${escape(row.model)}${firmware?"":`<small>Прошивка: ${escape(row.firmwareVersion??"Не подтверждена")}</small>`}</td><td${columnAttrs("locationId")}>${escape(row.locationName||"Не указана")}</td><td${columnAttrs("address")}>${escape(row.address||"Не указан")}</td><td><code>${escape(row.ip||"—")}</code></td><td${columnAttrs("mac")}><code>${escape(row.mac||"—")}</code></td><td>${escape(date(row.at))}<small>${row.timeBasis==="file_last_modified"?"Дата файла · ограниченное основание":row.at?"Время наблюдения JSON":"Нет пригодного опроса"}${row.at&&!row.withinPeriod?" · Последняя известная до периода":""}${row.newerUnusable?" · Более новых непригодных: "+number(row.newerUnusable):""}</small></td><td>${escape(date(row.latestAt))}<small>${escape(pollLabel(row.latestStatus))}</small><small>${escape(reasonLabel(row.latestReason))}</small><small>${escape(row.latestFilename||"")}</small>${latestValue(row)!==null&&latestValue(row)!==undefined?`<small>Версия: ${escape(latestValue(row))}</small>`:""}</td><td>${escape(row.previousVersion??"—")}<small>${row.previousAt?escape(date(row.previousAt)):"Нет предыдущего подтверждённого значения"}</small><small>${escape(row.previousFilename||"")}</small></td><td><b>${escape(currentValue(row)??"Не подтверждена")}</b>${!row.selectedIsLatest&&currentValue(row)!==null?`<small>Последняя известная · ${escape(date(row.at))}</small>`:""}<small>${escape(reasonLabel(row.reason))}</small><small>${escape(row.filename||"")}</small></td><td><span class="pv-badge pv-${escape(row.change)}">${escape(audit.CHANGES[row.change])}</span></td></tr>`).join("");
      return `<section class="db-section pv-table" data-pv-total="${data.total}" data-pv-visible-extra="${extraCount}"><div class="db-section-title"><div class="pv-table-heading">${settings}<h2>${firmware?"Анализ версий прошивок":"Версии проектов устройств"}</h2></div><span>${number(data.total)} ${plural(data.total,"устройство","устройства","устройств")} · уникальных устройств: ${number(data.matchedDevices)}</span></div>${`<div class="table-wrap db-table"><table><thead><tr>${headers.map(label=>`<th${optional[label]?columnAttrs(optional[label]):""}><div class="pv-th-content"><span>${label}</span>${columns[label]?` <button type="button" class="pv-column-filter${state.filters[columns[label]]&&state.filters[columns[label]]!=="all"?" is-active":""}" data-pv-column="${columns[label]}" aria-label="Фильтр: ${label}" aria-expanded="false" title="Фильтр: ${label}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12L9 8v5l-2-1V8z"/></svg></button>`:""}</div></th>`).join("")}</tr></thead><tbody>${rows||`<tr><td data-pv-empty colspan="${8+extraCount}">Нет записей по выбранным условиям. Измените или сбросьте фильтр.</td></tr>`}</tbody></table></div>`}<div class="db-pagination"><button type="button" class="button secondary" data-pv-page="-1"${state.page?"":" disabled"}>← Назад</button><span>Страница ${number(state.page+1)} · до 50 записей</span><button type="button" class="button secondary" data-pv-page="1"${data.hasNext?"":" disabled"}>Далее →</button></div></section>`;
    }
    function panel(entry){
      const data=entry.data,f=state.filters,exporting=state.exporting;
      if(!data)return `<section data-db-panel class="pv-panel"><section class="db-section" role="status">${entry.error?`<h2>Расчёт не подтверждён</h2><p>${escape(entry.error)}</p><p class="db-query-footnote">Код: ${escape(entry.errorCode||"version_query_failed")}${entry.errorStatus?" · HTTP "+entry.errorStatus:""}</p><button class="button secondary" type="button" data-pv-retry>Повторить</button>`:'<div class="pv-loading"></div><h2>Подготовка версий проектов…</h2><p>Читаем сводку и страницу из рабочей базы. Навигация остаётся доступной.</p>'}</section></section>`;
      const versionGroups=data.summary.versionGroups.map(group=>({...group,color:group.selection==="unknown"?"#aeb9c4":group.selection==="other"?"#c4ccd3":undefined})),changes=Object.entries(audit.CHANGES).map(([value,label])=>({value,label,devices:data.summary.changes[value],color:{changed:"#d68a51",unchanged:"#2c997b",unknown:"#aeb9c4"}[value]}));
      const period=data.period.from?`${date(data.period.from)} — ${date(data.period.toExclusive)} (конец не включён)`:"Вся доступная история";
      return `<section data-db-panel class="pv-panel" data-pv-denominator="${data.denominator}"><section class="db-section pv-scope"><div><p class="eyebrow">${firmware?"Текущая SR · все типы оборудования":"Текущая SR · подтверждённые роли контроллеров"}</p><h2>${firmware?"Устройства":"Контроллеры"} в основных фильтрах: ${number(data.denominator)}</h2><p>${escape(period)}. Диаграммы и таблица: последний опрос и предшествующий полный результат каждого устройства.</p><p>${firmware?"Показана версия прошивки из JSON, не версия проекта.":"Проект и прошивка — разные параметры."} Статус последнего опроса не скрывается. Если версия в нём не получена, сохранена последняя известная с её датой, но изменение не утверждается.</p></div><div class="pv-scope-stat"><b>${number(data.total)}</b><span>Устройств по фильтрам</span><small>В SR до фильтра прошивки: ${number(data.baseControllers)}</small></div></section>
        <div class="pv-rings">${ring(firmware?"Изменения версии прошивки":"Изменения версии проекта",changes,data.denominator,"change")}${firmware?ring("Типы устройств",Object.entries(data.summary.categories||{}).map(([value,devices])=>({value,label:categoryLabel(value),devices,color:categoryColor(value)})),data.denominator,"category"):ring("Роли контроллеров",Object.entries(audit.ROLES).map(([value,label])=>({value,label,devices:data.summary.roles[value]})),data.denominator,"role")}${ring(firmware?"Последние известные прошивки":"Последние известные версии проектов",versionGroups,data.denominator,"version")}</div>
        <div class="pv-toolbar"><div><span>Фильтры доступны и в заголовках таблицы</span></div><div><button type="button" class="text-button" data-pv-clear-detail>Снять детализацию</button><button type="button" class="button primary" data-pv-export${exporting?" disabled":""}>Скачать XLSX по фильтрам</button></div></div>
        <p class="pv-active-slices">Применено: ${escape([f.change!=="all"?audit.CHANGES[f.change]:"",f[currentFilter]?"Текущая версия: "+f[currentFilter]:"",f.previousVersion?"Предыдущая версия: "+f.previousVersion:"",f.ip?"IP: "+f.ip:"",f.mac?"MAC: "+f.mac:"",f.locationId?"Локация: "+(data.rows[0]?.locationName||f.locationId):""].filter(Boolean).join(" · ")||"все по основным условиям")}</p>
        ${exporting?`<section class="pv-export-progress" role="status"><div><strong>Экспорт XLSX</strong><span>${escape(exporting.detail||"Подготовка выборки")}</span></div><progress max="100" value="${exporting.percent||0}"></progress><p>${exporting.percent||0}% · ${number(exporting.processed)} / ${number(exporting.total)} строк${exporting.eta?" · осталось примерно "+number(exporting.eta)+" с":""}</p><button type="button" class="button secondary" data-pv-cancel-export>Отменить экспорт</button></section>`:""}
        ${state.notice?`<p class="pv-notice" role="status">${escape(state.notice)}</p>`:""}${table(data)}
        <footer class="db-query-footnote">Все фильтры одинаково действуют на таблицу, кольца и XLSX. Сравниваются данные последнего опроса и предшествующий полный результат. Если свежей версии нет, сравнение неизвестно; последняя известная версия не исчезает. Одна версия не доказывает неизменность.<br>Старый JSON, отклонённый из-за конфликта категории, автоматически не перепривязывается к дочернему контроллеру.<br>UTC · правило ${escape(data.ruleVersion)} · расчёт ${number((data.elapsedMs||0)/1000)} с · страницы из ${bootstrap?.manual?"текущего сеанса":"SQLite"}.</footer></section>`;
    }
    function render(input){
      descriptor=input||descriptor;if(!revision||!descriptor)return "";active=true;
      const meta=ensureFacets(state.draft||state.filters),entry=ensureData(meta),data=entry.data;
      return `<div class="db-workspace pv-workspace${firmware?" fw-workspace":""}" data-version-kind="${kind}"><header class="db-hero page-header"><div><p class="eyebrow">${bootstrap?.manual?"Сеансовая аналитика":"Локальная аналитика · SQLite"}</p><h1>${escape(descriptor.title||"Анализ версий проектов")}</h1><p>${firmware?"Все устройства актуальной SR · версии прошивок · контроль изменений":"Главные и дочерние контроллеры · последние прочитанные версии · контроль изменений"}</p></div><div class="db-live"><span></span>${bootstrap?.manual?"Текущий сеанс":"База подключена"}<small>Ревизия ${escape(revision)}</small></div></header>${form(meta,data)}${panel(entry)}</div>`;
    }
    function refresh(){closeColumn();applyGeneration+=1;state.applying=false;state.draft=null;main?.controller?.abort();main=null;cache.clear();state.filters.asOf=now();if(active)options.render();}
    async function apply(values){
      state.applying=true;state.draft={...values};const token=epoch,intent=++applyGeneration,meta=ensureFacets(values);if(active)options.render();await meta.promise;
      if(!active||token!==epoch||intent!==applyGeneration)return;state.filters=meta.data?normalize(values,meta.data):values;state.filters.asOf=now();state.draft=null;state.applying=false;state.page=0;state.notice="";refresh();
    }
    function handleSubmit(form){if(!active||!form.matches("[data-project-filters]"))return false;const values={...(state.draft||state.filters),...Object.fromEntries(new FormData(form))};if(values.vip==="all")delete values.vip;values.versionSelection=values[currentFilter]?"exact":"all";try{audit.filtersFor(values);audit.resolvePeriod(values);}catch{state.notice="Проверьте период и значения фильтров.";publish();return true;}if(values.projectVersion)values.versionSelection="exact";else values.versionSelection="all";void apply(values);return true;}
    function handleChange(element,form){
      if(!active||!form?.matches("[data-project-filters]"))return false;
      const previous=state.draft||state.filters,values={...previous,...Object.fromEntries(new FormData(form))};if(values.vip==="all")delete values.vip;
      if(["controllerRole","search","vip",...DIMS,"period","dateFrom","dateTo"].includes(element.name))delete values.firmwareVersion;
      state.draft=values;
      if(element.tagName==="INPUT"){
        const status=form.querySelector(".db-filter-state");if(status)status.textContent="Изменения фильтров ещё не применены";
        if(element.name==="search"){if(facetTimer)clearTimeout(facetTimer);facetTimer=setTimeout(()=>{facetTimer=null;if(active)ensureFacets(state.draft||state.filters);},250);}return true;
      }
      options.render();return true;
    }
    function handleClick(target){
      if(!active)return false;const button=target.closest("[data-pv-category],[data-pv-display-column],[data-pv-column],[data-pv-page],[data-pv-role],[data-pv-change],[data-pv-version-selection],[data-pv-reset],[data-pv-retry],[data-pv-facets-retry],[data-pv-clear-detail],[data-pv-export],[data-pv-cancel-export]");if(!button)return false;const d=button.dataset;
      if("pvDisplayColumn" in d){
        const key=d.pvDisplayColumn;if(!Object.hasOwn(DISPLAY_COLUMNS,key)||typeof button.checked!=="boolean")return true;
        closeColumn();state.displayColumns[key]=button.checked;
        if(!setColumnVisibility(button.closest?.(".pv-table"),state.displayColumns))options.render();
        return true;
      }
      if("pvColumn" in d){openColumn(button);return true;}
      if("pvCancelExport" in d){cancelExport();return true;}
      if("pvExport" in d){void exportRows();return true;}
      if("pvFacetsRetry" in d){const key=keyOf(state.draft||state.filters),entry=facets.get(key);if(entry){entry.cancelled=true;entry.controller?.abort();}facets.delete(key);options.render();return true;}
      if("pvRetry" in d){if(options.reload&&cache.get(queryKey())?.error?.includes("База обновилась")){void options.reload();return true;}refresh();return true;}
      if("pvPage" in d){applyGeneration+=1;state.applying=false;state.draft=null;state.page=Math.max(0,state.page+Number(d.pvPage));options.render();return true;}
      applyGeneration+=1;state.applying=false;
      const f={...state.filters};state.draft=null;state.page=0;state.notice="";
      if("pvReset" in d)state.filters=defaults();
      else if("pvCategory" in d){f.category=d.pvCategory;delete f.firmwareVersion;void apply(f);return true;}
      else if("pvRole" in d){f.controllerRole=d.pvRole;delete f.firmwareVersion;void apply(f);return true;}
      else if("pvChange" in d){f.change=d.pvChange;state.filters=f;}
      else if("pvVersionSelection" in d){f.versionSelection=d.pvVersionSelection;f[currentFilter]=d.pvVersion||"";state.filters=f;}
      else if("pvClearDetail" in d){f.change="all";f.versionSelection="all";for(const key of [currentFilter,"previousVersion","ip","mac"])delete f[key];state.filters=f;}
      else return false;
      options.render();return true;
    }
    async function exportRows(){
      if(state.exporting)return;const f={...state.filters},startRevision=revision,startSource=source(),id=kind+"-"+Date.now()+"-"+(++exportSequence),task={cancelled:false,processed:0,total:0,percent:0,controller:typeof root.AbortController==="function"?new root.AbortController():null};state.exporting=task;
      const started=Date.now(),changed=()=>revision!==startRevision||source()!==startSource,stopped=()=>{if(task.cancelled||changed())throw new Error(task.cancelled?"cancelled":"changed");};
      let writer=null,meta=null;
      try{
        publish();writer=await workbookWriter("latest",firmware?FIRMWARE_DATA_HEADERS:DATA_HEADERS,bootstrap?.manual===true);task.writer=writer;
        for(let page=0;;page++){
          stopped();const data=await request("view",{name:kind+"-export",revision:startRevision,page,size:100,filters:{...f,exportId:id}},{signal:task.controller?.signal});stopped();if(!meta)meta=data;
          await writer.append(data.rows.map(row=>firmware?firmwareDataRow(row,categoryLabel,data.ruleVersion):dataRow(row)));stopped();task.processed+=data.rows.length;task.total=data.total;task.percent=Math.min(90,Math.round(task.total?task.processed/task.total*90:90));task.detail="Получение всех строк по применённым условиям";task.eta=task.processed?Math.ceil((Date.now()-started)/1000/task.processed*Math.max(0,task.total-task.processed)):0;options.activity?.({label:firmware?"Экспорт версий прошивок":"Экспорт версий проектов",detail:`${task.percent}% · ${number(task.processed)} / ${number(task.total)} строк`});publish();if(!data.hasNext)break;
        }
        task.percent=95;task.detail="Формирование XLSX";publish();stopped();
        const summary=[["Показатель","Количество"],[firmware?"Устройств в основных фильтрах (100% колец)":"Контроллеров в основных фильтрах (100% колец)",meta.denominator],["Строк в выбранной таблице",meta.total],["Уникальных устройств в выбранной таблице",meta.matchedDevices],...Object.entries(meta.summary.changes).map(([key,count])=>[audit.CHANGES[key],count]),...(firmware?Object.entries(meta.summary.categories||{}).map(([key,count])=>[categoryLabel(key),count]):Object.entries(meta.summary.roles).map(([key,count])=>[audit.ROLES[key],count])),...meta.summary.versionGroups.map(group=>["Последняя версия — "+group.label,group.devices])];
        const terms=[["Условие","Значение"],["Источник перечня",firmware?"Актуальная SR; все типы оборудования":"Актуальная SR; главные и дочерние контроллеры"],["Ревизия базы",startRevision],["Период от UTC",meta.period.from||"Без ограничения"],["Период до UTC (не включая)",meta.period.toExclusive||"Без ограничения"],["Расчёт на UTC",meta.period.asOf],["Фильтр — версия прошивки",(firmware?f.currentVersion:f.firmwareVersion)||"Все"],["Область диаграмм","Те же устройства после всех применённых фильтров"],["Сравнение","Последний опрос против предшествующего полного; статус ошибки сохраняется. Без свежей версии сравнение неизвестно"],["Неизвестность","Ошибка/пустота/конфликт не означает неизменность "],["Правило",meta.ruleVersion],...Object.entries({[firmware?"category":"controllerRole"]:firmware?"Тип устройства":"Тип контроллера",domain:"Домен",manufacturer:"Производитель",model:"Модель",vip:"VIP",locationId:"ID локации",address:"Адрес",search:"Поиск",change:"Изменение",versionSelection:"Срез версии",[currentFilter]:firmware?"Текущая версия прошивки":"Текущая версия проекта",previousVersion:"Предыдущая версия проекта",ip:"IP",mac:"MAC"}).map(([key,label])=>[label,String(f[key]||"Все")])];
        const bytes=await writer.finish(summary,terms);stopped();task.percent=99;task.detail="Проверка актуальности источника";publish();
        const verified=await request("view",{name:kind+"-export-verify",revision:startRevision,page:0,size:1,filters:{exportId:id}},{signal:task.controller?.signal});stopped();if(verified?.verified!==true)throw new Error("source_unverified");
        if(options.download(bytes,firmware?"firmware-versions.xlsx":"controller-projects.xlsx")===false)throw new Error("download_failed");state.notice=`XLSX успешно сформирован: ${number(task.processed)} строк.`;options.activity?.({completed:true,detail:state.notice});
      }catch(error){state.notice=task.cancelled||error?.message==="cancelled"?"Экспорт отменён. Данные не изменены.":error?.safeCode==="db_export_busy"?"Другие выгрузки версий ещё выполняются. Дождитесь завершения или отмените одну из них.":"Экспорт не завершён: источник изменился или подготовка файла не удалась. Повторите после обновления раздела.";}
      finally{writer?.abort();void Promise.resolve().then(()=>request("view",{name:kind+"-export-close",revision:startRevision,page:0,size:1,filters:{...f,exportId:id}})).catch(()=>{});if(state.exporting===task)state.exporting=null;options.activity?.(null);publish();}
    }
    return {setRevision,deactivate,render,handleClick,handleSubmit,handleChange,refresh,get state(){return state;}};
  }
  async function workbookWriter(mode,headers,manual){
    if(typeof root.Worker==="function"){
      let worker;
      try{
        worker=new root.Worker("runtime/project-xlsx-worker.js");let sequence=0;const waiting=new Map();
        worker.onmessage=event=>{const pending=waiting.get(event.data.id);if(!pending)return;waiting.delete(event.data.id);clearTimeout(pending.timer);event.data.error?pending.reject(new Error("xlsx_worker_failed")):pending.resolve(event.data.bytes||true);};
        worker.onerror=()=>{for(const pending of waiting.values()){clearTimeout(pending.timer);pending.reject(new Error("xlsx_worker_failed"));}waiting.clear();};
        const send=(kind,data={})=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{waiting.delete(id);reject(new Error("xlsx_worker_timeout"));},kind==="finish"?300000:30000);waiting.set(id,{resolve,reject,timer});worker.postMessage({id,kind,...data});});
        await send("init",{mode,headers});return {append:rows=>send("append",{rows}),finish:(summary,terms)=>send("finish",{summary,terms}),abort:()=>{worker.terminate();for(const pending of waiting.values()){clearTimeout(pending.timer);pending.reject(new Error("cancelled"));}waiting.clear();}};
      }catch(error){worker?.terminate();if(!manual)throw error;}
    }
    if(!root.XLSX)throw new Error("xlsx_unavailable");
    const book=root.XLSX.utils.book_new(),base=mode==="history"?"История":"Устройства";let sheet=null,count=0,part=0;
    const literal=matrix=>{const s=root.XLSX.utils.aoa_to_sheet(matrix);for(const key of Object.keys(s))if(!key.startsWith("!")&&typeof s[key].v==="string"){s[key].t="s";delete s[key].f;}return s;};
    const next=()=>{sheet=literal([headers]);count=1;part+=1;root.XLSX.utils.book_append_sheet(book,sheet,base+(part>1?" "+part:""));sheet["!cols"]=headers.map((_,i)=>({wch:[32,24,20,24,30,40,22,18,22,10][i]||27}));};next();
    return {append:async rows=>{for(const row of rows){if(count>=1048576)next();root.XLSX.utils.sheet_add_aoa(sheet,[row.map(value=>value??"")],{origin:count});count+=1;}sheet["!autofilter"]={ref:sheet["!ref"]};await new Promise(resolve=>setTimeout(resolve,0));},finish:async(summary,terms)=>{root.XLSX.utils.book_append_sheet(book,literal(summary),"Сводка");root.XLSX.utils.book_append_sheet(book,literal(terms),"Условия");await new Promise(resolve=>setTimeout(resolve,0));return root.XLSX.write(book,{type:"array",bookType:"xlsx",compression:true});},abort:()=>{}};
  }
  const api={createController,escape,displaySettings,setColumnVisibility,ringMarkup,workbookWriter,RING_COLORS,DATA_HEADERS,dataRow,FIRMWARE_DATA_HEADERS,firmwareDataRow};root.MVP_PROJECT_VERSION_VIEW=api;if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
