"""Synthetic project analytics: isolated SQLite/API/browser or scale check."""
import argparse
import hashlib
import http.client
import json
from contextlib import closing
from http.cookies import SimpleCookie
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import threading
import time

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from mvp_runtime.workspace import WorkspaceStore
from mvp_runtime.read_model import ReadModel
from mvp_runtime.server import create_server


def device(i):
    child=i%2==1
    return {"id":f"synthetic-{i:06}","nameRaw":"=1+1" if i==0 else f"Synthetic {i:06}","category":"other" if child else "controller","equipmentTypeRaw":"device" if child else "controller","modelTypeRaw":"Контроллер","manufacturerRaw":"Extron","modelRaw":"Model "+"ABC"[i%3],"domain":"Domain-A" if i%4<2 else "Domain-B","locationId":f"loc-{i%4}","ipNormalized":f"198.18.{i//250}.{i%250+1}","macRaw":"02-00-"+"-".join(f"{byte:02X}" for byte in i.to_bytes(4,"big")),"inCurrentSr":True}


def polls(row,i):
    if i%6==5:return []
    def observation(suffix,day,value,fw,ok=True):
        item={"id":row["id"]+suffix,"deviceId":row["id"],"filename":row["ipNormalized"]+".json","rawSha256":hashlib.sha256((row["id"]+suffix).encode()).hexdigest(),"parseStatus":"parsed","matchStatus":"matched","pollStatus":"success" if ok else "processing_error","capturedAt":"2026-12-07T10:00:00Z","observationAt":f"2026-12-{day:02}T10:00:00Z","observationAtSource":"payload_captured_at","normalizedData":{"ok":ok,"webBlocks":{"Project Info":{"Version":{"meta":{"uri":"/synthetic-project"},"result":value},"ignored":"x"*1024},"Firmware":{"Version":fw}}}}
        if i%4==0 and value is not None:
            item["normalizedData"]["controllerConfig"]={"projfilevers":value}
            del item["normalizedData"]["webBlocks"]["Project Info"]["Version"]
        return item
    mode=i%6;value="2.0" if mode==1 else None if mode in (3,4) else "1.1" if i%4==0 else "1.2"
    if i==18:value="=1+1"
    result=[] if mode==2 else [observation("-old",1,"2.0" if mode==1 else "1.0","3.0")]
    result.append(observation("-new",4,value,"3.0" if mode==1 else "3.1",mode!=3))
    return result


def fingerprint(model,workspace):
    with closing(model.connect(workspace)) as c:
        value=hashlib.sha256()
        for row in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key"):value.update(json.dumps(tuple(row)).encode())
        return value.hexdigest()


def main(analysis_kind="project",device_factory=None,polls_factory=None):
    make_device=device_factory or device;make_polls=polls_factory or polls
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("--scale",action="store_true");parser.add_argument("--events",type=int,default=0);args=parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="sphere-project-analytics-") as folder:
        temp=Path(folder);(temp/"workspace").mkdir();(temp/"project").mkdir();server=None
        if args.scale:store=WorkspaceStore(temp/"locator.json",temp/"project")
        else:server=create_server(ROOT,admin_verifier_path=temp/"admin.json",workspace_locator_path=temp/"locator.json");store=server.state.workspace_store
        workspace=store.select(temp/"workspace")["workspaceId"];model=ReadModel(store);model.prepare(workspace)
        count=26000 if args.scale else 240
        with closing(model.connect(workspace)) as c,c:
            for first in range(0,count,500):
                rows=[make_device(i) for i in range(first,min(first+500,count))];model.put(c,"inventoryDevices",rows)
                model.put(c,"pollingResults",[p for i,row in enumerate(rows,first) for p in make_polls(row,i)])
            if analysis_kind=="project":
                model.put(c,"inventoryDevices",[{"id":"excluded-panel","nameRaw":"Excluded","category":"panel","equipmentTypeRaw":"device","modelTypeRaw":"Панель управления","manufacturerRaw":"Excluded maker","modelRaw":"Excluded model","inCurrentSr":True}])
                model.put(c,"pollingResults",[{"id":"synthetic-legacy-error","deviceId":"synthetic-000002","parseStatus":"parsed","matchStatus":"matched","pollStatus":"processing_error","capturedAt":"2026-12-06T10:00:00Z","observationAt":"2026-12-06T10:00:00Z","observationAtSource":"payload_captured_at","filename":"synthetic-legacy.json","normalizedData":"synthetic legacy read error"}])
            model.put(c,"locations",[{"id":f"loc-{i}","name":f"Current room {i}","address":f"Current address {i}"} for i in range(4)])
            model.put(c,"srImports",[{"id":"synthetic-sr","rawSha256":"a"*64}])
        if args.scale:
            for first in range(0,args.events,1000):
                with closing(model.connect(workspace)) as c,c:model.put(c,"events:te",[{"id":f"unrelated-{i}","deviceId":f"unrelated-{i%100}","kind":"unknown_start","deviceLocalTime":"2026-12-01 10:00:00"} for i in range(first,min(first+1000,args.events))])
                if (first+1000)%100000==0:print(json.dumps({"unrelatedEvents":first+1000}),flush=True)
            before=fingerprint(model,workspace);revision=model.bootstrap(workspace)["revision"]
            cases=({},{"status":"authorization_error"},{"cohort":"both"},{"period":"custom","dateFrom":"2026-12-03","dateTo":"2026-12-05"}) if analysis_kind=="connection" else ({},{"currentVersion":"2.0"},{"category":"vcs"},{"period":"custom","dateFrom":"2026-12-03","dateTo":"2026-12-05","change":"changed"}) if analysis_kind=="firmware" else ({},{"projectVersion":"1.1"},{"model":"model a","previousVersion":"1.0"},{"period":"custom","dateFrom":"2026-12-03","dateTo":"2026-12-05","controllerRole":"child"})
            for filters in cases:
                started=time.monotonic();result=model.view(workspace,revision,analysis_kind+"-analytics",filters,0,50);size=len(json.dumps(result).encode())
                assert len(result["rows"])<=50 and size<150000
                print(json.dumps({"filters":filters,"seconds":round(time.monotonic()-started,3),"responseBytes":size,"denominator":result["denominator"],"total":result["total"]}),flush=True)
            started=time.monotonic();options=model.view(workspace,revision,analysis_kind+"-column-options",{"column":"ip","columnSearch":"198.18."},0,100)
            assert len(options["options"])==100 and options["hasNext"]
            print(json.dumps({"columnOptions":100,"seconds":round(time.monotonic()-started,3),"bounded":True}),flush=True)
            export_filters={"exportId":"synthetic-scale-export","asOf":"2026-12-08T10:00:00Z"};started=time.monotonic();exported=0;later=0.0
            try:
                for page in range((count+99)//100):
                    tick=time.monotonic();result=model.view(workspace,revision,analysis_kind+"-export",export_filters,page,100)
                    if page:later+=time.monotonic()-tick
                    exported+=len(result["rows"])
                    if not result["hasNext"]:break
                assert exported==count
                print(json.dumps({"exportRows":exported,"exportSeconds":round(time.monotonic()-started,3),"laterPagesSeconds":round(later,3),"preparedOnce":True}),flush=True)
            finally:model.view(workspace,revision,analysis_kind+"-export-close",export_filters)
            assert fingerprint(model,workspace)==before
            print(json.dumps({"ok":True,"controllers":count,"unrelatedEvents":args.events,"sourceRecordsUnchanged":True}));return
        before=fingerprint(model,workspace);revision=model.bootstrap(workspace)["revision"];thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        origin=f"http://127.0.0.1:{server.server_port}";cookie=None;csrf=None
        def request(method,path,value=None):
            connection=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=10);headers={"Host":f"127.0.0.1:{server.server_port}"}
            if cookie:headers["Cookie"]="mvp_sphere_session="+cookie
            if value is not None:headers.update({"Origin":origin,"X-MVP-CSRF":csrf,"Content-Type":"application/json"})
            try:
                connection.request(method,path,json.dumps(value).encode() if value is not None else None,headers);response=connection.getresponse();return response.status,dict(response.getheaders()),response.read()
            finally:connection.close()
        try:
            status,headers,_=request("GET","/launch?token="+server.state.launch_token);assert status==303
            cookies=SimpleCookie();cookies.load(headers["Set-Cookie"]);cookie=cookies["mvp_sphere_session"].value
            status,_,body=request("GET","/api/session");assert status==200;csrf=json.loads(body)["csrfToken"]
            status,_,_=request("POST","/api/admin/setup",{"username":"synthetic-admin","password":secrets.token_urlsafe(24)});assert status==200
            script={"firmware":"check-firmware-versions-ui.js","connection":"check-connection-errors-ui.js"}.get(analysis_kind,"check-project-versions-ui.js")
            result=subprocess.run(["node",str(ROOT/"scripts"/script)],input=json.dumps({"url":origin,"cookie":cookie,"file":(ROOT/"index.html").as_uri()}),cwd=ROOT,text=True,encoding="utf-8",capture_output=True,timeout=240)
            if result.returncode:print(result.stderr,file=sys.stderr);raise SystemExit(result.returncode)
            assert fingerprint(model,workspace)==before and model.bootstrap(workspace)["revision"]==revision
            print(result.stdout.strip());print(json.dumps({"syntheticDatabaseUnchanged":True,"controllers":count}))
        finally:server.shutdown();server.server_close();thread.join(timeout=3)


if __name__=="__main__":main()
