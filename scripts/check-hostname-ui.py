"""Isolated Host Name API/browser and optional scale check; synthetic data only."""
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
from mvp_runtime.server import create_server
from mvp_runtime.read_model import ReadModel
from mvp_runtime import hostname_audit


def device(index,category="controller",maker="Extron",model="IPCP Pro 250"):
    return {"id":f"synthetic-{index:05}","nameRaw":f"Synthetic {index:05}","category":category,
            "manufacturerRaw":maker,"modelRaw":model,"domain":"Domain-B" if index%2 else "Domain-A",
            "locationId":f"loc-{index%2}","ipNormalized":f"198.18.{index//250}.{index%250+1}",
            "equipmentOverallStatus":"Учёт" if index%2 else "Норма","inCurrentSr":True}


def observation(row,index):
    mode=index%6
    name="VAC-SYNTHETIC" if mode==0 else "vac-<img src=x onerror=alert(1)>" if mode==1 else "" if mode==2 else None
    name_observation={"meta":{"uri":"/synthetic-host-resource"},"result":name}
    return {"id":"poll-"+row["id"],"deviceId":row["id"],"filename":row["ipNormalized"]+".json",
            "parseStatus":"parsed","matchStatus":"matched","pollStatus":"processing_error" if mode==4 else "success",
            "capturedAt":"2026-12-09T10:00:00Z","observationAt":"2026-12-01T10:00:00Z","observationAtSource":"payload_captured_at",
            "rawSha256":hashlib.sha256(row["id"].encode()).hexdigest(),
            "normalizedData":{"ok":mode!=4,"webBlocks":{"LAN Settings":{} if name is None else {"Host Name":name_observation},
                "Device Info":{"Model":{"meta":{"uri":"/synthetic-model-resource"},"result":row["modelRaw"]},"Site Name":"VKS-NOT-NETWORK",**({"Host Name":name_observation} if name is not None else {})},"Project Info":{"ignored":"x"*2048}}}}


def fingerprint(model,workspace):
    with closing(model.connect(workspace)) as c:
        digest=hashlib.sha256()
        for row in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key"):
            digest.update(json.dumps(tuple(row),ensure_ascii=False).encode())
        return digest.hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scale",action="store_true",help="26k devices/latest JSON plus unrelated event history, without browser")
    parser.add_argument("--events",type=int,default=1_000_000,help="Synthetic unrelated events in scale mode (not a product limit)")
    args=parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="sphere-hostname-") as directory:
        temp=Path(directory);(temp/"workspace").mkdir()
        server=create_server(ROOT,admin_verifier_path=temp/"admin.json",workspace_locator_path=temp/"locator.json")
        store=server.state.workspace_store;workspace=store.select(temp/"workspace")["workspaceId"]
        model=ReadModel(store);model.prepare(workspace)
        if args.scale:devices=[device(i) for i in range(26000)]
        else:
            devices=[device(i) for i in range(120)]+[device(120+i,"panel","Extron","TLP Pro 725M") for i in range(12)]
            devices += [device(132+i,"vcs",maker,model_name) for i,(maker,model_name) in enumerate((("Huawei","TE40"),("Huawei","Bar 310"),("Huawei","Bar 300"),("Polycom","RealPresence Group 310")))]
            devices += [device(136+i,category,"Future","Synthetic model") for i,category in enumerate(("switch","matrix_switch","scaler","audio_processor"))]
        with closing(model.connect(workspace)) as c,c:
            model.put(c,"inventoryDevices",devices)
            model.put(c,"locations",[{"id":f"loc-{i}","name":f"Synthetic room {i}","address":f"Synthetic address {i}"} for i in range(2)])
            model.put(c,"srImports",[{"id":"synthetic-sr","rawSha256":"a"*64}])
            for first in range(0,len(devices),500):
                model.put(c,"pollingResults",[observation(row,first+offset) for offset,row in enumerate(devices[first:first+500]) if args.scale or (first+offset)%6!=5])
        if args.scale:
            start=time.monotonic()
            for first in range(0,args.events,1000):
                with closing(model.connect(workspace)) as c,c:
                    model.put(c,"events:te",[{"id":f"unrelated-{i}","deviceId":devices[i%len(devices)]["id"],"kind":"unknown_start","deviceLocalTime":"2026-11-01 10:00:00"} for i in range(first,min(first+1000,args.events))])
                if (first+1000)%100000==0:print(json.dumps({"insertedEvents":first+1000,"seconds":round(time.monotonic()-start,2)}),flush=True)
            before=fingerprint(model,workspace);revision=model.bootstrap(workspace)["revision"]
            for name,filters in (("hostname-overview",{}),("hostname",{"category":"controller"}),("hostname",{"category":"controller","domain":"domain-a","hostnameGroup":"non_target"})):
                start=time.monotonic();result=model.view(workspace,revision,name,filters,0,50);elapsed=time.monotonic()-start
                assert result["denominator"]==(13000 if filters.get("domain") else 26000)
                assert len(result["rows"])<=50 and len(json.dumps(result).encode())<100000
                print(json.dumps({"view":name,"filters":filters,"seconds":round(elapsed,3),"responseBytes":len(json.dumps(result).encode()),"denominator":result["denominator"]}),flush=True)
            with closing(model.connect(workspace)) as c:
                plan=[row[3] for row in c.execute(f"EXPLAIN QUERY PLAN SELECT p.key FROM rm_records p INDEXED BY rm_idx_hostname_latest WHERE p.label='pollingResults' AND p.device=? ORDER BY ({hostname_audit.time_sql('p')}) DESC,({hostname_audit.strength_sql('p')}) DESC,p.key DESC LIMIT 1",(devices[0]["id"],))]
            assert any("SEARCH" in item and "rm_idx_hostname_latest" in item for item in plan)
            assert not any("TEMP B-TREE" in item for item in plan),plan
            assert fingerprint(model,workspace)==before
            print(json.dumps({"ok":True,"devices":26000,"events":args.events,"indexedLatest":True,"sourceRecordsUnchanged":True,"plan":plan}))
            server.server_close();return
        before=fingerprint(model,workspace);revision=model.bootstrap(workspace)["revision"]
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        origin=f"http://127.0.0.1:{server.server_port}";cookie=None;csrf=None
        def request(method,path,value=None):
            connection=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=10)
            headers={"Host":f"127.0.0.1:{server.server_port}"}
            if cookie:headers["Cookie"]="mvp_sphere_session="+cookie
            if value is not None:headers.update({"Origin":origin,"X-MVP-CSRF":csrf,"Content-Type":"application/json"})
            try:
                connection.request(method,path,json.dumps(value).encode() if value is not None else None,headers)
                response=connection.getresponse();return response.status,dict(response.getheaders()),response.read()
            finally:connection.close()
        try:
            status,headers,_=request("GET","/launch?token="+server.state.launch_token);assert status==303
            cookies=SimpleCookie();cookies.load(headers["Set-Cookie"]);cookie=cookies["mvp_sphere_session"].value
            status,_,body=request("GET","/api/session");assert status==200;csrf=json.loads(body)["csrfToken"]
            status,_,_=request("POST","/api/admin/setup",{"username":"synthetic-admin","password":secrets.token_urlsafe(24)});assert status==200
            result=subprocess.run(["node",str(ROOT/"scripts/check-hostname-ui.js")],input=json.dumps({"url":origin,"cookie":cookie,"file":(ROOT/"index.html").as_uri()}),cwd=ROOT,text=True,encoding="utf-8",capture_output=True,timeout=120)
            if result.returncode:print(result.stderr,file=sys.stderr);raise SystemExit(result.returncode)
            assert fingerprint(model,workspace)==before and model.bootstrap(workspace)["revision"]==revision
            print(result.stdout.strip());print(json.dumps({"syntheticDatabaseUnchanged":True,"devices":len(devices)}))
        finally:server.shutdown();server.server_close();thread.join(timeout=3)


if __name__=="__main__":main()
