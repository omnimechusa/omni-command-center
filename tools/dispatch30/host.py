"""Shared host-only transport, safe native moves and scoped draft publication."""
from contextlib import contextmanager
import csv,hashlib,json,os,re,runpy,time
from pathlib import Path,PurePosixPath
from urllib.parse import quote,urlparse
from contracts import Blocked
from publisher import CO,HOST,SelectedGraph

def now():
    from datetime import datetime,timezone
    return datetime.now(timezone.utc).isoformat()

def digest(data):return hashlib.sha256(data).hexdigest()

@contextmanager
def lock(path,timeout=1):
    # Same first-byte OS lock protocol as the existing runner, portable in unit CI.
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('a+b') as stream:
        stream.seek(0,2)
        if stream.tell()==0:stream.write(b'0');stream.flush()
        deadline=time.monotonic()+timeout
        while True:
            try:
                stream.seek(0)
                if os.name=='nt':
                    import msvcrt;msvcrt.locking(stream.fileno(),msvcrt.LK_NBLCK,1)
                else:
                    import fcntl;fcntl.flock(stream,fcntl.LOCK_EX|fcntl.LOCK_NB)
                break
            except OSError:
                if time.monotonic()>=deadline:raise TimeoutError('shared lock timeout') from None
                time.sleep(.04)
        try:yield
        finally:
            stream.seek(0)
            if os.name=='nt':msvcrt.locking(stream.fileno(),msvcrt.LK_UNLCK,1)
            else:fcntl.flock(stream,fcntl.LOCK_UN)

def fresh_json(path,value):
    with Path(path).open('x',encoding='utf-8') as file:
        json.dump(value,file,ensure_ascii=False,indent=2);file.flush();os.fsync(file.fileno())

def safe_move(source,directory,name=None):
    source,directory=Path(source),Path(directory)
    directory.mkdir(parents=True,exist_ok=True)
    if source.is_symlink() or directory.is_symlink():raise Blocked('Inspect the named symlink; only ordinary job files may be moved.')
    target=directory/(name or source.name)
    if target.exists():
        target=directory/(target.stem+'.job-'+digest(source.read_bytes())[:12]+target.suffix)
    if target.exists():raise Blocked('Inspect the existing colliding job file; neither original was overwritten.')
    os.rename(source,target)
    return target

def snapshot(path,min_age=10):
    path=Path(path);s=path.stat()
    if path.is_symlink() or s.st_size>128000:raise ValueError('Unsafe or oversized job file')
    if time.time()-s.st_mtime<min_age or getattr(s,'st_file_attributes',0)&0x1000:return None
    # Recall-on-open/data flags can persist on a stable, hydrated OneDrive file.
    # A bounded JSON read and unchanged post-read stat decide readiness; never copy a backup.
    try:
        raw=path.read_bytes();after=path.stat()
    except (PermissionError,OSError):return None
    if (s.st_size,s.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):return None
    return raw,digest(raw)

def target_path(job,output):
    if output.startswith('Claude outputs/'):output=CO+'/'+output[len('Claude outputs/'):]
    if output.startswith('CO/'):output=CO+output[2:]
    if output.startswith('dispatch/'):output=CO+'/'+output
    if '/' not in output and '\\' not in output:output=CO+'/dispatch/artifacts/'+job['id']+'/'+output
    if any(c in output for c in ('\\',':','%','?','#','\0')) or any(p in ('','.','..') for p in output.split('/')):raise Blocked('Change outputs to a new file under CO/dispatch/test/ or CO/dispatch/artifacts/'+job['id']+'/ in the COO ticket.')
    if not (output.startswith(CO+'/dispatch/results/') and output.endswith('.md') or output.startswith(CO+'/dispatch/test/') and '/_to_delete/' not in output or output.startswith(CO+'/dispatch/artifacts/'+job['id']+'/')):raise Blocked('Change the requested output to this job\'s CO dispatch draft/test allowlist; no business path is writable.')
    if re.search(r'/(?:raw\d*|cache\d*|backups?|tmp|temp)(?:[./_-]|$)',output,re.I):raise Blocked('Remove raw/cache/backup destinations from the COO ticket.')
    return output

class Services:
    def __init__(self,cfg):
        self.cfg=cfg;self.queue=Path(cfg['queueRoot']);self.state=Path(cfg['stateRoot'])
        self.graph=SelectedGraph(cfg['selectedGraphHelper'])
        api=runpy.run_path('C:/OmniAgent/common/synced_io_guard.py')
        self.guard=api['Guard']('dispatch30',sync_roots=[self.queue.parent],local_root=Path(cfg['runtimeRoot']))

    def read_input(self,path):
        if path.replace('\\','/').startswith('C:/OmniAgent/local/mail-archive28/'):
            source=Path(path).resolve();allowed=Path('C:/OmniAgent/local/mail-archive28').resolve()
            if source.parent!=allowed or source.name not in {'move-1.json','move-2.json','logon-attempt.json'} or source.is_symlink() or source.stat().st_size>100000:raise Blocked('Only the three named nonsecret archive move receipts are approved local inputs.')
            return source.read_bytes()
        if path.startswith('CO/'):path=CO+path[2:]
        if path.startswith('dispatch/'):path=CO+'/'+path
        if not path.startswith(CO+'/') or any(x in path for x in ('..','\\','?','#','%')):raise Blocked('Provide the named read-only input under the existing Claude outputs library.')
        if re.search(r'(?:^|/)(?:\.env[^/]*|.*(?:credentials?|token.cache|msal.cache|webhook.secret)[^/]*)$',path,re.I):raise Blocked('Provide a nonsecret exported input; secret/credential files are not worker inputs.')
        self.guard.destination(self.queue.parent/'dispatch/test/input-check',source=self.queue.parent/PurePosixPath(path).relative_to(CO))
        item=self.graph.get_path(path)
        if not item or item.get('size',9_000_000)>5_000_000 or 'file' not in item:raise Blocked('Export the named input as a file below 5 MB in Claude outputs; the dispatcher did not invent missing data.')
        r=self.graph.request('GET','/items/'+quote(item['id'],safe='')+'/content',stream=True)
        if r.status_code in (301,302,303,307,308):
            import requests
            url=r.headers.get('Location','');r.close();u=urlparse(url)
            if u.scheme!='https' or u.hostname!=HOST:raise Blocked('Inspect the selected-site input redirect.')
            r=requests.get(url,stream=True,timeout=60,allow_redirects=False)
        if r.status_code!=200:raise Blocked('Restore read-only access to the named input; no sign-in was attempted.')
        data=bytearray()
        try:
            for chunk in r.iter_content(65536):
                data.extend(chunk)
                if len(data)>5_000_000:raise Blocked('Supply a smaller named input file.')
        finally:r.close()
        return bytes(data)

    def publish(self,job,paths,workspace):
        receipts=[];allowed={Path(p).name:target_path(job,p) for p in job['outputs']}
        if len(allowed)!=len(job['outputs']):raise Blocked('Use distinct output filenames in the COO ticket.')
        home=self.state/'publishing';home.mkdir(parents=True,exist_ok=True)
        receipt_file=home/(job['id']+'.json')
        known=json.loads(receipt_file.read_text(encoding='utf-8')) if receipt_file.exists() else []
        for source in map(Path,paths):
            source=source.resolve()
            if workspace not in source.parents or source.is_symlink() or not source.is_file() or source.stat().st_nlink>1 or source.name not in allowed:raise Blocked('Return only existing files from this job\'s output allowlist.')
            target=allowed[source.name];local=self.queue.parent/PurePosixPath(target).relative_to(CO)
            self.guard.destination(local,source=source)
            size=source.stat().st_size
            if not 0<size<=50_000_000:raise Blocked('Split the draft into nonempty files below 50 MB.')
            raw=source.read_bytes();sha=digest(raw)
            old=next((r for r in known if r['path']==target),None)
            if old:
                if old['sha256']!=sha:raise Blocked('Choose a new draft name; existing published bytes are preserved.')
                record=self.graph.reverify(old)
            else:
                if self.graph.get_path(target):raise Blocked('Choose a new output filename in the COO ticket; the existing file was not overwritten.')
                record=self.graph.create(source,target,sha,size);known.append(record)
                receipt_file.write_text(json.dumps(known,indent=2),encoding='utf-8')
                self.guard.observed(local,size,new=True);self.guard.event('draft_graph_published',local,bytes=size,readbackVerified=True)
            receipts.append(target)
        return receipts

    def notify(self,text):
        from azure.identity import AzureCliCredential
        from azure.keyvault.secrets import SecretClient
        from urllib.request import Request,build_opener,HTTPRedirectHandler
        class NoRedirect(HTTPRedirectHandler):
            def redirect_request(self,*a,**k):return None
        url=SecretClient('https://'+self.cfg['teams']['vaultName']+'.vault.azure.net/',AzureCliCredential()).get_secret(self.cfg['teams']['secretName']).value
        u=urlparse(url)
        if u.scheme!='https' or not re.search(r'(^|\.)(logic\.azure\.com|api\.powerplatform\.com)$',u.hostname or ''):raise RuntimeError('Webhook enrollment invalid')
        card={'type':'AdaptiveCard','version':'1.4','body':[{'type':'TextBlock','text':text,'wrap':True}]}
        direct=self.cfg.get('direct_card_marker') and self.cfg['direct_card_marker'] in text
        payload=card if direct else {'type':'message','attachments':[{'contentType':'application/vnd.microsoft.card.adaptive','content':card}]}
        req=Request(url,data=json.dumps(payload).encode(),headers={'Content-Type':'application/json'},method='POST')
        try:
            with build_opener(NoRedirect()).open(req,timeout=20) as response:
                if not 200<=response.status<300:raise RuntimeError()
                return response.status
        except Exception:raise RuntimeError('Delivery unconfirmed; inspect existing flow run without resending') from None
