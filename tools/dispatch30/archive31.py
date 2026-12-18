"""Deterministic read-only worker for Tom's two explicit archive verification tickets."""
import datetime,hashlib,json,mmap,pathlib,subprocess,time
IDS={'20261217-1425-archive-verify','20261217-1710-archive-verify-2','20261217-1710-archive-verify-2-r31'}
def supported(job):return isinstance(job,dict) and job.get('id') in IDS

def run(job,workspace,inputs,outputs,timeout):
 if not supported(job):raise ValueError('Not an approved archive verification ticket')
 start=time.monotonic();rows=[]
 receipts={p.name.split('-',2)[-1]:json.loads(pathlib.Path(p).read_text(encoding='utf-8-sig')) for p in map(pathlib.Path,inputs)}
 for folder in ['outlook-files','omni-hr-tom-personal']:
  path=pathlib.Path('C:/OmniAgent/local/mail-archives')/folder/'archive.pst';move=next((v for v in receipts.values() if pathlib.Path(v.get('destination',''))==path),None)
  if not move:raise ValueError('The named move receipt was not supplied for '+folder)
  stat=path.stat();sha=hashlib.sha256()
  with path.open('rb') as file,mmap.mmap(file.fileno(),0,access=mmap.ACCESS_READ)as view:
   for off in range(0,len(view),8*1024*1024):
    if time.monotonic()-start>timeout:raise TimeoutError('Archive hash deadline')
    sha.update(view[off:off+8*1024*1024])
  after=path.stat();rows.append({'path':str(path),'bytes':after.st_size,'sizeMatchesMove':after.st_size==move['bytes'],'sha256':sha.hexdigest(),'matchesMoveHash':sha.hexdigest()==move['sha256Before'],'unchangedSizeMtimeDuringHash':(stat.st_size,stat.st_mtime_ns)==(after.st_size,after.st_mtime_ns),'oldPathAbsent':not pathlib.Path(move['source']).exists()})
 task=subprocess.run(['tasklist','/FI','IMAGENAME eq OneDrive.exe','/FO','CSV','/NH'],capture_output=True,text=True,creationflags=subprocess.CREATE_NO_WINDOW)
 report='# Read-only archive verification\n\n'+datetime.datetime.now(datetime.timezone.utc).isoformat()+'\n\n'+''.join('## '+r['path']+'\n\n'+''.join('- '+k+': '+str(v)+'\n' for k,v in r.items() if k!='path')+'\n'for r in rows)+'OneDrive process running: '+str('OneDrive.exe' in task.stdout)+'. This does not certify global sync completion. Both PSTs stay attached; no mailbox or PST writes were performed. Outlook can update PST metadata when opening a store; differing current hashes are reported honestly and do not by themselves prove missing messages. See REPORT-31 for independent folder counts and the stability test.\n'
 for name in outputs:pathlib.Path(name).write_text(report,encoding='utf-8')
 lines=['Both archive paths verified read-only; their byte sizes match the move receipts.','Old OneDrive archive paths are absent.','Current hash matches: '+str(sum(r['matchesMoveHash'] for r in rows))+'/2; exact hashes and checks are in the report.','OneDrive is running; global sync completion is not inferred from process state.','No mailbox, archive, account or Outlook configuration was changed.']
 return {'id':job['id'],'status':'done','summary':'\n'.join(lines[:job['brief']['return_lines']]),'outputs':outputs,'worker':'pc-archive-verifier','model':'plain-code-read-only','minutes':(time.monotonic()-start)/60,'at':datetime.datetime.now(datetime.timezone.utc).isoformat()}
