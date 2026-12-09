"""Development-only projection compatibility check against an explicitly supplied SQLite library.

No installed runtime/DB changes. Uses only synthetic in-memory records.
"""
import argparse
import ctypes
import json
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from mvp_runtime import project_versions,hostname_audit


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--sqlite-library',required=True);args=parser.parse_args()
    library=Path(args.sqlite_library).resolve(strict=True);lib=ctypes.CDLL(str(library));pointer=ctypes.c_void_p
    lib.sqlite3_open.argtypes=[ctypes.c_char_p,ctypes.POINTER(pointer)];lib.sqlite3_open.restype=ctypes.c_int
    lib.sqlite3_close.argtypes=[pointer];lib.sqlite3_close.restype=ctypes.c_int
    lib.sqlite3_errmsg.argtypes=[pointer];lib.sqlite3_errmsg.restype=ctypes.c_char_p
    lib.sqlite3_libversion.restype=ctypes.c_char_p
    lib.sqlite3_exec.argtypes=[pointer,ctypes.c_char_p,pointer,pointer,pointer];lib.sqlite3_exec.restype=ctypes.c_int
    result_callback=ctypes.CFUNCTYPE(ctypes.c_int,pointer,ctypes.c_int,ctypes.POINTER(ctypes.c_char_p),ctypes.POINTER(ctypes.c_char_p))
    function_callback=ctypes.CFUNCTYPE(None,pointer,ctypes.c_int,ctypes.POINTER(pointer))
    lib.sqlite3_result_int.argtypes=[pointer,ctypes.c_int]
    lib.sqlite3_create_function_v2.argtypes=[pointer,ctypes.c_char_p,ctypes.c_int,ctypes.c_int,pointer,function_callback,pointer,pointer,pointer]
    lib.sqlite3_create_function_v2.restype=ctypes.c_int
    signatures={
        'sqlite3_prepare_v2':([pointer,ctypes.c_char_p,ctypes.c_int,ctypes.POINTER(pointer),pointer],ctypes.c_int),
        'sqlite3_bind_text':([pointer,ctypes.c_int,ctypes.c_char_p,ctypes.c_int,pointer],ctypes.c_int),
        'sqlite3_step':([pointer],ctypes.c_int),'sqlite3_finalize':([pointer],ctypes.c_int),
        'sqlite3_column_count':([pointer],ctypes.c_int),'sqlite3_column_type':([pointer,ctypes.c_int],ctypes.c_int),
        'sqlite3_column_name':([pointer,ctypes.c_int],ctypes.c_char_p),'sqlite3_column_text':([pointer,ctypes.c_int],ctypes.c_char_p),
    }
    for name,(argtypes,restype) in signatures.items():getattr(lib,name).argtypes=argtypes;getattr(lib,name).restype=restype
    db=pointer();assert lib.sqlite3_open(b':memory:',ctypes.byref(db))==0
    def execute(sql):
        rows=[]
        @result_callback
        def capture(_,count,values,columns):
            rows.append({columns[i].decode():values[i].decode() if values[i] is not None else None for i in range(count)})
            return 0
        code=lib.sqlite3_exec(db,sql.encode(),ctypes.cast(capture,pointer),None,None)
        if code:raise RuntimeError('Synthetic SQLite '+lib.sqlite3_libversion().decode()+': '+lib.sqlite3_errmsg(db).decode())
        return rows
    def execute_bound(sql,parameters):
        statement=pointer();code=lib.sqlite3_prepare_v2(db,sql.encode(),-1,ctypes.byref(statement),None)
        if code:raise RuntimeError(lib.sqlite3_errmsg(db).decode())
        try:
            for index,value in enumerate(parameters,1):assert lib.sqlite3_bind_text(statement,index,value.encode(),-1,pointer(-1))==0
            rows=[]
            while True:
                code=lib.sqlite3_step(statement)
                if code==101:return rows
                if code!=100:raise RuntimeError(lib.sqlite3_errmsg(db).decode())
                rows.append({lib.sqlite3_column_name(statement,i).decode():None if lib.sqlite3_column_type(statement,i)==5 else lib.sqlite3_column_text(statement,i).decode() for i in range(lib.sqlite3_column_count(statement))})
        finally:lib.sqlite3_finalize(statement)
    @function_callback
    def force_narrow(context,argc,argv):lib.sqlite3_result_int(context,0)
    assert lib.sqlite3_create_function_v2(db,b'project_fast_values',2,1|0x800,None,force_narrow,None,None,None)==0
    try:
        execute('CREATE TABLE rm_records(payload TEXT,status TEXT,key TEXT,device TEXT,label TEXT,stamp TEXT,project TEXT,fw TEXT)')
        record={'parseStatus':'parsed','matchStatus':'matched','normalizedData':{'ok':False,'webBlocks':{'Project Info':{'TLP Project':{'controllerConfig':{'meta':{},'result':{'projfilevers':'0.0.304.0'}}}},'Firmware':{'Version':'4.0'}}}}
        execute("INSERT INTO rm_records VALUES('"+json.dumps(record).replace("'","''")+"','processing_error','test-record','test-device','pollingResults','2026-12-09T10:00:00Z','','')")
        class IndexTarget:
            def execute(self,sql):return execute(sql)
        hostname_audit.init_indexes(IndexTarget())
        for kind in ('project','firmware'):
            sql='SELECT '+project_versions._compact_sql('r',kind)+' FROM rm_records r'
            document=next(iter(execute(sql)[0].values()));assessed=project_versions._assess_evidence(document,kind)
            assert assessed['currentVersion']==('0.0.304' if kind=='project' else '4.0')
            for start,end in ((False,False),(True,True)):
                query=project_versions._record_query(start,end,True,kind)
                parameters=['test-device']+(['2026-12-01T00:00:00Z'] if start else [])+(['2026-12-31T00:00:00Z'] if end else [])
                rows=execute_bound(query,parameters);assert len(rows)==1
                assert project_versions._assess_evidence(rows[0]['evidence'],kind)['currentVersion']==assessed['currentVersion']
            print(json.dumps({'sqlite':lib.sqlite3_libversion().decode(),'kind':kind,'projectionBytes':len(sql),'prepared':True,'actualVersionVerified':True,'fullRecordQueryAndPeriod':True}),flush=True)
    finally:assert lib.sqlite3_close(db)==0


if __name__=='__main__':main()
