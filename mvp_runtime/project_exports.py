"""Ephemeral SQL export scopes. Each SQLite connection stays on its owning thread.

No source/record writes, files of source data, device requests or persistent tokens.
An export ID correlates bounded pages; it grants no access beyond the normal DB gate.
"""
from __future__ import annotations

import json
import queue
import re
import sqlite3
import threading
import time
from concurrent.futures import Future,TimeoutError
from . import project_versions,connection_errors
from .workspace import WorkspaceError

_LOCK=threading.Lock()
_SCOPES={}
MAX_ACTIVE_EXPORTS=2  # Concurrent temporary calculations, never a data/row limit.
IDLE_SECONDS=120


class _Scope:
    def __init__(self,key,signature,model,workspace,revision,filters):
        self.key=key;self.signature=signature;self.model=model;self.workspace=workspace;self.revision=revision;self.filters=filters
        self.jobs=queue.Queue();self.stopped=threading.Event();self.connection=None
        self.thread=threading.Thread(target=self._run,name="project-export-scope",daemon=True);self.thread.start()

    def cancel(self):
        self.stopped.set()
        connection=self.connection
        if connection is not None:
            try:connection.interrupt()
            except sqlite3.Error:pass
        self.jobs.put(None)

    def page(self,page,size):
        future=Future();self.jobs.put((future,page,size))
        try:return future.result(timeout=50)
        except TimeoutError:
            self.cancel();raise WorkspaceError("db_query_timeout")

    def _run(self):
        c=None;meta=None;engine=connection_errors if self.key[2]=='connection' else project_versions
        try:
            while not self.stopped.is_set():
                try:job=self.jobs.get(timeout=IDLE_SECONDS)
                except queue.Empty:break
                if job is None:break
                future,page,size=job;started=time.monotonic()
                try:
                    if c is None:
                        c=self.model.connect(self.workspace);self.connection=c;c.execute("BEGIN")
                        if self.model.revision(c)!=self.revision:raise WorkspaceError("workspace_revision_conflict")
                    c.set_progress_handler(lambda:int(self.stopped.is_set() or time.monotonic()-started>45),10000)
                    if meta is None:
                        meta=engine.prepare_scope(self.model,c,self.filters)
                        engine.freeze_export(c);c.commit()
                    if self.stopped.is_set():raise WorkspaceError("db_export_cancelled")
                    result=engine.export_page(c,meta,page,size)
                    result.update(revision=self.revision,page=page,pageSize=size,elapsedMs=round((time.monotonic()-started)*1000),prepared=True)
                    future.set_result(result)
                except BaseException as error:
                    code=error.code if isinstance(error,WorkspaceError) else "db_query_timeout" if isinstance(error,sqlite3.OperationalError) and getattr(error,"sqlite_errorcode",None)==sqlite3.SQLITE_INTERRUPT else "db_query_failed"
                    future.set_exception(WorkspaceError(code));self.stopped.set()
        finally:
            self.stopped.set();self.connection=None
            if c is not None:c.close()
            while True:
                try:job=self.jobs.get_nowait()
                except queue.Empty:break
                if job is not None and not job[0].done():job[0].set_exception(WorkspaceError("db_export_cancelled"))
            with _LOCK:
                if _SCOPES.get(self.key) is self:_SCOPES.pop(self.key,None)


def _key(model,workspace,filters):
    identifier=filters.get("exportId") if isinstance(filters,dict) else None
    if not isinstance(identifier,str) or not re.fullmatch(r"[A-Za-z0-9._-]{1,120}",identifier):raise WorkspaceError("db_filter_invalid")
    kind=filters.get("analysisKind") or "project"
    if kind not in ("project","firmware","connection"):raise WorkspaceError("db_filter_invalid")
    return (id(model.store),workspace,kind,identifier)


def query(model,workspace,revision,filters,page,size):
    key=_key(model,workspace,filters);values={k:v for k,v in filters.items() if k!="exportId"}
    (connection_errors if key[2]=='connection' else project_versions).filters_for(values)
    signature=json.dumps([key[2],revision,values],ensure_ascii=False,sort_keys=True,separators=(",",":"))
    with _LOCK:
        scope=_SCOPES.get(key)
        if scope is not None and scope.stopped.is_set():scope=None;_SCOPES.pop(key,None)
        if scope is not None and scope.signature!=signature:raise WorkspaceError("db_export_context_changed")
        if scope is None:
            active=sum(not item.stopped.is_set() for item in _SCOPES.values())
            if active>=MAX_ACTIVE_EXPORTS:raise WorkspaceError("db_export_busy")
            scope=_Scope(key,signature,model,workspace,revision,values);_SCOPES[key]=scope
    return scope.page(page,size)


def close(model,workspace,filters):
    key=_key(model,workspace,filters)
    with _LOCK:scope=_SCOPES.pop(key,None)
    if scope is not None:scope.cancel();scope.thread.join(timeout=3)
    return {"closed":True}


def close_for_store(store):
    with _LOCK:
        scopes=[value for key,value in list(_SCOPES.items()) if key[0]==id(store)]
        for value in scopes:_SCOPES.pop(value.key,None)
    for scope in scopes:scope.cancel()
    for scope in scopes:scope.thread.join(timeout=3)
