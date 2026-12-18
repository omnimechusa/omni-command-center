"""Code-only credential-shape scan, quiescence check and exact server mtime alignment."""
import ast,datetime,hashlib,json,os,pathlib,re,subprocess,sys
ROOT=pathlib.Path('C:/OmniAgent/raw27-fix/legacy-phone28/mirror/reconcile-nine28')
PLAN=pathlib.Path('C:/OmniAgent/raw27-fix/legacy-phone28/mirror/source-continuity.json')
TASKS=['Omni BuildOps photo pull','Omni Job Board weekly']
def sha(data):return hashlib.sha256(data).hexdigest()

def quiescence():
 script=r'''$names=@('Omni BuildOps photo pull','Omni Job Board weekly');$tasks=@(foreach($name in $names){$t=Get-ScheduledTask -TaskName $name -ErrorAction Stop;$i=Get-ScheduledTaskInfo -TaskName $t.TaskName -TaskPath $t.TaskPath -ErrorAction Stop;[pscustomobject]@{name=$name;state=[string]$t.State;nextUtc=$i.NextRunTime.ToUniversalTime().ToString('o')}});$processes=@(Get-CimInstance Win32_Process -Filter "Name='python.exe' OR Name='pythonw.exe' OR Name='cmd.exe'" -ErrorAction Stop | Where-Object {$_.CommandLine -match '(?i)(OmniJobBoard[\\/].*(runner\.py|photo_pull\.py|run-photo-pull)|photo_refresh27\.py)'} | ForEach-Object {[pscustomobject]@{pid=$_.ProcessId;parent=$_.ParentProcessId;name=$_.Name;createdUtc=$_.CreationDate.ToUniversalTime().ToString('o');commandLinePersisted=$false}});[pscustomobject]@{atUtc=[DateTime]::UtcNow.ToString('o');tasks=$tasks;processes=$processes}|ConvertTo-Json -Depth 5 -Compress'''
 p=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-Command',script],capture_output=True,encoding='utf-8-sig',timeout=35,creationflags=subprocess.CREATE_NO_WINDOW)
 if p.returncode:raise RuntimeError('Runner/photo quiescence metadata query failed; no auth diagnostics persisted')
 data=json.loads(p.stdout);data['quiescent']=not data['processes'] and all(t['state'] in ['Ready','Disabled'] for t in data['tasks']);return data

def credential_shapes(path):
 if path.suffix.lower()!='.py':raise RuntimeError('Credential-shape scan accepts the nine reviewed Python CODE files only')
 text=path.read_text(encoding='utf-8-sig');tree=ast.parse(text);findings=[]
 rules=[('private_key',r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),('jwt',r'eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}'),('github_token',r'gh[pousr]_[A-Za-z0-9]{30,}'),('aws_access_key',r'AKIA[A-Z0-9]{16}'),('storage_account_key',r'AccountKey=[A-Za-z0-9+/]{30,}={0,2}'),('literal_bearer',r'Bearer\s+[A-Za-z0-9_.~-]{30,}')]
 for label,pattern in rules:
  for match in re.finditer(pattern,text):findings.append({'line':text.count('\n',0,match.start())+1,'rule':label})
 sensitive=re.compile(r'(?i)(?:^|_)(?:password|client_secret|access_token|refresh_token|private_key|api_key|account_key)(?:$|_)')
 def check(name,value,line):
  if not isinstance(name,str) or not sensitive.search(name) or not isinstance(value,ast.Constant) or not isinstance(value.value,str):return
  literal=value.value
  if len(literal.strip())>=12 and not any(c in literal for c in '<>{}') and not re.fullmatch(r'[A-Z][A-Z0-9_]+',literal):findings.append({'line':line,'rule':'sensitive_named_literal'})
 for node in ast.walk(tree):
  if isinstance(node,ast.Assign):
   for target in node.targets:
    if isinstance(target,ast.Name):check(target.id,node.value,node.lineno)
  elif isinstance(node,ast.AnnAssign) and isinstance(node.target,ast.Name):check(node.target.id,node.value,node.lineno)
  elif isinstance(node,ast.Dict):
   for key,value in zip(node.keys,node.values):
    if isinstance(key,ast.Constant):check(key.value,value,getattr(value,'lineno',node.lineno))
 return {'file':str(path),'sha256':sha(path.read_bytes()),'findings':findings,'valuesOrSourceLinesLogged':False}

def scan():
 plan=json.loads((ROOT/'prepared.json').read_text());results=[]
 for row in plan['rows']:
  for field in ['reviewedCopy','remoteBackup']:
   result=credential_shapes(pathlib.Path(row[field]));result.update(member=row['member'],which=field);results.append(result)
 value={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'codeFilesScanned':len(results),'findings':sum(len(r['findings']) for r in results),'files':results,'authEnvFilesRead':False};(ROOT/'credential-shape-scan.json').write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8')
 if value['findings']:raise RuntimeError('Credential-shaped code literal found; values suppressed; no PUT authorized by this scan')
 return {'codeFilesScanned':len(results),'findings':0,'authEnvFilesRead':False}

def server_ns(value):
 match=re.fullmatch(r'(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,9}))?(Z|[+-]\d\d:\d\d)',value)
 if not match:raise RuntimeError('Invalid actual server timestamp; no invented timestamp substituted')
 stamp=datetime.datetime.fromisoformat(match[1]+match[3].replace('Z','+00:00'))
 return int(stamp.timestamp())*1_000_000_000+int((match[2] or '').ljust(9,'0'))

def align(value):
 candidates=json.loads(PLAN.read_text())['conditionalPromotionCandidates'];candidate=next((r for r in candidates if r['remotePath']==value.get('remotePath')),None)
 if not candidate or value.get('expectedSHA256')!=candidate['expectedInstalledSHA256']:raise RuntimeError('Unreviewed code mtime target')
 row=next(r for r in json.loads((ROOT/'prepared.json').read_text())['rows'] if r['remotePath']==candidate['remotePath']);expected=candidate['expectedInstalledSHA256'];installed=pathlib.Path(candidate['installedPath']);source=pathlib.Path(candidate['localSyncedSource']);payload=pathlib.Path(row['reviewedCopy']).read_bytes();stamp=server_ns(value['serverTimestamp'])
 if stamp>__import__('time').time_ns()+60_000_000_000:raise RuntimeError('Returned server timestamp is unexpectedly future; no alignment')
 if sha(payload)!=expected or sha(installed.read_bytes())!=expected:raise RuntimeError('Installed/reviewed code drift; no alignment')
 source_raw=source.read_bytes()
 if sha(source_raw) not in [candidate['localSyncedBeforeSHA256'],expected]:raise RuntimeError('Concurrent local source code edit; preserved without overwrite')
 before={'installedMtimeNs':str(installed.stat().st_mtime_ns),'sourceMtimeNs':str(source.stat().st_mtime_ns),'installedSHA256':sha(installed.read_bytes()),'sourceSHA256':sha(source_raw)}
 if sha(source_raw)!=expected:
  temporary=ROOT/'local-code-stage'/candidate['member'];temporary.parent.mkdir(parents=True,exist_ok=True);temporary.write_bytes(payload);os.replace(temporary,source)
 for path in [installed,source]:
  meta=path.stat();os.utime(path,ns=(meta.st_atime_ns,stamp))
 after={'installedMtimeNs':str(installed.stat().st_mtime_ns),'sourceMtimeNs':str(source.stat().st_mtime_ns),'installedSHA256':sha(installed.read_bytes()),'sourceSHA256':sha(source.read_bytes())}
 if after['installedSHA256']!=expected or after['sourceSHA256']!=expected or int(after['installedMtimeNs'])!=stamp or int(after['sourceMtimeNs'])!=stamp:raise RuntimeError('Code hash/server timestamp alignment readback differs')
 return {'member':candidate['member'],'serverTimestamp':value['serverTimestamp'],'serverTimestampSource':value['serverTimestampSource'],'appliedMtimeNs':str(stamp),'before':before,'after':after,'updaterWouldRestartForThisIdenticalCode':int(after['sourceMtimeNs'])>int(after['installedMtimeNs'])+1_000_000_000,'installedCodeBytesChanged':False,'metadataOnlyInstalled':True}

def main():
 command=sys.argv[1]
 if command=='quiescence':result=quiescence()
 elif command=='scan':result=scan()
 elif command=='align':result=align(json.load(sys.stdin))
 else:raise RuntimeError('Unsupported code-only check')
 print(json.dumps(result))
if __name__=='__main__':
 try:main()
 except Exception as error:print(json.dumps({'status':'blocked','errorType':type(error).__name__,'reason':str(error)[:220]}));raise SystemExit(1)
