"""Local-only SMS working parts; no deletes, task registration or backup writes."""
from __future__ import annotations
import argparse,contextlib,datetime,hashlib,json,os,pathlib,sys,time,uuid
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from synced_io_guard import Guard,within

BASE=pathlib.Path('C:/OmniAgent/local/iphone')
PARTS=BASE/'texts-parts'
LEGACY=pathlib.Path.home()/'Apple/MobileSync/texts-parts'
BACKUP=pathlib.Path.home()/'Apple/MobileSync/Backup'
SMS_ID='3d0d7e5fb2ce288813306e4d4636395e047a3d28'

def atomic(path,value):
 path=pathlib.Path(path);path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_name(path.name+'.pending');temp.write_text(json.dumps(value,indent=1)+'\n',encoding='utf-8');os.replace(temp,path)

def no_links(path):
 current=pathlib.Path(path).absolute()
 while True:
  if current.exists() and (current.is_symlink() or getattr(current.lstat(),'st_reparse_tag',0)):raise RuntimeError('SMS working/source path contains a link/reparse point: '+str(current))
  if current.parent==current:break
  current=current.parent

@contextlib.contextmanager
def lease(base=BASE,timeout=30):
 import msvcrt
 base=pathlib.Path(base);base.mkdir(parents=True,exist_ok=True);handle=(base/'texts-parts28.lock').open('a+b');locked=False;start=time.monotonic()
 try:
  if handle.seek(0,2)==0:handle.write(b'0');handle.flush()
  while not locked:
   try:handle.seek(0);msvcrt.locking(handle.fileno(),msvcrt.LK_NBLCK,1);locked=True
   except OSError:
    if time.monotonic()-start>=timeout:raise RuntimeError('SMS producer/reader lease busy; no publication attempted')
    time.sleep(.1)
  yield
 finally:
  if locked:handle.seek(0);msvcrt.locking(handle.fileno(),msvcrt.LK_UNLCK,1)
  handle.close()

def resolve_parts(path,*,parts=PARTS,legacy=LEGACY):
 path=pathlib.Path(path)
 if os.path.normcase(os.path.abspath(path)) in {os.path.normcase(os.path.abspath(parts)),os.path.normcase(os.path.abspath(legacy))}:
  if pathlib.Path(parts).exists():return pathlib.Path(parts)
  # Migration-only read fallback; all working writes still use local BASE.
  return pathlib.Path(legacy)
 return path

def requests_pending(parts,legacy,state):
 requests={}
 for folder in {pathlib.Path(parts),pathlib.Path(legacy)}:
  request=folder/'split-now.txt'
  if not request.exists():continue
  no_links(request);meta=request.stat()
  if meta.st_size>65536:raise RuntimeError('Split request exceeds64KiB; leave it untouched')
  digest=hashlib.sha256(request.read_bytes()+str(meta.st_mtime_ns).encode()).hexdigest();requests[str(request)]=digest
 return requests,any(state.get(k)!=v for k,v in requests.items())

def split(*,backup=BACKUP,base=BASE,legacy=LEGACY,force=False,chunk=350*1024*1024):
 base=pathlib.Path(base);parts=base/'texts-parts';legacy=pathlib.Path(legacy)
 if not within(base,pathlib.Path('C:/OmniAgent')) or chunk<=0:raise ValueError('SMS working root must stay local C:/OmniAgent with positive chunk size')
 no_links(base);no_links(backup)
 for path in [parts,base/'texts-parts-staging',base/'texts-parts-history']:no_links(path)
 with Guard('legacy-phone-split28',redirect_artifacts=True).install(),lease(base):
  candidates=[p for p in pathlib.Path(backup).glob('*/3d/'+SMS_ID) if p.is_file()]
  if not candidates:return {'status':'no_source','exitCode':1}
  source=max(candidates,key=lambda p:p.stat().st_mtime_ns);no_links(source);before=source.stat()
  state_path=base/'split-request-state28.json';state=json.loads(state_path.read_text()) if state_path.exists() else {}
  requests,pending=requests_pending(parts,legacy,state)
  old_manifest=resolve_parts(parts,parts=parts,legacy=legacy)/'manifest.json';need=force or pending or not old_manifest.exists()
  if not need:
   try:
    old=json.loads(old_manifest.read_text(encoding='utf-8-sig'));date=datetime.datetime.fromisoformat(old['backupTime']);need=int(old['size'])!=before.st_size or abs(date.timestamp()-before.st_mtime)>0.000002
   except (ValueError,KeyError,TypeError):need=True
  if not need:return {'status':'unchanged','exitCode':0}
  run=uuid.uuid4().hex;stage=base/'texts-parts-staging'/run;stage.mkdir(parents=True,exist_ok=False);n=0;total=0;digests=[]
  with source.open('rb') as incoming:
   while total<before.st_size:
    n+=1;written=0;digest=hashlib.sha256()
    with (stage/f'sms.part{n:02d}').open('xb') as outgoing:
     while written<chunk:
      block=incoming.read(min(8*1024*1024,chunk-written))
      if not block:break
      outgoing.write(block);digest.update(block);written+=len(block);total+=len(block)
    digests.append({'name':f'sms.part{n:02d}','bytes':written,'sha256':digest.hexdigest()})
    if written==0:raise RuntimeError('SMS source shortened during split; unpublished staging retained')
  after=source.stat()
  if (before.st_size,before.st_mtime_ns,before.st_ino)!=(after.st_size,after.st_mtime_ns,after.st_ino) or total!=before.st_size:raise RuntimeError('SMS backup changed during read; unpublished local staging retained')
  manifest={'source':str(source),'size':before.st_size,'backupTime':datetime.datetime.fromtimestamp(before.st_mtime).astimezone().isoformat(),'parts':n,'splitAt':datetime.datetime.now().astimezone().isoformat()}
  atomic(stage/'manifest.json',manifest)
  journal=base/'split-receipts28'/(run+'.json');receipt={'phase':'staged','sourceReadOnly':True,'parts':digests,'manifestKeys':list(manifest),'staging':str(stage),'destination':str(parts),'deletes':0};atomic(journal,receipt)
  if parts.exists():
   history=base/'texts-parts-history'/run;history.parent.mkdir(parents=True,exist_ok=True);os.rename(parts,history);receipt.update(phase='previous-preserved',previous=str(history));atomic(journal,receipt)
  os.rename(stage,parts);receipt['phase']='published';atomic(journal,receipt)
  atomic(state_path,{**state,**requests});return {'status':'published','parts':n,'bytes':total,'receipt':str(journal),'exitCode':0}

@contextlib.contextmanager
def joined_database(parts_dir,*,base=BASE,parts=PARTS,legacy=LEGACY):
 """Existing callers keep their parts argument; joined raw DB stays local/reusable."""
 base=pathlib.Path(base)
 if not within(base,pathlib.Path('C:/OmniAgent')):raise ValueError('Joined SMS working root must stay local C:/OmniAgent')
 no_links(base);no_links(base/'texts-joined')
 with Guard('legacy-phone-consumer28',redirect_artifacts=True).install(),lease(base):
  folder=resolve_parts(parts_dir,parts=parts,legacy=legacy);no_links(folder);raw=(folder/'manifest.json').read_bytes();manifest=json.loads(raw.decode('utf-8-sig'));count=int(manifest['parts'])
  if not 0<=count<=10000:raise ValueError('Invalid SMS part count')
  files=[folder/f'sms.part{i:02d}' for i in range(1,count+1)]
  if {p.name for p in folder.glob('sms.part*')}!={p.name for p in files}:raise RuntimeError('SMS parts do not match manifest count')
  fingerprint=hashlib.sha256(raw)
  for part in files:
   no_links(part);meta=part.stat();fingerprint.update((part.name+':'+str(meta.st_size)+':'+str(meta.st_mtime_ns)).encode())
  expected=int(manifest['size'])
  if sum(p.stat().st_size for p in files)!=expected:raise RuntimeError('SMS part sizes do not match manifest')
  target=base/'texts-joined'/fingerprint.hexdigest()/'sms.db';no_links(target);target.parent.mkdir(parents=True,exist_ok=True)
  if not target.exists():
   temporary=target.with_name('sms-'+uuid.uuid4().hex+'.pending')
   with temporary.open('xb') as outgoing:
    for part in files:
     with part.open('rb') as incoming:
      while True:
       block=incoming.read(8*1024*1024)
       if not block:break
       outgoing.write(block)
   if temporary.stat().st_size!=expected:raise RuntimeError('Joined SMS size mismatch; preserve local staging')
   os.rename(temporary,target)
  if target.stat().st_size!=expected:raise RuntimeError('Existing local joined SMS size mismatch; no overwrite')
  yield target,manifest

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--force',action='store_true');args=parser.parse_args();result=split(force=args.force);print(json.dumps(result));return result['exitCode']

if __name__=='__main__':raise SystemExit(main())
