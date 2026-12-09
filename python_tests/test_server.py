from __future__ import annotations

import http.client
import hashlib
import io
import json
import re
import threading
import time
import unittest
from unittest.mock import patch
import tempfile
from http.cookies import SimpleCookie
from pathlib import Path

from mvp_runtime.server import create_server
from mvp_runtime.polling_job import create_polling_job
from mvp_runtime.workspace import WorkspaceStore
from python_tests.test_workspace import sample_payload
from python_tests.helpers import credential_xlsx


class ServerHarness:
    def __init__(self, admin_verifier_path: Path | None = None) -> None:
        self.admin_dir = tempfile.TemporaryDirectory() if admin_verifier_path is None else None
        path = admin_verifier_path or Path(self.admin_dir.name) / "admin-access.json"
        self.server = create_server(Path(__file__).resolve().parent.parent, admin_verifier_path=path)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.host = f"127.0.0.1:{self.server.server_port}"

    def close(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        if self.admin_dir is not None:
            self.admin_dir.cleanup()

    def request(self, method: str, path: str, *, headers: dict[str, str] | None = None, body: bytes | str | None = None) -> tuple[int, dict[str, str], bytes]:
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=3)
        merged = {"Host": self.host, **(headers or {})}
        connection.request(method, path, body=body, headers=merged)
        response = connection.getresponse()
        data = response.read()
        result_headers = {key.casefold(): value for key, value in response.getheaders()}
        status = response.status
        connection.close()
        return status, result_headers, data

    def session(self, unlock: bool = True) -> tuple[str, str]:
        status, headers, _ = self.request("GET", f"/launch?token={self.server.state.launch_token}")
        if status != 303:
            raise AssertionError(status)
        cookie = SimpleCookie()
        cookie.load(headers["set-cookie"])
        header = f"mvp_sphere_session={cookie['mvp_sphere_session'].value}"
        status, _, body = self.request("GET", "/api/session", headers={"Cookie": header})
        if status != 200:
            raise AssertionError(status)
        csrf = json.loads(body)["csrfToken"]
        if unlock:
            status, _, _ = self.request("POST", "/api/admin/setup", headers={"Cookie": header, "Origin": f"http://{self.host}", "X-MVP-CSRF": csrf, "Content-Type": "application/json"}, body=json.dumps({"username": "synthetic-admin", "password": "SYNTHETIC-ADMIN-PASSWORD-123"}))
            if status != 200:
                raise AssertionError(status)
        return header, csrf


class ServerTests(unittest.TestCase):
    def test_closed_browser_connection_does_not_turn_into_a_second_error_response(self) -> None:
        from mvp_runtime.server import LocalRuntimeHandler
        for error_type in (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):
            for where in ("headers","body"):
                with self.subTest(error=error_type.__name__,where=where):
                    handler=object.__new__(LocalRuntimeHandler)
                    handler.command="POST";handler.close_connection=False
                    handler.send_response=lambda _status:None
                    handler._security_headers=lambda:None
                    handler.send_header=lambda _name,_value:None
                    def closed(*_args):raise error_type("synthetic disconnected browser")
                    handler.end_headers=closed if where=="headers" else lambda:None
                    class Writer:
                        write=closed
                    handler.wfile=Writer()
                    handler._send(200,b"synthetic")
                    self.assertTrue(handler.close_connection)

    def test_workspace_routes_require_admin_and_commit_atomically(self) -> None:
        selected = Path(self.harness.admin_dir.name) / "selected-workspace"
        selected.mkdir()
        self.harness.server.state.workspace_store = WorkspaceStore(
            Path(self.harness.admin_dir.name) / "workspace-location.json",
            self.harness.server.state.project_root,
        )
        cookie, csrf = self.harness.session(unlock=False)
        status, _, body = self.harness.request("GET", "/api/workspace/status", headers={"Cookie": cookie})
        self.assertEqual(status, 403)
        self.assertEqual(json.loads(body)["error"], "admin_login_required")
        setup = {"username": "synthetic-admin", "password": "SYNTHETIC-ADMIN-PASSWORD-123"}
        status, _, _ = self.harness.request("POST", "/api/admin/setup",
            headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}),
            body=json.dumps(setup))
        self.assertEqual(status, 200)
        headers = self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"})
        status, _, body = self.harness.request("POST", "/api/workspace/select", headers=headers,
            body=json.dumps({"path": str(selected)}))
        self.assertEqual(status, 200, body)
        self.assertEqual(json.loads(body)["revision"], 0)
        payload = sample_payload()
        status, _, body = self.harness.request("POST", "/api/workspace/commit", headers=headers,
            body=json.dumps({"baseRevision": 0, "payload": payload}))
        self.assertEqual(status, 200, body)
        self.assertEqual(json.loads(body)["revision"], 1)
        status, _, body = self.harness.request("GET", "/api/workspace/snapshot", headers={"Cookie": cookie})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["payload"]["log"]["summary"]["files"], 1)
        status, _, body = self.harness.request("POST", "/api/workspace/commit", headers=headers,
            body=json.dumps({"baseRevision": 0, "payload": payload}))
        self.assertEqual(status, 409)
        self.assertEqual(json.loads(body)["error"], "workspace_revision_conflict")
        status, _, _ = self.harness.request("POST", "/api/workspace/commit", headers={"Cookie": cookie},
            body=json.dumps({"baseRevision": 1, "payload": payload}))
        self.assertEqual(status, 403)

    def test_workspace_native_folder_choice_is_admin_gated(self) -> None:
        selected = Path(self.harness.admin_dir.name) / "native-selected"
        selected.mkdir()
        self.harness.server.state.workspace_store = WorkspaceStore(
            Path(self.harness.admin_dir.name) / "native-location.json", self.harness.server.state.project_root)
        cookie, csrf = self.harness.session(unlock=False)
        status, _, _ = self.harness.request("POST", "/api/workspace/choose",
            headers=self._mutation_headers(cookie, csrf), body="{}")
        self.assertEqual(status, 403)
        status, _, _ = self.harness.request("POST", "/api/admin/setup",
            headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}),
            body=json.dumps({"username": "synthetic-admin", "password": "SYNTHETIC-ADMIN-PASSWORD-123"}))
        self.assertEqual(status, 200)
        with patch("mvp_runtime.server.choose_workspace_directory", return_value=str(selected)):
            status, _, body = self.harness.request("POST", "/api/workspace/choose",
                headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body="{}")
        self.assertEqual(status, 200, body)
        self.assertEqual(json.loads(body)["status"], "ready")

    def test_workspace_parts_and_checkpoint_routes_are_protected_and_persistent(self) -> None:
        selected = Path(self.harness.admin_dir.name) / "parts-workspace"
        selected.mkdir()
        self.harness.server.state.workspace_store = WorkspaceStore(
            Path(self.harness.admin_dir.name) / "parts-location.json", self.harness.server.state.project_root)
        cookie, csrf = self.harness.session()
        headers = self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"})
        def post(path, data):
            return self.harness.request("POST", "/api/workspace/" + path, headers=headers, body=json.dumps(data))
        status, _, body = post("select", {"path": str(selected)})
        self.assertEqual(status, 200, body)
        workspace = json.loads(body)["workspaceId"]
        status, _, body = post("transfer/begin", {"workspace": workspace, "revision": 0})
        self.assertEqual(status, 200, body)
        upload = json.loads(body)["upload"]
        text = json.dumps({"meta": sample_payload()})
        import hashlib
        status, _, body = post("transfer/part", {"workspace": workspace, "upload": upload,
            "position": 0, "digest": hashlib.sha256(text.encode()).hexdigest(), "body": text})
        self.assertEqual(status, 200, body)
        status, _, body = post("transfer/finish", {"workspace": workspace, "upload": upload, "parts": 1})
        self.assertEqual(status, 200, body)
        status, _, body = self.harness.request("GET", f"/api/workspace/part/{workspace}/1/0", headers={"Cookie": cookie})
        self.assertEqual(json.loads(body)["body"], text)
        scope, key = "a" * 64, "b" * 64
        record = {"workspace": workspace, "scope": scope, "key": key,
                  "result": {"kind": "te", "scan": {"ok": True, "markers": [], "bootGaps": []}}}
        status, _, body = post("log-file", record)
        self.assertEqual(status, 200, body)
        status, _, body = self.harness.request("GET", f"/api/workspace/log-list/{workspace}/{scope}/-", headers={"Cookie": cookie})
        self.assertEqual(json.loads(body)["value"], [key])
        status, _, body = post("log-finish", {"workspace": workspace, "scope": scope, "revision": 1, "keys": [key]})
        self.assertEqual(json.loads(body)["pendingLogFiles"], 0)
        status, _, _ = self.harness.request("POST", "/api/workspace/log-file", headers={"Cookie": cookie}, body=json.dumps(record))
        self.assertEqual(status, 403)
        status, _, body = post("transfer/begin", {"workspace": "f" * 32, "revision": 1})
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "workspace_selection_changed")

    def test_db_first_api_is_admin_csrf_gated_and_blocks_outdated_replacement(self) -> None:
        from python_tests.test_read_model import fixture
        selected=Path(self.harness.admin_dir.name)/"db-first"
        selected.mkdir()
        store=WorkspaceStore(Path(self.harness.admin_dir.name)/"db-first-location.json",self.harness.server.state.project_root)
        self.harness.server.state.workspace_store=store
        workspace=store.select(selected)["workspaceId"]
        store.commit(0,fixture())
        cookie,csrf=self.harness.session(unlock=False)
        headers=self._mutation_headers(cookie,csrf,**{"Content-Type":"application/json"})
        def call(action,**values):
            return self.harness.request("POST","/api/workspace/db",headers=headers,body=json.dumps({"workspace":workspace,"action":action,**values}))
        status,_,body=call("prepare")
        self.assertEqual(status,403)
        self.harness.request("POST","/api/admin/setup",headers=headers,body=json.dumps({"username":"synthetic-admin","password":"SYNTHETIC-ADMIN-PASSWORD-123"}))
        status,_,body=call("prepare")
        self.assertEqual(status,200,body)
        self.assertTrue(json.loads(body)["ready"])
        status,_,body=call("bootstrap")
        self.assertNotIn("state",json.loads(body))
        revision=json.loads(body)["revision"]
        status,_,body=call("view",revision=revision,name="summary",filters={})
        self.assertEqual(status,200,body)
        self.assertNotIn("payload",body.decode())
        status,_,body=call("view",revision=revision,name="facets",filters={"scopeCategory":""})
        self.assertEqual(status,200,body)
        self.assertTrue(all(isinstance(json.loads(body)[name],list) for name in ("domains","categories","manufacturers","models","locations","addresses")))
        self.assertNotIn("payload",body.decode())
        status,_,body=call("view",revision=revision,name="events",filters={},size=1000)
        self.assertEqual(status,400)
        status,_,_=self.harness.request("POST","/api/workspace/db",headers={"Cookie":cookie},body=json.dumps({"workspace":workspace,"action":"prepare"}))
        self.assertEqual(status,403)
        status,_,body=call("begin",revision=revision,mode="json")
        token=json.loads(body)["token"]
        status,_,body=call("finish",token=token)
        self.assertEqual(status,200,body)
        status,_,body=self.harness.request("POST","/api/workspace/commit",headers=headers,body=json.dumps({"baseRevision":1,"payload":fixture()}))
        self.assertEqual(status,400)
        self.assertEqual(json.loads(body)["error"],"workspace_db_first_required")

    def test_project_queries_and_export_keep_admin_origin_and_revision_gates(self) -> None:
        from mvp_runtime.read_model import ReadModel
        selected=Path(self.harness.admin_dir.name)/"project-query-workspace";selected.mkdir()
        store=WorkspaceStore(Path(self.harness.admin_dir.name)/"project-query-locator.json",self.harness.server.state.project_root)
        self.harness.server.state.workspace_store=store;workspace=store.select(selected)["workspaceId"];model=ReadModel(store);model.prepare(workspace)
        revision=model.bootstrap(workspace)["revision"];cookie,csrf=self.harness.session(unlock=False)
        headers=self._mutation_headers(cookie,csrf,**{"Content-Type":"application/json"})
        names=("project-analytics","project-facets","project-export","project-export-verify","project-export-close","connection-analytics","connection-facets","connection-column-options","connection-export","connection-export-verify","connection-export-close")
        def body(name,rev=revision):return json.dumps({"workspace":workspace,"action":"view","revision":rev,"name":name,"filters":{"exportId":"synthetic-guard"},"size":100})
        for name in names:
            self.assertEqual(self.harness.request("POST","/api/workspace/db",headers=headers,body=body(name))[0],403)
        self.harness.request("POST","/api/admin/setup",headers=headers,body=json.dumps({"username":"synthetic-admin","password":"SYNTHETIC-ADMIN-PASSWORD-123"}))
        for name in names:
            self.assertEqual(self.harness.request("POST","/api/workspace/db",headers={"Cookie":cookie},body=body(name))[0],403)
        status,_,response=self.harness.request("POST","/api/workspace/db",headers=headers,body=body("project-export"))
        self.assertEqual(status,200,response);self.assertTrue(json.loads(response)["prepared"])
        self.assertEqual(self.harness.request("POST","/api/workspace/db",headers=headers,body=body("project-export-verify","stale"))[0],409)
        self.assertEqual(self.harness.request("POST","/api/workspace/db",headers=headers,body=body("project-export-close","stale"))[0],200)
        status,_,response=self.harness.request("POST","/api/workspace/db",headers=headers,body=body("connection-export"))
        self.assertEqual(status,200,response);self.assertEqual(json.loads(response)["analysisKind"],"connection")
        self.assertEqual(self.harness.request("POST","/api/workspace/db",headers=headers,body=body("connection-export-verify","stale"))[0],409)
        self.assertEqual(self.harness.request("POST","/api/workspace/db",headers=headers,body=body("connection-export-close","stale"))[0],200)
        self.assertFalse(self.harness.server.state.jobs)

    def test_import_progress_is_session_scoped_and_does_not_wait_for_database(self) -> None:
        from mvp_runtime.read_model import ReadModel
        from mvp_runtime.server import RuntimeSession
        from python_tests.test_read_model import fixture
        selected=Path(self.harness.admin_dir.name)/"progress-workspace";selected.mkdir()
        store=WorkspaceStore(Path(self.harness.admin_dir.name)/"progress-location.json",self.harness.server.state.project_root)
        self.harness.server.state.workspace_store=store
        workspace=store.select(selected)["workspaceId"];store.commit(0,fixture())
        cookie,csrf=self.harness.session()
        headers=self._mutation_headers(cookie,csrf,**{"Content-Type":"application/json"})
        def call(action,**values):return self.harness.request("POST","/api/workspace/db",headers=headers,body=json.dumps({"workspace":workspace,"action":action,**values}))
        call("prepare");revision=json.loads(call("bootstrap")[2])["revision"]
        token=json.loads(call("begin",revision=revision,mode="logs")[2])["token"]
        call("batch",token=token,label="logRows",rows=[{"id":"progress","path":"synthetic.xml"}])
        entered=threading.Event();release=threading.Event();finished=[]
        original=ReadModel.finish
        def delayed(model,workspace,token,source_sr=None,on_progress=None):
            def report(value):
                on_progress(value)
                if value["stage"]=="records":entered.set();release.wait(2)
            return original(model,workspace,token,source_sr,on_progress=report)
        with patch.object(ReadModel,"finish",delayed):
            thread=threading.Thread(target=lambda:finished.append(call("finish",token=token)))
            thread.start()
            try:
                self.assertTrue(entered.wait(1))
                with patch.object(ReadModel,"connect",side_effect=AssertionError("Progress must not query SQLite")):
                    status,_,body=call("progress",token=token)
                    self.assertEqual(status,200,body)
                    progress=json.loads(body)
                    self.assertGreater(progress["percent"],0);self.assertLess(progress["percent"],100)
                    self.assertNotIn("payload",progress)
                    with self.harness.server.state.lock:
                        self.harness.server.state.sessions["synthetic-other"]=RuntimeSession(csrf_token="other-csrf",admin_unlocked=True)
                    other_headers=self._mutation_headers("mvp_sphere_session=synthetic-other","other-csrf",**{"Content-Type":"application/json"})
                    status,_,body=self.harness.request("POST","/api/workspace/db",headers=other_headers,body=json.dumps({"workspace":workspace,"action":"progress","token":token}))
                    self.assertEqual(status,200,body);self.assertEqual(json.loads(body)["status"],"pending")
            finally:release.set();thread.join(2)
        self.assertEqual(finished[0][0],200,finished)
        self.assertEqual(json.loads(call("progress",token=token)[2])["percent"],100)

    def test_local_worker_assets_are_served_with_same_origin_policy(self) -> None:
        cookie, _csrf = self.harness.session(unlock=False)
        for path,marker in (("/runtime/log-scan-worker.js",b"scan"),("/runtime/log-scan-client.js",b"scan"),
                            ("/runtime/hostname-policy.js",b"HOSTNAME_POLICY"),("/runtime/hostname-audit.js",b"HOSTNAME_AUDIT"),
                            ("/runtime/project-version-policy.js",b"PROJECT_VERSION_POLICY"),("/runtime/project-version-audit.js",b"PROJECT_VERSION_AUDIT"),
                            ("/runtime/project-version-view.js",b"PROJECT_VERSION_VIEW"),("/runtime/project-xlsx-worker.js",b"importScripts")):
            with self.subTest(path=path):
                status, headers, body = self.harness.request("GET", path, headers={"Cookie": cookie})
                self.assertEqual(status, 200)
                self.assertIn("worker-src 'self'", headers["content-security-policy"])
                self.assertIn(marker, body)

    def test_job_plan_rejects_both_outputs_disabled(self) -> None:
        cookie, csrf = self.harness.session()
        digest = self._upload_credentials(cookie, csrf)
        plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": [], "collectJson": False, "collectLogs": False, "devices": [{"ip": "192.0.2.20"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "plan_invalid")

    def test_authenticated_log_stream_is_chunked_and_acknowledged(self) -> None:
        cookie, csrf = self.harness.session()
        data = b"<?xml version='1.0'?><LogModule>synthetic</LogModule>"
        def runner(_plan, options):
            log_result = options["on_log"](io.BytesIO(data), {"ip": "192.0.2.20", "filename": "192.0.2.20.xml", "index": 0, "total": 1})
            options["on_progress"]({"stage": "processed", "result": {"ok": True, "logCollection": log_result}})
        job = create_polling_job({"plan": {"schemaVersion": 3, "devices": [{"ip": "192.0.2.20"}], "collectLogs": True}, "credentials": [{"username": "synthetic", "password": "SYNTHETIC-SECRET"}], "run_plan": runner})
        session_id = cookie.split("=", 1)[1]
        with self.harness.server.state.lock:
            self.harness.server.state.jobs[job.id] = job
            self.harness.server.state.sessions[session_id].active_job_id = job.id
        pending = None
        for _ in range(200):
            status, _, body = self.harness.request("GET", f"/api/polling/jobs/{job.id}", headers={"Cookie": cookie})
            pending = json.loads(body).get("pendingLog")
            if pending: break
            time.sleep(0.005)
        self.assertIsNotNone(pending)
        self.assertNotIn("SYNTHETIC-SECRET", json.dumps(pending))
        denied, _, _ = self.harness.request("GET", f"/api/polling/jobs/{job.id}/log/{pending['logId']}", headers={"Cookie": cookie})
        self.assertEqual(denied, 403)
        status, headers, body = self.harness.request("GET", f"/api/polling/jobs/{job.id}/log/{pending['logId']}", headers={"Cookie": cookie, "X-MVP-CSRF": csrf})
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("transfer-encoding"), "chunked")
        self.assertEqual(body, data)
        status, _, _ = self.harness.request("POST", f"/api/polling/jobs/{job.id}/log/{pending['logId']}/ack", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=b'{"saved":true}')
        self.assertEqual(status, 200)
        self.assertEqual(job.join(2)["logsSaved"], 1)

    def test_polycom_tgz_log_stream_has_gzip_content_type(self) -> None:
        cookie, csrf = self.harness.session()
        data = b"\x1f\x8bSYNTHETIC-GZIP-STREAM"
        def runner(_plan, options):
            log_result = options["on_log"](io.BytesIO(data), {"ip": "192.0.2.31", "filename": "192.0.2.31.tgz",
                "format": "polycom_syslog_tgz_v1", "index": 0, "total": 1})
            options["on_progress"]({"stage": "processed", "result": {"ok": True, "logCollection": log_result}})
        job = create_polling_job({"plan": {"schemaVersion": 3, "devices": [{"ip": "192.0.2.31"}], "collectLogs": True},
                                  "credentials": [{"username": "synthetic", "password": "SYNTHETIC-SECRET"}], "run_plan": runner})
        session_id = cookie.split("=", 1)[1]
        with self.harness.server.state.lock:
            self.harness.server.state.jobs[job.id] = job
            self.harness.server.state.sessions[session_id].active_job_id = job.id
        pending = None
        for _ in range(200):
            status, _, body = self.harness.request("GET", f"/api/polling/jobs/{job.id}", headers={"Cookie": cookie})
            pending = json.loads(body).get("pendingLog")
            if pending: break
            time.sleep(0.005)
        self.assertIsNotNone(pending)
        self.assertEqual(pending["format"], "polycom_syslog_tgz_v1")
        status, headers, body = self.harness.request("GET", f"/api/polling/jobs/{job.id}/log/{pending['logId']}",
                                                     headers={"Cookie": cookie, "X-MVP-CSRF": csrf})
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("content-type"), "application/gzip")
        self.assertEqual(body, data)
        status, _, _ = self.harness.request("POST", f"/api/polling/jobs/{job.id}/log/{pending['logId']}/ack",
            headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=b'{"saved":true}')
        self.assertEqual(status, 200)
        self.assertEqual(job.join(2)["logsSaved"], 1)

    def setUp(self) -> None:
        self.harness = ServerHarness()

    def tearDown(self) -> None:
        self.harness.close()

    def test_first_run_admin_gate_blocks_polling_until_setup_or_login(self) -> None:
        cookie, csrf = self.harness.session(unlock=False)
        headers = {"Cookie": cookie, "Origin": f"http://{self.harness.host}", "X-MVP-CSRF": csrf, "Content-Type": "application/json"}
        status, _, body = self.harness.request("GET", "/api/session", headers={"Cookie": cookie})
        self.assertEqual(status, 200)
        self.assertFalse(json.loads(body)["adminConfigured"])
        status, _, body = self.harness.request("POST", "/api/polling/credentials", headers=headers, body="{}")
        self.assertEqual(status, 403)
        self.assertEqual(json.loads(body)["error"], "admin_login_required")
        status, _, _ = self.harness.request("POST", "/api/admin/setup", headers=headers, body=json.dumps({"username": "synthetic-admin", "password": "short"}))
        self.assertEqual(status, 400)
        secret = "SYNTHETIC-ADMIN-PASSWORD-123"
        status, _, body = self.harness.request("POST", "/api/admin/setup", headers=headers, body=json.dumps({"username": "synthetic-admin", "password": secret}))
        self.assertEqual(status, 200)
        self.assertNotIn(secret, body.decode())
        verifier = self.harness.server.state.admin_verifier_path.read_text(encoding="utf-8")
        self.assertNotIn(secret, verifier)
        status, _, _ = self.harness.request("POST", "/api/admin/setup", headers=headers, body=json.dumps({"username": "other", "password": "ANOTHER-SYNTHETIC-SECRET"}))
        self.assertEqual(status, 409)
        status, _, _ = self.harness.request("POST", "/api/admin/logout", headers=headers, body="{}")
        self.assertEqual(status, 200)
        status, _, body = self.harness.request("GET", "/api/polling/jobs/active", headers={"Cookie": cookie})
        self.assertEqual(status, 403)
        status, _, body = self.harness.request("POST", "/api/admin/login", headers=headers, body=json.dumps({"username": "synthetic-admin", "password": "WRONG-SYNTHETIC-PASSWORD"}))
        self.assertEqual(status, 401)
        self.assertNotIn("WRONG-SYNTHETIC-PASSWORD", body.decode())
        status, _, body = self.harness.request("POST", "/api/admin/login", headers=headers, body=json.dumps({"username": "synthetic-admin", "password": secret}))
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(body)["adminUnlocked"])

    def test_admin_login_throttles_repeated_failures_and_requires_csrf(self) -> None:
        cookie, csrf = self.harness.session()
        status, _, body = self.harness.request("POST", "/api/admin/logout", headers={"Cookie": cookie}, body="{}")
        self.assertEqual(status, 403)
        self.assertEqual(json.loads(body)["error"], "csrf_or_origin_rejected")
        headers = {"Cookie": cookie, "Origin": f"http://{self.harness.host}", "X-MVP-CSRF": csrf, "Content-Type": "application/json"}
        status, _, _ = self.harness.request("POST", "/api/admin/logout", headers=headers, body="{}")
        self.assertEqual(status, 200)
        for _ in range(5):
            status, _, _ = self.harness.request("POST", "/api/admin/login", headers=headers, body=json.dumps({"username": "synthetic-admin", "password": "WRONG-SYNTHETIC-PASSWORD"}))
            self.assertEqual(status, 401)
        status, _, body = self.harness.request("POST", "/api/admin/login", headers=headers, body=json.dumps({"username": "synthetic-admin", "password": "SYNTHETIC-ADMIN-PASSWORD-123"}))
        self.assertEqual(status, 429)
        self.assertEqual(json.loads(body)["error"], "admin_retry_later")

    def test_new_runtime_with_existing_verifier_starts_locked(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "admin-access.json"
            first = ServerHarness(path)
            try:
                first.session()
            finally:
                first.close()
            second = ServerHarness(path)
            try:
                cookie, _csrf = second.session(unlock=False)
                status, _, body = second.request("GET", "/api/session", headers={"Cookie": cookie})
                self.assertEqual(status, 200)
                self.assertTrue(json.loads(body)["adminConfigured"])
                self.assertFalse(json.loads(body)["adminUnlocked"])
                status, _, body = second.request("GET", "/api/polling/jobs/active", headers={"Cookie": cookie})
                self.assertEqual(status, 403)
                self.assertEqual(json.loads(body)["error"], "admin_login_required")
            finally:
                second.close()

    def test_launch_is_one_time_and_session_is_http_only(self) -> None:
        status, headers, _ = self.harness.request("GET", f"/launch?token={self.harness.server.state.launch_token}")
        self.assertEqual(status, 303)
        self.assertIn("HttpOnly", headers["set-cookie"])
        self.assertIn("SameSite=Strict", headers["set-cookie"])
        status, _, body = self.harness.request("GET", f"/launch?token={self.harness.server.state.launch_token}")
        self.assertEqual(status, 403)
        self.assertEqual(json.loads(body)["error"], "invalid_or_used_launch_token")

    def test_host_cookie_origin_and_csrf_are_required(self) -> None:
        status, _, body = self.harness.request("GET", "/api/session")
        self.assertEqual(status, 401)
        self.assertEqual(json.loads(body)["error"], "local_session_required")

        connection = http.client.HTTPConnection("127.0.0.1", self.harness.server.server_port, timeout=3)
        connection.request("GET", "/api/session", headers={"Host": "evil.invalid"})
        response = connection.getresponse()
        self.assertEqual(response.status, 403)
        response.read()
        connection.close()

        cookie, csrf = self.harness.session()
        status, _, body = self.harness.request("POST", "/unknown", headers={"Cookie": cookie, "Origin": "http://evil.invalid", "X-MVP-CSRF": csrf, "Content-Length": "0"})
        self.assertEqual(status, 403)
        self.assertEqual(json.loads(body)["error"], "csrf_or_origin_rejected")

    def test_static_allowlist_runtime_marker_and_removed_storage(self) -> None:
        cookie, csrf = self.harness.session()
        for path, expected in (("/", b"<!doctype html"), ("/app.js", b"MvpSphereSR"), ("/runtime/sphere.js", b"MVP_SPHERE_BRAND"), ("/runtime/polling-recovery.js", b"MVP_POLLING_RECOVERY"), ("/runtime/huawei-te-log-events.js", b"MVP_HUAWEI_TE_LOG_EVENTS"), ("/runtime/huawei-310-log-events.js", b"MVP_HUAWEI_310_LOG_EVENTS"), ("/runtime/huawei-300-log-events.js", b"MVP_HUAWEI_300_LOG_EVENTS"), ("/runtime-config.js", b"__MVP_CSRF__")):
            status, headers, body = self.harness.request("GET", path, headers={"Cookie": cookie})
            self.assertEqual(status, 200)
            self.assertIn(expected, body)
            self.assertEqual(headers["x-frame-options"], "DENY")
            self.assertEqual(headers["cache-control"], "no-store, max-age=0")
        status, _, index = self.harness.request("GET", "/", headers={"Cookie": cookie})
        self.assertEqual(status, 200)
        for source in re.findall(rb'<script\s+src="([^"]+)"', index):
            script_path = "/" + source.decode("ascii").lstrip("/")
            script_status, _, script_body = self.harness.request("GET", script_path, headers={"Cookie": cookie})
            self.assertEqual(script_status, 200, script_path)
            self.assertTrue(script_body, script_path)
        status, _, body = self.harness.request("GET", "/api/polling/jobs/active", headers={"Cookie": cookie})
        self.assertEqual(status, 200)
        self.assertIsNone(json.loads(body)["activeJobId"])
        status, _, body = self.harness.request("PUT", "/api/storage/state", headers={"Cookie": cookie, "Origin": f"http://{self.harness.host}", "X-MVP-CSRF": csrf, "Content-Length": "2"}, body=b"{}")
        self.assertEqual(status, 404)
        self.assertEqual(json.loads(body)["error"], "not_found")
        status, _, _ = self.harness.request("GET", "/../server.py", headers={"Cookie": cookie})
        self.assertEqual(status, 404)

    def _mutation_headers(self, cookie: str, csrf: str, **extra: str) -> dict[str, str]:
        return {"Cookie": cookie, "Origin": f"http://{self.harness.host}", "X-MVP-CSRF": csrf, **extra}

    def _upload_credentials(self, cookie: str, csrf: str) -> str:
        workbook = credential_xlsx([["Логин", "Пароль"], ["synthetic-user", "SYNTHETIC-SERVER-SECRET"]])
        status, _, body = self.harness.request("POST", "/api/polling/credentials", headers=self._mutation_headers(cookie, csrf, **{"X-File-Name": "synthetic.xlsx", "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}), body=workbook)
        self.assertEqual(status, 200, body)
        payload = json.loads(body)
        self.assertNotIn("SYNTHETIC-SERVER-SECRET", body.decode())
        return payload["sourceSha256"]

    def test_manual_credentials_are_ordered_redacted_and_cleared(self) -> None:
        cookie, csrf = self.harness.session()
        pairs = [{"username": "first", "password": "SYNTHETIC-FIRST-SECRET"}, {"username": "second", "password": "SYNTHETIC-SECOND-SECRET"}]
        body = json.dumps({"pairs": pairs}).encode()
        status, _, response = self.harness.request("POST", "/api/polling/credentials", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=body)
        self.assertEqual(status, 200, response)
        payload = json.loads(response)
        self.assertEqual(payload["summary"]["acceptedCount"], 2)
        self.assertNotIn("SYNTHETIC-FIRST-SECRET", response.decode())
        self.assertEqual(payload["sourceSha256"], hashlib.sha256(body).hexdigest())
        status, _, response = self.harness.request("POST", "/api/polling/credentials", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=json.dumps({"pairs": [pairs[0], pairs[0]]}).encode())
        self.assertEqual(status, 400)
        self.assertNotIn("SYNTHETIC-FIRST-SECRET", response.decode())

    def test_credential_plan_result_ack_and_terminal_clear_contract(self) -> None:
        cookie, csrf = self.harness.session()
        digest = self._upload_credentials(cookie, csrf)
        plan = {"schemaVersion": 3, "scheduledAt": "1970-01-01T00:00:00.000Z", "intervalMinSeconds": 5, "intervalMaxSeconds": 10, "authenticationInputSha256": digest, "managementTasks": [], "devices": [{"ip": "192.0.2.20", "category": "controller", "manufacturer": "Extron", "model": "Synthetic", "pollingSupported": False}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=json.dumps({"planId": "synthetic-plan", "plan": plan, "allowInsecureTls": True}).encode())
        self.assertEqual(status, 202, body)
        job_id = json.loads(body)["jobId"]
        pending = None
        for _ in range(200):
            status, _, body = self.harness.request("GET", f"/api/polling/jobs/{job_id}/result", headers={"Cookie": cookie})
            if status == 200:
                pending = json.loads(body)
                break
            self.assertEqual(status, 204)
            time.sleep(0.005)
        self.assertIsNotNone(pending)
        self.assertEqual(pending["filename"], "192.0.2.20.json")
        self.assertNotIn("SYNTHETIC-SERVER-SECRET", json.dumps(pending))
        status, _, body = self.harness.request("GET", "/api/polling/jobs/active", headers={"Cookie": cookie})
        self.assertEqual(json.loads(body)["activeJobId"], job_id)
        status, _, body = self.harness.request("POST", f"/api/polling/jobs/{job_id}/result/{pending['resultId']}/ack", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=b'{"saved":true}')
        self.assertEqual(status, 200, body)
        final = None
        for _ in range(200):
            status, _, body = self.harness.request("GET", f"/api/polling/jobs/{job_id}", headers={"Cookie": cookie})
            final = json.loads(body)
            if final["status"] == "completed":
                break
            time.sleep(0.005)
        self.assertEqual(final["processed"], 1)
        self.assertEqual(final["unsupported"], 1)
        for _ in range(200):
            status, _, body = self.harness.request("GET", "/api/polling/jobs/active", headers={"Cookie": cookie})
            if json.loads(body)["activeJobId"] is None:
                break
            time.sleep(0.005)
        self.assertIsNone(json.loads(body)["activeJobId"])
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "credentials_required")

    def test_bad_digest_clears_credentials_and_cancel_is_scoped(self) -> None:
        cookie, csrf = self.harness.session()
        self._upload_credentials(cookie, csrf)
        plan = {"schemaVersion": 3, "intervalSeconds": 0, "authenticationInputSha256": "0" * 64, "managementTasks": [], "devices": [{"ip": "192.0.2.30"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "credential_sha_mismatch")
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(json.loads(body)["error"], "credentials_required")
        status, _, body = self.harness.request("POST", "/api/polling/jobs/not-this-session/cancel", headers=self._mutation_headers(cookie, csrf), body=b"")
        self.assertEqual(status, 404)

    def test_invalid_random_interval_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        for bounds in ({"intervalMinSeconds": 10}, {"intervalMinSeconds": 11, "intervalMaxSeconds": 10}, {"intervalMinSeconds": True, "intervalMaxSeconds": 10}):
            with self.subTest(bounds=bounds):
                digest = self._upload_credentials(cookie, csrf)
                plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": [], "devices": [{"ip": "192.0.2.20"}], **bounds}
                status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=json.dumps({"plan": plan}).encode())
                self.assertEqual(status, 400)
                self.assertEqual(json.loads(body)["error"], "plan_invalid")
        digest = self._upload_credentials(cookie, csrf)
        devices = [{"ip": f"192.0.2.{number}", "category": "controller", "manufacturer": "Extron", "model": "IPCP Pro 250"} for number in (10, 20, 30)]
        plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": [], "intervalMinSeconds": 5, "intervalMaxSeconds": 5, "devices": devices}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf, **{"Content-Type": "application/json"}), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "plan_invalid")


    def test_te20_ssh_conflict_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        digest = self._upload_credentials(cookie, csrf)
        plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": ["set_te20_ssh_enabled", "set_te20_ssh_disabled"], "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": {"mode": "single_ip"}, "devices": [{"ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE20"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "plan_invalid")

    def test_huawei_310_answer_mode_invalid_plans_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        base_device = {"ip": "192.0.2.31", "category": "vcs", "manufacturer": "Huawei", "model": "Bar 310"}
        for tasks, selection, devices in (
            (["set_huawei_310_auto_answer_manual"], {"mode": "filters"}, [base_device, {**base_device, "ip": "192.0.2.32", "model": "TE40"}]),
            (["set_huawei_310_auto_answer_manual", "set_huawei_310_auto_answer_automatic"], {"mode": "single_ip"}, [base_device]),
            (["set_huawei_310_auto_answer_manual", "disable_insecure_management_services"], {"mode": "single_ip"}, [base_device]),
            (["set_huawei_310_auto_answer_manual"], {"mode": "single_ip"}, [{**base_device, "model": "Box 610-S"}]),
        ):
            digest = self._upload_credentials(cookie, csrf)
            plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": tasks,
                    "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": selection, "devices": devices}
            status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "legacy_port_action_retired" if "disable_insecure_management_services" in tasks else "plan_invalid")

    def test_polycom_answer_mode_invalid_plans_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        device = {"ip": "192.0.2.31", "category": "vcs", "manufacturer": "Polycom", "model": "RealPresence Group 310"}
        base = {"schemaVersion": 3, "managementTasks": ["set_polycom_group_auto_answer"],
                "targetSource": "sr", "targetSourceSha256": "a" * 64,
                "selection": {"mode": "single_ip"}, "devices": [device]}
        for changed in (
            {"polycomAnswerChanges": {"pointToPoint": None, "multipoint": None}},
            {"polycomAnswerChanges": {"pointToPoint": "dnd", "multipoint": None}},
            {"polycomAnswerChanges": {"pointToPoint": "manual"}},
            {"polycomAnswerChanges": {"pointToPoint": "manual", "multipoint": None},
             "devices": [{**device, "model": "RealPresence Group 550"}]},
            {"polycomAnswerChanges": {"pointToPoint": "manual", "multipoint": None},
             "managementTasks": ["set_polycom_group_auto_answer", "set_te20_auto_answer_manual"]},
        ):
            digest = self._upload_credentials(cookie, csrf)
            plan = {**base, "authenticationInputSha256": digest, **changed}
            status, _, body = self.harness.request("POST", "/api/polling/jobs",
                headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "plan_invalid")

    def test_huawei_300_answer_mode_invalid_plans_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        base_device = {"ip": "192.0.2.31", "category": "vcs", "manufacturer": "Huawei", "model": "Bar 300"}
        for tasks, selection, devices in (
            (["set_huawei_300_auto_answer_manual"], {"mode": "filters"}, [base_device, {**base_device, "ip": "192.0.2.32", "model": "TE40"}]),
            (["set_huawei_300_auto_answer_manual", "set_huawei_300_auto_answer_automatic"], {"mode": "single_ip"}, [base_device]),
            (["set_huawei_300_auto_answer_manual", "set_huawei_310_auto_answer_manual"], {"mode": "single_ip"}, [base_device]),
            (["set_huawei_300_auto_answer_manual"], {"mode": "single_ip"}, [{**base_device, "model": "Box 300-C"}]),
        ):
            digest = self._upload_credentials(cookie, csrf)
            plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": tasks,
                    "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": selection, "devices": devices}
            status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "plan_invalid")

    def test_te20_ntp_invalid_plan_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        for changes in ({"enabled": False, "mode": "manual", "server": None}, {"enabled": None, "mode": None, "server": "bad value"}):
            digest = self._upload_credentials(cookie, csrf)
            plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": ["set_te20_ntp_settings"], "ntpChanges": changes, "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": {"mode": "single_ip"}, "devices": [{"ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE20"}]}
            status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "plan_invalid")

    def test_te20_power_invalid_plan_rejected_before_job_start(self) -> None:
        cookie, csrf = self.harness.session()
        for changes in ({"shutdownRestart": None, "sleepMinutes": 7, "scheduledRestart": None, "restartHour": None, "restartMinute": None}, {"shutdownRestart": None, "sleepMinutes": None, "scheduledRestart": True, "restartHour": None, "restartMinute": None}):
            digest = self._upload_credentials(cookie, csrf)
            plan = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": ["set_te20_power_settings"], "powerChanges": changes, "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": {"mode": "single_ip"}, "devices": [{"ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE20"}]}
            status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "plan_invalid")

    def test_preparatory_parse_errors_clear_previous_credentials(self) -> None:
        cookie, csrf = self.harness.session()
        self._upload_credentials(cookie, csrf)
        status, _, body = self.harness.request("POST", "/api/polling/credentials", headers=self._mutation_headers(cookie, csrf, **{"X-File-Name": "not-xlsx.txt"}), body=b"invalid")
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "credential_file_invalid")
        plan = {"schemaVersion": 3, "authenticationInputSha256": "0" * 64, "managementTasks": [], "devices": [{"ip": "192.0.2.40"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(json.loads(body)["error"], "credentials_required")

        self._upload_credentials(cookie, csrf)
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=b"{")
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "invalid_json")
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": plan}).encode())
        self.assertEqual(json.loads(body)["error"], "credentials_required")

    def test_plan_v3_rejects_old_schema_and_unknown_management_task(self) -> None:
        cookie, csrf = self.harness.session()
        digest = self._upload_credentials(cookie, csrf)
        old_plan = {"schemaVersion": 2, "authenticationInputSha256": digest, "devices": [{"ip": "192.0.2.40"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": old_plan}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "plan_invalid")

        digest = self._upload_credentials(cookie, csrf)
        missing_list_source = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": ["disable_insecure_management_services"], "devices": [{"ip": "192.0.2.40"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": missing_list_source}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "legacy_port_action_retired")

        digest = self._upload_credentials(cookie, csrf)
        unknown_task = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": ["unknown"], "devices": [{"ip": "192.0.2.40"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": unknown_task}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "plan_invalid")

        for action_id in ("set_te20_auto_answer_automatic", "set_te20_auto_answer_manual"):
            digest = self._upload_credentials(cookie, csrf)
            invalid_answer_mode = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": [action_id], "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": {"mode": "filters"}, "devices": [{"ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE20"}, {"ip": "192.0.2.41", "category": "vcs", "manufacturer": "Huawei", "model": "TE40"}]}
            status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": invalid_answer_mode}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "plan_invalid")

        for tasks in (["set_te20_http_open"], ["set_te20_http_open", "set_te20_http_closed"], ["set_te20_telnet_open", "set_te20_auto_answer_manual"]):
            digest = self._upload_credentials(cookie, csrf)
            invalid_ports = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": tasks, "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": {"mode": "filters"}, "devices": [{"ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE20"}]}
            status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": invalid_ports}).encode())
            self.assertEqual(status, 400)
            self.assertEqual(json.loads(body)["error"], "plan_invalid")

        digest = self._upload_credentials(cookie, csrf)
        invalid_auto_update = {"schemaVersion": 3, "authenticationInputSha256": digest, "managementTasks": ["disable_te20_auto_update", "set_te20_http_closed"], "targetSource": "sr", "targetSourceSha256": "a" * 64, "selection": {"mode": "single_ip"}, "devices": [{"ip": "192.0.2.40", "category": "vcs", "manufacturer": "Huawei", "model": "TE20"}]}
        status, _, body = self.harness.request("POST", "/api/polling/jobs", headers=self._mutation_headers(cookie, csrf), body=json.dumps({"plan": invalid_auto_update}).encode())
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"], "plan_invalid")


if __name__ == "__main__":
    unittest.main()
