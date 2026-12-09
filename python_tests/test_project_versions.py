"""Synthetic project analytics rules and protected read model; no vendor network."""
import json
from pathlib import Path
import unittest
import tempfile
from contextlib import closing
from hashlib import sha256
import subprocess
import shutil
import sqlite3
from unittest.mock import patch
from mvp_runtime import project_exports
from mvp_runtime import project_versions as project
from mvp_runtime.read_model import ReadModel
from mvp_runtime.workspace import WorkspaceStore,WorkspaceError

CASES=json.loads((Path(__file__).resolve().parents[1]/"tests/fixtures/project-version-cases.json").read_text(encoding="utf-8"))


class ProjectRuleTests(unittest.TestCase):
    def test_projection_prepares_under_conservative_sqlite_expression_depth(self):
        # A short SQL parser stack (older Python/SQLite) must not need the deeply
        # nested correlated JSON expressions that caused parser stack overflow.
        with sqlite3.connect(':memory:') as c:
            c.execute('CREATE TABLE rm_records(payload TEXT,status TEXT)')
            record={'parseStatus':'parsed','matchStatus':'matched','normalizedData':{'ok':False,'webBlocks':{'Project Info':{'TLP Project':{'controllerConfig':{'meta':{},'result':{'projfilevers':'0.0.304.0'}}}},'Firmware':{'Version':'4.0'}}}}
            c.execute('INSERT INTO rm_records VALUES(?,?)',(json.dumps(record),'processing_error'))
            c.setlimit(sqlite3.SQLITE_LIMIT_EXPR_DEPTH,60)
            for kind in ('project','firmware'):
                document=c.execute('SELECT '+project._compact_sql('r',kind)+' FROM rm_records r').fetchone()[0]
                observation=project._assess_evidence(document,kind)
                self.assertEqual(observation['currentVersion'],'0.0.304' if kind=='project' else '4.0')

    def test_controller_config_fallback_paths(self):
        for data in ({"controllerConfig":{"projfilevers":"0.0.304.0"}},
                     {"webBlocks":{"controllerConfig":{"result":{"projfilevers":"0.0.304.0"}}}},
                     {"webBlocks":{"Project Info":{"TLP Project":{"controllerConfig":{"meta":{},"result":{"projfilevers":"0.0.304.0"}}}}}}):
            record={"parseStatus":"parsed","matchStatus":"matched","pollStatus":"success","normalizedData":data}
            self.assertEqual(project.assess_record(record)["projectVersion"],"0.0.304")

    def test_shallow_projection_preserves_typed_sources_without_full_payload_copy(self):
        samples=[
            {'controllerConfig':{'projfilevers':'0.0.304.0'}},
            {'webBlocks':{'controllerConfig':{'result':{'projfilevers':{'meta':{},'result':'1.1'}}}}},
            {'webBlocks':{'Project Info':{'Version':{'meta':{'uri':'/synthetic','long':'x'*20000},'result':'1.2'}},'Firmware':{'Version':'4.0'}}},
            {'WEBBLOCKS':{'PROJECT INFO':{'TLP Project':{'result':{'result':{'controllerConfig':{'result':{'result':{'projfilevers':'2.0'}}}}}}}}},
            {'webBlocks':{'Project Info':'unavailable','Firmware':{'Version':False}}},
            {'webBlocks':{'Project Info':{'Version':{'meta':None,'result':'3.0'}}}},
            {'webBlocks':{'Project Info':{'Version':None},'Firmware':{'Version':[]}}},
            {'webBlocks':{'Project Info':{'Version':'first'},'project info':{'Version':'second'}}},
            'legacy failed read',None,[],False,
        ]
        with sqlite3.connect(':memory:') as c:
            c.execute('CREATE TABLE rm_records(payload TEXT,status TEXT)')
            for sample in samples:
                if isinstance(sample,dict):sample={**sample,'unrelated':'SYNTHETIC-IRRELEVANT-MARKER'*4000}
                record={'parseStatus':'parsed','matchStatus':'matched','pollStatus':'processing_error','normalizedData':sample}
                c.execute('DELETE FROM rm_records');c.execute('INSERT INTO rm_records VALUES(?,?)',(json.dumps(record),'processing_error'))
                for kind in ('project','firmware'):
                    document=c.execute('SELECT '+project._compact_sql('r',kind)+' FROM rm_records r').fetchone()[0]
                    self.assertNotIn('SYNTHETIC-IRRELEVANT-MARKER',document)
                    self.assertEqual(project._decode_evidence(document,kind),project.assess_record(record,kind))

    def test_controller_role_cases(self):
        for item in CASES["roles"]:
            with self.subTest(case=item["id"]):self.assertEqual(project.controller_role(item["device"]),item["role"])

    def test_version_value_cases(self):
        for item in CASES["values"]:
            with self.subTest(case=item["id"]):self.assertEqual(project.version_value(item["raw"]),item["value"])
        self.assertIsNone(project.version_value("x"*161));self.assertIsNone(project.version_value("bad\nvalue"))


class ProjectViewTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);root=Path(self.temp.name)
        (root/"workspace").mkdir();(root/"project").mkdir();self.store=WorkspaceStore(root/"locator.json",root/"project")
        self.workspace=self.store.select(root/"workspace")["workspaceId"];self.model=ReadModel(self.store);self.model.prepare(self.workspace)
        self.addCleanup(project_exports.close_for_store,self.store)
        self.devices=[{"id":"a","nameRaw":"Current main","category":"controller","equipmentTypeRaw":"controller","manufacturerRaw":"Extron","modelRaw":"Model A","domain":"A","locationId":"room","ipNormalized":"192.0.2.10","macRaw":"02-00-00-00-00-10","inCurrentSr":True},
                      {"id":"b","nameRaw":"Current child","category":"other","equipmentTypeRaw":"device","modelTypeRaw":"Контроллер","manufacturerRaw":"Extron","modelRaw":"Model B","domain":"B","locationId":"room","ipNormalized":"192.0.2.11","inCurrentSr":True},
                      {"id":"c","nameRaw":"Unbound child","category":"other","equipmentTypeRaw":"device","modelTypeRaw":"Контроллер","modelRaw":"Model C","inCurrentSr":True},
                      {"id":"panel","nameRaw":"Not a controller","category":"panel","equipmentTypeRaw":"device","modelTypeRaw":"Панель управления","inCurrentSr":True},
                      {"id":"old","equipmentTypeRaw":"controller","inCurrentSr":False}]
        self.polls=[self.poll("a-old","a",1,"1.0"),self.poll("a-new","a",3,{"meta":{"uri":"/synthetic-project"},"result":"1.1"},"3.1"),self.poll("b-old","b",2,"2.0"),self.poll("b-new","b",4,"2.0")]
        with closing(self.model.connect(self.workspace)) as c,c:
            self.model.put(c,"inventoryDevices",self.devices);self.model.put(c,"locations",[{"id":"room","name":"Current room","address":"Current address"}]);self.model.put(c,"pollingResults",self.polls)

    @staticmethod
    def poll(key,device,day,version,firmware="3.0",ok=True):
        stamp=f"2026-12-{day:02}T10:00:00Z"
        return {"id":key,"deviceId":device,"parseStatus":"parsed","matchStatus":"matched","pollStatus":"success" if ok else "processing_error","capturedAt":"2026-12-10T10:00:00Z","observationAt":stamp,"observationAtSource":"payload_captured_at","filename":"synthetic.json","rawSha256":sha256(key.encode()).hexdigest(),"normalizedData":{"ok":ok,"webBlocks":{"Project Info":{"Version":version},"Firmware":{"Version":firmware}}}}
    def view(self,filters=None,**args):return self.model.view(self.workspace,self.model.bootstrap(self.workspace)["revision"],"project-analytics",filters or {},**args)
    def publish(self,rows):
        token=self.model.begin(self.workspace,self.model.bootstrap(self.workspace)["revision"],"json")["token"]
        self.model.batch(self.workspace,token,"pollingResults",rows);self.model.finish(self.workspace,token)

    def test_controller_scope_and_current_metadata(self):
        result=self.view();self.assertEqual(result["denominator"],3);rows={r["id"]:r for r in result["rows"]}
        self.assertEqual(rows["b"]["role"],"child");self.assertEqual(rows["a"]["locationName"],"Current room");self.assertEqual(rows["a"]["address"],"Current address")
        self.assertEqual(rows["a"]["change"],"changed");self.assertEqual(rows["b"]["change"],"unchanged");self.assertEqual(rows["c"]["change"],"unknown")
        self.assertEqual(self.view({"controllerRole":"child"})["denominator"],2)
        self.assertEqual(self.view({"search":"020000000010"})["denominator"],1)

    def test_sql_reads_saved_controller_config_without_reimport(self):
        poll=self.poll("config-only","a",5,None)
        poll["normalizedData"]["webBlocks"]["Project Info"]={"TLP Project":{"controllerConfig":{"meta":{},"result":{"projfilevers":"0.0.304.0"}}}}
        self.publish([poll]);row=next(r for r in self.view()["rows"] if r["id"]=="a")
        self.assertEqual(row["projectVersion"],"0.0.304");self.assertIn("controllerConfig",row["sourcePath"])
        self.assertEqual(self.view({"projectVersion":"0.0.304.0"})["total"],1)

    def test_latest_failed_poll_with_version_compares_to_last_complete(self):
        partial=self.poll("partial-a","a",5,None,ok=False)
        partial["normalizedData"]["controllerConfig"]={"projfilevers":"1.2"}
        self.publish([partial]);row=next(r for r in self.view()["rows"] if r["id"]=="a")
        self.assertEqual(row["projectVersion"],"1.2");self.assertEqual(row["previousVersion"],"1.1");self.assertEqual(row["change"],"changed");self.assertEqual(row["latestStatus"],"processing_error");self.assertFalse(row["completeRead"])
        newer={**partial,"id":"partial-a-newer","observationAt":"2026-12-06T10:00:00Z","normalizedData":{"ok":False,"controllerConfig":{"projfilevers":"1.3"}}}
        self.publish([newer]);row=next(r for r in self.view()["rows"] if r["id"]=="a")
        self.assertEqual(row["previousVersion"],"1.1");self.assertEqual(row["projectVersion"],"1.3")

    def test_known_pair_survives_late_failure_period_and_singleton(self):
        self.publish([self.poll("a-failure","a",7,None,ok=False)])
        row=next(r for r in self.view()["rows"] if r["id"]=="a")
        self.assertEqual(row["projectVersion"],"1.1");self.assertEqual(row["previousVersion"],"1.0")
        self.assertEqual(row["latestStatus"],"processing_error");self.assertEqual(row["latestAt"],"2026-12-07T10:00:00.000Z");self.assertEqual(row["change"],"unknown")
        old=next(r for r in self.view({"period":"custom","dateFrom":"2026-12-06","dateTo":"2026-12-08"})["rows"] if r["id"]=="a")
        self.assertEqual(old["projectVersion"],"1.1");self.assertFalse(old["withinPeriod"]);self.assertEqual(old["change"],"unknown")
        self.publish([self.poll("c-single","c",5,"8.0","4.0 (build 1)")])
        result=self.view({"projectVersion":"8.0"});single=result["rows"][0]
        self.assertEqual(result["total"],1);self.assertEqual(single["change"],"unknown");self.assertEqual(single["firmwareVersion"],"4.0")
        self.assertEqual(sum(r["devices"] for r in result["summary"]["versionGroups"]),result["denominator"])

    def test_legacy_nonobject_projection_does_not_abort_all_devices(self):
        for value in ("legacy read error","",None,[],False,3,{"webBlocks":"legacy text"}):
            with self.subTest(shape=type(value).__name__):
                bad={**self.poll("legacy-bad","a",7,None,ok=False),"normalizedData":value}
                self.publish([bad])
                with closing(self.model.connect(self.workspace)) as c:before=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
                result=self.view();rows={r["id"]:r for r in result["rows"]}
                self.assertEqual(result["total"],3);self.assertEqual(rows["a"]["projectVersion"],"1.1");self.assertEqual(rows["a"]["change"],"unknown");self.assertEqual(rows["a"]["latestStatus"],"processing_error");self.assertEqual(rows["b"]["projectVersion"],"2.0")
                revision=self.model.bootstrap(self.workspace)["revision"]
                firmware=self.model.view(self.workspace,revision,"firmware-analytics",{})
                self.assertTrue(firmware["rows"])
                with closing(self.model.connect(self.workspace)) as c:after=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
                self.assertEqual(before,after)

    def test_header_options_literal_search_and_same_scope(self):
        revision=self.model.bootstrap(self.workspace)["revision"]
        for column,value in (("change","changed"),("projectVersion","1.1"),("previousVersion","1.0"),("locationId","room"),("ip","192.0.2.10"),("mac","020000000010")):
            data=self.model.view(self.workspace,revision,"project-column-options",{"column":column},0,1)
            self.assertLessEqual(len(data["options"]),1)
            selected=self.view({column:value});self.assertTrue(any(r["id"]=="a" for r in selected["rows"]))
        empty=self.model.view(self.workspace,revision,"project-column-options",{"column":"ip","columnSearch":"%_"})
        self.assertEqual(empty["options"],[])
        mac=self.model.view(self.workspace,revision,"project-column-options",{"column":"mac","columnSearch":"02:00:00:00:00:10"})
        self.assertEqual(mac["options"][0]["value"],"020000000010");self.assertEqual(mac["options"][0]["label"],"02-00-00-00-00-10")

    def test_derived_controller_category_migration_preserves_sources(self):
        with closing(self.model.connect(self.workspace)) as c,c:
            c.execute("UPDATE rm_records SET category='other' WHERE label='inventoryDevices' AND key='b'")
            c.execute("DELETE FROM rm_meta WHERE key='controller_category_rule'")
            before=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
        revision=self.model.bootstrap(self.workspace)["revision"];self.model.prepare(self.workspace)
        current=self.model.bootstrap(self.workspace)["revision"];self.assertNotEqual(revision,current)
        rows=self.model.context(self.workspace,current,"inventoryDevices")["rows"]
        self.assertEqual(next(r for r in rows if r["id"]=="b")["category"],"child_controller")
        self.assertEqual(next(r for r in rows if r["id"]=="b")["pollingCapability"]["support"],"implemented")
        self.assertEqual(len([r for r in rows if r["id"]=="b"]),1)
        self.model.prepare(self.workspace);self.assertEqual(self.model.bootstrap(self.workspace)["revision"],current)
        with closing(self.model.connect(self.workspace)) as c:after=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
        self.assertEqual(before,after)

    def test_metadata_column_options_do_not_read_polling_history(self):
        with patch.object(project,"_frames",side_effect=AssertionError("history must not be read")):
            for column in ("ip","mac","locationId"):
                result=self.model.view(self.workspace,self.model.bootstrap(self.workspace)["revision"],"project-column-options",{"column":column})
                self.assertTrue(result["options"])

    def test_period_keeps_predecessor_and_latest_precedes_firmware_filter(self):
        result=self.view({"period":"custom","dateFrom":"2026-12-03","dateTo":"2026-12-04"});row=next(r for r in result["rows"] if r["id"]=="a")
        self.assertEqual(row["previousVersion"],"1.0");self.assertEqual(row["projectVersion"],"1.1");self.assertEqual(row["change"],"changed")
        result=self.view({"firmwareVersion":"3.0"});self.assertEqual(result["denominator"],1);self.assertEqual(result["rows"][0]["id"],"b")
        self.assertEqual(self.view({"mode":"history","change":"changed"})["total"],1)

    def test_manual_version_failed_latest_and_no_unbound_child_recovery(self):
        result=self.view({"projectVersion":"1.1"});self.assertEqual(result["rows"][0]["id"],"a")
        failure=self.poll("a-failure","a",5,None,"3.1",False);unbound={**self.poll("unbound",None,6,"9.0"),"matchStatus":"category_conflict","filename":"192.0.2.11.json"}
        self.publish([failure,unbound])
        rows={r["id"]:r for r in self.view()["rows"]};self.assertEqual(rows["a"]["projectVersion"],"1.1");self.assertEqual(rows["a"]["change"],"unknown");self.assertEqual(rows["a"]["latestStatus"],"processing_error");self.assertEqual(rows["c"]["reason"],"no_poll")
        self.assertEqual(self.view({"projectVersion":"missing"})["total"],0)

    def test_readonly_pages_and_scalar_facets(self):
        with closing(self.model.connect(self.workspace)) as c:before=[tuple(r) for r in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
        first=self.view(size=1);self.assertTrue(first["hasNext"]);self.assertEqual(len(first["rows"]),1)
        facets=self.model.view(self.workspace,self.model.bootstrap(self.workspace)["revision"],"project-facets",{})
        self.assertEqual({r["value"] for r in facets["models"]},{"model a","model b","model c"})
        self.assertTrue(all("payload" not in row for row in first["rows"]));self.assertNotIn("/synthetic-project",json.dumps(first))
        with closing(self.model.connect(self.workspace)) as c:after=[tuple(r) for r in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
        self.assertEqual(before,after)

    def test_new_stable_device_id_does_not_inherit_replaced_equipment_history(self):
        replacement={**self.devices[0],"id":"replacement","nameRaw":"Replacement"}
        devices=[{**self.devices[0],"inCurrentSr":False},replacement,*self.devices[1:]]
        token=self.model.begin(self.workspace,self.model.bootstrap(self.workspace)["revision"],"sr")["token"]
        self.model.batch(self.workspace,token,"inventoryDevices",devices);self.model.finish(self.workspace,token)
        self.publish([self.poll("replacement-poll","replacement",7,"9.0")])
        row=next(r for r in self.view()["rows"] if r["id"]=="replacement")
        self.assertEqual(row["change"],"unknown");self.assertEqual(row["projectVersion"],"9.0");self.assertIsNone(row["previousVersion"])

    def test_duplicates_conflicts_and_read_part_proof(self):
        copy={**self.polls[1],"id":"a-copy"};self.publish([copy])
        self.assertEqual(self.view()["total"],3)
        conflict={**copy,"id":"a-conflict","normalizedData":{"ok":True,"webBlocks":{"Project Info":{"Version":"9.0"},"Firmware":{"Version":"3.1"}}}}
        self.publish([conflict]);row=next(r for r in self.view()["rows"] if r["id"]=="a")
        self.assertEqual(row["projectVersion"],"1.0");self.assertEqual(row["newerUnusable"],1)
        proof={**self.poll("a-proof","a",6,"1.2","3.2",False),"normalizedData":{"ok":False,"pollingDiagnostics":{"jsonStatus":"success"},"webBlocks":{"Project Info":{"Version":"1.2"},"Firmware":{"Version":"3.2"}}}}
        self.publish([proof]);row=next(r for r in self.view()["rows"] if r["id"]=="a");self.assertEqual(row["projectVersion"],"1.2")

    def test_denormalized_columns_do_not_hide_invalid_original_values(self):
        for index,value in enumerate((100000000000000000,1e21,"1\n2"),7):
            self.publish([self.poll("invalid-"+str(index),"a",index,value)])
            row=next(r for r in self.view()["rows"] if r["id"]=="a");self.assertEqual(row["projectVersion"],"1.1")

    def test_export_scope_prepares_once_and_closes_without_record_writes(self):
        revision=self.model.bootstrap(self.workspace)["revision"];filters={"exportId":"synthetic-export","asOf":"2026-12-08T10:00:00Z"}
        with closing(self.model.connect(self.workspace)) as c:before=[tuple(r) for r in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
        with patch.object(project,"prepare_scope",wraps=project.prepare_scope) as prepare:
            first=self.model.view(self.workspace,revision,"project-export",filters,0,1);second=self.model.view(self.workspace,revision,"project-export",filters,1,1)
            self.assertEqual(prepare.call_count,1);self.assertNotEqual(first["rows"][0]["id"],second["rows"][0]["id"])
            self.assertEqual(first["rows"][0]["projectVersion"],"2.0");self.assertEqual(first["rows"][0]["latestProjectVersion"],"2.0")
            with self.assertRaises(WorkspaceError):self.model.view(self.workspace,revision,"project-export",{**filters,"model":"different"},0,1)
        self.model.view(self.workspace,revision,"project-export-close",filters)
        with closing(self.model.connect(self.workspace)) as c:after=[tuple(r) for r in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
        self.assertEqual(before,after)

    def test_new_revision_invalidates_export_but_does_not_block_json_publication(self):
        revision=self.model.bootstrap(self.workspace)["revision"];filters={"exportId":"synthetic-publication"}
        with closing(self.model.connect(self.workspace)) as c:c.execute("PRAGMA journal_mode=DELETE") # Owned test DB: prove no long read lock even outside WAL.
        self.model.view(self.workspace,revision,"project-export",filters,0,1)
        self.publish([self.poll("fresh","a",7,"1.3")])
        with self.assertRaises(WorkspaceError):self.model.view(self.workspace,revision,"project-export",filters,1,1)
        with self.assertRaises(WorkspaceError):self.model.view(self.workspace,revision,"project-export-verify",filters,0,1)
        self.assertTrue(self.model.view(self.workspace,revision,"project-export-close",filters)["closed"])
        self.assertEqual(next(r for r in self.view()["rows"] if r["id"]=="a")["projectVersion"],"1.3")

    @unittest.skipUnless(shutil.which("node"),"Node is development-only")
    def test_sql_matches_js_reference(self):
        data={"devices":self.devices,"locations":[{"id":"room","name":"Current room","address":"Current address"}],"pollingResults":self.polls}
        for filters in ({},{"projectVersion":"1.1"},{"period":"custom","dateFrom":"2026-12-03","dateTo":"2026-12-04"},{"period":"custom","dateFrom":"2026-12-06","dateTo":"2026-12-08"},{"controllerRole":"child"},{"firmwareVersion":"3.0"},{"previousVersion":"1.0"},{"ip":"192.0.2.10"},{"mac":"02-00-00-00-00-10"},{"change":"unknown"},{"search":"02:00:00:00:00:10"}):
            filters={**filters,"asOf":"2026-12-08T10:00:00.000Z"};sql=self.view(filters)
            script="let s='';for await(const c of process.stdin)s+=c;const x=JSON.parse(s);process.stdout.write(JSON.stringify(require('./runtime/project-version-audit').buildView(x.data,{filters:x.filters})));"
            result=subprocess.run(["node","-e","(async()=>{"+script+"})().catch(e=>{console.error(e.message);process.exit(1);});"],cwd=Path(__file__).resolve().parents[1],input=json.dumps({"data":data,"filters":filters}),text=True,capture_output=True,encoding="utf-8",check=True)
            js=json.loads(result.stdout)
            for key in ("denominator","total","matchedDevices","summary","firmwareVersions","period"):self.assertEqual(sql[key],js[key],(filters,key))
            for left,right in zip(sql["rows"],js["rows"]):
                for key in ("id","role","projectVersion","firmwareVersion","previousVersion","change","withinPeriod","newerUnusable","at","timeBasis","sourceCount","latestAt","latestStatus","latestProjectVersion","selectedIsLatest","completeRead"):self.assertEqual(left[key],right[key],(filters,key))


if __name__=="__main__":unittest.main()
