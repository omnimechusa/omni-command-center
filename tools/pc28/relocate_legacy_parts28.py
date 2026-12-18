"""Exact five-file working-directory rename with protected per-member SHA checks."""
import datetime,hashlib,json,os,pathlib,subprocess,sys
import win32con,win32file

OLD=pathlib.Path.home()/'Apple/MobileSync/texts-parts'
NEW=pathlib.Path('C:/OmniAgent/local/iphone/texts-parts')
EVIDENCE=pathlib.Path('C:/OmniAgent/raw27-fix/legacy-phone28')

def atomic(path,value):
 path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_name(path.name+'.pending');temp.write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8');os.replace(temp,path)

def hash_handle(handle):
 digest=hashlib.sha256();win32file.SetFilePointer(handle,0,0)
 while True:
  _,block=win32file.ReadFile(handle,8*1024*1024)
  if not block:break
  digest.update(block)
 return digest.hexdigest()

def verify_path(path):
 current=path.absolute()
 while True:
  if current.exists() and (current.is_symlink() or getattr(current.lstat(),'st_reparse_tag',0)):raise RuntimeError('Working relocation rejects every link/reparse point: '+str(current))
  if current.parent==current:break
  current=current.parent

def move_directory(source,target,receipt,*,expected_names=None):
 source=pathlib.Path(source).absolute();target=pathlib.Path(target).absolute();verify_path(source);verify_path(target)
 if target.exists():raise FileExistsError('Destination exists; no overwrite/merge')
 if source.drive.casefold()!=target.drive.casefold():raise ValueError('Working relocation requires same volume')
 members=sorted(source.iterdir());names={p.name for p in members}
 if expected_names is not None and names!=set(expected_names):raise RuntimeError('Working folder membership drift; no move')
 if not members or any(not p.is_file() for p in members):raise RuntimeError('Expected a flat working parts directory')
 handles=[];rows=[];target.parent.mkdir(parents=True,exist_ok=True);verify_path(target.parent)
 try:
  for member in members:
   verify_path(member);meta=member.stat()
   if getattr(meta,'st_file_attributes',0)&(0x1000|0x40000|0x400000):raise RuntimeError('Working member is nonresident; no implicit hydration')
   handle=win32file.CreateFile(str(member),win32con.GENERIC_READ|0x10000,win32con.FILE_SHARE_DELETE,None,win32con.OPEN_EXISTING,win32con.FILE_FLAG_SEQUENTIAL_SCAN,None);handles.append((member,handle));info=win32file.GetFileInformationByHandle(handle)
   digest=hash_handle(handle)
   stable=lambda value:tuple(value[i] for i in [0,3,4,5,6,8,9])
   if stable(win32file.GetFileInformationByHandle(handle))!=stable(info):raise RuntimeError('Working member changed during prehash; no move')
   rows.append({'name':member.name,'bytes':(info[5]<<32)+info[6],'lastWriteTimeNs':member.stat().st_mtime_ns,'sha256Before':digest,'fileIdentity':[info[4],info[8],info[9]]})
  if {p.name for p in source.iterdir()}!=names:raise RuntimeError('Working membership changed during prehash')
  for row,member in zip(rows,members):
   check=win32file.CreateFile(str(member),0,7,None,win32con.OPEN_EXISTING,0,None)
   try:info=win32file.GetFileInformationByHandle(check)
   finally:check.Close()
   if [info[4],info[8],info[9]]!=row['fileIdentity']:raise RuntimeError('Working member path identity changed during prehash; no move')
  # Windows directory rename rejects open child data handles. The production
  # caller holds the shared producer/consumer lease across this entire function.
  for _,handle in handles:handle.Close()
  handles=[]
  for row,member in zip(rows,members):
   current=member.stat()
   if current.st_size!=row['bytes'] or current.st_mtime_ns!=row['lastWriteTimeNs']:raise RuntimeError('Working member drift before literal directory rename')
  result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source':str(source),'destination':str(target),'phase':'before-native-move','files':len(rows),'bytes':sum(r['bytes'] for r in rows),'members':rows,'copies':0,'deletes':0,'directoryRenameLease':'Caller holds shared producer/consumer lease; Windows requires child data handles closed for directory rename'};atomic(receipt,result)
  win32file.MoveFileEx(str(source),str(target),0);result['phase']='moved-pending-posthash';atomic(receipt,result)
  for row in rows:
   new=target/row['name'];handle=win32file.CreateFile(str(new),win32con.GENERIC_READ|0x10000,win32con.FILE_SHARE_DELETE,None,win32con.OPEN_EXISTING,win32con.FILE_FLAG_SEQUENTIAL_SCAN,None);handles.append((new,handle));row['sha256After']=hash_handle(handle)
   other=win32file.CreateFile(str(new),0,7,None,win32con.OPEN_EXISTING,0,None)
   try:info=win32file.GetFileInformationByHandle(other)
   finally:other.Close()
   if row['sha256After']!=row['sha256Before'] or [info[4],info[8],info[9]]!=row['fileIdentity'] or new.stat().st_size!=row['bytes']:raise RuntimeError('Post-move member verification failed; preserve files and STOP')
  if source.exists() or {p.name for p in target.iterdir()}!=names:raise RuntimeError('Post-move directory identity/membership failed')
  result.update(phase='complete',completedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),sourceGone=True,destinationPresent=True,nativeSameVolume=True);atomic(receipt,result);return result
 finally:
  for _,handle in handles:handle.Close()

def main():
 command="$t=Get-ScheduledTask -TaskName 'Omni assistant - split iPhone texts' -ErrorAction Stop;$p=@(Get-CimInstance Win32_Process -Filter \"Name='powershell.exe' AND CommandLine LIKE '%split-texts.ps1%'\" -ErrorAction Stop | Where-Object {$_.ProcessId -ne $PID} | Select-Object ProcessId,Name,ParentProcessId);[pscustomobject]@{taskState=[string]$t.State;writerProcesses=$p}|ConvertTo-Json -Depth 5 -Compress"
 result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-Command',command],capture_output=True,encoding='utf-8-sig',check=True,timeout=30,creationflags=subprocess.CREATE_NO_WINDOW);state=json.loads(result.stdout)
 if state['taskState']!='Ready' or state['writerProcesses']:raise RuntimeError('Existing legacy writer is not quiescent; no stop/task change or move')
 EVIDENCE.mkdir(parents=True,exist_ok=True);atomic(EVIDENCE/'quiescence.json',state)
 if not OLD.exists():raise RuntimeError('Old working folder absent; inspect receipts instead of replaying relocation')
 from split_texts_local28 import lease
 with lease():
  manifest=json.loads((OLD/'manifest.json').read_text(encoding='utf-8-sig'));count=int(manifest['parts']);expected={'manifest.json'}|{f'sms.part{i:02d}' for i in range(1,count+1)}
  moved=move_directory(OLD,NEW,EVIDENCE/'move.receipt.json',expected_names=expected);print(json.dumps({'receipt':str(EVIDENCE/'move.receipt.json'),'phase':moved['phase'],'files':moved['files'],'bytes':moved['bytes']}))

if __name__=='__main__':main()
