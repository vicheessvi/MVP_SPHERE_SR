"""Synthetic connection-case analytics; no user DB or device connections."""
import json
import shutil
import subprocess
import unittest
from contextlib import closing
from python_tests import test_firmware_versions as fixtures
from mvp_runtime.workspace import WorkspaceError
from mvp_runtime import connection_errors


class ConnectionErrorTests(unittest.TestCase):
    setUp=fixtures.FirmwareViewTests.setUp
    poll=staticmethod(fixtures.FirmwareViewTests.poll)
    revision=fixtures.FirmwareViewTests.revision
    publish=fixtures.FirmwareViewTests.publish

    @staticmethod
    def error(key,device,day,status="authorization_error"):
        value=fixtures.FirmwareViewTests.poll(key,device,day,None,False);value["pollStatus"]=status
        return value

    def seed(self):
        rows=[self.error("a1","0",1),self.error("a2","0",2),self.error("a3","0",3,"network_unreachable"),self.error("b1","1",4,"network_unreachable"),self.error("skip","2",4,"processing_error"),self.error("unmatched","2",4)]
        rows[-1]["matchStatus"]="unmatched"
        unknown=self.error("unknown-date","3",1);unknown.pop("observationAt");unknown.pop("capturedAt");rows.append(unknown)
        self.publish(rows);self.errors=rows

    def view(self,filters=None,page=0,size=50):
        return self.model.view(self.workspace,self.revision(),"connection-analytics",filters or {},page,size)

    def test_grouping_units_period_and_other_errors(self):
        self.seed();data=self.view();self.assertEqual((data["total"],data["matchedDevices"],data["cases"]),(4,3,5))
        self.assertEqual(data["summary"]["cohorts"],{"auth_only":1,"network_only":1,"both":1})
        rows={(r["id"],r["status"]):r for r in data["rows"]};self.assertEqual(rows["0","authorization_error"]["cases"],2)
        self.assertEqual(rows["3","authorization_error"]["lastAt"],"")
        data=self.view({"period":"custom","dateFrom":"2026-12-02","dateTo":"2026-12-03"})
        self.assertEqual((data["total"],data["matchedDevices"],data["cases"]),(2,1,2))
        self.assertEqual(self.view({"status":"authorization_error"})["matchedDevices"],2)
        self.assertEqual(self.view({"cohort":"both"})["matchedDevices"],1)

    def test_all_nine_options_filters_and_validation(self):
        self.seed()
        values={"deviceId":"0","model":"Model 0","ip":"192.0.2.1","lastDate":"2026-12-02","status":"authorization_error","cases":"2","locationId":"room","address":"Synthetic address","mac":"02-00-00-00-00-01"}
        for column,value in values.items():
            data=self.model.view(self.workspace,self.revision(),"connection-column-options",{"column":column},0,1)
            self.assertLessEqual(len(data["options"]),1);self.assertGreater(data["total"],0)
            self.assertTrue(self.view({column:value})["rows"],column)
        self.assertEqual(self.view({"minCases":"2"})["cases"],2)
        for filters in ({"column":"payload"},{"cases":"-1"},{"minCases":"3","maxCases":"2"},{"status":"processing_error"},{"lastDate":"2026-99-99"}):
            with self.assertRaises(WorkspaceError):self.model.view(self.workspace,self.revision(),"connection-column-options",filters)

    def test_export_isolation_revision_and_immutable_sources(self):
        self.seed()
        with closing(self.model.connect(self.workspace)) as c:before=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
        rev=self.revision();filters={"exportId":"shared-id","asOf":"2026-12-09T10:00:00Z"}
        first=self.model.view(self.workspace,rev,"connection-export",filters,0,1);self.assertEqual(first["total"],4);self.assertIn("mac",first["rows"][0]);self.assertIn("filename",first["rows"][0])
        self.model.view(self.workspace,rev,"firmware-export",filters,0,1)
        self.model.view(self.workspace,rev,"firmware-export-close",filters)
        self.assertEqual(self.model.view(self.workspace,rev,"connection-export",filters,1,1)["total"],4)
        self.assertTrue(self.model.view(self.workspace,rev,"connection-export-verify",filters)["verified"])
        with closing(self.model.connect(self.workspace)) as c:after=[tuple(r) for r in c.execute("SELECT key,payload,checksum FROM rm_records ORDER BY label,key")]
        self.assertEqual(before,after)
        self.publish([self.error("later","0",7)])
        with self.assertRaises(WorkspaceError):self.model.view(self.workspace,rev,"connection-export-verify",filters)
        self.assertTrue(self.model.view(self.workspace,rev,"connection-export-close",filters)["closed"])

    @unittest.skipUnless(shutil.which("node"),"Node is dev only")
    def test_reference_parity_and_index(self):
        self.seed();data={"devices":self.devices,"locations":[{"id":"room","name":"Synthetic room","address":"Synthetic address"}],"pollingResults":self.errors}
        for filters in ({},{"cohort":"both"},{"cases":"2"},{"domain":"a"},{"period":"custom","dateFrom":"2026-12-02","dateTo":"2026-12-03"}):
            f={**filters,"asOf":"2026-12-09T10:00:00Z"};sql=self.view(f)
            script="let s='';process.stdin.on('data',x=>s+=x).on('end',()=>{let x=JSON.parse(s);process.stdout.write(JSON.stringify(require('./runtime/connection-errors-audit').buildView(x.data,{filters:x.filters})));});"
            js=json.loads(subprocess.run(["node","-e",script],input=json.dumps({"data":data,"filters":f}),capture_output=True,text=True,check=True).stdout)
            self.assertEqual([sql[k] for k in ("total","matchedDevices","cases","summary")],[js[k] for k in ("total","matchedDevices","cases","summary")])
            self.assertEqual([(r["id"],r["status"],r["cases"],r["lastAt"]) for r in sql["rows"]],[(r["id"],r["status"],r["cases"],r["lastAt"]) for r in js["rows"]])
        with closing(self.model.connect(self.workspace)) as c:
            plan=" ".join(str(tuple(r)) for r in c.execute("EXPLAIN QUERY PLAN SELECT key FROM rm_records INDEXED BY rm_idx_connection_cases WHERE label='pollingResults' AND status IN ('authorization_error','network_unreachable') AND device=?",("0",)))
            self.assertIn("rm_idx_connection_cases",plan)

    def test_operational_status_priority_time_basis_and_provenance(self):
        rows=[self.error('early','0',2),self.error('z-strong','0',3),self.error('a-strong','0',3),self.error('ignored','1',4)]
        rows[1]['capturedAt']='2026-12-01T10:00:00Z';rows[1]['sourceRelativePath']='Synthetic/strong.json'
        rows[2]['capturedAt']='2026-12-08T10:00:00Z'
        rows[3]['operationalStatus']='processing_error'
        self.publish(rows);result=self.view();self.assertEqual(result['total'],1)
        row=result['rows'][0];self.assertEqual(row['cases'],3);self.assertEqual(row['snapshotId'],'z-strong');self.assertEqual(row['filename'],'Synthetic/strong.json');self.assertEqual(row['timeBasis'],'payload_observation');self.assertEqual(row['lastAt'],'2026-12-03T10:00:00.000Z')
        self.assertEqual(self.view({'period':'custom','dateFrom':'2026-12-03','dateTo':'2026-12-03'})['cases'],2)

    def test_replacement_does_not_inherit_history_or_rebind_by_ip(self):
        self.seed();replacement={**self.devices[0],'id':'replacement'}
        token=self.model.begin(self.workspace,self.revision(),'sr')['token']
        self.model.batch(self.workspace,token,'inventoryDevices',[{**self.devices[0],'inCurrentSr':False},*self.devices[1:],replacement])
        self.model.batch(self.workspace,token,'locations',[{'id':'room','name':'Synthetic room','address':'Synthetic address'}]);self.model.finish(self.workspace,token)
        result=self.view();self.assertEqual(result['matchedDevices'],2);self.assertFalse(any(r['id'] in ('0','replacement') for r in result['rows']))

    def test_large_header_lists_literal_search_and_bounded_facets(self):
        rows=[{**self.devices[0],'id':'many-'+str(i),'modelRaw':f'Synthetic {i:03}','nameRaw':'Same name'} for i in range(125)]
        with closing(self.model.connect(self.workspace)) as c,c:
            self.model.put(c,'inventoryDevices',rows);self.model.put(c,'pollingResults',[self.error('case-'+r['id'],r['id'],4) for r in rows])
        revision=self.revision();first=self.model.view(self.workspace,revision,'connection-column-options',{'column':'deviceId'},0,100);second=self.model.view(self.workspace,revision,'connection-column-options',{'column':'deviceId'},1,100)
        self.assertEqual((len(first['options']),len(second['options'])),(100,25));self.assertTrue(first['hasNext']);self.assertEqual(len({r['value'] for r in first['options']+second['options']}),125)
        self.assertEqual(self.model.view(self.workspace,revision,'connection-column-options',{'column':'model','columnSearch':'%_'})['total'],0)
        facets=self.model.view(self.workspace,revision,'connection-facets',{'model':'synthetic 124'})
        self.assertEqual(len(facets['models']),100);self.assertEqual(facets['selected']['model'],'synthetic 124');self.assertIn('synthetic 124',[r['value'] for r in facets['models']])
