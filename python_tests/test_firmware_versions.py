"""Synthetic firmware-only/read-model integration; never contacts equipment."""
import json
from contextlib import closing
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from mvp_runtime import project_exports
from mvp_runtime.read_model import ReadModel
from mvp_runtime.workspace import WorkspaceStore,WorkspaceError


class FirmwareViewTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);root=Path(self.temp.name)
        (root/"workspace").mkdir();(root/"project").mkdir();self.store=WorkspaceStore(root/"locator.json",root/"project")
        self.workspace=self.store.select(root/"workspace")["workspaceId"];self.model=ReadModel(self.store);self.model.prepare(self.workspace)
        self.addCleanup(project_exports.close_for_store,self.store)
        categories=("controller","vcs","panel","child_controller","other","switch","matrix_switch","scaler","audio_processor")
        self.devices=[{"id":str(i),"category":category,"nameRaw":"Synthetic "+str(i),"manufacturerRaw":"Synthetic","modelRaw":"Model "+str(i%2),"domain":"A" if i%2 else "B","locationId":"room","ipNormalized":"192.0.2."+str(i+1),"macRaw":"02-00-00-00-00-"+str(i+1).zfill(2),"inCurrentSr":True,
            **({"equipmentTypeRaw":"controller"} if category=="controller" else {"equipmentTypeRaw":"Дочернее устройство","modelTypeRaw":"Контроллер"} if category=="child_controller" else {})} for i,category in enumerate(categories)]
        self.polls=[self.poll("a-old","0",1,"1.0"),self.poll("a-new","0",3,{"meta":{},"result":"2.0"}),self.poll("b-old","1",1,"3.0"),self.poll("b-new","1",4,"3.0"),self.poll("d-one","3",4,"1.2.3.0 (build 2)")]
        with closing(self.model.connect(self.workspace)) as c,c:
            self.model.put(c,"inventoryDevices",self.devices);self.model.put(c,"locations",[{"id":"room","name":"Synthetic room","address":"Synthetic address"}]);self.model.put(c,"pollingResults",self.polls)

    @staticmethod
    def poll(key,device,day,firmware,ok=True):
        return {"id":key,"deviceId":device,"parseStatus":"parsed","matchStatus":"matched","pollStatus":"success" if ok else "processing_error","capturedAt":"2026-12-08T10:00:00Z","observationAt":f"2026-12-{day:02}T10:00:00Z","observationAtSource":"payload_captured_at","filename":"synthetic.json","rawSha256":sha256(key.encode()).hexdigest(),"normalizedData":{"ok":ok,"webBlocks":{"Firmware":{"Version":firmware}}}}
    def revision(self):return self.model.bootstrap(self.workspace)["revision"]
    def view(self,filters=None,**args):return self.model.view(self.workspace,self.revision(),"firmware-analytics",filters or {},**args)
    def publish(self,rows):
        token=self.model.begin(self.workspace,self.revision(),"json")["token"];self.model.batch(self.workspace,token,"pollingResults",rows);self.model.finish(self.workspace,token)

    def test_all_types_firmware_only_and_four_component_version(self):
        result=self.view();self.assertEqual(result["denominator"],9);rows={r["id"]:r for r in result["rows"]}
        self.assertEqual(rows["0"]["currentVersion"],"2.0");self.assertEqual(rows["0"]["previousVersion"],"1.0");self.assertEqual(rows["0"]["change"],"changed")
        self.assertEqual(rows["1"]["change"],"unchanged");self.assertEqual(rows["3"]["currentVersion"],"1.2.3.0");self.assertEqual(rows["3"]["change"],"unknown")
        self.assertIsNone(rows["0"].get("projectVersion"));self.assertIn("Firmware",rows["0"]["sourcePath"])
        self.assertEqual(self.view({"currentVersion":"1.2.3.0 (build 8)"})["total"],1)
        self.assertEqual(self.view({"category":"vcs"})["total"],1)

    def test_latest_failure_and_partial_never_hide_status(self):
        self.publish([self.poll("a-failed","0",5,None,False)])
        row=next(r for r in self.view()["rows"] if r["id"]=="0")
        self.assertEqual(row["currentVersion"],"2.0");self.assertEqual(row["latestStatus"],"processing_error");self.assertEqual(row["change"],"unknown")
        self.publish([self.poll("a-partial","0",6,"2.1",False),self.poll("a-partial-new","0",7,"2.2",False)])
        row=next(r for r in self.view()["rows"] if r["id"]=="0")
        self.assertEqual(row["currentVersion"],"2.2");self.assertEqual(row["previousVersion"],"2.0");self.assertFalse(row["completeRead"])

    def test_build_details_do_not_create_false_firmware_change(self):
        self.publish([self.poll("build-old","2",1,"1.2.3.0"),self.poll("build-new","2",4,"1.2.3.0 *(build - synthetic)")])
        row=next(r for r in self.view()["rows"] if r["id"]=="2")
        self.assertEqual(row["currentVersion"],"1.2.3.0");self.assertEqual(row["change"],"unchanged")

    def test_equal_firmware_different_project_is_not_conflict(self):
        copies=[]
        for i in (1,2):
            row=self.poll("a-copy"+str(i),"0",3,"2.0");row["normalizedData"]["webBlocks"]["Project Info"]={"Version":str(i)};copies.append(row)
        self.publish(copies);row=next(r for r in self.view()["rows"] if r["id"]=="0")
        self.assertEqual(row["currentVersion"],"2.0");self.assertEqual(row["sourceCount"],3)
        self.publish([self.poll("conflict","0",3,"9.0")]);row=next(r for r in self.view()["rows"] if r["id"]=="0")
        self.assertEqual(row["currentVersion"],"1.0");self.assertEqual(row["change"],"unknown")

    def test_facets_headers_and_bound_kind(self):
        result=self.model.view(self.workspace,self.revision(),"firmware-facets",{})
        self.assertEqual(len(result["categories"]),9)
        for column,value in (("change","changed"),("currentVersion","2.0"),("previousVersion","1.0"),("ip","192.0.2.1")):
            options=self.model.view(self.workspace,self.revision(),"firmware-column-options",{"column":column},0,1)
            self.assertLessEqual(len(options["options"]),1);self.assertEqual(self.view({column:value})["rows"][0]["id"],"0")
        with self.assertRaises(WorkspaceError):self.model.view(self.workspace,self.revision(),"firmware-column-options",{"column":"locationId"})
        self.assertEqual(next(r for r in self.view({"analysisKind":"project"})["rows"] if r["id"]=="0")["currentVersion"],"2.0")

    def test_manufacturer_alias_facets_match_normalized_sr_scope(self):
        value={**self.devices[0],"manufacturerRaw":"Huawey","manufacturerNormalized":"huawei"}
        with closing(self.model.connect(self.workspace)) as c,c:self.model.put(c,"inventoryDevices",[value])
        facets=self.model.view(self.workspace,self.revision(),"firmware-facets",{})
        self.assertIn("huawei",[r["value"] for r in facets["manufacturers"]]);self.assertEqual(self.view({"manufacturer":"huawei"})["total"],1)

    def test_late_import_and_replacement_do_not_inherit_history(self):
        self.publish([self.poll("late-middle","0",2,"1.5")])
        row=next(r for r in self.view()["rows"] if r["id"]=="0");self.assertEqual(row["currentVersion"],"2.0");self.assertEqual(row["previousVersion"],"1.5")
        replacement={**self.devices[0],"id":"replacement","nameRaw":"Replacement"}
        token=self.model.begin(self.workspace,self.revision(),"sr")["token"]
        self.model.batch(self.workspace,token,"inventoryDevices",[{**self.devices[0],"inCurrentSr":False},*self.devices[1:],replacement])
        self.model.batch(self.workspace,token,"locations",[{"id":"room","name":"Synthetic room","address":"Synthetic address"}]);self.model.finish(self.workspace,token)
        row=next(r for r in self.view()["rows"] if r["id"]=="replacement");self.assertIsNone(row["currentVersion"]);self.assertIsNone(row["previousVersion"])

    def test_firmware_export_revision_verify_and_stale_close(self):
        revision=self.revision();filters={"exportId":"firmware-revision","asOf":"2026-12-08T10:00:00Z"}
        self.model.view(self.workspace,revision,"firmware-export",filters,0,1)
        self.publish([self.poll("fresh","0",6,"2.3")])
        for name in ("firmware-export","firmware-export-verify"):
            with self.assertRaises(WorkspaceError):self.model.view(self.workspace,revision,name,filters,0,1)
        self.assertTrue(self.model.view(self.workspace,revision,"firmware-export-close",filters)["closed"])

    def test_export_kind_isolation_and_source_immutable(self):
        with closing(self.model.connect(self.workspace)) as c:before=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
        revision=self.revision();filters={"exportId":"same-id","asOf":"2026-12-08T10:00:00Z"}
        first=self.model.view(self.workspace,revision,"project-export",filters,0,1)
        second=self.model.view(self.workspace,revision,"firmware-export",filters,0,1)
        self.assertEqual(second["total"],9);self.assertNotEqual(first["total"],second["total"])
        self.model.view(self.workspace,revision,"project-export-close",filters)
        self.assertTrue(self.model.view(self.workspace,revision,"firmware-export",filters,1,1)["rows"])
        self.model.view(self.workspace,revision,"firmware-export-close",filters)
        with closing(self.model.connect(self.workspace)) as c:after=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
        self.assertEqual(before,after)

    @unittest.skipUnless(shutil.which("node"),"Node is development only")
    def test_sql_reference_parity(self):
        data={"devices":self.devices,"locations":[{"id":"room","name":"Synthetic room","address":"Synthetic address"}],"pollingResults":self.polls}
        for f in ({},{"category":"vcs"},{"currentVersion":"2.0"},{"previousVersion":"1.0"},{"change":"unknown"},{"period":"custom","dateFrom":"2026-12-05","dateTo":"2026-12-08"}):
            filters={**f,"analysisKind":"firmware","asOf":"2026-12-08T10:00:00.000Z"};sql=self.view(filters)
            script="(async()=>{let s='';for await(const c of process.stdin)s+=c;const x=JSON.parse(s);process.stdout.write(JSON.stringify(require('./runtime/project-version-audit').buildView(x.data,{filters:x.filters})));})()"
            output=subprocess.run(["node","-e",script],cwd=Path(__file__).resolve().parents[1],input=json.dumps({"data":data,"filters":filters}),text=True,capture_output=True,encoding="utf-8",check=True)
            js=json.loads(output.stdout)
            for key in ("denominator","total","summary"):self.assertEqual(sql[key],js[key],(filters,key))
            for a,b in zip(sql["rows"],js["rows"]):
                for key in ("id","category","currentVersion","previousVersion","latestVersion","latestStatus","change"):self.assertEqual(a[key],b[key],(filters,key))


if __name__=="__main__":unittest.main()
