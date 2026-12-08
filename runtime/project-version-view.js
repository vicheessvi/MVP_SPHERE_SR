(function(root){
  "use strict";
  const audit=root.MVP_PROJECT_VERSION_AUDIT||(typeof require==="function"?require("./project-version-audit"):null);
  const escape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  const number=value=>Number(value||0).toLocaleString("ru-RU");
  const plural=(n,one,few,many)=>n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
  const date=value=>value?String(value).replace("T"," ").replace(/\.000Z$/," UTC").replace(/Z$/," UTC"):"Нет времени";
  const now=()=>new Date().toISOString();
  const DEFAULTS=()=>({controllerRole:"all",period:"all",mode:"latest",change:"all",referenceGroup:"all",versionSelection:"all",asOf:now()});
  const DIMS=["domain","manufacturer","model","locationId","address"];
  const DATA_HEADERS=["Устройство","Тип контроллера","Производитель","Модель","Локация","Адрес","Домен","IP","MAC","VIP","Дата опроса UTC","Предыдущая версия","Текущая версия","Изменение","Версия прошивки","Эталон версии проекта","Соответствие эталону","Причина / основание","Основание времени","Файл опроса","ID опроса","Предыдущее время UTC","Предыдущий файл","Предыдущий ID опроса","Источников наблюдения","ID оборудования SR","Серийный номер SR","Инвентарный номер SR","Проверяемый путь версии JSON"];
  const dataRow=(r,reference)=>[r.name,audit.ROLES[r.role],r.manufacturer,r.model,r.locationName,r.address,r.domain,r.ip,r.mac,r.vip?"Да":"Нет",r.at,r.previousVersion??"",r.projectVersion??"",audit.CHANGES[r.change],r.firmwareVersion??"",reference||"",audit.REFERENCES[r.referenceStatus],audit.REASONS[r.reason]||r.reason,r.timeBasis==="payload_observation"?"Время наблюдения JSON":r.timeBasis==="file_last_modified"?"Дата файла: ограниченное основание":"Не подтверждено",r.filename,r.snapshotId||"",r.previousAt,r.previousFilename,r.previousSnapshotId||"",r.sourceCount,r.id,r.serial,r.inventory,r.sourcePath].map((value,index)=>index===24?(Number.isSafeInteger(value)?value:0):String(value??""));

  function createController(options){
    let revision=null,bootstrap=null,active=false,descriptor=null,epoch=0,applyGeneration=0,main=null,facetTimer=null,lastSource=null,exportSequence=0;
    const cache=new Map(),facets=new Map();
    const state={filters:DEFAULTS(),draft:null,page:0,applying:false,exporting:null,notice:""};
    const source=()=>options.sourceIdentity?.()??null;
    const keyOf=f=>JSON.stringify([revision,...["controllerRole","vip","search",...DIMS].map(key=>f[key]||"")]);
    const queryKey=()=>JSON.stringify([revision,state.filters,state.page]);
    function cancelExport(){if(state.exporting){state.exporting.cancelled=true;state.exporting.controller?.abort();state.exporting.writer?.abort();}}
    function setRevision(info){
      cancelExport();main?.controller?.abort();for(const entry of facets.values()){entry.cancelled=true;entry.controller?.abort();}
      epoch+=1;applyGeneration+=1;revision=info.revision;bootstrap=info;cache.clear();facets.clear();main=null;state.applying=false;
      if(lastSource!==null&&source()!==lastSource){delete state.filters.referenceProjectVersion;state.filters.referenceGroup="all";state.draft=null;}
      lastSource=source();state.filters.asOf=now();
    }
    function deactivate(){active=false;epoch+=1;applyGeneration+=1;state.applying=false;main?.controller?.abort();main=null;for(const [key,entry]of cache)if(entry.loading)cache.delete(key);for(const entry of facets.values())if(entry.loading){entry.cancelled=true;entry.controller?.abort();}if(facetTimer)clearTimeout(facetTimer);facetTimer=null;cancelExport();}
    function publish(){if(!active)return;if(options.update?.()!==true)options.render();}
    function normalize(f,data){
      const result={...f};for(const key of DIMS){if(data.selected?.[key])result[key]=data.selected[key];else delete result[key];}
      if(audit.norm(result.model)!==audit.norm(f.model)){delete result.referenceProjectVersion;result.referenceGroup="all";}
      return result;
    }
    function ensureFacets(f){
      const key=keyOf(f),old=facets.get(key);if(old&&!old.cancelled)return old;
      const entry={loading:true,controller:typeof root.AbortController==="function"?new root.AbortController():null};facets.set(key,entry);while(facets.size>10)facets.delete(facets.keys().next().value);
      const version=revision,token=epoch;let timedOut=false;const timer=entry.controller?setTimeout(()=>{timedOut=true;entry.controller.abort();},options.facetTimeoutMs||10000):null;
      entry.promise=Promise.resolve().then(()=>options.request("view",{name:"project-facets",revision:version,page:0,size:50,filters:Object.fromEntries(["controllerRole","search","vip",...DIMS].filter(key=>f[key]).map(key=>[key,f[key]]))},{signal:entry.controller?.signal}))
        .then(data=>{if(entry.cancelled||facets.get(key)!==entry)return;if(!data||!["domains","manufacturers","models","locations","addresses"].every(name=>Array.isArray(data[name])))throw new Error("metadata_response_invalid");entry.data=data;})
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
      Promise.resolve().then(()=>{audit.filtersFor(filters);audit.resolvePeriod(filters);return options.request("view",{name:"project-analytics",revision:version,filters,page,size:50},{signal:entry.controller?.signal});})
        .then(data=>{if(main!==entry||token!==epoch||revision!==version)return;entry.data=data;})
        .catch(error=>{if(error?.name==="AbortError")return;entry.error=error?.safeCode==="workspace_revision_conflict"?"База обновилась. Получите актуальную ревизию и повторите расчёт.":error?.safeCode==="db_filter_invalid"?"Проверьте период, модель и эталон. Эталон задаётся для одной модели.":"Расчёт не завершён. Можно повторить запрос или уточнить условия; сохранённые данные не изменены.";})
        .finally(()=>{entry.loading=false;if(main!==entry||token!==epoch||version!==revision)return;publish();});
      return entry;
    }
    const selected=(actual,value)=>actual===value?" selected":"";
    function form(meta,data){
      const f=state.draft||state.filters,info=meta.data,changed=keyOf(f)!==keyOf(state.filters)||f.period!==state.filters.period||f.dateFrom!==state.filters.dateFrom||f.dateTo!==state.filters.dateTo||f.mode!==state.filters.mode;
      const choice=(name,list,all)=>`<select name="${name}"${info?"":" disabled"}><option value="">${info?all:meta.error?"Списки недоступны":"Загрузка значений…"}</option>${(info?.[list]||[]).map(row=>`<option value="${escape(row.value)}"${selected(audit.norm(f[name]),row.value)}>${escape(row.label)}${name==="locationId"&&row.address?" — "+escape(row.address):""}</option>`).join("")}</select>`;
      const opts=(name,values)=>`<select name="${name}">${values.map(([value,label])=>`<option value="${value}"${selected(f[name]||"all",value)}>${label}</option>`).join("")}</select>`;
      return `<form class="pv-filters db-filter-bar" data-db-filters data-project-filters aria-busy="${state.applying}"><fieldset${state.applying?" disabled":""}>
        <label class="pv-search"><span>Поиск устройства</span><input type="search" name="search" value="${escape(f.search)}" placeholder="Название, модель, IP или MAC"></label>
        <label><span>Домен</span>${choice("domain","domains","Все домены")}</label>
        <label><span>Тип устройства</span>${opts("controllerRole",[["all","Все"],["main","Главный контроллер"],["child","Дочерний контроллер"]])}</label>
        <label><span>Производитель</span>${choice("manufacturer","manufacturers","Все производители")}</label>
        <label><span>Модель</span>${choice("model","models","Все модели")}</label>
        <label><span>VIP</span>${opts("vip",[["all","Все"],["yes","VIP"],["no","Не VIP"]])}</label>
        <label><span>Период опросов · UTC</span>${opts("period",[["all","Вся история"],["today","Сегодня"],["7d","7 дней"],["30d","30 дней"],["90d","90 дней"],["180d","180 дней"],["365d","365 дней"],["custom","По датам"]])}</label>
        <div class="pv-custom"${f.period==="custom"?"":" hidden"}><label><span>Дата от</span><input name="dateFrom" type="date" value="${escape(f.dateFrom)}"${f.period==="custom"?" required":""}></label><label><span>Дата до · включительно</span><input name="dateTo" type="date" value="${escape(f.dateTo)}"${f.period==="custom"?" required":""}></label></div>
        <label><span>Версия прошивки</span><select name="firmwareVersion"${!data||changed?" disabled":""}><option value="">${changed?"Примените новые условия":"Все версии прошивки"}</option>${(data?.firmwareVersions||[]).map(row=>`<option value="${escape(row.value)}"${selected(f.firmwareVersion,row.value)}>${escape(row.label)}</option>`).join("")}</select></label>
        <label><span>Изменение</span>${opts("change",[["all","Все"],["changed","Только изменившиеся"],["unchanged","Без изменений"]])}</label>
        <label class="pv-reference-input"><span>Эталон версии проекта</span><input name="referenceProjectVersion" type="text" maxlength="160" value="${escape(f.referenceProjectVersion)}" placeholder="Версия проекта выбранной модели"${f.model?"":" disabled"}><small>${f.model?"Сравниваем только выбранную модель":"Сначала выберите конкретную модель"}</small></label>
        <label><span>Относительно эталона</span><select name="referenceGroup"${f.model&&f.referenceProjectVersion?"":" disabled"}>${[["all","Все"],["match","Соответствует"],["different","Отличается"],["unknown","Не подтверждено"]].map(([value,label])=>`<option value="${value}"${selected(f.referenceGroup||"all",value)}>${label}</option>`).join("")}</select></label>
        <details class="db-advanced"><summary>Локация и адрес</summary><div><label><span>Локация</span>${choice("locationId","locations","Все локации")}</label><label><span>Адрес</span>${choice("address","addresses","Все адреса")}</label></div></details>
        <div class="pv-filter-actions"><button class="button primary" type="submit">Применить</button><button type="button" class="text-button" data-pv-reset>Сбросить</button><button type="button" class="text-button" data-pv-retry>Обновить расчёт</button></div>
        <p class="db-filter-state" role="status">${escape(meta.error||state.draft?meta.error||"Изменения фильтров ещё не применены":meta.loading?"Загрузка доступных значений…":"")}</p>${meta.error?'<button type="button" class="text-button" data-pv-facets-retry>Повторить загрузку списков</button>':""}
      </fieldset></form>`;
    }
    function ring(title,groups,total,kind){
      const colors=["#2c997b","#d58b51","#4c8db0","#acb8c5","#8a82b0","#bd846f","#679ba3","#a9b5c3"];let offset=0;
      const attrs=(group,index)=>kind==="version"?`data-pv-version-selection="${group.selection}" data-pv-version="${escape(group.value)}"`:kind==="role"?`data-pv-role="${group.value}"`:kind==="reference"?`data-pv-reference="${group.value}"`:`data-pv-change="${group.value}"`;
      const arcs=groups.map((group,index)=>{const count=group.devices||0,fraction=total?count/total*100:0,arc=`<circle cx="60" cy="60" r="47" pathLength="100" fill="none" stroke="${group.color||colors[index%colors.length]}" stroke-width="10" stroke-dasharray="${fraction} ${100-fraction}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)" ${attrs(group,index)}><title>${escape(group.label)}: ${number(count)}</title></circle>`;offset+=fraction;return arc;}).join("");
      return `<section class="pv-ring-card"><h3>${title}</h3><div class="pv-ring-body"><svg viewBox="0 0 120 120" class="pv-ring" aria-hidden="true"><circle cx="60" cy="60" r="47" fill="none" stroke="#e7edf1" stroke-width="10"/>${arcs}<text x="60" y="58" text-anchor="middle" class="pv-ring-total">${number(total)}</text><text x="60" y="76" text-anchor="middle" class="pv-ring-unit">${plural(total,"устройство","устройства","устройств")}</text></svg><div class="pv-legend">${groups.map((group,index)=>`<button type="button" ${attrs(group,index)}><i style="background:${group.color||colors[index%colors.length]}"></i><span>${escape(group.label)}</span><b>${number(group.devices)}</b><small>${(total?group.devices/total*100:0).toFixed(1)}%</small></button>`).join("")}</div></div></section>`;
    }
    function table(data){
      const reference=!!state.filters.referenceProjectVersion,headers=["Устройство","Модель","Локация","Адрес","IP","MAC","Дата опроса","Предыдущая версия","Текущая версия","Изменение",...(reference?["Относительно эталона"]:[])];
      const rows=(data.rows||[]).map(row=>`<tr><td><strong>${escape(row.name)}</strong><small>${escape(audit.ROLES[row.role])}</small></td><td>${escape(row.model)}<small>Прошивка: ${escape(row.firmwareVersion??"Не подтверждена")}</small></td><td>${escape(row.locationName||"Не указана")}</td><td>${escape(row.address||"Не указан")}</td><td><code>${escape(row.ip||"—")}</code></td><td><code>${escape(row.mac||"—")}</code></td><td>${escape(date(row.at))}<small>${row.timeBasis==="file_last_modified"?"Дата файла · ограниченное основание":row.at?"Время наблюдения JSON":"Нет опроса в области"}</small></td><td>${escape(row.previousVersion??"—")}<small>${row.previousAt?escape(date(row.previousAt)):"Нет предыдущего подтверждённого значения"}</small><small>${escape(row.previousFilename||"")}</small></td><td><b>${escape(row.projectVersion??"Не подтверждена")}</b><small>${escape(audit.REASONS[row.reason]||row.reason)}</small><small>${escape(row.filename||"")}</small></td><td><span class="pv-badge pv-${escape(row.change)}">${escape(audit.CHANGES[row.change])}</span></td>${reference?`<td><span class="pv-badge pv-ref-${escape(row.referenceStatus)}">${escape(audit.REFERENCES[row.referenceStatus])}</span></td>`:""}</tr>`).join("");
      return `<section class="db-section pv-table" data-pv-total="${data.total}" data-pv-mode-state="${state.filters.mode}"><div class="db-section-title"><h2>${state.filters.mode==="history"?"История опросов":"Последнее состояние"}</h2><span>${number(data.total)} ${state.filters.mode==="history"?plural(data.total,"наблюдение","наблюдения","наблюдений"):plural(data.total,"устройство","устройства","устройств")} · уникальных устройств: ${number(data.matchedDevices)}</span></div>${rows?`<div class="table-wrap db-table"><table><thead><tr>${headers.map(label=>`<th>${label}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="db-empty"><h3>Нет записей по выбранным условиям</h3><p>Измените фильтры или снимите детализацию диаграммы.</p></div>'}<div class="db-pagination"><button type="button" class="button secondary" data-pv-page="-1"${state.page?"":" disabled"}>← Назад</button><span>Страница ${number(state.page+1)} · до 50 записей</span><button type="button" class="button secondary" data-pv-page="1"${data.hasNext?"":" disabled"}>Далее →</button></div></section>`;
    }
    function panel(entry){
      const data=entry.data,f=state.filters,exporting=state.exporting;
      if(!data)return `<section data-db-panel class="pv-panel"><section class="db-section" role="status">${entry.error?`<h2>Расчёт не подтверждён</h2><p>${escape(entry.error)}</p><button class="button secondary" type="button" data-pv-retry>Повторить</button>`:'<div class="pv-loading"></div><h2>Подготовка версий проектов…</h2><p>Читаем сводку и страницу из рабочей базы. Навигация остаётся доступной.</p>'}</section></section>`;
      const versionGroups=data.summary.versionGroups.map(group=>({...group,color:group.selection==="unknown"?"#aeb9c4":group.selection==="other"?"#c4ccd3":undefined})),changes=Object.entries(audit.CHANGES).map(([value,label])=>({value,label,devices:data.summary.changes[value],color:{changed:"#d68a51",unchanged:"#2c997b",first:"#4c8db0",unknown:"#aeb9c4"}[value]}));
      const refGroups=["match","different","unknown"].map(value=>({value,label:audit.REFERENCES[value],devices:data.summary.references[value],color:{match:"#2c997b",different:"#d68a51",unknown:"#aeb9c4"}[value]}));
      const period=data.period.from?`${date(data.period.from)} — ${date(data.period.toExclusive)} (конец не включён)`:"Вся доступная история";
      return `<section data-db-panel class="pv-panel" data-pv-denominator="${data.denominator}"><section class="db-section pv-scope"><div><p class="eyebrow">Текущая SR · подтверждённые роли контроллеров</p><h2>Контроллеры в основных фильтрах: ${number(data.denominator)}</h2><p>${escape(period)}. Диаграммы: одно последнее наблюдение каждого устройства в периоде.</p><p>Проект и прошивка — разные параметры. Ошибка последнего чтения не заменяется старым успешным значением.</p></div><div class="pv-scope-stat"><b>${number(data.total)}</b><span>${f.mode==="history"?"Наблюдений в детализации":"Устройств в детализации"}</span><small>В SR до фильтра прошивки: ${number(data.baseControllers)}</small></div></section>
        <div class="pv-rings">${ring("Изменения версии проекта",changes,data.denominator,"change")}${ring("Роли контроллеров",Object.entries(audit.ROLES).map(([value,label])=>({value,label,devices:data.summary.roles[value]})),data.denominator,"role")}${ring("Последние версии проектов",versionGroups,data.denominator,"version")}${f.referenceProjectVersion?ring("Эталон модели: "+escape(f.referenceProjectVersion),refGroups,data.denominator,"reference"):'<section class="pv-ring-card pv-baseline-help"><p class="eyebrow">Контроль эталона</p><h3>Сравните выбранную модель</h3><p>Выберите модель и укажите эталон версии проекта в фильтрах. Совпадение, отличие и отсутствие подтверждённых данных будут показаны раздельно.</p></section>'}</div>
        <div class="pv-toolbar"><div class="pv-tabs"><button type="button" data-pv-mode="latest" aria-pressed="${f.mode==="latest"}">Последнее состояние</button><button type="button" data-pv-mode="history" aria-pressed="${f.mode==="history"}">История опросов</button></div><div><button type="button" class="text-button" data-pv-clear-detail>Снять детализацию</button><button type="button" class="button primary" data-pv-export${exporting?" disabled":""}>Скачать XLSX по фильтрам</button></div></div>
        <p class="pv-active-slices">Детализация: ${escape([f.detailChange?audit.CHANGES[f.detailChange]:f.change!=="all"?audit.CHANGES[f.change]:"",f.referenceGroup!=="all"?audit.REFERENCES[f.referenceGroup]:"",f.versionSelection==="exact"?"Проект "+f.projectVersion:f.versionSelection==="unknown"?"Версия не подтверждена":f.versionSelection==="other"?"Другие версии":""].filter(Boolean).join(" · ")||"все по основным условиям")}</p>
        ${exporting?`<section class="pv-export-progress" role="status"><div><strong>Экспорт XLSX</strong><span>${escape(exporting.detail||"Подготовка выборки")}</span></div><progress max="100" value="${exporting.percent||0}"></progress><p>${exporting.percent||0}% · ${number(exporting.processed)} / ${number(exporting.total)} строк${exporting.eta?" · осталось примерно "+number(exporting.eta)+" с":""}</p><button type="button" class="button secondary" data-pv-cancel-export>Отменить экспорт</button></section>`:""}
        ${state.notice?`<p class="pv-notice" role="status">${escape(state.notice)}</p>`:""}${table(data)}
        <footer class="db-query-footnote">Применены основные фильтры и отдельная детализация. Предыдущая версия может быть до начала периода. Первое/неподтверждённое значение не считается «Без изменений».<br>Старый JSON, отклонённый из-за конфликта категории, автоматически не перепривязывается к дочернему контроллеру.<br>UTC · правило ${escape(data.ruleVersion)} · расчёт ${number((data.elapsedMs||0)/1000)} с · страницы из ${bootstrap?.manual?"текущего сеанса":"SQLite"}.</footer></section>`;
    }
    function render(input){
      descriptor=input||descriptor;if(!revision||!descriptor)return "";active=true;
      const meta=ensureFacets(state.draft||state.filters),entry=ensureData(meta),data=entry.data;
      return `<div class="db-workspace pv-workspace"><header class="db-hero page-header"><div><p class="eyebrow">${bootstrap?.manual?"Сеансовая аналитика":"Локальная аналитика · SQLite"}</p><h1>${escape(descriptor.title||"Анализ версий проектов")}</h1><p>Главные и дочерние контроллеры · история изменений · эталон выбранной модели</p></div><div class="db-live"><span></span>${bootstrap?.manual?"Текущий сеанс":"База подключена"}<small>Ревизия ${escape(revision)}</small></div></header>${form(meta,data)}${panel(entry)}</div>`;
    }
    function refresh(){applyGeneration+=1;state.applying=false;state.draft=null;main?.controller?.abort();main=null;cache.clear();state.filters.asOf=now();if(active)options.render();}
    async function apply(values){
      state.applying=true;state.draft={...values};const token=epoch,intent=++applyGeneration,meta=ensureFacets(values);if(active)options.render();await meta.promise;
      if(!active||token!==epoch||intent!==applyGeneration)return;state.filters=meta.data?normalize(values,meta.data):values;state.filters.asOf=now();state.draft=null;state.applying=false;state.page=0;state.notice="";refresh();
    }
    function handleSubmit(form){if(!active||!form.matches("[data-project-filters]"))return false;const values={...(state.draft||state.filters),...Object.fromEntries(new FormData(form))};if(values.vip==="all")delete values.vip;try{audit.filtersFor(values);audit.resolvePeriod(values);}catch{state.notice="Проверьте период и выберите модель для эталона.";publish();return true;}void apply(values);return true;}
    function handleChange(element,form){
      if(!active||!form?.matches("[data-project-filters]"))return false;
      const previous=state.draft||state.filters,values={...previous,...Object.fromEntries(new FormData(form))};if(values.vip==="all")delete values.vip;
      if(element.name==="model"&&audit.norm(values.model)!==audit.norm(previous.model)){delete values.referenceProjectVersion;values.referenceGroup="all";}
      if(["controllerRole","search","vip",...DIMS,"period","dateFrom","dateTo"].includes(element.name))delete values.firmwareVersion;
      state.draft=values;
      if(element.tagName==="INPUT"){
        const status=form.querySelector(".db-filter-state");if(status)status.textContent="Изменения фильтров ещё не применены";
        const group=form.querySelector('[name="referenceGroup"]');if(group)group.disabled=!(values.model&&values.referenceProjectVersion);
        if(element.name==="search"){if(facetTimer)clearTimeout(facetTimer);facetTimer=setTimeout(()=>{facetTimer=null;if(active)ensureFacets(state.draft||state.filters);},250);}return true;
      }
      options.render();return true;
    }
    function handleClick(target){
      if(!active)return false;const button=target.closest("[data-pv-page],[data-pv-mode],[data-pv-role],[data-pv-change],[data-pv-reference],[data-pv-version-selection],[data-pv-reset],[data-pv-retry],[data-pv-facets-retry],[data-pv-clear-detail],[data-pv-export],[data-pv-cancel-export]");if(!button)return false;const d=button.dataset;
      if("pvCancelExport" in d){cancelExport();return true;}
      if("pvExport" in d){void exportRows();return true;}
      if("pvFacetsRetry" in d){const key=keyOf(state.draft||state.filters),entry=facets.get(key);if(entry){entry.cancelled=true;entry.controller?.abort();}facets.delete(key);options.render();return true;}
      if("pvRetry" in d){if(options.reload&&cache.get(queryKey())?.error?.includes("База обновилась")){void options.reload();return true;}refresh();return true;}
      if("pvPage" in d){applyGeneration+=1;state.applying=false;state.draft=null;state.page=Math.max(0,state.page+Number(d.pvPage));options.render();return true;}
      applyGeneration+=1;state.applying=false;
      const f={...state.filters};state.draft=null;state.page=0;state.notice="";
      if("pvReset" in d)state.filters=DEFAULTS();
      else if("pvMode" in d){f.mode=d.pvMode;delete f.firmwareVersion;f.versionSelection="all";delete f.projectVersion;state.filters=f;}
      else if("pvRole" in d){f.controllerRole=d.pvRole;delete f.firmwareVersion;void apply(f);return true;}
      else if("pvChange" in d){f.change=d.pvChange==="first"||d.pvChange==="unknown"?"all":d.pvChange;f.mode="latest";f.versionSelection=d.pvChange==="unknown"?"unknown":"all";if(d.pvChange==="first")f.detailChange="first";else delete f.detailChange;state.filters=f;}
      else if("pvReference" in d){f.referenceGroup=d.pvReference;f.mode="latest";state.filters=f;}
      else if("pvVersionSelection" in d){f.versionSelection=d.pvVersionSelection;f.projectVersion=d.pvVersion||"";f.mode="latest";state.filters=f;}
      else if("pvClearDetail" in d){f.change="all";f.referenceGroup="all";f.versionSelection="all";delete f.projectVersion;delete f.detailChange;state.filters=f;}
      else return false;
      options.render();return true;
    }
    async function exportRows(){
      if(state.exporting)return;const f={...state.filters},startRevision=revision,startSource=source(),id="project-"+Date.now()+"-"+(++exportSequence),task={cancelled:false,processed:0,total:0,percent:0,controller:typeof root.AbortController==="function"?new root.AbortController():null};state.exporting=task;
      const started=Date.now(),changed=()=>revision!==startRevision||source()!==startSource,stopped=()=>{if(task.cancelled||changed())throw new Error(task.cancelled?"cancelled":"changed");};
      let writer=null,meta=null;
      try{
        publish();writer=await workbookWriter(f.mode,DATA_HEADERS,bootstrap?.manual===true);task.writer=writer;
        for(let page=0;;page++){
          stopped();const data=await options.request("view",{name:"project-export",revision:startRevision,page,size:100,filters:{...f,exportId:id}},{signal:task.controller?.signal});stopped();if(!meta)meta=data;
          await writer.append(data.rows.map(row=>dataRow(row,f.referenceProjectVersion)));stopped();task.processed+=data.rows.length;task.total=data.total;task.percent=Math.min(90,Math.round(task.total?task.processed/task.total*90:90));task.detail="Получение всех строк по применённым условиям";task.eta=task.processed?Math.ceil((Date.now()-started)/1000/task.processed*Math.max(0,task.total-task.processed)):0;options.activity?.({label:"Экспорт версий проектов",detail:`${task.percent}% · ${number(task.processed)} / ${number(task.total)} строк`});publish();if(!data.hasNext)break;
        }
        task.percent=95;task.detail="Формирование XLSX";publish();stopped();
        const summary=[["Показатель","Количество"],["Контроллеров в основных фильтрах (100% колец)",meta.denominator],["Строк в выбранной таблице",meta.total],["Уникальных устройств в выбранной таблице",meta.matchedDevices],...Object.entries(meta.summary.changes).map(([key,count])=>[audit.CHANGES[key],count]),...Object.entries(meta.summary.roles).map(([key,count])=>[audit.ROLES[key],count]),...meta.summary.versionGroups.map(group=>["Последняя версия — "+group.label,group.devices]),...(f.referenceProjectVersion?Object.entries(meta.summary.references).map(([key,count])=>[audit.REFERENCES[key],count]):[])];
        const terms=[["Условие","Значение"],["Источник перечня","Актуальная SR; главные и дочерние контроллеры"],["Режим",f.mode==="history"?"История наблюдений":"Последнее состояние каждого устройства в периоде"],["Ревизия базы",startRevision],["Период от UTC",meta.period.from||"Без ограничения"],["Период до UTC (не включая)",meta.period.toExclusive||"Без ограничения"],["Расчёт на UTC",meta.period.asOf],["Эталон — версия проекта",f.referenceProjectVersion||"Не задан"],["Фильтр — версия прошивки",f.firmwareVersion||"Все"],["Область диаграмм","Последние состояния устройств; до среза изменения/эталона/версии"],["Сравнение","Предыдущая подтверждённая версия может предшествовать периоду"],["Неизвестность","Ошибка/пустота/конфликт не означает неизменность или несоответствие эталону"],["Правило",meta.ruleVersion],...Object.entries({controllerRole:"Тип контроллера",domain:"Домен",manufacturer:"Производитель",model:"Модель",vip:"VIP",locationId:"ID локации",address:"Адрес",search:"Поиск",change:"Изменение",referenceGroup:"Группа эталона",versionSelection:"Срез версии",projectVersion:"Выбранная версия проекта"}).map(([key,label])=>[label,String(f[key]||"Все")])];
        const bytes=await writer.finish(summary,terms);stopped();task.percent=99;task.detail="Проверка актуальности источника";publish();
        const verified=await options.request("view",{name:"project-export-verify",revision:startRevision,page:0,size:1,filters:{exportId:id}},{signal:task.controller?.signal});stopped();if(verified?.verified!==true)throw new Error("source_unverified");
        if(options.download(bytes,`controller-projects-${f.mode}.xlsx`)===false)throw new Error("download_failed");state.notice=`XLSX успешно сформирован: ${number(task.processed)} строк.`;options.activity?.({completed:true,detail:state.notice});
      }catch(error){state.notice=task.cancelled||error?.message==="cancelled"?"Экспорт отменён. Данные не изменены.":error?.safeCode==="db_export_busy"?"Другие выгрузки проектов ещё выполняются. Дождитесь завершения или отмените одну из них.":"Экспорт не завершён: источник изменился или подготовка файла не удалась. Повторите после обновления раздела.";}
      finally{writer?.abort();void Promise.resolve().then(()=>options.request("view",{name:"project-export-close",revision:startRevision,page:0,size:1,filters:{...f,exportId:id}})).catch(()=>{});if(state.exporting===task)state.exporting=null;options.activity?.(null);publish();}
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
  const api={createController,escape,DATA_HEADERS,dataRow};root.MVP_PROJECT_VERSION_VIEW=api;if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
