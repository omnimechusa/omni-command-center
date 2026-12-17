"""Field-safe, additive SharePoint -> crew project copy. Python stdlib only."""
from pathlib import Path
from datetime import datetime, timezone
import ctypes, ctypes.wintypes as w, json, os, re, ssl, sys, urllib.request, urllib.error
import hashlib, uuid

DOCS = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents'
SOURCE = DOCS / 'Field Information/Field Knowledge'
STATUS = DOCS / 'Open Construction Projects/Claude outputs/gate/fk-push-status.json'
HERE = Path(__file__).parent

def atomic(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + '.' + uuid.uuid4().hex + '.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf-8')
    os.replace(tmp, path)

def credential():
    # Read the same saved credential as chat_export24.secret('TCM'), without pywin32.
    class CREDENTIAL(ctypes.Structure):
        _fields_ = [('Flags',w.DWORD),('Type',w.DWORD),('TargetName',w.LPWSTR),
                    ('Comment',w.LPWSTR),('LastWritten',w.FILETIME),('CredentialBlobSize',w.DWORD),
                    ('CredentialBlob',ctypes.POINTER(ctypes.c_ubyte)),('Persist',w.DWORD),
                    ('AttributeCount',w.DWORD),('Attributes',ctypes.c_void_p),
                    ('TargetAlias',w.LPWSTR),('UserName',w.LPWSTR)]
    api = ctypes.WinDLL('Advapi32.dll', use_last_error=True)
    api.CredReadW.argtypes = [w.LPCWSTR,w.DWORD,w.DWORD,ctypes.POINTER(ctypes.POINTER(CREDENTIAL))]
    api.CredReadW.restype = w.BOOL
    api.CredFree.argtypes = [ctypes.c_void_p]
    ptr = ctypes.POINTER(CREDENTIAL)()
    if not api.CredReadW('Omni/Claude/tcm@omnimechusa.com',1,0,ctypes.byref(ptr)):
        raise RuntimeError('saved_session_unavailable')
    try:
        return json.loads(ctypes.string_at(ptr.contents.CredentialBlob,ptr.contents.CredentialBlobSize).decode('utf-8'))
    finally: api.CredFree(ptr)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs): return None

class Client:
    def __init__(self):
        self.cred = credential()
        context = ssl.create_default_context()
        # Match the existing exporter's TLS settings; default urllib is refused.
        context.options |= ssl.OP_NO_TICKET
        context.post_handshake_auth = True
        context.set_alpn_protocols(['http/1.1'])
        self.http = urllib.request.build_opener(urllib.request.HTTPSHandler(context=context),NoRedirect())
    def call(self, method, path, body=None):
        headers = {'Cookie':'sessionKey='+self.cred['sessionKey'], 'User-Agent':'Omni-FK-Push/1.0',
                   'Accept':'application/json','Origin':'https://claude.ai'}
        data = None
        if body is not None:
            headers['Content-Type']='application/json'; data=json.dumps(body,ensure_ascii=False).encode('utf-8')
        request=urllib.request.Request('https://claude.ai/api/organizations/'+self.cred['organization']+path,
                                       data=data,headers=headers,method=method)
        try:
            with self.http.open(request,timeout=45) as response:
                raw=response.read();return json.loads(raw) if raw else None
        except urllib.error.HTTPError as error:
            raise RuntimeError('Claude '+method+' HTTP '+str(error.code)) from None
        except Exception as error:
            raise RuntimeError('Claude '+method+' '+type(error).__name__) from None

def records(value, key):
    value=value if isinstance(value,list) else value.get(key,value.get('data',[]))
    if not isinstance(value,list):raise RuntimeError('unexpected_list_shape')
    return value

def sources(root=SOURCE):
    return [(kind.lower()+'/'+p.name,p) for kind in ('Jobs','Company') for p in sorted((root/kind).glob('*.md'))]+[('INDEX.md',root/'INDEX.md')]

def unsafe(text):
    if re.search(r'\$\s*\d',text):return 'dollar amount'
    if re.search(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:sk-ant-|sk-proj-|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20}|eyJ[A-Za-z0-9_-]{15,}\.)',text):return 'key or token pattern'
    # Reject assignments, connection strings and credential-bearing URLs, not prose about passwords.
    if re.search(r'(?i)\b(?:password|passwd|pwd|api[_ -]?key|secret|access[_ -]?token|refresh[_ -]?token|session[_ -]?key|client[_ -]?secret)\b\s*[=:]\s*["\x27`]?\S+|\bAuthorization\s*:\s*\S+|\bBearer\s+[A-Za-z0-9._~-]+|https?://[^\s/@:]+:[^\s/@]+@',text):return 'credential assignment'
    return None

def target_name(canonical, docs):
    exact=[d for d in docs if d['file_name']==canonical]
    if exact:return canonical
    suffix=[d['file_name'] for d in docs if d['file_name'].lower().replace('\\','/').endswith('/'+canonical.lower())]
    if len(suffix)==1:return suffix[0]
    basename=canonical.split('/')[-1]
    matches=[d['file_name'] for d in docs if d['file_name'].split('/')[-1]==basename]
    if len(matches)==1:return matches[0]
    if len(matches)>1 or len(suffix)>1:raise RuntimeError('ambiguous_document_name')
    category=canonical.split('/')[0]
    prefixes=[d['file_name'][:-len(d['file_name'].split('/')[-1])] for d in docs
              if '/'+category+'/' in '/'+d['file_name'].lower()]
    if prefixes:
        prefix=max(set(prefixes),key=prefixes.count);return prefix+basename
    return canonical

def run(watch=False):
    at=datetime.now(timezone.utc).isoformat()
    status={'at':at,'ok':False,'pushed':[],'unchanged':0,'skipped':[],'error':None}
    try:
        files=sources()
        if watch and STATUS.exists():
            last=json.loads(STATUS.read_text(encoding='utf-8'))
            if last.get('ok') and all(p.stat().st_mtime<=datetime.fromisoformat(last['at']).timestamp() for _,p in files):
                print('Watcher: no newer source files');return 0
        client=Client()
        projects=records(client.call('GET','/projects'),'projects')
        matches=[p for p in projects if p.get('name')=='Field Knowledge Sharing']
        if len(matches)!=1:raise RuntimeError('project_missing_or_ambiguous')
        base='/projects/'+matches[0]['uuid']
        docs=records(client.call('GET',base+'/docs'),'docs')
        expected=[]
        for canonical,path in files:
            raw=path.read_bytes(); content=raw.decode('utf-8')
            name=target_name(canonical,docs)
            found=[d for d in docs if d['file_name']==name]
            if len(found)>1:raise RuntimeError('duplicate_document_name')
            why=unsafe(content)
            if why:status['skipped'].append({'file':name,'why':why});continue
            expected.append((name,raw))
            if found and found[0].get('content')==content:
                status['unchanged']+=1;continue
            # Recheck the exact outgoing content immediately before every write.
            why=unsafe(content)
            if why:status['skipped'].append({'file':name,'why':why});continue
            if found:
                client.call('PATCH',base+'/docs/'+found[0]['uuid'],{'file_name':name,'content':content})
            else:
                client.call('POST',base+'/docs',{'file_name':name,'content':content})
            status['pushed'].append(name)
        readback=records(client.call('GET',base+'/docs'),'docs')
        proof=[]
        for name,raw in expected:
            found=[d for d in readback if d['file_name']==name]
            equal=len(found)==1 and found[0].get('content','').encode('utf-8')==raw
            proof.append({'file':name,'equal':equal,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
        info=client.call('GET',base)
        atomic(HERE/'push-proof.json',{'at':at,'documents':proof,'project':info,
                'olympusLines':[line for d in readback if '/26136 ' in d['file_name'] for line in d.get('content','').splitlines() if 'Manual set Rev 12' in line]})
        if any(not p['equal'] for p in proof):raise RuntimeError('GET_readback_mismatch')
        status['ok']=not status['skipped']
    except Exception as error:
        # No response bodies, URLs or credentials in status/logs.
        status['error']=str(error) if isinstance(error,RuntimeError) else type(error).__name__
    atomic(STATUS,status)
    print(json.dumps(status,ensure_ascii=True))
    return 0 if status['ok'] else 1

if __name__=='__main__':
    # Both schedules share one local Windows mutex; no Graph operations or graph.lock.
    kernel=ctypes.WinDLL('kernel32',use_last_error=True)
    kernel.CreateMutexW.argtypes=[ctypes.c_void_p,w.BOOL,w.LPCWSTR]
    kernel.CreateMutexW.restype=w.HANDLE
    kernel.CloseHandle.argtypes=[w.HANDLE]
    handle=kernel.CreateMutexW(None,True,'Local\\OmniFieldKnowledgeProjectPush')
    if not handle:raise SystemExit('Unable to open push mutex')
    if ctypes.get_last_error()==183:
        kernel.CloseHandle(handle);print('Push already running');sys.exit(0)
    try:result=run('--watch' in sys.argv)
    finally:kernel.CloseHandle(handle)
    sys.exit(result)
