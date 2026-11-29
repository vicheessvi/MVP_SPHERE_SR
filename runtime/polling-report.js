(function (root) {
  "use strict";
  const OVERALL={success:"Успешно",partial:"Выполнено частично",failed:"Ошибка",unsupported:"Не поддерживается",save_failed:"Ошибка сохранения",review_required:"Нужна ручная проверка",not_started:"Не обработано",pending:"Ожидает обработки",not_requested:"Действия не назначены",unknown:"Результат не подтверждён"};
  const PART={success:"Успешно",already_compliant:"Значение уже соответствовало",partial:"Частично",failed:"Ошибка",unsupported:"Не поддерживается",review_required:"Исход записи не подтверждён",not_started:"Не начато",not_requested:"Не запрошено",unknown:"Нет подтверждения",saved:"Сохранено"};
  const REASONS={
    no_ping_response:"Нет ответа на ping; это не доказывает отключение питания",
    ping_process_failed:"Локальная проверка ping не завершилась",
    authorization_failed:"Устройство отклонило авторизацию",authentication_failed:"Устройство отклонило авторизацию",
    no_credentials_accepted:"Ни одна переданная пара учётных данных не принята",
    certificate_failed:"Не пройдена проверка HTTPS-сертификата",tls_certificate_rejected:"HTTPS-сертификат не принят",
    tls_handshake_failed:"Не установлено совместимое защищённое TLS-соединение",tls_profile_invalid:"TLS-профиль не соответствует разрешённому контракту",
    transport_error:"Ошибка защищённого соединения с устройством",transport_failed:"Соединение с устройством не установлено",
    request_timeout:"Устройство не ответило в отведённое время",target_model_mismatch:"Модель устройства не совпала с ожидаемой",
    stable_identity_missing:"Не удалось подтвердить серийный номер или MAC устройства",
    preauth_contract_unconfirmed:"Не подтверждён безопасный web-контракт до входа",unsupported_web_contract:"Текущий web-контракт/прошивка не поддерживается",
    web_bundle_unavailable:"Не удалось прочитать текущие признаки web-интерфейса",
    verified_protocol_contract_required:"Для модели нет подтверждённого протокола опроса",adapter_unsupported:"Модель не поддерживается опросом",
    adapter_failed:"Адаптер не завершил обработку ответа",invalid_or_missing_ip:"IP отсутствует или некорректен",
    invalid_or_forbidden_ip:"IP не разрешён для этой операции",invalid_or_unsupported_target:"Цель не соответствует разрешённому контракту",
    configuration_read_failed:"Не удалось прочитать параметр перед изменением",configuration_write_failed:"Не подтверждено выполнение команды изменения",
    configuration_verification_failed:"Повторное чтение не подтвердило требуемое значение",configuration_write_unconfirmed:"Команда могла быть отправлена; итог записи неизвестен — автоматический повтор запрещён",
    management_action_failed:"Действие изменения параметра не завершено",management_action_unsupported:"Действие не поддерживается моделью",
    polling_prerequisite_failed:"Предварительная проверка устройства не пройдена; действие не выполнено",
    selected_management_not_completed:"Не все выбранные изменения подтверждены",selected_log_not_completed:"Выбранный сбор лога не завершён",
    log_contract_required:"Нет подтверждённого контракта выгрузки логов",log_download_failed:"Не удалось получить лог с устройства",
    log_save_failed:"Лог не сохранён в выбранную папку",log_sink_unavailable:"Выбранная папка логов недоступна",log_metadata_invalid:"Не принят формат или имя выгружаемого лога",
    result_save_failed:"Результат не сохранён в выбранную папку",recovery_save_failed:"Служебный журнал не сохранён; файл JSON мог быть записан отдельно",result_save_timeout:"Браузер не подтвердил сохранение результата вовремя",
    resource_http_error:"Устройство вернуло ошибку HTTP",resource_json_invalid:"Ответ устройства не соответствует ожидаемой JSON-схеме",
    resource_envelope_invalid:"Структура ответа не соответствует подтверждённому контракту",resource_request_failed:"Чтение ресурса устройства не завершено",
    session_request_failed:"Не создан сеанс устройства",session_change_failed:"Устройство не подтвердило изменение сеанса",logout_failed:"Не подтверждено завершение сеанса; изменение оценивается отдельно по результату повторного чтения",
    configuration_combination_invalid:"Выбранное сочетание параметров недопустимо",management_options_invalid:"Параметры действия не прошли проверку",
    ntp_changes_invalid:"Недопустимые параметры NTP",power_changes_invalid:"Недопустимые параметры питания",
    unsupported_answer_action:"Не поддерживается выбранный вариант автоответа",unsupported_answer_target:"Модель не поддерживает выбранное изменение автоответа",
    unsupported_te20_port_action:"Не поддерживается выбранное действие HTTP/Telnet",unsupported_te20_ssh_action:"Не поддерживается выбранное действие SSH",
    protocol_required:"Для этого действия требуется подтверждённый протокол",
    polling_cancelled:"Задание отменено; для этой строки нет подтверждённого результата",local_runtime_error:"Локальный исполнитель завершился с ошибкой",
    interrupted:"Связь с исполнителем прервалась; результат не подтверждён",not_processed:"До устройства очередь не дошла или обработка не подтверждена",
    legacy_details_missing:"В прежнем результате подробная причина не сохранена",unclassified_error:"Получен нераспознанный код ошибки; подробный текст намеренно не сохраняется",
    json_parse_failed:"Файл JSON не разобран",device_unmatched:"Нет однозначного соответствия устройства актуальной SR",
    result_inconsistent:"Результат противоречив или подтверждён не полностью",not_requested:"Для устройства не выбрано действий",
    settings_incomplete:"Часть параметров JSON-опроса осталась неподтверждённой"
  };
  const STAGES={ping:"Проверка доступности",adapter:"Выбор/работа адаптера",validation:"Проверка модели и контракта",identity:"Проверка идентичности",authorization:"Авторизация",authentication:"Авторизация",auth:"Авторизация",login:"Вход",logout:"Завершение сеанса",transport:"Соединение",log_collection:"Сбор лога",management_action:"Изменение параметра",read:"Чтение",save:"Сохранение"};
  const KNOWN_ACTIONS={collect_json:"JSON-опрос",collect_logs:"Сбор логов",set_polycom_group_auto_answer:"Answer mode Polycom",disable_te20_auto_update:"Автообновление TE20",set_te20_ntp_settings:"NTP TE20",set_te20_power_settings:"Питание TE20"};
  KNOWN_ACTIONS.disable_insecure_management_services="Историческое комплексное HTTP/Telnet (отменено)";
  for(const family of ["te20","te_family","huawei_310","huawei_300"])for(const direction of ["automatic","manual"])KNOWN_ACTIONS[`set_${family}_auto_answer_${direction}`]=`Answer mode ${family.replaceAll("_"," ").toUpperCase()}: ${direction==="automatic"?"Автоматически":"Вручную"}`;
  for(const port of ["http","telnet"])for(const mode of ["open","closed"])KNOWN_ACTIONS[`set_te20_${port}_${mode}`]=`${port.toUpperCase()} TE20: ${mode==="open"?"Открыть":"Закрыть"}`;
  for(const mode of ["enabled","disabled"])KNOWN_ACTIONS[`set_te20_ssh_${mode}`]=`SSH TE20: ${mode==="enabled"?"Включить":"Отключить"}`;
  const DIAGNOSTIC_KEYS=["version","overall","jsonStatus","logStatus","managementStatus","jsonCode","logCode","managementCode","failedStage","networkAttempted","writeAttempted","notRequested","actions","primaryCode"];
  const partKeys=["jsonStatus","logStatus","managementStatus"],codeKeys=["jsonCode","logCode","managementCode","primaryCode"];
  const has=(object,key)=>typeof key==="string"&&Object.prototype.hasOwnProperty.call(object||{},key);
  const code=value=>has(REASONS,value)?value:value?"unclassified_error":null;
  const string=(value,max=256)=>typeof value==="string"?value.replace(/[\x00-\x1f]/g," ").slice(0,max):"";
  const escape=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  function validDiagnostic(value){
    return !!value&&value.version===1&&DIAGNOSTIC_KEYS.filter(key=>key!=="primaryCode").every(key=>has(value,key))&&Object.keys(value).every(key=>DIAGNOSTIC_KEYS.includes(key))
      &&has(OVERALL,value.overall)&&partKeys.every(key=>has(PART,value[key]))&&codeKeys.every(key=>value[key]===null||key==="primaryCode"&&value[key]===undefined||has(REASONS,value[key]))
      &&(value.failedStage===null||has(STAGES,value.failedStage))&&[value.networkAttempted,value.writeAttempted].every(item=>item===null||typeof item==="boolean")&&typeof value.notRequested==="boolean"
      &&Array.isArray(value.actions)&&value.actions.length<=16&&value.actions.every(item=>item&&Object.keys(item).length===3&&has(KNOWN_ACTIONS,item.id)&&has(PART,item.status)&&(item.code===null||has(REASONS,item.code)));
  }
  function extract(result,plan,index=0){
    const value=result&&typeof result==="object"?result:{},tasks=plan?(plan.schemaVersion===5?plan.devices[index]?.managementTasks||[]:plan.managementTasks||[]):null;
    const actions=(Array.isArray(value.managementActions)?value.managementActions:[]).filter(item=>has(KNOWN_ACTIONS,item?.id)&&(!tasks||tasks.includes(item.id))).slice(0,16);
    const selectedJson=plan?plan.collectJson!==false:true,selectedLogs=plan?plan.collectLogs===true:!!value.logCollection;
    const selectedManagement=tasks?tasks.length>0:actions.length>0;
    const base=code(value.safeError)||(value.failedStage==="ping"?"no_ping_response":["auth","authentication","authorization"].includes(value.failedStage)?"authorization_failed":value.ok===false?"legacy_details_missing":null);
    const output={version:1,overall:"unknown",jsonStatus:selectedJson?"unknown":"not_requested",logStatus:selectedLogs?"unknown":"not_requested",managementStatus:selectedManagement?"unknown":"not_requested",
      jsonCode:null,logCode:null,managementCode:null,primaryCode:value.ok===false?base:null,failedStage:has(STAGES,value.failedStage)?value.failedStage:null,networkAttempted:typeof value.networkAttempted==="boolean"?value.networkAttempted:null,writeAttempted:null,notRequested:false,actions:[]};
    if(!selectedJson&&!selectedLogs&&!selectedManagement){output.overall="not_requested";output.notRequested=true;return output;}
    if(selectedJson){
      output.jsonStatus=value.jsonCollection?.status==="collected"||value.ok===true?"success":value.ok===false?(["log_collection","management_action"].includes(value.failedStage)?"unknown":"failed"):"unknown";
      output.jsonCode=output.jsonStatus==="success"?null:base||"legacy_details_missing";
      if(value.ok===true&&Array.isArray(value.deviceSettings?.unconfirmedFields)&&value.deviceSettings.unconfirmedFields.length){output.jsonStatus="partial";output.jsonCode="settings_incomplete";}
    }
    if(selectedLogs){
      const log=value.logCollection||{};
      output.logStatus=log.status==="saved"?"success":log.status==="protocol_required"?"unsupported":log.status==="failed"?"failed":"not_started";
      output.logCode=output.logStatus==="success"?null:code(log.safeError)||base||(output.logStatus==="unsupported"?"log_contract_required":"selected_log_not_completed");
    }
    if(selectedManagement){
      const successful=actions.filter(item=>["applied","already_compliant"].includes(item.status)),uncertain=actions.some(item=>item.writeAttempted===true&&!["applied","already_compliant"].includes(item.status));
      output.writeAttempted=actions.some(item=>item.writeAttempted===true);
      output.actions=actions.map(item=>({id:item.id,status:item.status==="already_compliant"?"already_compliant":item.status==="applied"?"success":item.writeAttempted===true?"review_required":item.status==="skipped_unsupported"?"unsupported":item.safeError==="polling_prerequisite_failed"?"not_started":"failed",code:["applied","already_compliant"].includes(item.status)?null:code(item.safeError)||base||"selected_management_not_completed"}));
      output.managementStatus=uncertain?"review_required":successful.length===(tasks?.length||actions.length)&&successful.length?"success":successful.length?"partial":actions.length&&actions.every(item=>item.status==="skipped_unsupported")?"unsupported":"failed";
      output.managementCode=output.managementStatus==="success"?null:output.actions.find(item=>!["success","already_compliant"].includes(item.status))?.code||base||"selected_management_not_completed";
      if(output.managementCode==="polling_prerequisite_failed"&&base)output.managementCode=base;
    }
    const statuses=partKeys.map(key=>output[key]).filter(status=>status!=="not_requested");
    output.overall=statuses.includes("review_required")?"review_required":statuses.every(status=>status==="success")?(value.ok===false?"unknown":"success"):
      value.networkAttempted===false&&["verified_protocol_contract_required","adapter_unsupported","log_contract_required"].includes(base)?"unsupported":
        statuses.some(status=>["success","partial"].includes(status))?"partial":statuses.includes("failed")?"failed":statuses.every(status=>status==="unsupported")?"unsupported":"unknown";
    return output;
  }
  function fromManifest(manifest,runId,folder,context=[],indices=null){
    const outcomes=new Map((manifest.outcomes||[]).map(item=>[item.index,item])),readSuccess=new Set(manifest.successfulReadIndices||[]),saved=new Set(manifest.savedIndices||[]),journalFailed=new Set(manifest.journalSaveFailures||[]),failed=new Set([...(manifest.saveFailures||[]).map(item=>item.index),...journalFailed]),review=new Set(manifest.requiresReview||[]),active=manifest.status==="running";
    const byIp=new Map();for(const device of context){const ip=device.ipNormalized||device.ipRaw||device.ip;if(!byIp.has(ip))byIp.set(ip,device);else byIp.set(ip,null);}
    return (indices||manifest.plan.devices.map((_,index)=>index)).map(index=>{
      const device=manifest.plan.devices[index];
      const outcome=outcomes.get(index)||(readSuccess.has(index)?{ok:true,diagnostics:extract({ok:true,jsonCollection:{status:"collected"},...(manifest.plan.collectLogs?{logCollection:{status:"saved"}}:{})},manifest.plan,index)}:null),tasks=manifest.plan.schemaVersion===5?device.managementTasks||[]:manifest.plan.managementTasks||[];
      let diagnostic=outcome?.diagnostics&&validDiagnostic(outcome.diagnostics)?outcome.diagnostics:outcome?extract({ok:outcome.ok,notRequested:outcome.notRequested,managementActions:outcome.managementActions,logCollection:outcome.logStatus?{status:outcome.logStatus}:undefined,safeError:outcome.safeError},manifest.plan,index):extract({},manifest.plan,index);
      if(!outcome&&diagnostic.overall!=="not_requested"){
        const overall=saved.has(index)?"unknown":review.has(index)||!active&&manifest.status!=="completed"&&manifest.status!=="completed_with_errors"&&tasks.length&&index===(manifest.nextIndex||0)?"review_required":active?"pending":"not_started";
        const reason=saved.has(index)?"legacy_details_missing":active?null:code(manifest.executionError)||"not_processed";
        diagnostic={...diagnostic,overall};
        for(const[statusKey,codeKey]of [["jsonStatus","jsonCode"],["logStatus","logCode"],["managementStatus","managementCode"]]){if(diagnostic[statusKey]!=="not_requested"){diagnostic[statusKey]=saved.has(index)?"unknown":"not_started";diagnostic[codeKey]=reason;}else diagnostic[codeKey]=null;}
        if(overall==="review_required"){diagnostic.managementStatus="review_required";diagnostic.managementCode="configuration_write_unconfirmed";}
      }
      if(review.has(index))diagnostic={...diagnostic,overall:"review_required",managementStatus:"review_required",managementCode:"configuration_write_unconfirmed"};
      diagnostic={primaryCode:null,...diagnostic};
      const ip=string(device.ipNormalized||device.ip,48),match=byIp.get(ip),same=match&&string(match.modelRaw||match.model).trim().toLowerCase()===string(device.model).trim().toLowerCase()&&string(match.manufacturerRaw||match.manufacturer).trim().toLowerCase()===string(device.manufacturer).trim().toLowerCase();
      const inventory=same?match:{};
      const saveStatus=failed.has(index)?"failed":saved.has(index)?"saved":outcome?"unknown":"not_started";
      return {id:runId+":"+index,runId,source:"execution",folder:string(folder),capturedAt:string(manifest.createdAt,48),deviceId:string(inventory.id),deviceName:string(inventory.nameRaw||inventory.name),ip,category:string(device.category,64),manufacturer:string(device.manufacturer),model:string(device.model),domain:string(inventory.domain),locationId:string(inventory.locationId||inventory.smartRoomLocationId),locationName:string(inventory.locationName),address:string(inventory.address),requestedActions:[...(manifest.plan.collectJson!==false?["collect_json"]:[]),...(manifest.plan.collectLogs?["collect_logs"]:[]),...tasks].filter(id=>has(KNOWN_ACTIONS,id)),...diagnostic,saveStatus,saveCode:journalFailed.has(index)?"recovery_save_failed":saveStatus==="failed"?"result_save_failed":null,overall:saveStatus==="failed"&&diagnostic.overall!=="review_required"?"save_failed":diagnostic.overall};
    });
  }
  function reasons(row){
    const entries=[];
    if(row.primaryCode&&![row.jsonCode,row.logCode,row.managementCode].includes(row.primaryCode))entries.push("Основная причина: "+(REASONS[row.primaryCode]||REASONS.unclassified_error));
    if(row.saveStatus==="failed")entries.push(REASONS[row.saveCode]||REASONS.result_save_failed);
    for(const[key,label]of [["jsonCode","JSON"],["logCode","Лог"],["managementCode","Изменение"]])if(row[key])entries.push(label+": "+(REASONS[row[key]]||REASONS.unclassified_error));
    for(const action of row.actions||[])if(!["success","already_compliant"].includes(action.status)&&!(row.actions.length===1&&action.code===row.managementCode))entries.push((KNOWN_ACTIONS[action.id]||"Изменение")+": "+(REASONS[action.code]||REASONS.selected_management_not_completed));
    if(!entries.length&&row.overall==="not_requested")entries.push(REASONS.not_requested);
    if(!entries.length&&["unknown","review_required"].includes(row.overall))entries.push(REASONS[row.overall==="review_required"?"configuration_write_unconfirmed":"legacy_details_missing"]);
    return entries.join("; ");
  }
  function filterRows(rows,filters){
    const query=String(filters.search||"").toLocaleLowerCase("ru-RU");
    return rows.filter(row=>(!filters.status||filters.status==="all"||filters.status==="issues"&&!["success","not_requested","pending"].includes(row.overall)||row.overall===filters.status)
      &&(!filters.action||filters.action==="all"||row[filters.action+"Status"]!=="not_requested")
      &&(!query||[row.ip,row.deviceName,row.model,row.manufacturer,row.domain,row.locationName,row.address].join(" ").toLocaleLowerCase("ru-RU").includes(query)));
  }
  const HEADERS=["Запуск / папка","Время запуска / сбора","IP","Устройство","Тип устройства","Производитель","Модель","Домен","Локация","Адрес","Итог","JSON","Логи","Изменение параметров","Сохранение результата/журнала","Этап отказа","Причины","Код JSON","Код лога","Код изменения","Выбранные действия","Источник","Попытка отправки команды"];
  function cells(row){return [row.folder,row.capturedAt,row.ip,row.deviceName,row.category,row.manufacturer,row.model,row.domain,row.locationName,row.address,OVERALL[row.overall]||OVERALL.unknown,PART[row.jsonStatus]||PART.unknown,PART[row.logStatus]||PART.unknown,PART[row.managementStatus]||PART.unknown,PART[row.saveStatus]||PART.unknown,STAGES[row.failedStage]||"",reasons(row),row.jsonCode,row.logCode,row.managementCode,(row.requestedActions||[]).map(id=>KNOWN_ACTIONS[id]||"Неизвестное действие").join("; "),row.source==="json"?"Импорт JSON":"Журнал выполнения",row.managementStatus==="not_requested"?"Не запрошена":row.writeAttempted===true?"Была попытка":row.writeAttempted===false?"Команда не отправлялась":"Нет подтверждения"].map(value=>String(value??""));}
  function workbook(rows,filters,xlsx){
    const book=xlsx.utils.book_new(),sheet=xlsx.utils.aoa_to_sheet([HEADERS,...rows.map(cells)]);
    for(const key of Object.keys(sheet))if(!key.startsWith("!")){sheet[key].t="s";sheet[key].z="@";delete sheet[key].f;}
    sheet["!cols"]=HEADERS.map((_,index)=>({wch:[3,8,9,16,20].includes(index)?38:25}));sheet["!autofilter"]={ref:sheet["!ref"]};
    xlsx.utils.book_append_sheet(book,sheet,"Устройства");
    xlsx.utils.book_append_sheet(book,xlsx.utils.aoa_to_sheet([["Отчёт","Результаты выбранных действий"],["Строк",String(rows.length)],["Источник",{current:"Текущий / открытый запуск",execution:"Сохранённые запуски в БД",json:"Импортированные JSON"}[filters.source]||"Текущий запуск"],["Запуск",String(filters.run||"Все")],["Статус",OVERALL[filters.status]||{issues:"Проблемные устройства",all:"Все результаты"}[filters.status]||"Проблемные устройства"],["Действие",{json:"JSON-опрос",log:"Сбор логов",management:"Изменение параметров",save:"Сохранение"}[filters.action]||"Все действия"],["Поиск",String(filters.search||"")],["Оговорки","Нет подтверждения — не успех. Отсутствие ping не доказывает отключение питания. Исторические причины не угадываются. Неясные записи не повторяются автоматически."],["Сохранение","Без JSON строка сохранения относится к служебному журналу. В импортированном JSON исходный ACK сохранения не подтверждён."],["Повторы","Одно устройство может встречаться в разных запусках. Для итогов одного запуска выберите его в фильтре."]]),"Условия");
    return book;
  }
  function fromImported(result,device={},location={}){
    const legacy={...result.normalizedData,ok:result.operationalStatus==="success"||result.pollStatus==="success",failedStage:result.pollStatus==="authorization_error"?"authorization":result.pollStatus==="network_unreachable"?"ping":result.normalizedData?.failedStage};
    let diagnostic=validDiagnostic(result.normalizedData?.pollingDiagnostics)?result.normalizedData.pollingDiagnostics:extract(legacy);
    diagnostic={primaryCode:null,...diagnostic};
    if(result.parseStatus!=="parsed")diagnostic={...diagnostic,overall:"failed",jsonStatus:"failed",jsonCode:"json_parse_failed"};
    else if(result.matchStatus!=="matched")diagnostic={...diagnostic,overall:"failed",jsonStatus:"failed",jsonCode:"device_unmatched"};
    return {id:string(result.id),runId:string(result.runId),source:"json",folder:string(result.sourceRelativePath||result.filename),capturedAt:string(result.capturedAt,48),deviceId:string(result.deviceId),deviceName:string(device.nameRaw||device.name),ip:string(result.filenameIp||device.ipNormalized,48),category:string(device.category,64),manufacturer:string(device.manufacturerRaw),model:string(device.modelRaw),domain:string(device.domain),locationId:string(device.locationId),locationName:string(location.name),address:string(location.address),requestedActions:["collect_json",...(diagnostic.logStatus!=="not_requested"?["collect_logs"]:[]),...diagnostic.actions.map(action=>action.id)],...diagnostic,saveStatus:"unknown",saveCode:null};
  }
  function createController(options){
    let current=null,currentRows=[],currentContext=[],generation=0,key="",data=null,error="",requestController=null,saving=false,saved=false,saveError=false,progress=null,exporting=false,exportCancel=false,opening=false;
    let filters={source:"current",status:"issues",action:"all",search:"",run:""},page=0;
    const PAGE_SIZE=50;
    const connected=()=>!!options.connection?.();
    const update=()=>{if(options.update?.()!==true)options.render?.();};
    const invalidate=()=>{requestController?.abort();requestController=null;generation+=1;key="";data=null;error="";};
    function setCurrentRows(manifest,runId,folder,changedIndex){
      if(!current||current.manifest!==manifest){currentContext=options.context?.(manifest.plan)||[];currentRows=fromManifest(manifest,runId,folder,currentContext);filters={...filters,source:"current",run:""};page=0;}
      else if(Number.isInteger(changedIndex)){const row=fromManifest(manifest,runId,folder,currentContext,[changedIndex])[0];currentRows[changedIndex]=row;}
      else {const indices=currentRows.map((row,index)=>["pending","not_started","review_required","unknown"].includes(row.overall)?index:null).filter(index=>index!==null);for(const row of fromManifest(manifest,runId,folder,currentContext,indices))currentRows[Number(row.id.slice(runId.length+1))]=row;}
      current={manifest,runId,folder};saved=false;saveError=false;if(filters.source==="current")invalidate();update();
    }
    async function setCurrent(manifest,folder,changedIndex){
      const runId=current?.manifest===manifest?current.runId:await options.hash(JSON.stringify([manifest.createdAt,manifest.plan]));
      setCurrentRows(manifest,runId,folder,changedIndex);
    }
    async function openJournal(file,validate){
      if(!file||typeof file.text!=="function")throw new Error("report_journal_invalid");
      opening=true;update();
      try{const manifest=validate(JSON.parse(await file.text()));
        await setCurrent(manifest,manifest.reportFolderName||manifest.logFolderName||file.webkitRelativePath?.split("/").slice(0,-1).join("/")||"Журнал выполнения");
        return await persist();
      }finally{opening=false;update();}
    }
    function localData(){
      const rows=filters.source==="current"?currentRows:options.manualRows?.()||[];
      const scoped=filterRows(rows,{...filters,status:"all"}),selected=filterRows(scoped,filters),summary=new Map();
      for(const row of scoped)summary.set(row.overall,(summary.get(row.overall)||0)+1);
      return {rows:selected.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE),hasNext:selected.length>(page+1)*PAGE_SIZE,total:selected.length,summary:[...summary].map(([overall,total])=>({overall,total})),runs:[]};
    }
    function load(){
      if(filters.source==="current")return localData();
      if(options.databaseMode?.()&&!connected()){error="Для архива нужен вход и подключение к прежней рабочей БД. Отсутствие подключения не означает отсутствие результатов.";return null;}
      if(!connected())return localData();
      const connection=options.connection(),next=JSON.stringify([connection,filters,page]);
      if(key!==next){
        invalidate();key=next;const version=generation;requestController=new AbortController();
        options.query({revision:connection.revision,name:"polling-report",filters:{...filters},page,size:PAGE_SIZE},{signal:requestController.signal})
          .then(value=>{if(version===generation){data=value;error="";update();}})
          .catch(reason=>{if(version!==generation||reason?.name==="AbortError")return;error=reason?.safeCode==="workspace_revision_conflict"?"База обновилась. Нажмите «Обновить отчёт».":"Не удалось прочитать отчёт из БД. Нажмите «Обновить отчёт»; данные не удалены.";update();});
      }
      return data;
    }
    async function persist(){
      if(!current||saving||options.active?.())return false;
      if(!connected()){update();return false;}
      saving=true;progress={done:0,total:currentRows.length};saveError=false;update();
      try{await options.save(currentRows.slice(),(done,total)=>{progress={done,total};update();});saved=true;return true;}
      catch{saveError=true;return false;}
      finally{saving=false;progress=null;invalidate();update();}
    }
    function render(){
      if(!current&&!connected()&&filters.source==="current"&&!options.hasManual?.())return `<section class="polling-report card section-gap" data-polling-report><h2>Результаты выполнения и причины ошибок</h2><p class="muted">После запуска здесь появится таблица по каждому устройству. Можно открыть сохранённый polling-recovery.json только для отчёта — без повторного опроса и изменения настроек.</p>${opening?'<p class="report-progress" role="status">Чтение и проверка журнала…</p>':""}${journalControl()}</section>`;
      if(!current&&filters.source==="current")filters.source=connected()?"execution":"json";
      const result=load();
      const select=(name,values)=>`<select name="${name}" data-report-filter>${values.map(([value,label])=>`<option value="${escape(value)}"${String(filters[name]||"")===String(value)?" selected":""}>${escape(label)}</option>`).join("")}</select>`;
      const connection=connected();
      const sources=[...(current?[["current","Текущий / открытый запуск"]]:[]),...(connection||options.databaseMode?.()?[["execution","Сохранённые запуски в БД"]]:[]),["json","Импортированные JSON"]];
      const summary=(result?.summary||[]).filter(item=>item.total>0).map(item=>`<button type="button" data-report-status="${escape(item.overall)}" class="report-count ${item.overall==="success"?"good":""}"><b>${Number(item.total).toLocaleString("ru-RU")}</b><span>${escape(OVERALL[item.overall]||OVERALL.unknown)}</span></button>`).join("");
      const rows=(result?.rows||[]).map(row=>`<tr><td><strong>${escape(row.deviceName||row.ip||"Без имени")}</strong><small>${escape(row.ip)} · ${escape(row.model)}</small><small>${escape(row.manufacturer)} · ${escape(row.locationName||row.domain)}</small></td><td><span class="report-badge report-${escape(row.overall)}">${escape(OVERALL[row.overall]||OVERALL.unknown)}</span></td><td>${escape(PART[row.jsonStatus]||PART.unknown)}</td><td>${escape(PART[row.logStatus]||PART.unknown)}</td><td>${escape(PART[row.managementStatus]||PART.unknown)}${(row.actions||[]).map(item=>`<small>${escape(KNOWN_ACTIONS[item.id]||"Действие")}: ${escape(PART[item.status]||PART.unknown)}</small>`).join("")}</td><td>${escape(PART[row.saveStatus]||PART.unknown)}</td><td>${escape(STAGES[row.failedStage]||"—")}<small>${escape(reasons(row)||"Подтверждённых ошибок нет")}</small>${[row.jsonCode,row.logCode,row.managementCode].filter(Boolean).length?`<small class="mono">${escape([...new Set([row.jsonCode,row.logCode,row.managementCode].filter(Boolean))].join(" · "))}</small>`:""}<small>${escape(row.folder)} · ${escape(row.capturedAt)}</small></td></tr>`).join("");
      return `<section class="polling-report card section-gap" data-polling-report><header class="report-heading"><div><p class="eyebrow">Контроль выбранных действий</p><h2>Результаты выполнения и причины ошибок</h2><p class="muted">JSON, логи, изменение параметров и сохранение проверяются раздельно. Отчёт не запускает устройства повторно.</p></div><button type="button" class="button secondary" data-report-refresh>Обновить отчёт</button></header>
        <form data-report-filters class="report-filters"><label>Источник${select("source",sources)}</label><label>Итог${select("status",[["issues","Проблемные устройства"],["all","Все результаты"],...Object.entries(OVERALL)])}</label><label>Действие${select("action",[["all","Все действия"],["json","JSON-опрос"],["log","Сбор логов"],["management","Изменение параметров"],["save","Сохранение"]])}</label>
        ${filters.source!=="current"&&connection?`<label>Запуск${select("run",[["","Все запуски"],...(result?.runs||[]).filter(item=>item.id).map(item=>[item.id,(item.folder||item.id)+" · "+(item.stamp||"")])])}</label>`:""}
        <label class="report-search">Устройство, IP, модель или локация<input name="search" value="${escape(filters.search)}" maxlength="256" autocomplete="off"></label><button class="button secondary" type="submit">Применить</button></form>
        <div class="report-counts">${summary}</div>${error?`<p class="error-panel" role="alert">${escape(error)}</p>`:""}
        ${!result?'<p class="report-progress" role="status">Чтение результатов из рабочей базы…</p>':`<div class="report-toolbar"><span>Строк по фильтрам: <b>${result.total.toLocaleString("ru-RU")}</b> · страница ${page+1}</span><button type="button" class="button primary" data-report-export${exporting||!result.total?" disabled":""}>Скачать таблицу XLSX</button></div>
        <div class="table-wrap"><table><thead><tr>${["Устройство","Итог","JSON","Лог","Изменение параметров","Сохранение","Причина и запуск"].map(label=>`<th>${label}</th>`).join("")}</tr></thead><tbody>${rows||'<tr><td colspan="7" class="muted">По текущим фильтрам строк нет. Это не заменяет проверку отсутствующих или необработанных результатов.</td></tr>'}</tbody></table></div>
        <div class="report-pager"><button type="button" class="button secondary" data-report-page="-1"${page?"":" disabled"}>Назад</button><span>Не более ${PAGE_SIZE} строк на экране. XLSX содержит все строки фильтров.</span><button type="button" class="button secondary" data-report-page="1"${result.hasNext?"":" disabled"}>Далее</button></div>`}
        ${opening&&!saving?'<p class="report-progress" role="status">Чтение и проверка журнала…</p>':""}${progress?`<p class="report-progress" role="status">${saving?"Сохранение отчёта в БД":"Подготовка Excel"}: ${progress.done} / ${progress.total} · ${Math.floor(100*progress.done/Math.max(1,progress.total))}%</p>`:""}${exporting?'<button type="button" class="text-button" data-report-cancel>Отменить подготовку Excel</button>':""}
        ${current?`<p class="${saveError?"warning-panel":"muted"}" role="status">${saving?"Отчёт сохраняется. Не закрывайте вкладку.":saved?"Отчёт сохранён в рабочей базе.":saveError?"Отчёт не сохранён в БД. Журнал выполнения и XLSX остаются доступны; команды устройствам не повторяются.":connection?"Отчёт доступен в текущем сеансе и журнале; сохранение в БД выполняется после завершения запуска.":"Без подключённой рабочей БД отчёт остаётся в текущем сеансе и выбранном журнале выполнения."}</p>${saveError?'<button type="button" class="button secondary" data-report-save>Повторить сохранение отчёта</button>':""}`:""}
        ${journalControl()}<p class="report-note">«Не менять» — не ошибка и не успешное изменение. Неясный исход записи требует ручной проверки и не повторяется автоматически. Для старых файлов причина может быть не сохранена. Реквизиты импортированных JSON берутся из SR; исходный ACK сохранения файла по ним неизвестен.</p></section>`;
    }
    function journalControl(){return `<label class="report-journal">Открыть журнал для отчёта<input type="file" accept=".json,application/json" data-report-journal${options.active?.()||saving||opening||exporting?" disabled":""}></label>`;}
    async function exportRows(){
      if(exporting||opening)return;exporting=true;exportCancel=false;const selected={...filters},connection=options.connection?.(),sourceIdentity=JSON.stringify(connection),currentFolder=current?.folder;let rows=[];
      progress={done:0,total:0};update();
      try{
        if(selected.source!=="current"&&options.databaseMode?.()&&!connection)throw new Error("source_changed");
        if(selected.source==="current"||!connection){rows=filterRows(selected.source==="current"?currentRows:options.manualRows?.()||[],selected);progress={done:rows.length,total:rows.length};update();}
        else{let cursor=0;do{if(exportCancel)throw new Error("cancelled");if(JSON.stringify(options.connection?.())!==sourceIdentity)throw new Error("source_changed");const value=await options.query({revision:connection.revision,name:"polling-report",filters:selected,page:cursor++,size:100});rows.push(...value.rows);progress={done:rows.length,total:value.total};update();if(!value.hasNext)break;await new Promise(resolve=>root.setTimeout(resolve,0));}while(true);}
        if(exportCancel)throw new Error("cancelled");if(connection&&JSON.stringify(options.connection?.())!==sourceIdentity)throw new Error("source_changed");
        if(!rows.length)throw new Error("empty");if(selected.source==="current")selected.run=currentFolder||"Текущий запуск";
        await new Promise(resolve=>root.setTimeout(resolve,0));const book=workbook(rows,selected,root.XLSX);options.download(root.XLSX.write(book,{bookType:"xlsx",type:"array"}),"Результаты_задач_"+new Date().toISOString().slice(0,10)+".xlsx");
        options.message?.(`Excel подготовлен: ${rows.length} строк. Файл передан браузеру.`,"success");
      }catch(reason){options.message?.(reason.message==="cancelled"?"Подготовка Excel отменена; данные не изменены.":"Excel не подготовлен. Проверьте подключение к БД и повторите; команды устройствам не отправлялись.","warning");}
      finally{exporting=false;progress=null;update();}
    }
    function handleClick(target){const button=target.closest("[data-report-page],[data-report-refresh],[data-report-status],[data-report-export],[data-report-save],[data-report-cancel]");if(!button)return false;
      if(has(button.dataset,"reportRefresh")&&connected()&&options.reload){invalidate();void options.reload().then(update).catch(()=>{error="Не удалось подтвердить новую ревизию базы. Повторите обновление.";update();});return true;}
      if(has(button.dataset,"reportExport")){void exportRows();return true;}if(has(button.dataset,"reportSave")){void persist();return true;}if(has(button.dataset,"reportCancel")){exportCancel=true;return true;}
      if(button.dataset.reportPage)page=Math.max(0,page+Number(button.dataset.reportPage));else page=0;
      if(button.dataset.reportStatus)filters.status=button.dataset.reportStatus;
      invalidate();update();return true;
    }
    function handleSubmit(form){if(!form.matches("[data-report-filters]"))return false;const values=Object.fromEntries(new FormData(form));filters={...filters,...values};page=0;invalidate();update();return true;}
    function handleChange(target){if(!target.matches("[data-report-filter]"))return false;filters={...filters,[target.name]:target.value};if(target.name==="source")filters.run="";page=0;invalidate();update();return true;}
    return {render,setCurrent,openJournal,persist,handleClick,handleSubmit,handleChange,refresh:()=>{invalidate();update();},get rows(){return currentRows;},get saving(){return saving;}};
  }
  const api={OVERALL,PART,REASONS,STAGES,KNOWN_ACTIONS,DIAGNOSTIC_KEYS,extract,validDiagnostic,fromManifest,fromImported,reasons,filterRows,workbook,cells,escape,createController};
  root.MVP_POLLING_REPORT=api;if(typeof module==="object"&&module.exports)module.exports=api;
})(globalThis);
