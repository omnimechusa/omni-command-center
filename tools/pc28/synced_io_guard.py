"""Scoped PC filesystem guard. Normal published-feed volume is LOG ONLY.

No global sitecustomize/task changes. Install in an explicit job process only.
Raw/cache/backup destinations or copies into a sync root fail before creation.
Explicit launcher integration redirects adjacent temporary/backup artifacts to
the job's local C:/OmniAgent storage; final published bytes/paths are unchanged.
"""
from __future__ import annotations
import argparse
import builtins
import contextlib
import hashlib
import io
import inspect
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import sys
import tempfile
import threading
import uuid
from datetime import datetime,timezone

FILE_LIMIT=500
BYTE_LIMIT=200_000_000
LOCAL_ROOT=Path('C:/OmniAgent')
_OPEN=builtins.open
_OS_OPEN=os.open
_OS_WRITE=os.write
_OS_CLOSE=os.close
_MKDIR=os.mkdir
_REPLACE=os.replace
_RENAME=os.rename
_COPYFILE=shutil.copyfile
_COPYTREE=shutil.copytree


class SyncedCopyRefused(RuntimeError):pass


def normal(path):
    return os.path.normcase(os.path.realpath(os.fspath(path)))


def within(path,root):
    try:return os.path.commonpath([normal(path),normal(root)])==normal(root)
    except (ValueError,TypeError,OSError):return False


def default_sync_roots():
    roots=[Path(v) for k,v in os.environ.items() if k.casefold().startswith('onedrive') and v]
    roots.append(Path.home()/'Omni Mechanical Inc')
    return list(dict.fromkeys(normal(p) for p in roots))


def category(path):
    """Reserved artifact components, not payload/schema/content inspection."""
    for part in (*Path(path).parts,*Path(path).resolve().parts):
        p=part.casefold()
        if re.fullmatch(r'(?:raw\d*|cache\d*|\.cache|__pycache__|backup\d*|backups|temp|tmp|working)(?:[-_.].*)?',p):return 'raw_cache_working'
        if p.endswith(('.bak','.backup','.old','.orig','~')) or re.search(r'\.(?:bak|backup)[.-]',p):return 'backup'
    return None


def temporary_name(path):
    name=Path(path).name.casefold()
    return name.endswith(('.tmp','.temp','.pending')) or name.startswith(('.feed28-','~$'))


class Guard:
    def __init__(self,job,sync_roots=None,local_root=LOCAL_ROOT,run_id=None,redirect_artifacts=False):
        self.job=re.sub(r'[^A-Za-z0-9_.-]+','-',str(job)).strip('.-')[:100]
        if not self.job:raise ValueError('A nonempty job identity is required')
        self.roots=[Path(p).resolve() for p in (default_sync_roots() if sync_roots is None else sync_roots)]
        self.local=Path(local_root).resolve()
        # Test roots must also be under the explicitly approved local C root.
        if not within(self.local,LOCAL_ROOT) or any(within(self.local,p) for p in self.roots):raise ValueError('Guard work/log/TEMP root must be local C:/OmniAgent outside sync')
        self.run_id=run_id or uuid.uuid4().hex
        if not re.fullmatch(r'[A-Za-z0-9_-]{1,100}',self.run_id):raise ValueError('Invalid run identity')
        self.home=self.local/'synced-io'/self.job
        self.temp=self.home/'temp'/self.run_id
        self.backups=self.home/'backups'/self.run_id
        self.log=self.local/'logs/synced-io-guard.jsonl'
        self.redirect_artifacts=redirect_artifacts
        self.aliases={};self.new=set();self.total_bytes=0;self.paths=set();self.warned=set()
        self.thread=threading.RLock();self.count_context=threading.local();self.fds={};self.temporary_outputs=set()

    def synced(self,path):
        if isinstance(path,int):return False
        return any(within(path,root) for root in self.roots)

    def event(self,event,path,**extra):
        row={'at':datetime.now(timezone.utc).isoformat(),'job':self.job,'runId':self.run_id,
             'event':event,'path':str(path),'newFiles':len(self.new),'publishedBytes':self.total_bytes,**extra}
        try:
            self.log.parent.mkdir(parents=True,exist_ok=True)
            fd=_OS_OPEN(self.log,os.O_WRONLY|os.O_CREAT|os.O_APPEND,0o600)
            try:_OS_WRITE(fd,(json.dumps(row,separators=(',',':'))+'\n').encode('utf-8'))
            finally:_OS_CLOSE(fd)
        except OSError:
            # A log failure must not convert the normal-feed LOG ONLY policy to
            # a publishing outage. No payloads/credentials go to this fallback.
            sys.stderr.write('synced_io_guard log unavailable: '+json.dumps(row)+'\n')
        return row

    def refuse(self,path,reason):
        self.event('refused',path,reason=reason)
        raise SyncedCopyRefused('job='+self.job+' refused '+reason+' at '+str(path))

    def read_path(self,path):
        if isinstance(path,int):return path
        return self.aliases.get(normal(path),path)

    def destination(self,path,source=None,artifact=False):
        if isinstance(path,int):return path
        original=Path(path)
        if not self.synced(original):
            adjacent_backup=category(original)=='backup' and category(original.parent) is None
            adjacent_temp=temporary_name(original) and category(original.parent) is None
            if self.redirect_artifacts and artifact and (adjacent_backup or adjacent_temp) and not within(original,LOCAL_ROOT):
                folder=self.backups if adjacent_backup else self.temp
                target=folder/hashlib.sha256(normal(original).encode()).hexdigest()[:20]/original.name
                self.aliases[normal(original)]=target
                target.parent.mkdir(parents=True,exist_ok=True)
                self.event('artifact_redirected',original,localPath=str(target))
                return target
            if (category(original) or temporary_name(original) or (source is not None and category(source))) and not within(original,LOCAL_ROOT):
                self.refuse(original,'working_artifact_outside_local_Croot')
            return original
        kind=category(original)
        # Only explicitly integrated adjacent artifact handling redirects. A raw
        # directory copy is always refused, never silently redirected/published.
        adjacent_backup=kind=='backup' and category(original.parent) is None
        temp=temporary_name(original) and category(original.parent) is None
        if self.redirect_artifacts and artifact and (adjacent_backup or temp):
            folder=self.backups if adjacent_backup else self.temp
            target=folder/hashlib.sha256(normal(original).encode()).hexdigest()[:20]/original.name
            self.aliases[normal(original)]=target
            target.parent.mkdir(parents=True,exist_ok=True)
            self.event('artifact_redirected',original,localPath=str(target))
            return target
        if kind or temporary_name(original):self.refuse(original,kind or 'temporary')
        if source is not None and category(source):self.refuse(original,'raw_cache_backup_source')
        return original

    def observed(self,path,count,new=False,sync_key=None):
        if getattr(self.count_context,'suppressed',0):return
        if sync_key is None:
            if not self.synced(path):return
            sync_key=normal(path)
        with self.thread:
            key=sync_key
            self.paths.add(key)
            if new:self.new.add(key)
            self.total_bytes+=max(0,int(count))
            for code,hit in [('new_files_gt_500',len(self.new)>FILE_LIMIT),('bytes_gt_200MB',self.total_bytes>BYTE_LIMIT)]:
                if hit and code not in self.warned:
                    self.warned.add(code);self.event('bulk_observed_log_only',path,threshold=code,blocked=False)

    def copy(self,source,target,**kwargs):
        if Path(target).is_dir():target=Path(target)/Path(source).name
        actual=self.destination(target,source=source,artifact=True)
        # Checking source/destination precedes any target directory/file creation.
        existed=Path(actual).exists()
        with self.no_count():result=_COPYFILE(self.read_path(source),actual,**kwargs)
        self.observed(actual,Path(actual).stat().st_size,new=not existed)
        return result

    @contextlib.contextmanager
    def no_count(self):
        self.count_context.suppressed=getattr(self.count_context,'suppressed',0)+1
        try:yield
        finally:self.count_context.suppressed-=1

    @contextlib.contextmanager
    def install(self):
        guard=self
        originals={name:getattr(os,name) for name in ('open','write','close','mkdir','replace','rename')}
        old_builtin,old_io=builtins.open,io.open
        old_copyfile,old_copytree=shutil.copyfile,shutil.copytree
        old_copy,old_copy2=shutil.copy,shutil.copy2
        old_temp=tempfile.tempdir
        old_temps={name:getattr(tempfile,name) for name in ('mkstemp','mkdtemp','NamedTemporaryFile','TemporaryDirectory')}
        old_env={k:os.environ.get(k) for k in ('TEMP','TMP','TMPDIR')}
        self.temp.mkdir(parents=True,exist_ok=True)

        class Writer:
            def __init__(self,stream,path,new,key):self.stream=stream;self.path=path;self.new=new;self.key=key
            def write(self,data):
                result=self.stream.write(data)
                size=len(data[:result].encode(self.stream.encoding or 'utf-8',errors=self.stream.errors or 'strict')) if isinstance(data,str) else result
                guard.observed(self.path,size,new=self.new,sync_key=self.key);self.new=False
                return result
            def writelines(self,lines):
                for line in lines:self.write(line)
            def __enter__(self):self.stream.__enter__();return self
            def __exit__(self,*a):return self.stream.__exit__(*a)
            def __iter__(self):return iter(self.stream)
            def __next__(self):return next(self.stream)
            def __getattr__(self,k):return getattr(self.stream,k)

        def opening(native,file,mode='r',*args,**kwargs):
            writing=any(c in mode for c in 'wax+')
            path=guard.destination(file,artifact=True) if writing else guard.read_path(file)
            existed=True if isinstance(path,int) else Path(path).exists()
            stream=native(path,mode,*args,**kwargs)
            if writing:
                fd_entry=guard.fds.get(path) if isinstance(path,int) else None
                target=fd_entry[0] if fd_entry else path
                # Local gzip/json/cache streams MUST remain native: millions of
                # tiny writes must not resolve paths or enter accounting hooks.
                if fd_entry or guard.synced(target):
                    key=fd_entry[1] if fd_entry else normal(target)
                    guard.observed(target,0,new=not existed,sync_key=key)
                    return Writer(stream,target,not existed,key)
            return stream
        def builtin_open(file,mode='r',*a,**kw):return opening(old_builtin,file,mode,*a,**kw)
        def io_open(file,mode='r',*a,**kw):return opening(old_io,file,mode,*a,**kw)
        def os_open(path,flags,*a,**kw):
            writing=bool(flags&(os.O_WRONLY|os.O_RDWR|os.O_CREAT|os.O_TRUNC|os.O_APPEND))
            if kw.get('dir_fd') is not None and writing:raise SyncedCopyRefused('Directory-relative writes require explicit absolute guard integration')
            actual=guard.destination(path,artifact=True) if writing else guard.read_path(path)
            existed=Path(actual).exists();fd=originals['open'](actual,flags,*a,**kw)
            if writing and guard.synced(actual):
                key=normal(actual);guard.fds[fd]=(actual,key)
                guard.observed(actual,0,new=not existed,sync_key=key)
            return fd
        def os_write(fd,data):
            size=originals['write'](fd,data)
            if fd in guard.fds:
                target,key=guard.fds[fd];guard.observed(target,size,sync_key=key)
            return size
        def os_close(fd):
            guard.fds.pop(fd,None);return originals['close'](fd)
        def mkdir(path,*a,**kw):
            if kw.get('dir_fd') is not None:raise SyncedCopyRefused('Directory-relative mkdir requires explicit absolute guard integration')
            return originals['mkdir'](guard.destination(path),*a,**kw)
        def relocate(native,source,target,*a,**kw):
            if kw.get('src_dir_fd') is not None or kw.get('dst_dir_fd') is not None:raise SyncedCopyRefused('Directory-relative rename requires explicit guard integration')
            actual_source=guard.read_path(source)
            own_stage=within(actual_source,guard.temp) and (temporary_name(actual_source) or normal(source) in guard.aliases or normal(actual_source) in guard.temporary_outputs)
            actual_target=guard.destination(target,source=None if own_stage else actual_source,artifact=True)
            existed=Path(actual_target).exists()
            size=Path(actual_source).stat().st_size if Path(actual_source).is_file() else 0
            result=native(actual_source,actual_target,*a,**kw)
            guard.observed(actual_target,size,new=not existed)
            return result
        def copytree(source,target,*a,**kw):
            guard.destination(target,source=source)
            if guard.synced(target):
                for folder,dirs,files in os.walk(source):
                    for name in [*dirs,*files]:
                        item=Path(folder)/name
                        guard.destination(Path(target)/item.relative_to(source),source=item)
            return old_copytree(source,target,*a,**kw)
        def copied(source,target,follow_symlinks=True,metadata=False):
            if Path(target).is_dir():target=Path(target)/Path(source).name
            actual=guard.destination(target,source=source,artifact=True)
            result=guard.copy(source,actual,follow_symlinks=follow_symlinks)
            (shutil.copystat if metadata else shutil.copymode)(guard.read_path(source),actual,follow_symlinks=follow_symlinks)
            return result
        def temporary_factory(native):
            signature=inspect.signature(native)
            def bind(args,kwargs):
                bound=signature.bind_partial(*args,**kwargs)
                directory=bound.arguments.get('dir')
                if directory is not None and guard.synced(directory):
                    bound.arguments['dir']=os.fsencode(guard.temp) if isinstance(directory,bytes) else str(guard.temp)
                    guard.event('temporary_directory_redirected',os.fsdecode(directory),localPath=str(guard.temp))
                return bound
            def remember(name):
                if within(os.fsdecode(name),guard.temp):guard.temporary_outputs.add(normal(os.fsdecode(name)))
            if isinstance(native,type):
                class ScopedTemporaryDirectory(native):
                    def __init__(self,*args,**kwargs):
                        bound=bind(args,kwargs)
                        super().__init__(*bound.args,**bound.kwargs)
                        remember(self.name)
                return ScopedTemporaryDirectory
            def temporary(*args,**kwargs):
                bound=bind(args,kwargs)
                result=native(*bound.args,**bound.kwargs)
                name=result[1] if isinstance(result,tuple) else result if isinstance(result,(str,bytes)) else result.name
                remember(name)
                return result
            return temporary
        builtins.open=builtin_open;io.open=io_open
        os.open=os_open;os.write=os_write;os.close=os_close;os.mkdir=mkdir
        os.replace=lambda s,t,*a,**kw:relocate(originals['replace'],s,t,*a,**kw)
        os.rename=lambda s,t,*a,**kw:relocate(originals['rename'],s,t,*a,**kw)
        shutil.copyfile=self.copy;shutil.copytree=copytree
        shutil.copy=lambda s,t,**kw:copied(s,t,**kw)
        shutil.copy2=lambda s,t,**kw:copied(s,t,metadata=True,**kw)
        for k in old_env:os.environ[k]=str(self.temp)
        tempfile.tempdir=str(self.temp)
        for name,native in old_temps.items():setattr(tempfile,name,temporary_factory(native))
        try:yield self
        finally:
            builtins.open=old_builtin;io.open=old_io
            for name,value in originals.items():setattr(os,name,value)
            shutil.copyfile=old_copyfile;shutil.copytree=old_copytree;shutil.copy=old_copy;shutil.copy2=old_copy2
            tempfile.tempdir=old_temp
            for name,native in old_temps.items():setattr(tempfile,name,native)
            for k,v in old_env.items():
                if v is None:os.environ.pop(k,None)
                else:os.environ[k]=v
            self.event('run_finished',self.home,thresholdsLogOnly=True,pathsObserved=len(self.paths))


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['run','check','record'])
    parser.add_argument('--job',required=True);parser.add_argument('--run-id')
    parser.add_argument('--sync-root',action='append');parser.add_argument('--local-root',default=str(LOCAL_ROOT))
    parser.add_argument('--script');parser.add_argument('--redirect-artifacts',action='store_true')
    args,arguments=parser.parse_known_args(argv)
    if arguments[:1]==['--']:arguments=arguments[1:]
    if args.action!='run' and arguments:parser.error('Unexpected adapter arguments')
    guard=Guard(args.job,sync_roots=args.sync_root,local_root=args.local_root,run_id=args.run_id,redirect_artifacts=args.redirect_artifacts)
    if args.action=='run':
        if not args.script or not Path(args.script).is_file():raise ValueError('Existing explicit script required')
        sys.dont_write_bytecode=True
        script=Path(args.script).resolve();sys.argv=[str(script),*arguments];sys.path.insert(0,str(script.parent))
        with guard.install():runpy.run_path(str(script),run_name='__main__')
    else:
        value=json.load(sys.stdin)
        actual=guard.destination(value['destination'],source=value.get('source'),artifact=True)
        if args.action=='record':
            # Adapters retain one run identity and pass cumulative measured
            # totals, never guessed job sizes. Normal volume always logs only.
            guard.new={str(n) for n in range(min(int(value.get('newFiles',0)),FILE_LIMIT+1))}
            guard.total_bytes=int(value.get('bytes',0));guard.observed(actual,0)
        print(json.dumps({'allowed':True,'destination':str(actual),'synced':guard.synced(actual),'tempRoot':str(guard.temp),'backupRoot':str(guard.backups)}))
    return 0


if __name__=='__main__':
    try:raise SystemExit(main())
    except SyncedCopyRefused as error:print(str(error),file=sys.stderr);raise SystemExit(3)
