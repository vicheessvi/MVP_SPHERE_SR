"""Synthetic all-category firmware UI/scale; shared isolated server harness."""
import importlib.util
import hashlib
from pathlib import Path
path=Path(__file__).with_name("check-project-versions-ui.py")
spec=importlib.util.spec_from_file_location("project_ui_harness",path);harness=importlib.util.module_from_spec(spec);spec.loader.exec_module(harness)


def device(i):
    categories=("controller","child_controller","vcs","panel","switch","matrix_switch","scaler","audio_processor","other")
    category=categories[i%len(categories)]
    return {"id":f"firmware-{i:06}","nameRaw":"=1+1" if not i else f"Synthetic {i:06}","category":category,"manufacturerRaw":"Synthetic","modelRaw":"Model "+"ABC"[i%3],"domain":"Domain-A" if i%2==0 else "Domain-B","locationId":f"loc-{i%4}","ipNormalized":f"198.18.{i//250}.{i%250+1}","macRaw":"02-00-"+"-".join(f"{byte:02X}" for byte in i.to_bytes(4,"big")),"inCurrentSr":True,
        **({"equipmentTypeRaw":"controller"} if category=="controller" else {"equipmentTypeRaw":"Дочернее устройство","modelTypeRaw":"Контроллер"} if category=="child_controller" else {})}


def polls(row,i):
    mode=i%6
    if mode==5:return []
    def observation(suffix,day,value,ok=True):
        if i%4==0 and value is not None:value={"meta":{"uri":"/synthetic-firmware"},"result":value}
        return {"id":row["id"]+suffix,"deviceId":row["id"],"filename":row["ipNormalized"]+".json","rawSha256":hashlib.sha256((row["id"]+suffix).encode()).hexdigest(),"parseStatus":"parsed","matchStatus":"matched","pollStatus":"success" if ok else "processing_error","capturedAt":"2026-12-08T10:00:00Z","observationAt":f"2026-12-{day:02}T10:00:00Z","observationAtSource":"payload_captured_at","normalizedData":{"ok":ok,"webBlocks":{"Firmware":{"Version":value},"Device Info":{"ignored":"x"*1024}}}}
    old={0:"1.0",1:"3.0",3:"5.0",4:"6.0"}.get(mode)
    value={0:"2.0 (build 1)",1:"3.0",2:"4.5.6.0"}.get(mode)
    if not i:value="=1+1"
    return ([] if mode==2 else [observation("-old",1,old)])+[observation("-new",4,value,mode!=3 and i!=18)]


if __name__=="__main__":harness.main("firmware",device,polls)
