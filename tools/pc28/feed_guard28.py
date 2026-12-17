"""Explicit PC-job feed guard: validate before atomic publication, never after.

Run: python feed_guard28.py --manifest ... --library-root ... --script job.py [args]
No global sitecustomize, task registration, credentials, sends or API mutations.
Only the selected child job is instrumented. Unknown board JSON writes fail closed.
Deploy only after the live inventory/schema preflight passes for that writer.
"""
from __future__ import annotations
import argparse, builtins, contextlib, csv, hashlib, io, json, os, pathlib, re, runpy, shutil, subprocess, sys, tempfile
from urllib.parse import unquote, urlparse

class FeedContractError(RuntimeError):pass

def csv_document(text):
    try:table=[row for row in csv.reader(io.StringIO(text,newline=''),strict=True) if any(value!='' for value in row)]
    except csv.Error:raise FeedContractError('Malformed CSV; publish refused') from None
    if not table:raise FeedContractError('Missing CSV headers; publish refused')
    headers=table.pop(0)
    if len(headers)!=len(set(headers)):raise FeedContractError('Duplicate CSV headers; publish refused')
    if any(len(row)!=len(headers) for row in table):raise FeedContractError('CSV row/header width mismatch; publish refused')
    return {'headers':headers,'rows':[dict(zip(headers,row)) for row in table]}

def schema_formats(schema):
    if isinstance(schema,dict):
        names={schema['format']} if isinstance(schema.get('format'),str) else set()
        for value in schema.values():names.update(schema_formats(value))
        return names
    if isinstance(schema,list):
        names=set()
        for value in schema:names.update(schema_formats(value))
        return names
    return set()

class FeedGuard:
    def __init__(self,manifest,library_root):
        self.manifest_path=pathlib.Path(manifest).resolve()
        self.schema_root=self.manifest_path.parent
        self.library_root=pathlib.Path(library_root).resolve()
        self.original_open=builtins.open;self.original_replace=os.replace
        with self.original_open(self.manifest_path,encoding='utf-8-sig') as source:self.manifest=json.load(source)
        if self.manifest.get('version')!=1:raise FeedContractError('Feed manifest version must be 1')
        self.feeds=self.manifest.get('feeds',[]);self.patterns=self.manifest.get('patterns',[])
        self.artifacts=self.manifest.get('artifactContracts',[])
        self.checked=0;self.blocked=0

    def relative(self,path):
        if isinstance(path,int):return None
        try:return pathlib.Path(path).resolve().relative_to(self.library_root).as_posix()
        except (ValueError,TypeError,OSError):return None

    def contract(self,path):
        match=next((f for f in self.feeds if f.get('path','').casefold()==path.casefold()),None)
        if match:return match
        for rule in self.patterns:
            pattern=rule.get('pattern') or rule.get('pathPattern')
            if pattern and re.fullmatch(pattern,path):return rule
        for rule in self.artifacts:
            if rule.get('path','').casefold()==path.casefold():return rule
            if rule.get('pattern') and re.fullmatch(rule['pattern'],path,re.IGNORECASE):return rule
        return None

    def protected(self,path):
        relative=self.relative(path)
        if relative is None:return False
        if self.contract(relative):return True
        prefix='Open Construction Projects/Claude outputs/'
        # Windows treats path casing as the same destination; unknown writes must too.
        rest=relative[len(prefix):].casefold() if relative.casefold().startswith(prefix.casefold()) else ''
        return rest.endswith('.json') and rest.split('/')[0] in ['boards','assistant','gate']

    def schema(self,rule):
        inline=rule.get('schema')
        name=rule.get('schemaFile') if isinstance(inline,dict) else inline
        if isinstance(inline,dict) and name is None:return inline
        if not isinstance(name,str):raise FeedContractError('Registered feed has no versioned schema')
        path=(self.schema_root/name).resolve()
        if not path.is_relative_to(self.schema_root):raise FeedContractError('Schema escapes the approved schema directory')
        with self.original_open(path,encoding='utf-8-sig') as source:value=json.load(source)
        if isinstance(inline,dict) and value!=inline:raise FeedContractError('Inline and versioned file schema disagree; publish refused')
        return value

    def validate(self,path,data):
        relative=self.relative(path)
        if not self.protected(path):return
        rule=self.contract(relative)
        if not rule:self.blocked+=1;raise FeedContractError('Unregistered feed; publish refused: '+relative)
        raw=data.encode('utf-8') if isinstance(data,str) else bytes(data)
        format=rule.get('format','json')
        if format=='artifact':
            # Share the exact pinned Node parser/decoder and derived-facts schema
            # with Hub. Raw wire bytes cross stdin only and are never rewritten.
            bridge=pathlib.Path(__file__).with_name('artifact_guard28.mjs')
            frame=json.dumps({'manifest':str(self.manifest_path),'path':relative}).encode('utf-8')+b'\n'+raw
            try:
                result=subprocess.run([os.environ.get('OMNI_ARTIFACT_NODE','node'),str(bridge)],input=frame,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=45,check=False)
                answer=json.loads(result.stdout)
                if result.returncode or answer.get('ok') is not True:raise FeedContractError('Artifact wire format/schema failed; publish refused')
            except (OSError,ValueError,subprocess.TimeoutExpired) as error:
                self.blocked+=1;raise FeedContractError('Artifact validator unavailable or failed; publish refused') from None
            except FeedContractError:
                self.blocked+=1;raise
            self.checked+=1;return
        try:
            text=raw.decode('utf-8-sig')
            if format=='json':document=json.loads(text)
            elif format=='csv':document=csv_document(text)
            elif format in ['text','html']:
                if rule.get('semanticFormat')=='csv':csv_document(text)
                document=text
            else:raise FeedContractError('Unimplemented feed format; publish refused: '+relative)
            from jsonschema import Draft7Validator, FormatChecker
            # jsonschema silently skips formats if their optional checker is absent.
            # Refuse that incomplete installation rather than accepting malformed feeds.
            checker=FormatChecker();schema=self.schema(rule)
            missing=schema_formats(schema)-checker.checkers.keys()
            if missing:raise FeedContractError('Feed format checker unavailable; install requirements-feed-guard28.txt or the declared checker: '+', '.join(sorted(missing)))
            validator=Draft7Validator(schema,format_checker=checker)
            error=next(validator.iter_errors(document),None)
            if error:
                # Never include the actual failing value, record ID or source body.
                field='/'.join(str(x) for x in error.absolute_schema_path)
                raise FeedContractError('Feed schema '+str(error.validator)+' at '+field+'; publish refused: '+relative)
        except (UnicodeError,json.JSONDecodeError):
            self.blocked+=1;raise FeedContractError('Invalid published encoding/JSON; publish refused: '+relative) from None
        except FeedContractError:self.blocked+=1;raise
        self.checked+=1

    def publish(self,path,data,encoding=None,errors=None,newline=None):
        path=pathlib.Path(path)
        if isinstance(data,str):
            buffer=io.BytesIO()
            writer=io.TextIOWrapper(buffer,encoding=encoding,errors=errors,newline=newline)
            writer.write(data);writer.flush();raw=buffer.getvalue();writer.detach()
        else:raw=bytes(data)
        self.validate(path,raw)
        # Validation precedes opening/truncating any destination or temporary file.
        with tempfile.NamedTemporaryFile(mode='wb',prefix='.feed28-',suffix='.tmp',dir=path.parent,delete=False) as staging:
            staging.write(raw);staging.flush();os.fsync(staging.fileno());temp=staging.name
        self.original_replace(temp,path)
        return len(data)

    @contextlib.contextmanager
    def install(self):
        original_text=pathlib.Path.write_text;original_bytes=pathlib.Path.write_bytes
        original_copyfile=shutil.copyfile;original_copy=shutil.copy;original_copy2=shutil.copy2;original_rename=os.rename
        original_requests=None;guard=self
        class BufferedFeed:
            def __init__(self,path,mode,encoding,errors,newline):
                self.path=path;self.mode=mode;self.encoding=encoding;self.errors=errors;self.newline=newline;self.closed=False
                self.binary='b' in mode
                if 'x' in mode and pathlib.Path(path).exists():raise FileExistsError(path)
                if 'r' in mode and not pathlib.Path(path).exists():raise FileNotFoundError(path)
                seed=b''
                if ('a' in mode or 'r' in mode) and pathlib.Path(path).exists():
                    with guard.original_open(path,'rb') as old:seed=old.read()
                self.raw=io.BytesIO(seed)
                self.buffer=self.raw if self.binary else io.TextIOWrapper(self.raw,encoding=encoding,errors=errors,newline=newline)
                if 'a' in mode:self.buffer.seek(0,io.SEEK_END)
            def __getattr__(self,name):return getattr(self.buffer,name)
            def __iter__(self):return iter(self.buffer)
            def write(self,value):
                if 'a' in self.mode:self.buffer.seek(0,io.SEEK_END)
                return self.buffer.write(value)
            def writelines(self,values):
                for value in values:self.write(value)
            def __enter__(self):return self
            def close(self):
                if self.closed:return
                try:
                    self.buffer.flush()
                    guard.publish(self.path,self.raw.getvalue())
                finally:self.closed=True;self.buffer.close()
            def __exit__(self,kind,value,tb):
                if kind is not None:self.closed=True;self.buffer.close();return False
                self.close();return False
        def buffered_open(path,mode='r',buffering=-1,encoding=None,errors=None,newline=None,closefd=True,opener=None):
            if any(flag in mode for flag in 'wax+') and guard.protected(path):
                if isinstance(path,int) or opener is not None or not closefd:raise FeedContractError('Custom feed file descriptor/opener requires an explicit validated publisher')
                if 'b' in mode and any(value is not None for value in (encoding,errors,newline)):raise ValueError('binary mode does not take encoding/errors/newline arguments')
                return BufferedFeed(path,mode,encoding,errors,newline)
            return guard.original_open(path,mode,buffering,encoding,errors,newline,closefd,opener)
        def write_text(path,data,encoding=None,errors=None,newline=None):
            if guard.protected(path):return guard.publish(path,data,encoding,errors,newline)
            return original_text(path,data,encoding=encoding,errors=errors,newline=newline)
        def write_bytes(path,data):
            if guard.protected(path):return guard.publish(path,data)
            return original_bytes(path,data)
        def replace(source,target,*args,**kwargs):
            if guard.protected(target):
                if args or kwargs:raise FeedContractError('Directory-relative feed replacement is not supported')
                with guard.original_open(source,'rb') as current:guard.validate(target,current.read())
            return guard.original_replace(source,target,*args,**kwargs)
        def rename(source,target,*args,**kwargs):
            if guard.protected(target):
                if args or kwargs:raise FeedContractError('Directory-relative feed rename is not supported')
                with guard.original_open(source,'rb') as current:guard.validate(target,current.read())
            return original_rename(source,target,*args,**kwargs)
        def copyfile(source,target,*,follow_symlinks=True):
            if not guard.protected(target):return original_copyfile(source,target,follow_symlinks=follow_symlinks)
            # Windows CopyFile2 and other native shutil fast paths bypass open().
            # Validate before touching the destination, then publish atomically;
            # copy/copy2 still apply their normal mode/stat handling afterwards.
            if not follow_symlinks and pathlib.Path(source).is_symlink():
                raise FeedContractError('A feed cannot be published as a symbolic link')
            try:same=os.path.samefile(source,target)
            except (FileNotFoundError,OSError):same=os.path.normcase(os.path.abspath(source))==os.path.normcase(os.path.abspath(target))
            if same:raise shutil.SameFileError(source,target,'are the same file')
            with guard.original_open(source,'rb') as current:data=current.read()
            guard.publish(target,data)
            return target
        def copy(source,target,*,follow_symlinks=True):
            destination=os.path.join(target,os.path.basename(source)) if os.path.isdir(target) else target
            if not guard.protected(destination):return original_copy(source,target,follow_symlinks=follow_symlinks)
            copyfile(source,destination,follow_symlinks=follow_symlinks)
            shutil.copymode(source,destination,follow_symlinks=follow_symlinks)
            return destination
        def copy2(source,target,*,follow_symlinks=True):
            destination=os.path.join(target,os.path.basename(source)) if os.path.isdir(target) else target
            if not guard.protected(destination):return original_copy2(source,target,follow_symlinks=follow_symlinks)
            # Python's Windows copy2 can call CopyFile2 directly, skipping even
            # shutil.copyfile. Keep all three entry points explicitly guarded.
            copyfile(source,destination,follow_symlinks=follow_symlinks)
            shutil.copystat(source,destination,follow_symlinks=follow_symlinks)
            return destination
        try:
            import requests
            original_requests=requests.Session.request
            def request(session,method,url,*args,**kwargs):
                parsed=urlparse(str(url))
                if str(method).upper()=='PUT' and parsed.hostname=='graph.microsoft.com':
                    hit=re.search(r'/root:/(.+):/content$',unquote(parsed.path))
                    relative=hit.group(1) if hit else None
                    if relative is None and re.search(r'/items/[^/]+/content$',parsed.path):
                        metadata_url=parsed._replace(path=parsed.path[:-len('/content')],query='$select=name,parentReference',fragment='').geturl()
                        metadata=original_requests(session,'GET',metadata_url,headers=kwargs.get('headers'),timeout=kwargs.get('timeout',60),allow_redirects=False)
                        if not metadata.ok:raise FeedContractError('Cannot resolve Graph item path before validation; publish refused (HTTP '+str(metadata.status_code)+')')
                        try:
                            item=metadata.json();name=item['name'];parent=item['parentReference']['path']
                            if not isinstance(name,str) or not name or any(c in name for c in '/\\') or '/root:' not in parent:raise ValueError()
                            relative=unquote(parent.split('/root:',1)[1]).lstrip('/')+'/'+name
                        except (KeyError,TypeError,ValueError):raise FeedContractError('Graph item metadata lacks a usable source path; publish refused') from None
                    if relative is not None:
                        path=guard.library_root/pathlib.PurePosixPath(relative)
                        data=kwargs.get('data')
                        if 'json' in kwargs:data=json.dumps(kwargs['json'],ensure_ascii=False)
                        if data is None or not isinstance(data,(str,bytes,bytearray)):
                            if guard.protected(path):raise FeedContractError('Streaming Graph write requires an explicit prevalidated file')
                        elif guard.protected(path):guard.validate(path,data)
                return original_requests(session,method,url,*args,**kwargs)
            requests.Session.request=request
        except ImportError:pass
        pathlib.Path.write_text=write_text;pathlib.Path.write_bytes=write_bytes;os.replace=replace;os.rename=rename;shutil.copyfile=copyfile;shutil.copy=copy;shutil.copy2=copy2;builtins.open=buffered_open
        try:yield self
        finally:
            pathlib.Path.write_text=original_text;pathlib.Path.write_bytes=original_bytes;os.replace=self.original_replace;os.rename=original_rename;shutil.copyfile=original_copyfile;shutil.copy=original_copy;shutil.copy2=original_copy2;builtins.open=self.original_open
            if original_requests is not None:requests.Session.request=original_requests

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--manifest',required=True);parser.add_argument('--library-root',required=True);parser.add_argument('--script',required=True);parser.add_argument('arguments',nargs=argparse.REMAINDER);args=parser.parse_args()
    guard=FeedGuard(args.manifest,args.library_root);script=pathlib.Path(args.script).resolve()
    if not script.is_file() or script.suffix.lower()!='.py':raise FeedContractError('An existing Python job is required')
    sys.argv=[str(script),*args.arguments];sys.path.insert(0,str(script.parent))
    try:
        with guard.install():runpy.run_path(str(script),run_name='__main__')
    finally:
        print(json.dumps({'feedGuard':1,'validatedWrites':guard.checked,'refusedWrites':guard.blocked}),file=sys.stderr)

if __name__=='__main__':
    try:main()
    except FeedContractError as error:print(str(error),file=sys.stderr);sys.exit(2)
