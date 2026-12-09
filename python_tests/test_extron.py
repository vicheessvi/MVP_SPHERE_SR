from __future__ import annotations

import json
import unittest

from mvp_runtime.adapters.extron import build_web_blocks, extract_resource_uris, poll_extron_device, session_cookie


class ExtronTests(unittest.TestCase):
    def test_collector_restores_version_from_existing_tlp_config_read(self):
        resources={key:"/syntheticResource"+str(index)+"00000000" for index,key in enumerate(("serialNumber","fwVersion","controllerConfig","controllerType","tlpProject"))}
        calls=[]
        def request(options):
            path=options["path"];calls.append(path)
            if path=="/www/index.html":return {"status_code":401,"headers":[],"body":""}
            if path.startswith("/api/login"):return {"status_code":200,"headers":[("Set-Cookie","NortxeSession=synthetic-cookie")],"body":""}
            if path=="/www/main.js":return {"status_code":200,"headers":[],"body":"; ".join(key+": "+repr(uri) for key,uri in resources.items())+"; this.unitInfo"}
            key=next(key for key,uri in resources.items() if path=="/api/swis/resource"+uri)
            value={"serialNumber":"SYNTHETIC","fwVersion":"4.0","controllerType":"Primary Controller","controllerConfig":{},"tlpProject":{"controllerConfig":{"meta":{"uri":resources["controllerConfig"]},"result":{"projfilevers":"0.0.304.0","filename":"Synthetic Project"}}}}[key]
            return {"status_code":200,"headers":[],"body":json.dumps({"meta":{"uri":resources[key]},"result":value})}
        result=poll_extron_device({"ip":"192.0.2.10","category":"child_controller"},[{"username":"synthetic-user","password":"synthetic-only"}],{"request":request})
        self.assertTrue(result["ok"]);self.assertEqual(result["webBlocks"]["Project Info"]["Version"],"0.0.304");self.assertEqual(len(calls),8)

    def test_wrapped_nested_controller_config_preserves_project_version(self):
        nested={"meta":{"uri":"/synthetic-controller-config"},"result":{"projfilevers":"0.0.304.0","filename":"Synthetic Project"}}
        blocks=build_web_blocks({"controllerConfig":{},"tlpProject":{"controllerConfig":nested}},"192.0.2.10",{"controllerConfig":"/synthetic-controller-config"})
        self.assertEqual(blocks["Project Info"].get("Version"),"0.0.304")
        self.assertEqual(blocks["Project Info"]["controllerConfig"]["projfilevers"],"0.0.304")
        wrong=build_web_blocks({"tlpProject":{"controllerConfig":nested}},"192.0.2.10",{"controllerConfig":"/different-selected-resource"})
        self.assertNotIn("Version",wrong["Project Info"])

    def test_meta_result_resources_generate_scalar_hostname_and_model(self) -> None:
        serial_uri="/QUJDREVGR0hJSktMTU5PUA==";host_uri="/aG9zdG5hbWUtc3ludGhldGlj";model_uri="/bW9kZWxuYW1lLXN5bnRoZXRpYw=="
        for name in ("VAC-SYNTHETIC","SYNTHETIC",""):
            calls=[]
            def request(options):
                path=options["path"];calls.append(path)
                if path=="/www/index.html":return {"status_code":401,"headers":[],"body":""}
                if path.startswith("/api/login"):return {"status_code":200,"headers":[("Set-Cookie","NortxeSession=synthetic-cookie")],"body":""}
                if path=="/www/main.js":return {"status_code":200,"headers":[],"body":f"serialNumber: '{serial_uri}'; hostName: '{host_uri}'; modelName: '{model_uri}'; this.unitInfo"}
                uri=next(uri for uri in (serial_uri,host_uri,model_uri) if path.endswith(uri))
                value="SYNTHETIC-SERIAL" if uri==serial_uri else "IPCP Pro 250" if uri==model_uri else name
                return {"status_code":200,"headers":[],"body":json.dumps({"meta":{"uri":uri},"result":value})}
            result=poll_extron_device({"ip":"192.0.2.10"},[{"username":"synthetic-user","password":"synthetic-only"}],{"request":request,"now":lambda:1_700_000_000.0})
            self.assertTrue(result["ok"]);self.assertEqual(len(calls),6)
            self.assertEqual(result["webBlocks"]["Device Info"]["Model"],"IPCP Pro 250")
            self.assertEqual(result["webBlocks"]["LAN Settings"]["Host Name"],name)
            self.assertEqual(result["webBlocks"]["Device Info"]["Host Name"],name)
            self.assertEqual(result["hostName"]["status"],"read" if name else "empty")
            self.assertEqual(result["hostName"]["value"],name)

    def test_explicit_empty_hostname_is_not_replaced_by_fallback(self) -> None:
        blocks=build_web_blocks({"hostName":"","allLan":{"hostname":"VAC-FALLBACK"}},"192.0.2.10")
        self.assertEqual(blocks["LAN Settings"]["Host Name"],"")
        self.assertEqual(blocks["Device Info"]["Host Name"],"")

    def test_hostname_observation_uses_existing_reads_only(self) -> None:
        serial_uri="/QUJDREVGR0hJSktMTU5PUA==";host_uri="/aG9zdG5hbWUtc3ludGhldGlj"
        for host_status in (200,503):
            calls=[]
            def request(options):
                path=options["path"];calls.append(path)
                if path=="/www/index.html":return {"status_code":401,"headers":[],"body":""}
                if path.startswith("/api/login"):return {"status_code":200,"headers":[("Set-Cookie","NortxeSession=synthetic-cookie")],"body":""}
                if path=="/www/main.js":return {"status_code":200,"headers":[],"body":f"serialNumber: '{serial_uri}'; hostName: '{host_uri}'; this.unitInfo"}
                if path.endswith(serial_uri):return {"status_code":200,"headers":[],"body":json.dumps({"value":"SYNTHETIC"})}
                return {"status_code":host_status,"headers":[],"body":json.dumps({"value":""})}
            result=poll_extron_device({"ip":"192.0.2.10"},[{"username":"synthetic-user","password":"synthetic-only"}],{"request":request,"now":lambda:1_700_000_000.0})
            self.assertTrue(result["ok"]);self.assertEqual(len(calls),5)
            self.assertEqual(result["hostName"]["meaning"],"network_hostname")
            self.assertEqual(result["hostName"]["status"],"empty" if host_status==200 else "unavailable")
            self.assertEqual(result["hostName"]["value"],"" if host_status==200 else None)

    def test_meta_uri_mismatch_does_not_change_request_target_or_confirm_name(self) -> None:
        serial_uri="/QUJDREVGR0hJSktMTU5PUA==";host_uri="/aG9zdG5hbWUtc3ludGhldGlj";calls=[]
        def request(options):
            path=options["path"];calls.append(path)
            if path=="/www/index.html":return {"status_code":401,"headers":[],"body":""}
            if path.startswith("/api/login"):return {"status_code":200,"headers":[("Set-Cookie","NortxeSession=synthetic-cookie")],"body":""}
            if path=="/www/main.js":return {"status_code":200,"headers":[],"body":f"serialNumber: '{serial_uri}'; hostName: '{host_uri}'; this.unitInfo"}
            if path.endswith(serial_uri):return {"status_code":200,"headers":[],"body":json.dumps({"result":"SYNTHETIC"})}
            return {"status_code":200,"headers":[],"body":json.dumps({"meta":{"uri":"/synthetic-wrong-resource"},"result":"VAC-SYNTHETIC"})}
        result=poll_extron_device({"ip":"192.0.2.10"},[{"username":"synthetic-user","password":"synthetic-only"}],{"request":request})
        self.assertTrue(result["ok"]);self.assertEqual(len(calls),5)
        self.assertFalse(any("synthetic-wrong-resource" in path for path in calls))
        self.assertEqual(result["hostName"]["status"],"unavailable")
        self.assertIsNone(result["hostName"]["value"])

    def test_resource_discovery_requires_unambiguous_safe_uris(self) -> None:
        one = "/QUJDREVGR0hJSktMTU5PUA=="
        two = "/YWJjZGVmZ2hpamtsbW5vcA=="
        found = extract_resource_uris(f"serialNumber: '{one}'; fwVersion: '{two}'; this.unitInfo")
        self.assertEqual(found["resources"], {"fwVersion": two, "serialNumber": one})
        ambiguous = extract_resource_uris(f"serialNumber: '{one}' serialNumber: '{two}'")
        self.assertNotIn("serialNumber", ambiguous["resources"])

    def test_projection_preserves_project_firmware_and_status_contract(self) -> None:
        blocks = build_web_blocks({
            "modelName": "Synthetic Extron",
            "serialNumber": "SYNTHETIC",
            "fwVersion": "3.05.0000-b001 *(build - Fri, 01 Jan 2021 00:00:00 UTC)",
            "uptime": 90061,
            "controllerConfig": {"filename": "Project", "projfilevers": "0.0.303.0", "cdate": "21.07.2024", "rdate": "07.07.2026", "cfgapp": "GS", "cfgappvers": "2.22.0.4"},
            "allLan": {"ipAddress": "192.0.2.10", "macAddress": "00:00:00:00:00:00"},
        }, "192.0.2.10")
        self.assertEqual(blocks["Project Info"]["Version"], "0.0.303")
        self.assertEqual(blocks["Project Info"]["Saved with"], "GS 2.22.0.4")
        self.assertEqual(blocks["Device Status"]["Uptime"], "1d 1h 1m 1s")
        self.assertIn("Last Updated", blocks["Firmware"])

    def test_login_discovery_and_resources_are_https_contract_only(self) -> None:
        serial_uri = "/QUJDREVGR0hJSktMTU5PUA=="
        firmware_uri = "/YWJjZGVmZ2hpamtsbW5vcA=="
        uptime_uri = "/dXB0aW1lLXN5bnRoZXRpYw=="
        calls: list[dict] = []

        def request(options: dict) -> dict:
            calls.append(options)
            if options["path"] == "/www/index.html":
                return {"status_code": 401, "headers": [], "body": "synthetic login page"}
            if options["path"].startswith("/api/login"):
                self.assertEqual(options["headers"]["Referer"], "https://192.0.2.10/www/")
                self.assertIn("Mozilla/5.0", options["headers"]["User-Agent"])
                return {"status_code": 200, "headers": [("Set-Cookie", "NortxeSession=synthetic-cookie; Secure")], "body": ""}
            if options["path"] == "/www/main.js":
                return {"status_code": 200, "headers": [], "body": f"serialNumber: '{serial_uri}'; fwVersion: '{firmware_uri}'; uptime: '{uptime_uri}'; this.unitInfo"}
            values = {f"/api/swis/resource{serial_uri}": "SYNTHETIC-SERIAL", f"/api/swis/resource{firmware_uri}": "1.0.0", f"/api/swis/resource{uptime_uri}": 90061}
            return {"status_code": 200, "headers": [], "body": json.dumps({"value": values[options["path"]]})}

        result = poll_extron_device(
            {"ip": "192.0.2.10", "allowInsecureTls": True},
            [{"username": "synthetic-user", "password": "SYNTHETIC-PASSWORD"}],
            {"request": request, "now": lambda: 1_700_000_000.0},
        )
        self.assertTrue(result["ok"])
        self.assertTrue(result["webInterface"]["insecureTls"])
        self.assertEqual(result["webBlocks"]["Device Info"]["Serial Number"], "SYNTHETIC-SERIAL")
        self.assertEqual(result["uptimeObservedAt"], "2023-11-14T22:13:20.000Z")
        self.assertEqual([item["path"] for item in calls[:3]], ["/www/index.html", "/api/login?rnd=1700000000000", "/www/main.js"])
        self.assertTrue(all(item["reject_unauthorized"] is False for item in calls))
        self.assertTrue(all(item["headers"].get("Referer") == "https://192.0.2.10/www/" for item in calls))
        self.assertNotIn("SYNTHETIC-PASSWORD", json.dumps(result))

    def test_authorization_failure_and_cookie_parser_are_safe(self) -> None:
        self.assertEqual(session_cookie([("set-cookie", "x=1"), ("Set-Cookie", "NortxeSession=abc; HttpOnly")]), "NortxeSession=abc")
        result = poll_extron_device(
            {"ip": "192.0.2.11"},
            [{"username": "u", "password": "p"}],
            {"request": lambda _options: {"status_code": 401, "headers": [], "body": "sensitive body"}},
        )
        self.assertEqual(result["safeError"], "authorization_failed")
        self.assertNotIn("sensitive", json.dumps(result))


if __name__ == "__main__":
    unittest.main()
