"""Synthetic Host Name policy/readers/latest and bounded SQL view tests."""
import json
from pathlib import Path
import unittest
import tempfile
from hashlib import sha256
from contextlib import closing

from mvp_runtime.read_model import ReadModel
from mvp_runtime.workspace import WorkspaceStore, WorkspaceError

from mvp_runtime import hostname_audit as audit

CASES=json.loads((Path(__file__).resolve().parents[1]/"tests/fixtures/hostname-cases.json").read_text(encoding="utf-8"))


def sample(case):
    device={"category":case.get("category","controller"),"manufacturer":case.get("manufacturer","Extron"),"model":case.get("model","IPCP Pro 250")}
    lan={} if case.get("omit") else {"Host Name":case.get("value")}
    info={"Model":case.get("observedModel",device["model"])}
    if "deviceValue" in case:info["Host Name"]=case["deviceValue"]
    if "siteName" in case:info.update({"Site Name":case["siteName"],"System Name":case["siteName"]})
    record={"id":case["id"],"parseStatus":"parsed","matchStatus":"matched","pollStatus":"processing_error" if case.get("error") else "success",
            "capturedAt":"2026-12-01T10:00:00Z","observationAt":"2026-12-01T10:00:00Z","observationAtSource":"payload_captured_at",
            "normalizedData":{"ok":not case.get("error"),"webBlocks":{"LAN Settings":lan,"Device Info":info}}}
    return device,record


class HostnameAuditTests(unittest.TestCase):
    def test_child_keeps_accepted_extron_key_compatibility_only(self):
        device,record=sample({"id":"child","category":"child_controller","value":"VAC-CHILD"})
        record["normalizedData"]["adapterKey"]="controller/extron"
        self.assertEqual(audit.assess(device,record)["state"],"correct")
        record["normalizedData"]["adapterKey"]="panel/extron"
        self.assertEqual(audit.assess(device,record)["code"],"adapter_mismatch")

    def test_strict_sources_and_prefix_fixtures(self):
        for case in CASES:
            with self.subTest(case=case["id"]):
                device,record=sample(case);result=audit.assess(device,record)
                self.assertEqual(result["state"],case["state"])
                self.assertNotIn("synthetic private data",json.dumps(result))

    def test_latest_acquisition_does_not_fall_back_to_old_success(self):
        device,old=sample(CASES[0]);old={**old,"id":"old","capturedAt":"2026-12-02T10:00:00Z","observationAt":"2026-12-01T10:00:00Z"}
        newer={**old,"id":"newer","capturedAt":"2026-12-01T09:00:00Z","observationAt":"2026-12-02T09:00:00Z","pollStatus":"processing_error","normalizedData":{"ok":False}}
        result=audit.evaluate_latest(device,[old,newer])
        self.assertEqual(result["state"],"unconfirmed");self.assertEqual(result["snapshotId"],"newer")
        self.assertEqual(audit.evaluate_latest(device,[old,{**old,"id":"duplicate"}])["state"],"correct")
        conflict={**old,"id":"conflict","normalizedData":{"ok":True,"webBlocks":{"LAN Settings":{"Host Name":"VAC-OTHER"}}}}
        self.assertEqual(audit.evaluate_latest(device,[old,conflict])["state"],"unconfirmed")
        self.assertEqual(audit.evaluate_latest(device,[])["state"],"unconfirmed")
        self.assertEqual(audit.evaluate_latest(device,[{**old,"capturedAt":"","observationAtSource":"unknown"}])["code"],"unknown_time")
        self.assertEqual(audit.assess(device,{**old,"parseStatus":None})["state"],"unconfirmed")
        legacy_failure={**newer,"id":"legacy-failure","capturedAt":"2026-12-03T10:00:00Z","observationAt":"","observationAtSource":"file_last_modified"}
        self.assertEqual(audit.evaluate_latest(device,[old,legacy_failure])["snapshotId"],"legacy-failure")

    def test_wrapped_positive_evidence_does_not_override_explicit_failed_read(self):
        device,record=sample(next(case for case in CASES if case["id"]=="wrapped-both-same"))
        self.assertTrue(audit.assess(device,record)["source"].endswith(" → result"))
        record["normalizedData"]["hostName"]={"schemaVersion":1,"meaning":"network_hostname","status":"unavailable","value":None,"source":"extron_host_name_resource_v1"}
        self.assertEqual(audit.assess(device,record)["code"],"name_read_failed")


class HostnameReadModelTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);root=Path(self.temp.name)
        (root/"workspace").mkdir();(root/"project").mkdir();self.store=WorkspaceStore(root/"locator.json",root/"project")
        self.workspace=self.store.select(root/"workspace")["workspaceId"];self.model=ReadModel(self.store);self.model.prepare(self.workspace)
        self.devices=[{"id":key,"category":category,"manufacturerRaw":maker,"modelRaw":model,"nameRaw":key,"domain":domain,"ipNormalized":"192.0.2."+str(10+index),"inCurrentSr":True,"equipmentOverallStatus":"Норма"}
            for index,(key,category,maker,model,domain) in enumerate((("a","controller","Extron","IPCP Pro 250","A"),("b","controller","Extron","IPCP Pro 250","A"),("c","panel","Extron","TLP Pro 725M","B"),("d","vcs","Huawei","TE40","A"),("e","switch","Future","Synthetic switch","B"),("f","controller","Extron","IPCP Pro 250","B")))]
        token=self.model.begin(self.workspace,self.rev(),"sr")["token"];self.model.batch(self.workspace,token,"inventoryDevices",self.devices);self.model.finish(self.workspace,token)
        self.polls=[]
        for key,value in (("a","VAC-A"),("b","ROOM-B"),("c",""),("d",None)):
            device=next(item for item in self.devices if item["id"]==key)
            record={"id":"poll-"+key,"deviceId":key,"parseStatus":"parsed","matchStatus":"matched","pollStatus":"success","capturedAt":"2026-12-01T10:00:00Z","observationAt":"2026-12-01T09:00:00Z","observationAtSource":"payload_captured_at","filename":device["ipNormalized"]+".json","rawSha256":key*64,
                "normalizedData":{"ok":True,"webBlocks":{"LAN Settings":{} if value is None else {"Host Name":value},"Device Info":{"Model":device["modelRaw"],"Site Name":"VKS-NOT-A-HOST"}}}}
            self.polls.append(record)
        self.publish(self.polls)

    def rev(self):return self.model.bootstrap(self.workspace)["revision"]
    def publish(self,rows):
        token=self.model.begin(self.workspace,self.rev(),"json")["token"];self.model.batch(self.workspace,token,"pollingResults",rows);self.model.finish(self.workspace,token)
    def view(self,filters=None,**options):return self.model.view(self.workspace,self.rev(),"hostname",filters or {},**options)

    def test_all_inventory_grey_residuals_domain_and_group(self):
        result=self.view({"accounted":True,"current":"no"})
        self.assertEqual(result["denominator"],6)
        self.assertEqual(result["counts"],{"correct":1,"prefix_missing":1,"missing":1,"unconfirmed":2,"not_supported":1,"non_target":2})
        selected=self.view({"domain":"A","hostnameGroup":"non_target"})
        self.assertEqual(selected["denominator"],3);self.assertEqual(selected["total"],1);self.assertEqual(selected["rows"][0]["id"],"b")
        self.assertNotIn("payload",selected["rows"][0]);self.assertEqual(selected["rows"][0]["requiredPrefix"],"VAC-")
        self.assertEqual(self.view({"category":"vcs"})["rows"][0]["state"],"unconfirmed")
        with self.assertRaises(WorkspaceError):self.view(size=101)

    def test_acquisition_order_duplicates_failure_and_conflict(self):
        old={**self.polls[0],"capturedAt":"2026-12-09T10:00:00Z"};self.publish([old])
        latest={**old,"id":"new-error","capturedAt":"2026-11-30T10:00:00Z","observationAt":"2026-12-02T10:00:00Z","pollStatus":"processing_error","normalizedData":{"ok":False}}
        self.publish([latest]);row=next(item for item in self.view()["rows"] if item["id"]=="a")
        self.assertEqual(row["state"],"unconfirmed");self.assertEqual(row["snapshotId"],"new-error")
        self.publish([{**latest,"id":"legacy-error","capturedAt":"2026-12-03T10:00:00Z","observationAt":"","observationAtSource":"file_last_modified"}])
        self.assertEqual(next(item for item in self.view()["rows"] if item["id"]=="a")["snapshotId"],"legacy-error")
        self.publish([{**self.polls[1],"id":"b-duplicate"}]);self.assertEqual(self.view()["denominator"],6)
        conflict={**self.polls[1],"id":"b-conflict","normalizedData":{"ok":True,"webBlocks":{"LAN Settings":{"Host Name":"VAC-OTHER"}}}}
        self.publish([conflict]);row=next(item for item in self.view()["rows"] if item["id"]=="b")
        self.assertEqual(row["code"],"conflicting_latest");self.assertEqual(row["state"],"unconfirmed")

    def test_readonly_and_seven_category_overview(self):
        with closing(self.model.connect(self.workspace)) as c:before=[tuple(row) for row in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
        overview=self.model.view(self.workspace,self.rev(),"hostname-overview",{})
        self.assertEqual(len(overview["categories"]),8);self.assertEqual(sum(row["total"] for row in overview["categories"]),6)
        with closing(self.model.connect(self.workspace)) as c:after=[tuple(row) for row in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
        self.assertEqual(before,after)

    def test_existing_database_adds_only_index_without_reimport(self):
        revision=self.rev()
        with closing(self.model.connect(self.workspace)) as c,c:
            before=[tuple(row) for row in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")]
            c.execute("DROP INDEX rm_idx_hostname_latest") # This fixture owns its temporary database.
        self.assertTrue(self.model.prepare(self.workspace)["ready"])
        self.assertEqual(self.rev(),revision)
        with closing(self.model.connect(self.workspace)) as c:
            self.assertIsNotNone(c.execute("SELECT name FROM sqlite_master WHERE name='rm_idx_hostname_latest'").fetchone())
            self.assertEqual(before,[tuple(row) for row in c.execute("SELECT label,key,checksum FROM rm_records ORDER BY label,key")])

    def test_sql_compact_evidence_matches_all_reference_cases(self):
        devices=[];records=[]
        for index,case in enumerate(CASES):
            device,record=sample(case)
            devices.append({**device,"id":case["id"],"nameRaw":case["id"],"manufacturerRaw":device["manufacturer"],"modelRaw":device["model"],"ipNormalized":"198.18.0."+str(index+1),"inCurrentSr":True})
            records.append({**record,"deviceId":case["id"],"rawSha256":sha256(case["id"].encode()).hexdigest()})
        token=self.model.begin(self.workspace,self.rev(),"sr")["token"];self.model.batch(self.workspace,token,"inventoryDevices",devices);self.model.finish(self.workspace,token)
        self.publish(records)
        result=self.view(size=100);states={row["id"]:row["state"] for row in result["rows"]}
        self.assertEqual(states,{case["id"]:case["state"] for case in CASES})
        self.assertNotIn("synthetic private data",json.dumps(result))


if __name__=="__main__":unittest.main()
