"""Create one sealed content-addressed contract runtime; never activates a live guard."""
import argparse,ast,datetime,hashlib,importlib.metadata as md,json,os,pathlib,re,shutil,stat,subprocess,sys,time,uuid,zipfile
from packaging.requirements import Requirement
REPO=pathlib.Path(__file__).resolve().parents[2]
BASE=pathlib.Path('C:/OmniAgent/common/feed-contract28')
EVIDENCE=pathlib.Path('C:/OmniAgent/runner/evidence28/feed-contract28')
NODE=pathlib.Path('C:/Users/Tom Mitchell/AppData/Local/npm-cache/_npx/ebaba8b9e55fd0a9/node_modules/node/bin/node.exe')
JS_ROOTS=['acorn','ajv','ajv-formats','jpeg-js','parse5','pngjs','postcss']
PY_ROOTS={'jsonschema':'4.26.0','rfc3339-validator':'0.1.4','requests':'2.34.2'}
SOURCES=['tools/pc28/feed_guard28.py','tools/pc28/artifact_guard28.mjs','tools/pc28/contract_wire28.mjs','tools/pc28/contract_runtime_validate28.py','tools/pc28/contract_runtime_integrity28.py','tools/pc28/requirements-feed-guard28.txt','hub/src/contracts.js','hub/src/artifact-contracts.js','hub/src/text-contracts.js','hub/src/paths.js','hub/src/errors.js']
def sha(data):return hashlib.sha256(data).hexdigest()
def copy(source,target):
 if source.is_symlink():raise RuntimeError('Runtime source symlink refused: '+str(source))
 target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(source,target)
def files(root):return sorted(p for p in root.rglob('*') if p.is_file())
def inventory(root):return [{'path':p.relative_to(root).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in files(root) if p.name!='tree-manifest.json']
def js_resolve(name,parent):
 for ancestor in [parent,*parent.parents]:
  candidate=ancestor/'node_modules'/name
  if (candidate/'package.json').is_file():return candidate
 raise RuntimeError('Pinned Node dependency unavailable: '+name)
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--source-freeze',type=pathlib.Path);parser.add_argument('--node',type=pathlib.Path);parser.add_argument('--output-root',type=pathlib.Path);parser.add_argument('--receipt',type=pathlib.Path);parser.add_argument('--ci-fixture',action='store_true');args=parser.parse_args();freeze_raw=args.source_freeze.read_bytes() if args.source_freeze else None;freeze=json.loads(freeze_raw) if freeze_raw else None
 if sys.version_info[:2]!=(3,12) or os.name!='nt':raise RuntimeError('This sealed Windows runtime builder requires Python3.12 on Windows')
 if args.ci_fixture and not all([args.node,args.output_root,args.receipt]):raise RuntimeError('CI fixture requires explicit --node, --output-root and --receipt; no production defaults')
 closure_lock=REPO/'tools/pc28/requirements-contract-builder28.txt'
 if args.ci_fixture:
  for line in closure_lock.read_text(encoding='utf-8').splitlines():
   if not line or line.startswith('#'):continue
   name,pinned=line.split('==')
   if md.version(name)!=pinned:raise RuntimeError('CI dependency closure mismatch: '+name)
 base=args.output_root.resolve() if args.output_root else BASE;node_source=args.node.resolve() if args.node else NODE;receipt_path=args.receipt.resolve() if args.receipt else EVIDENCE/'runtime-deployment.json'
 if args.ci_fixture and (base==BASE.absolute() or base.is_relative_to(BASE.absolute())):raise RuntimeError('CI fixture cannot use the production runtime root')
 if freeze:
  mismatches=[r['path'] for r in freeze['files'] if sha((REPO/r['path']).read_bytes())!=r['sha256']]
  if mismatches:raise RuntimeError('Source freeze no longer matches; no runtime built: '+', '.join(mismatches))
 base.mkdir(parents=True,exist_ok=True);receipt_path.parent.mkdir(parents=True,exist_ok=True);stage=base/('_build-'+uuid.uuid4().hex);stage.mkdir();before={name:sha((REPO/name).read_bytes()) for name in SOURCES};source_schema={p.relative_to(REPO).as_posix():sha(p.read_bytes()) for p in files(REPO/'hub/schemas')}
 if freeze_raw:(stage/'qualified-source-freeze.json').write_bytes(freeze_raw)
 if args.ci_fixture:copy(closure_lock,stage/'python-closure.lock.txt')
 for name in SOURCES:copy(REPO/name,stage/name)
 for name in source_schema:copy(REPO/name,stage/name)
 version=subprocess.check_output([str(node_source),'--version'],text=True).strip()
 if version!='v20.20.2':raise RuntimeError('Only reviewed Node20.20.2 is allowed')
 copy(node_source,stage/'node/node.exe');lock=json.loads((REPO/'hub/package-lock.json').read_text());js={};todo=[js_resolve(name,REPO/'hub') for name in JS_ROOTS]
 while todo:
  package=todo.pop();relative=package.relative_to(REPO/'hub').as_posix()
  if relative in js:continue
  data=json.loads((package/'package.json').read_text());pinned=lock['packages'].get(relative)
  if not pinned or pinned['version']!=data['version']:raise RuntimeError('Installed/pinned JS dependency mismatch: '+relative)
  js[relative]={'name':data['name'],'version':data['version'],'integrity':pinned.get('integrity'),'resolved':pinned.get('resolved')}
  for path in files(package):
   if 'node_modules' in path.relative_to(package).parts or '__pycache__' in path.parts:continue
   copy(path,stage/'hub'/relative/path.relative_to(package))
  for name in data.get('dependencies',{}):todo.append(js_resolve(name,package))
  for name,info in data.get('peerDependencies',{}).items():
   if not data.get('peerDependenciesMeta',{}).get(name,{}).get('optional'):todo.append(js_resolve(name,package))
 (stage/'hub/package.json').write_text(json.dumps({'name':'immutable-pc-feed-contract28','private':True,'type':'module','dependencies':{name:json.loads((js_resolve(name,REPO/'hub')/'package.json').read_text())['version'] for name in JS_ROOTS}},indent=2)+'\n',encoding='utf-8')
 (stage/'js-dependencies.lock.json').write_text(json.dumps(js,indent=2)+'\n',encoding='utf-8')
 pyhome=pathlib.Path(sys.base_prefix);py=stage/'python';py.mkdir()
 for name in ['python.exe','python3.dll','python312.dll','vcruntime140.dll','vcruntime140_1.dll']:copy(pyhome/name,py/name)
 for path in (pyhome/'DLLs').iterdir():
  if path.is_file() and path.suffix.lower() in ['.pyd','.dll']:copy(path,py/'DLLs'/path.name)
 excluded={'site-packages','test','tests','idlelib','tkinter','ensurepip','turtledemo','__pycache__'}
 with zipfile.ZipFile(py/'python312.zip','w',compression=zipfile.ZIP_STORED) as z:
  for path in files(pyhome/'Lib'):
   rel=path.relative_to(pyhome/'Lib')
   if any(part in excluded for part in rel.parts) or path.suffix in ['.pyc','.pyo']:continue
   info=zipfile.ZipInfo(rel.as_posix(),date_time=(2020,1,1,0,0,0));info.create_system=0;z.writestr(info,path.read_bytes())
 (py/'python312._pth').write_text('python312.zip\nDLLs\nsite-packages\n../tools/pc28\n../\n',encoding='utf-8')
 python={};todo=list(PY_ROOTS)
 while todo:
  name=todo.pop();dist=md.distribution(name);key=dist.metadata['Name'].lower().replace('_','-')
  if key in python:continue
  if name in PY_ROOTS and dist.version!=PY_ROOTS[name]:raise RuntimeError('Required Python version mismatch: '+name)
  python[key]={'version':dist.version,'requires':[]}
  for entry in dist.files or []:
   if '..' in entry.parts or '__pycache__' in entry.parts or entry.suffix in ['.pyc','.pyo'] or entry.name=='direct_url.json':continue
   source=pathlib.Path(dist.locate_file(entry))
   if source.is_file():copy(source,py/'site-packages'/pathlib.Path(str(entry)))
  for raw in dist.requires or []:
   requirement=Requirement(raw)
   if requirement.marker and not requirement.marker.evaluate({'extra':''}):continue
   dependency=md.distribution(requirement.name)
   if dependency.version not in requirement.specifier:raise RuntimeError('Installed Python requirement not met: '+requirement.name)
   python[key]['requires'].append(requirement.name);todo.append(requirement.name)
 (stage/'python-dependencies.lock.json').write_text(json.dumps(python,indent=2)+'\n',encoding='utf-8')
 if any(sha((REPO/name).read_bytes())!=value for name,value in {**before,**source_schema}.items()):raise RuntimeError('Concurrent validator/schema edit; incomplete build retained, not installed')
 if freeze and (args.source_freeze.read_bytes()!=freeze_raw or any(sha((REPO/r['path']).read_bytes())!=r['sha256'] for r in freeze['files'])):raise RuntimeError('Source freeze changed during build; build retained, not installed')
 info={'nodeVersion':version,'nodeSHA256':sha(node_source.read_bytes()),'pythonVersion':sys.version.split()[0],'pythonSourceExeSHA256':sha((pyhome/'python.exe').read_bytes()),'sourceFileHashes':before,'schemaFileHashes':source_schema,'jobOrModelRuns':0,'liveActivation':False,'runtimeCodeUsesMutableBranch':False,'publicSourceCIFixture':args.ci_fixture};(stage/'runtime.json').write_text(json.dumps(info,indent=2)+'\n',encoding='utf-8')
 # Smoke with ONLY the bundled interpreter/path/dependencies. No jobs or live writes.
 smoke="import sys,json;import feed_guard28,jsonschema,requests,rfc3339_validator;from jsonschema import FormatChecker;print(json.dumps({'paths':sys.path,'formats':sorted(FormatChecker().checkers)}))"
 test=subprocess.run([str(py/'python.exe'),'-I','-B','-c',smoke],capture_output=True,text=True,timeout=30)
 if test.returncode:raise RuntimeError('Standalone Python dependency smoke failed; build retained')
 paths=json.loads(test.stdout)
 if any('c:/ai/' in p.lower().replace('\\','/') for p in paths['paths']):raise RuntimeError('Mutable branch import path in standalone runtime')
 node=subprocess.run([str(stage/'node/node.exe'),'--input-type=module','-e',"import './hub/src/contracts.js';console.log(JSON.stringify({ok:true,node:process.version}))"],cwd=stage,capture_output=True,text=True,timeout=45)
 if node.returncode:raise RuntimeError('Standalone Node policy import failed; build retained')
 manifest=inventory(stage);tree=sha(json.dumps(manifest,sort_keys=True,separators=(',',':')).encode());destination=base/tree
 tree_manifest={'version':1,'treeSHA256':tree,'files':manifest};(stage/'tree-manifest.json').write_text(json.dumps(tree_manifest,indent=2)+'\n',encoding='utf-8')
 if destination.exists():
  if inventory(destination)!=manifest:raise RuntimeError('Existing content-addressed tree differs; never overwrite/merge')
 else:
  # Windows executable inspection may briefly retain a directory handle after smoke exit.
  for attempt in range(6):
   try:os.rename(stage,destination);break
   except PermissionError:
    if attempt==5:raise
    time.sleep(2)
 for path in files(destination):os.chmod(path,stat.S_IREAD)
 receipt={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'state':'IMMUTABLE_RUNTIME_PREPARED_NOT_ACTIVATED','treeSHA256':tree,'runtime':str(destination),'files':len(manifest)+1,'bytes':sum(r['bytes'] for r in manifest),'bytesExcludesTreeManifest':True,'totalBytes':sum(r['bytes'] for r in manifest)+(destination/'tree-manifest.json').stat().st_size,'nodeVersion':version,'pythonVersion':sys.version.split()[0],'manifestSHA256':sha((destination/'hub/schemas/manifest.v1.json').read_bytes()),'publicSourceCIFixture':args.ci_fixture,'pythonPackages':python,'nodePackages':js,'standalonePythonPaths':paths,'schemas':len(source_schema),'sourceHashes':before,'checks':{'standalonePython':True,'standaloneNode':True,'mutableBranchDependency':False,'liveGuardActivation':False,'publisherEdited':False,'jobsOrModelsRun':False}};receipt_path.write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8');print(json.dumps({k:receipt[k] for k in ['state','treeSHA256','runtime','files','bytes','nodeVersion','schemas']}))
if __name__=='__main__':main()
