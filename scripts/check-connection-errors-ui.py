"""Synthetic connection errors; reuse isolated server/auth/fingerprint harness."""
import importlib.util
import hashlib
from pathlib import Path
path=Path(__file__).with_name('check-project-versions-ui.py')
spec=importlib.util.spec_from_file_location('connection_ui_harness',path);harness=importlib.util.module_from_spec(spec);spec.loader.exec_module(harness)


def device(i):
    row=harness.device(i);row['id']=f'connection-{i:06}'
    if i%3==2:row.update(category='vcs',equipmentTypeRaw='device',modelTypeRaw='Video Conference')
    return row


def polls(row,i):
    def case(suffix,day,status):
        return {'id':row['id']+suffix,'deviceId':row['id'],'filename':row['ipNormalized']+'.json','rawSha256':hashlib.sha256((row['id']+suffix).encode()).hexdigest(),'parseStatus':'parsed','matchStatus':'matched','pollStatus':status,'capturedAt':f'2026-12-{day:02}T10:00:00Z','normalizedData':{'ok':False}}
    mode=i%4
    return [case('-auth1',1,'authorization_error'),case('-auth2',2,'authorization_error'),case('-network',3,'network_unreachable')] if mode==0 else [case('-auth',4,'authorization_error')] if mode==1 else [case('-network',4,'network_unreachable')] if mode==2 else [case('-processing',4,'processing_error')]


if __name__=='__main__':harness.main('connection',device,polls)
