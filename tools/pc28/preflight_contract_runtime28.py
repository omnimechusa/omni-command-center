"""Read existing bytes only; no job/model/publisher imports, installs, or feed writes."""
import argparse,ast,collections,datetime,hashlib,json,os,pathlib,re,subprocess,sys,warnings
REPO=pathlib.Path(__file__).resolve().parents[2]
OUT=pathlib.Path('C:/OmniAgent/runner/evidence28/feed-contract28')
PREFIX='Open Construction Projects/Claude outputs/'
LIBRARY=pathlib.Path.home()/'Omni Mechanical Inc/OmniMech - Documents'

def digest(raw):return hashlib.sha256(raw).hexdigest()
def load(path):return json.loads(pathlib.Path(path).read_text(encoding='utf-8-sig'))
def save(name,value):
 OUT.mkdir(parents=True,exist_ok=True);(OUT/name).write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8')

def canonical_catalog_path(path,manifest_paths):
 if path in manifest_paths:return path
 if PREFIX+path in manifest_paths:return PREFIX+path
 if path.startswith(('Marketing/','Accounting/','Open Construction Projects/')):return path
 return PREFIX+path

def static_paths(text,filename):
 """Evaluate a tiny path-expression grammar, never execute or import writer code."""
 try:
  with warnings.catch_warnings():warnings.simplefilter('ignore',SyntaxWarning);tree=ast.parse(text)
 except SyntaxError:return []
 bindings={'__file__':str(filename)}
 def value(n):
  if isinstance(n,ast.Constant) and isinstance(n.value,str):return n.value.replace('\\','/')
  if isinstance(n,ast.Name):return bindings.get(n.id)
  if isinstance(n,ast.BoolOp) and isinstance(n.op,ast.Or):return value(n.values[-1])
  if isinstance(n,ast.BinOp):
   a,b=value(n.left),value(n.right)
   if a is not None and b is not None:
    if isinstance(n.op,ast.Div):return a.rstrip('/')+'/'+b.lstrip('/')
    if isinstance(n.op,ast.Add):return a+b
  if isinstance(n,ast.Call):
   name=ast.unparse(n.func);args=[value(a) for a in n.args]
   if name in ['Path.home','pathlib.Path.home']:return str(pathlib.Path.home()).replace('\\','/')
   if name in ['os.path.expanduser'] and args==['~']:return str(pathlib.Path.home()).replace('\\','/')
   if name in ['Path','pathlib.Path'] and args:return args[0]
   if name in ['os.path.join','posixpath.join'] and args and all(x is not None for x in args):return '/'.join(x.strip('/') if i else x.rstrip('/') for i,x in enumerate(args))
   if name in ['os.path.dirname'] and args and args[0]:return args[0].rsplit('/',1)[0]
   if name in ['os.path.abspath'] and args:return args[0]
   if isinstance(n.func,ast.Attribute) and n.func.attr in ['resolve','absolute']:return value(n.func.value)
  if isinstance(n,ast.Attribute) and n.attr=='parent':
   v=value(n.value)
   if v:return v.rsplit('/',1)[0]
  return None
 for _ in range(3):
  for n in ast.walk(tree):
   if isinstance(n,ast.Assign):
    v=value(n.value)
    if v is not None:
     for target in n.targets:
      if isinstance(target,ast.Name):bindings[target.id]=v
 rows=[];seen=set()
 for n in ast.walk(tree):
  if not isinstance(n,(ast.Call,ast.BinOp,ast.Name)):continue
  v=value(n)
  if v and v.lower().endswith(('.json','.html','.md')) and '/' in v and len(v)<1000 and v not in seen:
   seen.add(v);rows.append({'path':v,'source':str(filename),'line':getattr(n,'lineno',None),'evidence':'statically assembled path; environment fallback, no writer execution'})
 return rows

def local_python_closure(paths):
 """Follow only local source imports. Never import modules or traverse site-packages."""
 found={pathlib.Path(p) for p in paths};pending=list(found);common=pathlib.Path('C:/OmniAgent/common')
 while pending:
  source=pending.pop()
  if source.suffix.lower()!='.py':continue
  try:
   with warnings.catch_warnings():warnings.simplefilter('ignore',SyntaxWarning);tree=ast.parse(source.read_text(encoding='utf-8-sig'))
  except (OSError,UnicodeError,SyntaxError):continue
  names=[]
  explicit_import_roots=[]
  for node in ast.walk(tree):
   if isinstance(node,ast.Import):names.extend(a.name for a in node.names)
   if isinstance(node,ast.ImportFrom) and node.module:names.append(node.module)
   if isinstance(node,ast.Call) and isinstance(node.func,ast.Attribute) and node.func.attr in ['insert','append'] and node.args and isinstance(node.args[-1],ast.Constant) and isinstance(node.args[-1].value,str):
    expression=ast.unparse(node.func.value)
    if expression.endswith('.path'):
     declared=pathlib.Path(node.args[-1].value)
     if declared.is_absolute() and str(declared).casefold().replace('\\','/').startswith('c:/omniagent/') and declared.is_dir():explicit_import_roots.append(declared)
  for name in names:
   for base in [source.parent,common,*explicit_import_roots]:
    module=base.joinpath(*name.split('.'));options=[module.with_suffix('.py'),module/'__init__.py']
    for candidate in options:
     if candidate in found or not candidate.is_file():continue
     if any(p in candidate.parts for p in ['.venv','site-packages']):continue
     found.add(candidate);pending.append(candidate)
     if len(found)>500:raise RuntimeError('Local source closure exceeded explicit bound')
 return sorted(str(p) for p in found)

class Validator:
 def __init__(self,root):
  self.root=pathlib.Path(root);env=os.environ.copy()
  for name in ['PYTHONPATH','PYTHONHOME','NODE_OPTIONS','NODE_PATH']:env.pop(name,None)
  self.process=subprocess.Popen([str(self.root/'python/python.exe'),'-I','-B',str(self.root/'tools/pc28/contract_runtime_validate28.py'),'--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,env=env,cwd=self.root)
 def validate(self,path,raw):
  header={'libraryRoot':str(LIBRARY),'path':path,'length':len(raw)}
  self.process.stdin.write(json.dumps(header).encode()+b'\n'+raw);self.process.stdin.flush();line=self.process.stdout.readline()
  if not line:raise RuntimeError('Isolated validation worker failed: '+self.process.stderr.read(1500).decode('utf-8','replace'))
  return json.loads(line)
 def close(self):
  self.process.stdin.close();self.process.wait(timeout=30)
  if self.process.returncode:raise RuntimeError('Isolated validation worker exited unsuccessfully')

def read_validate(validator,path,source):
 result={'path':path,'source':str(source)}
 try:
  first=source.stat()
  if first.st_size>32_000_000:return {**result,'status':'exceeds_preflight_bound','bytes':first.st_size,'ok':False}
  raw=source.read_bytes();last=source.stat()
  if (first.st_size,first.st_mtime_ns)!=(last.st_size,last.st_mtime_ns):return {**result,'status':'changed_during_read','ok':False}
  result.update(validator.validate(path,raw));result['sourceUnchangedAfterValidation']=digest(source.read_bytes())==digest(raw)
  if not result['sourceUnchangedAfterValidation']:result.update(ok=False,status='changed_during_validation')
 except (OSError,ValueError) as error:result.update(status='read_failed',ok=False,errorClass=type(error).__name__,errno=getattr(error,'errno',None))
 return result

def embedded_html(value,pointer=()):
 if isinstance(value,dict):
  for index,(key,item) in enumerate(value.items()):
   if isinstance(item,str) and (re.search(r'<(?:html|body|div|p|br|table|span|a)(?:\s|>|/)',item,re.I) or 'html' in key.lower()):yield pointer+(str(index),),item.encode('utf-8')
   elif isinstance(item,(dict,list)):yield from embedded_html(item,pointer+(str(index),))
 elif isinstance(value,list):
  for index,item in enumerate(value):yield from embedded_html(item,pointer+(str(index),))

def candidates(validator):
 specs=[('reply94',pathlib.Path('C:/OmniAgent/runner/_test/reply94-addon4-20261217-005028'), '_test/candidate','receipt.json'),('ideas39',pathlib.Path('C:/OmniAgent/local/runner/_test/ideas28-addon4-cloudbase-100926'),'_test/candidate','activation-receipt.json'),('todo10',pathlib.Path('C:/OmniAgent/runner/_test/todo-controller-qualified-20261216-220128-9bd007'),'candidate','receipt.json'),('lucas-journal-only',pathlib.Path('C:/OmniAgent/runner/_test/lucas-filing-20261217T043959Z-711dd76d'),'_test/candidate','receipt.json')]
 groups=[]
 for name,workspace,relative,receipt in specs:
  root=workspace/relative;rows=[];bodies=[]
  for source in sorted(root.rglob('*')):
   if not source.is_file() or source.name=='summary-before-cause-fix.json':continue
   rel=source.relative_to(root).as_posix();path=PREFIX+rel
   if name=='lucas-journal-only':path='__private_candidate__/'+rel
   row=read_validate(validator,path,source);row['outputRole']='private-journal-summary' if name=='lucas-journal-only' else 'publisher-candidate';rows.append(row)
   if source.suffix=='.json':
    value=load(source)
    for pointer,raw in embedded_html(value):
     # String UTF-8 bytes are decoded from the original JSON; never claim raw substring identity.
     bodypath=path+'#embedded/'+('/'.join(pointer))+'.html';check=validator.validate(bodypath,raw)
     bodies.append({**check,'parentSHA256':row.get('sha256'),'ordinalPointer':list(pointer),'wireKind':'decoded original JSON string UTF-8; not a standalone publish path','requiresParentScopedHTMLPolicy':True})
  if name=='lucas-journal-only':
   event=workspace/'candidate-journal-event.json'
   if event.exists():rows.append({**read_validate(validator,'__private_candidate__/candidate-journal-event.json',event),'outputRole':'journal event, NOT complete gate/shift-journal.json envelope'})
  proof=load(pathlib.Path('C:/OmniAgent/runner/proofs')/({'reply94':'reply-drafts','ideas39':'ideas-judgment-r27','todo10':'todo-done-check','lucas-journal-only':'lucas-filing-backstop'}[name]+'.json'))
  intermediate=[]
  if name=='reply94':
   source=workspace/'model_drafts/all-validated-records.json'
   if source.exists():
    r=read_validate(validator,'__private_model_intermediate__/all-validated-records.json',source);r.update(outputRole='94-record model intermediate, not a feed envelope',records=len(load(source)));intermediate.append(r)
    for pointer,raw in embedded_html(load(source)):bodies.append({**validator.validate('__private_model_intermediate__/all-validated-records.json#embedded/'+('/'.join(pointer))+'.html',raw),'parentSHA256':r.get('sha256'),'ordinalPointer':list(pointer),'requiresParentScopedHTMLPolicy':True})
  receipt_hash=digest((workspace/receipt).read_bytes());expected=proof.get('candidateReceiptSha256') or proof.get('candidateReceiptSHA256')
  groups.append({'job':name,'receipt':str(workspace/receipt),'receiptSHA256':receipt_hash,'proofBoundReceiptSHA256':expected,'proofReceiptHashMatches':receipt_hash==expected if expected else None,'proofQualityAcceptance':proof.get('qualityAcceptance'),'receiptQualityAcceptance':load(workspace/receipt).get('qualityAcceptance'),'modelIntermediates':intermediate,'files':rows,'embeddedHTMLBodies':bodies,'statuses':dict(collections.Counter(r['status'] for r in rows))})
  save('candidate-preflight.json',{'runtime':str(validator.root),'groups':groups,'complete':False,'jobsOrModelsRun':False,'liveWrites':False});print(json.dumps({'candidate':name,'files':len(rows),'embeddedHTMLBodies':len(bodies),'statuses':groups[-1]['statuses']}),flush=True)
 result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'runtime':str(validator.root),'groups':groups,'complete':True,'jobsOrModelsRun':False,'liveWrites':False,'activationApproved':False,'qualificationMeaning':'Contract findings do not replace existing substance, claim, source-freshness or per-file CAS gates.'};save('candidate-preflight.json',result);return result

def source_inventory():
 baseline=load('C:/OmniAgent/raw27-fix/writer-coverage-final66.json')['tasks'];current=load('C:/OmniAgent/raw27-fix/writer-coverage-current67.private.json');delta=load('C:/OmniAgent/raw27-fix/writer-coverage-archive67-delta.json');by={(r['folder'],r['task']):r for r in baseline};tasks=[]
 for row in current:
  record=by.get((row['folder'],row['name']),{'entryPaths':[delta['entrypoint']],'coverage':'EXACT_ARCHIVE_MAINTENANCE_NOT_FEED_WRITER'})
  if row['name']=='Omni assistant - split iPhone texts':record={**record,'coverage':'EXPLICIT_LOCAL_PHONE_PARTS_GUARD_READER_REPOINTED'}
  paths=set(record.get('entryPaths',[])+record.get('pythonEntrypoints',[])+record.get('ordinaryInheritedHelpers',[])+record.get('explicitNativePlans',[]))
  if row['name']=='Omni assistant - split iPhone texts':paths.add('C:/OmniAgent/common/split_texts_local28.py')
  sources=[];literals=[];computed=[]
  for name in local_python_closure(paths):
   p=pathlib.Path(name)
   try:
    raw=p.read_bytes();sources.append({'path':name,'sha256':digest(raw),'bytes':len(raw)})
    # Static literal candidates only. They can be reads, caches, state or dynamic fragments.
    text=raw.decode('utf-8-sig');computed.extend(static_paths(text,p))
    for match in re.finditer(r'''["']([^"'\r\n]{1,240}\.json)["']''',text):
     literal=match.group(1)
     if not any(x in literal.lower() for x in ['token','credential','auth','secret','package-lock']):literals.append({'literal':literal,'source':name,'line':text.count('\n',0,match.start())+1})
   except (OSError,UnicodeError) as error:sources.append({'path':name,'status':'unreadable_or_nontext','errorClass':type(error).__name__})
  tasks.append({'task':row['name'],'folder':row['folder'],'stateAtSnapshot':row['state'],'rawGuardCoverage':record.get('coverage'),'feedContractHookActive':False,'sourceFiles':sources,'staticJSONReferences':literals,'staticallyAssembledPaths':computed,'knownFeeds':[]})
 return tasks

def broad(validator,reuse=False):
 manifest=load(validator.root/'hub/schemas/manifest.v1.json');catalog=load(REPO/'tools/pc23/feed-catalog23.json');tasks=source_inventory();paths={r['path'] for r in manifest['feeds']};paths.update(canonical_catalog_path(r['path'],paths) for r in catalog);relations=collections.defaultdict(list)
 previous=load(OUT/'known-output-preflight.json') if reuse else {}
 prior={r['path']:r for r in previous.get('rows',[])} if reuse else {}
 previous_runtime=pathlib.Path(previous['runtime']) if previous.get('runtime') else None
 previous_rules=None
 if previous_runtime and previous_runtime!=validator.root:
  # Reuse only when every policy/schema/bridge byte is identical; dependency-only
  # packaging changes do not silently transfer a changed contract result.
  old=load(previous_runtime/'runtime.json');new=load(validator.root/'runtime.json')
  policy_keys=[k for k in old['sourceFileHashes'] if not k.endswith('requirements-feed-guard28.txt')]
  if any(old['sourceFileHashes'][k]!=new['sourceFileHashes'].get(k) for k in policy_keys):prior={}
  else:previous_rules={r['path']:r for r in load(previous_runtime/'hub/schemas/manifest.v1.json')['feeds']}
 for task in tasks:
  for feed in catalog:
   if feed.get('task')==task['task']:relations[canonical_catalog_path(feed['path'],paths)].append({'task':task['task'],'evidence':'exact feed-catalog23 task mapping'})
  for path in paths:
   rel=path.removeprefix(PREFIX)
   for ref in task['staticallyAssembledPaths']:
    if ref['path']==path or ref['path'].endswith('/'+path):relations[path].append({'task':task['task'],**ref,'sourceSHA256':next((s['sha256'] for s in task['sourceFiles'] if s['path']==ref['source'] and 'sha256' in s),None)})
   for source in task['sourceFiles']:
    if 'sha256' not in source:continue
    text=pathlib.Path(source['path']).read_text(encoding='utf-8-sig',errors='replace').replace('\\','/')
    if path in text or ('/' in rel and rel in text):relations[path].append({'task':task['task'],'source':source['path'],'sourceSHA256':source['sha256'],'evidence':'full relative path in source; read/write direction not inferred'})
 rows=[]
 for index,path in enumerate(sorted(paths)):
  old=prior.get(path);source=LIBRARY/path
  if old and previous_rules is not None:
   current_rule=next((r for r in manifest['feeds'] if r['path']==path),None)
   if current_rule is None or current_rule!=previous_rules.get(path):old=None
  if old and old.get('source')==str(source) and old.get('sourceUnchangedAfterValidation') and source.is_file() and digest(source.read_bytes())==old.get('sha256'):row={**old,'previousExactByteValidationReused':True,'originalValidationRuntime':old.get('originalValidationRuntime',str(previous_runtime))}
  else:row=read_validate(validator,path,source)
  row['writerReferences']=relations[path];rows.append(row)
  if (index+1)%10==0:print(json.dumps({'knownOutputPreflight':index+1,'total':len(paths)}),flush=True);save('known-output-preflight.json',{'rows':rows,'complete':False})
 for task in tasks:
  task['knownFeeds']=[{'path':row['path'],'status':row['status'],'evidence':[r for r in row['writerReferences'] if r['task']==task['task']]} for row in rows if any(r['task']==task['task'] for r in row['writerReferences'])]
  known={r['path'].removeprefix(PREFIX) for r in task['knownFeeds']}
  task['auxiliaryJSONReferencesUnclassified']=[r for r in task.pop('staticJSONReferences') if r['literal'] not in known and PREFIX+r['literal'] not in paths]
 result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'runtime':str(validator.root),'rows':rows,'statuses':dict(collections.Counter(r['status'] for r in rows)),'complete':True,'liveWrites':False,'broadlyDeployed':False,'patterns':'Dynamic patterns require concrete current references; regex definitions are not fabricated payloads.'};save('known-output-preflight.json',result)
 save('writer-preflight67.json',{'tasks':tasks,'taskCount':len(tasks),'sourceSnapshot':'C:/OmniAgent/raw27-fix/writer-coverage-current67.private.json','nativeAdapterScope':[{'task':'Omni AI Agents','scope':'Existing queue/status/log named sinks only; arbitrary agent output not covered.','sources':['C:/AI/run-agents.ps1'],'namedSinks':['agent-queue/status.json','boards/cc/job-status/dispatcher/status.json','C:/AI/logs/agents.json','C:/AI/logs/dispatcher-results.json'],'feedContractActive':False},{'task':'Omni Site Check Crawl','scope':'Existing fixed local site-check out sinks only; external browser/native work not covered.','sources':['C:/OmniAgent/site-check/site-check.ps1'],'namedSinks':['C:/OmniAgent/site-check/out/latest.json','C:/OmniAgent/site-check/out/summary.json','C:/OmniAgent/site-check/out/site-check-<date>.json'],'feedContractActive':False}],'allWritersValidated':False,'allContractHooksActive':False,'meaning':'Source path references are evidence of association, not proof of publication. Unknown auxiliary JSON remains unclassified; no generic schema invented.'})
 return result

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--candidates-only',action='store_true');parser.add_argument('--broad-only',action='store_true');parser.add_argument('--reuse-exact-bytes',action='store_true');args=parser.parse_args();runtime=load(OUT/'runtime-deployment.json')['runtime'];validator=Validator(runtime)
 try:
  if not args.broad_only:candidates(validator)
  if not args.candidates_only:broad(validator,args.reuse_exact_bytes)
 finally:validator.close()
 print(json.dumps({'complete':True,'evidence':str(OUT),'liveActivation':False}),flush=True)
if __name__=='__main__':main()
