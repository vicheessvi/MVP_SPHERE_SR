"""Safe execution reports remain bounded and independent of vendor writes."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from mvp_runtime.read_model import ReadModel
from mvp_runtime.workspace import WorkspaceError, WorkspaceStore
from python_tests.test_read_model import fixture


def row(index=0, overall="failed"):
    return {"id": "c"*64+":"+str(index), "runId": "c"*64, "source": "execution", "folder": "synthetic-run", "capturedAt": "2026-11-30T10:00:00Z",
            "deviceId": "te", "deviceName": "Synthetic TE " + str(index), "ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE40",
            "domain": "A", "locationId": "loc", "locationName": "Synthetic room", "address": "Synthetic address", "version": 1,
            "overall": overall, "jsonStatus": "failed", "logStatus": "not_requested", "managementStatus": "not_requested", "saveStatus": "saved", "saveCode": None,
            "jsonCode": "no_ping_response", "logCode": None, "managementCode": None, "primaryCode": None, "failedStage": "ping", "networkAttempted": True, "writeAttempted": None,
            "notRequested": False, "actions": [], "requestedActions": ["collect_json"]}


class PollingReportTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        root=Path(self.temp.name);(root/"project").mkdir();(root/"workspace").mkdir()
        self.store=WorkspaceStore(root/"locator.json",root/"project")
        self.workspace=self.store.select(root/"workspace")["workspaceId"]
        self.store.commit(0,fixture());self.model=ReadModel(self.store);self.model.prepare(self.workspace)

    def revision(self):return self.model.bootstrap(self.workspace)["revision"]

    def publish(self,rows):
        token=self.model.begin(self.workspace,self.revision(),"polling")["token"]
        self.model.batch(self.workspace,token,"pollingReports",rows)
        self.model.finish(self.workspace,token)

    def test_atomic_append_upsert_no_json_rebuild(self):
        revision=self.revision();token=self.model.begin(self.workspace,revision,"polling")["token"]
        self.model.batch(self.workspace,token,"pollingReports",[row()])
        self.assertEqual(self.model.view(self.workspace,revision,"polling-report",{})["total"],0)
        with patch.object(self.model,"rebuild_json_events",side_effect=AssertionError("Reporting must not rebuild events")):
            self.model.finish(self.workspace,token)
        self.publish([row(overall="success")])
        self.assertEqual(self.model.view(self.workspace,self.revision(),"polling-report",{"status":"all"})["total"],1)
        self.assertEqual(self.model.bootstrap(self.workspace)["counts"]["pollingResults"],3)

    def test_pagination_filters_and_sources(self):
        self.publish([row(i,"success" if i%2 else "failed") for i in range(211)])
        first=self.model.view(self.workspace,self.revision(),"polling-report",{},size=100)
        self.assertEqual(first["total"],106);self.assertEqual(len(first["rows"]),100);self.assertTrue(first["hasNext"])
        second=self.model.view(self.workspace,self.revision(),"polling-report",{},page=1,size=100)
        self.assertEqual(len(second["rows"]),6);self.assertFalse(second["hasNext"])
        self.assertEqual(len({r["id"] for r in first["rows"]+second["rows"]}),106)
        self.assertEqual(self.model.view(self.workspace,self.revision(),"polling-report",{"search":"%"})["total"],0)
        self.assertEqual(self.model.view(self.workspace,self.revision(),"polling-report",{"action":"management"})["total"],0)
        self.assertEqual(self.model.view(self.workspace,self.revision(),"polling-report",{"run":"not-this-run"})["total"],0)

    def test_strict_safe_rows_and_mode_scope(self):
        token=self.model.begin(self.workspace,self.revision(),"polling")["token"]
        for bad in ({**row(),"rawText":"sensitive"},{**row(),"jsonCode":"private_detail"},{**row(),"requestedActions":["unknown_vendor_action"]},{**row(),"overall":[]},{**row(),"jsonCode":{}},{**row(),"version":True}):
            with self.assertRaises(WorkspaceError):self.model.batch(self.workspace,token,"pollingReports",[bad])
        with self.assertRaises(WorkspaceError):self.model.batch(self.workspace,token,"inventoryDevices",[])
        with self.assertRaises(WorkspaceError):self.model.view(self.workspace,self.revision(),"polling-report",{"status":"invalid"})
        with self.assertRaises(WorkspaceError):self.model.view(self.workspace,self.revision(),"polling-report",{},size=101)

    def test_legacy_json_status_does_not_invent_details(self):
        report=self.model.view(self.workspace,self.revision(),"polling-report",{"source":"json"})
        self.assertEqual(report["total"],1);self.assertEqual(report["rows"][0]["jsonCode"],"authorization_failed")
        self.assertEqual(report["rows"][0]["saveStatus"],"unknown")
        self.assertNotIn("payload",report["rows"][0])

    def test_restore_keeps_report_without_loading_context_history(self):
        self.publish([row()]);restored=ReadModel(WorkspaceStore(self.store.locator_path,self.store.project_root))
        data=restored.view(self.workspace,self.revision(),"polling-report",{})
        self.assertEqual(data["total"],1)
        with self.assertRaises(WorkspaceError):restored.context(self.workspace,self.revision(),"pollingReports")

    def test_report_cleanup_never_discards_sr_staging_or_published_rows(self):
        self.publish([row()]);revision=self.revision()
        sr=self.model.begin(self.workspace,revision,"sr")["token"]
        with self.assertRaises(WorkspaceError):self.model.discard_polling_report(self.workspace,sr)
        token=self.model.begin(self.workspace,revision,"polling")["token"]
        self.model.batch(self.workspace,token,"pollingReports",[row(1)])
        self.model.discard_polling_report(self.workspace,token)
        self.assertEqual(self.model.view(self.workspace,revision,"polling-report",{})["total"],1)
        self.model.discard_polling_report(self.workspace,token)

    def test_opening_same_journal_without_source_context_keeps_known_metadata(self):
        self.publish([row()]);self.publish([{**row(),"deviceName":"","locationName":"","address":"","domain":"","deviceId":"","locationId":""}])
        saved=self.model.view(self.workspace,self.revision(),"polling-report",{})["rows"][0]
        self.assertEqual(saved["deviceName"],"Synthetic TE 0");self.assertEqual(saved["locationName"],"Synthetic room")


if __name__=="__main__":unittest.main()
