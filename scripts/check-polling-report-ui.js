"use strict";
const assert=require("assert/strict"),fs=require("fs"),{chromium}=require(process.env.SPHERE_PLAYWRIGHT_MODULE||"playwright");
const {row}=require("./test-explicit-plan"),api=global.MvpSphereSR,XLSX=global.XLSX;
(async()=>{
  let input="";for await(const chunk of process.stdin)input+=chunk;const config=JSON.parse(input),browser=await chromium.launch({channel:"chrome",headless:true});
  let debugPage=null;
  try{
    const context=await browser.newContext({viewport:{width:1440,height:1100},reducedMotion:"reduce",acceptDownloads:true});
    await context.addCookies([{name:"mvp_sphere_session",value:config.cookie,url:config.url,httpOnly:true,sameSite:"Strict"}]);
    await context.addInitScript(()=>{
      const files=new Map();window.__reportFiles=files;
      const directory=(prefix="")=>({kind:"directory",name:prefix.split("/").filter(Boolean).at(-1)||"Synthetic output",queryPermission:async()=>"granted",requestPermission:async()=>"granted",entries:async function*(){const seen=new Set();for(const key of files.keys()){if(!key.startsWith(prefix))continue;const rest=key.slice(prefix.length),name=rest.split("/")[0];if(seen.has(name))continue;seen.add(name);yield[name,rest.includes("/")?directory(prefix+name+"/"):{kind:"file",name}];}},getDirectoryHandle:async name=>directory(prefix+name+"/"),getFileHandle:async(name,options={})=>{
        const key=prefix+name;if(!files.has(key)&&!options.create)throw new DOMException("Not found","NotFoundError");
        return {kind:"file",name,getFile:async()=>new File([files.get(key)||""],name),createWritable:async()=>{let value="";return {write:async chunk=>{if(window.__failReportJson&&key.endsWith("192.0.2.23.json"))throw new DOMException("Synthetic save failure","NotAllowedError");value=typeof chunk==="string"?chunk:chunk instanceof Blob?await chunk.arrayBuffer():chunk;files.set(key,value);},close:async()=>{},abort:async()=>{}};}};
      }});window.showDirectoryPicker=async()=>directory();
    });
    const page=await context.newPage(),errors=[],jobs=[];page.on("pageerror",error=>errors.push(error.message));page.on("dialog",dialog=>dialog.accept());
    debugPage=page;
    page.on("request",request=>{if(request.method()==="POST"&&request.url().endsWith("/api/polling/jobs"))jobs.push(request.postDataJSON().plan);});
    await page.goto(config.url);await page.waitForSelector(".db-workspace");await page.getByRole("button",{name:"Загрузка данных и опрос устройств",exact:true}).click();
    const deviceRows=[20,21,22,23].map(last=>({...row("192.0.2."+last),"Наименование оборудования":last===20?"=1+1":"Synthetic TE "+last,"Производитель":"Huawei","Модель":"TE20"}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(deviceRows,{header:api.SR_CANONICAL_HEADERS}),"Devices");
    await page.locator('[name="managementTargetListFile"]').setInputFiles({name:"report-targets.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(XLSX.write(wb,{type:"array",bookType:"xlsx"}))});
    await page.getByText("Принято устройств: 4",{exact:true}).waitFor();
    await page.locator('[name="te20AnswerMode"]').selectOption("manual");
    const past=new Date(Date.now()-86400000);past.setMinutes(past.getMinutes()-past.getTimezoneOffset());await page.locator('[name="scheduledAt"]').fill(past.toISOString().slice(0,16));
    await page.locator('[name="intervalMinSeconds"]').fill("0");await page.locator('[name="intervalMaxSeconds"]').fill("0");await page.locator('[data-confirm-zero-interval]').check();
    await page.locator('[data-select-polling-output]').first().click();
    await page.locator('[name="username"]').first().fill("synthetic-device");await page.locator('[name="password"]').first().fill("synthetic-device-password");await page.locator('[data-credential-entry-form]').evaluate(form=>form.requestSubmit());
    await page.getByText("Готово пар: 1. Данные будут удалены после опроса.",{exact:true}).waitFor();
    await page.locator('[data-confirm-zero-interval]').check();
    await page.locator('[data-start-automatic-polling]').click();
    const panel=page.locator('[data-polling-report]');
    await panel.getByText("Отчёт сохранён в рабочей базе.",{exact:true}).waitFor({timeout:30000});
    assert.equal(await panel.locator("tbody tr").count(),2);assert((await panel.textContent()).includes("192.0.2.21"));assert((await panel.textContent()).includes("192.0.2.22"));
    assert((await panel.textContent()).includes("Нужна ручная проверка"));assert((await panel.textContent()).includes("Авторизация"));
    const firstJournal=await page.evaluate(()=>[...window.__reportFiles.entries()].find(([name])=>name.endsWith("polling-recovery.json"))[1]);
    assert.equal(JSON.parse(firstJournal).outcomes.length,4);assert(JSON.parse(firstJournal).outcomes.every(item=>item.diagnostics));
    await panel.locator('[name="status"]').selectOption("all");assert.equal(await panel.locator("tbody tr").count(),4);
    const firstDownload=page.waitForEvent("download");await panel.locator("[data-report-export]").click();
    const exported=XLSX.read(fs.readFileSync(await (await firstDownload).path()),{type:"buffer"});const sheet=exported.Sheets["Устройства"];
    assert.equal(XLSX.utils.sheet_to_json(sheet).length,4);
    for(const key of Object.keys(sheet))if(!key.startsWith("!"))assert(!sheet[key].f,"Excel must not contain formulas");
    await page.locator('[name="te20AnswerMode"]').selectOption("");await page.locator('[name="collectJson"]').check();await page.locator('[name="collectLogs"]').check();await page.locator('[data-select-log-output]').click();
    await page.evaluate(()=>{window.__failReportJson=true;});
    await page.locator('[name="username"]').first().fill("synthetic-device");await page.locator('[name="password"]').first().fill("synthetic-device-password");await page.locator('[data-credential-entry-form]').evaluate(form=>form.requestSubmit());
    await page.getByText("Готово пар: 1. Данные будут удалены после опроса.",{exact:true}).waitFor();
    await page.locator('[data-confirm-zero-interval]').check();
    await page.locator('[data-start-automatic-polling]').click();
    await page.waitForFunction(()=>document.querySelector('[data-polling-completion]')?.textContent.includes("Не сохранено результатов: 1"),null,{timeout:30000});
    await panel.getByText("Отчёт сохранён в рабочей базе.",{exact:true}).waitFor({timeout:30000});
    await panel.locator('[name="status"]').selectOption("issues");
    assert.equal(await panel.locator("tbody tr").count(),3);assert((await panel.textContent()).includes("Выполнено частично"));assert((await panel.textContent()).includes("Ошибка сохранения"));
    assert.equal(jobs.length,2);assert.deepEqual(jobs[0].managementTasks,["set_te20_auto_answer_manual"]);assert.deepEqual(jobs[1].managementTasks,[]);
    const journals=await page.evaluate(()=>[...window.__reportFiles.entries()].filter(([name])=>name.endsWith("polling-recovery.json")).map(([,content])=>content));
    await panel.screenshot({path:config.preview});
    await page.reload();await page.waitForSelector(".db-workspace");await page.getByRole("button",{name:"Загрузка данных и опрос устройств",exact:true}).click();
    await page.waitForFunction(()=>document.querySelector("[data-polling-report] tbody")?.textContent.includes("192.0.2.22"));
    assert.equal(await panel.locator("tbody tr").count(),5,"Both completed runs restored as scalar report rows");
    await panel.locator('[data-report-journal]').setInputFiles({name:"polling-recovery.json",mimeType:"application/json",buffer:Buffer.from(journals.at(-1))});
    await panel.getByText("Отчёт сохранён в рабочей базе.",{exact:true}).waitFor();assert.equal(jobs.length,2,"Opening journal must not create a new job");
    assert.equal(await panel.locator("tbody tr").count(),3);
    assert.equal(errors.length,0,errors.join("; "));
    await page.setViewportSize({width:420,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),"Report must not overflow mobile layout");
    console.log(JSON.stringify({ok:true,writeOnlyReasons:true,uncertainWrite:true,logPartial:true,saveFailure:true,databaseRestore:true,readOnlyJournal:true,literalXlsx:true,errors}));
    await context.close();
  }catch(error){if(debugPage)console.error(JSON.stringify({body:(await debugPage.locator("body").innerText()).slice(-9000)}));throw error;}
  finally{await browser.close();}
})().catch(error=>{console.error(error.stack||String(error));process.exitCode=1;});
