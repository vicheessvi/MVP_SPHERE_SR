/* Real authorized loopback and file:// acceptance; all source records are synthetic. */
"use strict";
const assert=require("assert/strict"),fs=require("fs"),os=require("os"),path=require("path");
const {chromium}=require(process.env.SPHERE_PLAYWRIGHT_MODULE||"playwright");
(async()=>{
  let input="";for await(const chunk of process.stdin)input+=chunk;
  const config=JSON.parse(input),folder=fs.mkdtempSync(path.join(os.tmpdir(),"sphere-hostname-visual-")),browser=await chromium.launch({channel:"chrome",headless:true});
  const errors=[],requests=[];let activePage;
  try{
    const context=await browser.newContext({viewport:{width:1536,height:1100},reducedMotion:"reduce"});
    await context.addCookies([{name:"mvp_sphere_session",value:config.cookie,url:config.url,httpOnly:true,sameSite:"Strict"}]);
    const page=await context.newPage();activePage=page;page.on("pageerror",error=>errors.push(error.message));
    page.on("request",request=>requests.push({url:request.url(),method:request.method(),body:request.url().endsWith("/api/workspace/db")?request.postDataJSON():null}));
    const ready=async(selector=".hostname-rings")=>page.waitForFunction(selector=>document.querySelector(selector)&&!document.querySelector(".db-query-footnote")?.textContent.includes("выполняется"),selector);
    const read=async(action,match)=>{
      const response=page.waitForResponse(r=>r.url().endsWith("/api/workspace/db")&&r.request().method()==="POST"&&match(r.request().postDataJSON()));
      await action();const result=await response;assert.equal(result.status(),200);const data=await result.json();await ready();return data;
    };
    await page.goto(config.url);await page.waitForSelector(".db-workspace");
    await page.locator("[data-equipment-toggle]").click();assert.equal(await page.locator("[data-equipment-toggle]").getAttribute("aria-expanded"),"true");
    await page.locator("[data-hostname-toggle]").click();await ready(".hostname-category-grid");
    assert.equal(await page.locator(".hostname-category-card").count(),7);
    assert.equal(await page.locator("[data-equipment-toggle]").getAttribute("aria-expanded"),"true");
    const all=await read(()=>page.locator('.hostname-category-card[data-route="hostname-controllers"]').click(),q=>q.name==="hostname"&&q.filters.category==="controller");
    assert.equal(all.denominator,120);assert.equal(all.counts.correct,20);assert.equal(all.counts.non_target,40);assert.equal(all.counts.unconfirmed,60);
    assert(all.rows.filter(row=>["correct","prefix_missing","missing"].includes(row.state)).every(row=>row.source.endsWith(" → result")));assert(!JSON.stringify(all).includes("/synthetic-host-resource"));
    assert.equal(await page.locator(".hostname-rings .db-ring-card").count(),3);assert.equal(await page.locator(".hostname-table tbody tr").count(),50);
    assert.equal(await page.locator(".hostname-table img").count(),0);
    await page.waitForFunction(()=>!document.querySelector('[name="domain"]')?.disabled&&document.querySelector('[name="hostnameGroup"] option[value="missing"]'));
    const second=await read(()=>page.locator('[data-db-page="1"]').click(),q=>q.name==="hostname"&&q.page===1);assert.equal(second.denominator,120);assert.equal(second.rows.length,50);
    const non=await read(()=>page.locator('[data-db-hostname-group="non_target"]').click(),q=>q.name==="hostname"&&q.filters.hostnameGroup==="non_target");assert.equal(non.total,40);assert.equal(non.denominator,120);
    await page.locator('[name="domain"]').selectOption("domain-a");
    const domain=await read(()=>page.getByRole("button",{name:"Применить",exact:true}).click(),q=>q.name==="hostname"&&q.filters.domain==="domain-a");
    assert.equal(domain.denominator,60);assert.equal(domain.total,20);assert(domain.rows.every(row=>row.domain==="Domain-A"));
    assert((await page.locator('[data-db-hostname-group="correct"]').textContent()).includes("33.3%"));
    await page.locator('[name="hostnameGroup"]').selectOption("missing");
    const empty=await read(()=>page.getByRole("button",{name:"Применить",exact:true}).click(),q=>q.name==="hostname"&&q.filters.hostnameGroup==="missing");assert.equal(empty.total,20);assert(empty.rows.every(row=>row.value===""));
    await page.locator('[name="model"]').selectOption("ipcp pro 250");
    await page.locator('[data-db-filters] details summary').click();await page.locator('[name="locationId"]').selectOption("loc-0");
    const located=await read(()=>page.getByRole("button",{name:"Применить",exact:true}).click(),q=>q.name==="hostname"&&q.filters.model==="ipcp pro 250"&&q.filters.locationId==="loc-0");
    assert.equal(located.denominator,60);assert.equal(located.total,20);assert(located.rows.every(row=>row.locationId==="loc-0"));
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:path.join(folder,"controllers-wide.png"),fullPage:true});
    await page.setViewportSize({width:420,height:900});await page.screenshot({path:path.join(folder,"controllers-mobile.png"),fullPage:true});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,"Only the table may scroll horizontally");
    assert((await page.locator(".db-hero").boundingBox()).height<400,"Mobile hero must not contain a fixed 420px flex spacer");
    assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.nav-group')].some(group=>[...group.querySelectorAll('.nav-child')].some(child=>child.getBoundingClientRect().right>group.getBoundingClientRect().right+2))),false,"Expanded category groups must fit their grid area");
    await page.setViewportSize({width:1536,height:1100});
    const vcs=await read(()=>page.locator('.nav-child[data-route="hostname-vcs"]').click(),q=>q.name==="hostname"&&q.filters.category==="vcs");
    assert.equal(vcs.denominator,4);assert.equal(vcs.counts.correct,0);assert.equal(vcs.counts.unconfirmed,4);assert(vcs.rows.every(row=>row.value===null));
    const switches=await read(()=>page.locator('.nav-child[data-route="hostname-switches"]').click(),q=>q.name==="hostname"&&q.filters.category==="switch");assert.equal(switches.counts.not_supported,1);
    for(const [route,category,count]of [["panels","panel",12],["matrix-switches","matrix_switch",1],["scalers","scaler",1],["audio-processors","audio_processor",1]]){
      const data=await read(()=>page.locator('.nav-child[data-route="hostname-'+route+'"]').click(),q=>q.name==="hostname"&&q.filters.category===category);assert.equal(data.denominator,count);assert(data.rows.every(row=>row.category===category));
    }
    await page.locator('.nav-child[data-route="controllers"]').click();await page.waitForSelector('[data-db-panel] .db-table');
    assert.equal(await page.locator('.hostname-rings').count(),0,"Equipment route must remain distinct");
    await context.close();
    const manual=await browser.newContext({viewport:{width:1536,height:1100},reducedMotion:"reduce"}),filePage=await manual.newPage(),fileRequests=[];activePage=filePage;
    filePage.on("pageerror",error=>errors.push(error.message));filePage.on("request",request=>{if(/^https?:/.test(request.url()))fileRequests.push(request.url());});
    await filePage.goto(config.file);await filePage.getByRole("button",{name:"Загрузка данных и опрос устройств",exact:true}).click();
    require("../app");const api=global.MvpSphereSR,XLSX=require("../vendor/xlsx.full.min.js");
    const rows=["VAC-SYNTHETIC","wrong","",null].map((name,index)=>({"SmartRoom ID локации":"synthetic-room","Наименование локации":"Synthetic room","Адрес локации":"Synthetic address","SmartRoom ID оборудования":"manual-"+index,"Домен":index%2?"Domain-B":"Domain-A","Класс оборудования":"controller","Наименование оборудования":"Synthetic manual "+index,"Общий статус оборудования":"Норма","Тип":"Контроллер","Производитель":"Extron","Модель":"IPCP Pro 250","IP адрес":"192.0.2."+(index+1)}));
    const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([api.SR_CANONICAL_HEADERS,...rows.map(row=>api.SR_CANONICAL_HEADERS.map(key=>row[key]||""))]),"SR");
    await filePage.locator('[name="srFile"]').setInputFiles({name:"synthetic-hostname.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(XLSX.write(book,{type:"array",bookType:"xlsx"}))});
    await filePage.locator('[data-sr-import-form] button[type="submit"]').click();await filePage.waitForFunction(()=>!document.querySelector('[name="pollingFiles"]')?.disabled);
    const sources=path.join(folder,"2026-12-01_10-00-00");fs.mkdirSync(sources);
    rows.forEach((row,index)=>fs.writeFileSync(path.join(sources,row["IP адрес"]+".json"),JSON.stringify({ok:true,capturedAt:"2026-12-01T10:00:00Z",webBlocks:{"LAN Settings":index===3?{}:{"Host Name":{meta:{uri:"/synthetic-host-resource"},result:["VAC-SYNTHETIC","wrong",""][index]}},"Device Info":{Model:{meta:{uri:"/synthetic-model-resource"},result:"IPCP Pro 250"}}}})));
    await filePage.locator('[name="pollingFiles"]').setInputFiles(sources);await filePage.locator('[data-polling-import-form] button[type="submit"]').click();
    await filePage.waitForFunction(()=>!document.querySelector('[name="pollingFiles"]')?.disabled&&document.querySelector('[data-import-live="json"]')?.textContent.includes("Успешно завершено"));
    await filePage.locator('[data-hostname-toggle]').click();await filePage.waitForSelector('.hostname-category-card[data-route="hostname-controllers"]');
    await filePage.locator('.hostname-category-card[data-route="hostname-controllers"]').click();await filePage.waitForSelector('.hostname-rings');
    assert.equal(await filePage.locator('.hostname-table tbody tr').count(),4);assert((await filePage.locator('.db-live').textContent()).includes("Текущий сеанс"));
    await filePage.locator('[data-db-hostname-group="non_target"]').click();await filePage.waitForFunction(()=>document.querySelectorAll('.hostname-table tbody tr').length===2);
    await filePage.locator('[data-db-reset]').click();await filePage.waitForFunction(()=>document.querySelectorAll('.hostname-table tbody tr').length===4);
    await filePage.locator('[name="search"]').fill("192.0.2.1");await filePage.getByRole("button",{name:"Применить",exact:true}).click();
    await filePage.waitForFunction(()=>document.querySelectorAll('.hostname-table tbody tr').length===1);
    assert.equal(fileRequests.length,0,"file:// fallback must not call network");
    assert.equal(requests.filter(row=>row.url.includes('/api/polling/jobs')||!row.url.startsWith(config.url)).length,0,"Host Name must never create a job/device request");
    assert.equal(errors.length,0,errors.join("; "));await manual.close();
    console.log(JSON.stringify({ok:true,dbFirst:true,fileFallback:true,devices:140,threeRings:true,domainFiltering:true,pages50:true,noVendorNetwork:true,screenshots:folder}));
  }catch(error){console.error(JSON.stringify({screenshots:folder,errors,screen:activePage?(await activePage.locator("body").innerText()).slice(-4500):""}));throw error;}
  finally{await browser.close();}
})().catch(error=>{console.error(error.stack||String(error));process.exitCode=1;});
