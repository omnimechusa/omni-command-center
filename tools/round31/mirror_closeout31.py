"""Mirror the already-read exact CloseOut runbooks; no Claude project mutation."""
import pathlib,json,hashlib,importlib.util,requests,datetime
ROOT=pathlib.Path(__file__).resolve().parents[2];CO=pathlib.Path('C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');NAMES=['skills/omni-closeout-package/SKILL.md','package-build-standard-v3.md','daikincity-library-api.md','manufacturer-warranty-process.md','STATE.md','tools/build_multi.py','tools/cover_letter.py','startup-commissioning-09.md','library-file-ops.md','buildops-integration.md','tools/build_package.py','tools/split_package.py','tools/trim_manual.py','tools/make_warranties.py']
docs=json.loads(pathlib.Path('C:/OmniAgent/local/round31/closeout-project-docs31.json').read_text());selected={name:next(d['content']for d in docs if d.get('file_name')=='claude/'+name)for name in NAMES};selected['omni-closeout-package-1.12.0.md']=pathlib.Path('C:/OmniAgent/local/round31/closeout-package-skill31.md').read_text(encoding='utf-8')
spec=importlib.util.spec_from_file_location('p28','C:/AI/round28/hub/infra/provision28.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);s=requests.Session();s.headers['Authorization']='Bearer '+m.graph_token();base='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz';prefix='Open Construction Projects/Claude outputs/gate/project-docs/CloseOut Documents';folders=set();proof=[]
def ensure(path):
 if path in folders:return
 endpoint=base+'/root:/'+requests.utils.quote(path,safe='/')+':';response=s.get(endpoint,timeout=45)
 if response.status_code==404:
  parent,name=path.rsplit('/',1);ensure(parent);response=s.post(base+'/root:/'+requests.utils.quote(parent,safe='/')+':/children',json={'name':name,'folder':{},'@microsoft.graph.conflictBehavior':'fail'},timeout=45)
 if response.status_code not in(200,201,409):raise RuntimeError('Runbook folder HTTP '+str(response.status_code))
 folders.add(path)
for name,text in selected.items():
 path=prefix+'/'+name;ensure(path.rsplit('/',1)[0]);file=CO/'gate/project-docs/CloseOut Documents'/name;file.parent.mkdir(parents=True,exist_ok=True);data=text.encode('utf-8');file.write_bytes(data);endpoint=base+'/root:/'+requests.utils.quote(path,safe='/')+':/content';response=s.put(endpoint,data=data,timeout=60)
 if response.status_code not in(200,201):raise RuntimeError('Runbook PUT HTTP '+str(response.status_code))
 checked=s.get(endpoint,timeout=45)
 if checked.content!=data:raise RuntimeError('Runbook readback mismatch')
 proof.append({'file':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'remoteBytesEqual':True})
# Add only the exact source names to the existing nightly mirror targets.
for path in [pathlib.Path('C:/OmniAgent/shifts/project_docs26.py'),ROOT/'tools/pc26/project_docs26.py']:
 text=path.read_text(encoding='utf-8-sig')
 if "'CloseOut Documents':"not in text:
  saved=pathlib.Path('C:/OmniAgent/local/round31/closeout-mirror-before');saved.mkdir(exist_ok=True);(saved/(path.parent.name+'-'+path.name)).write_bytes(path.read_bytes());text=text.replace('TARGETS={','TARGETS={\n '+repr('CloseOut Documents')+':'+repr(NAMES)+',',1);path.write_text(text,encoding='utf-8')
pathlib.Path('C:/OmniAgent/local/round31/closeout-runbook-mirror31.json').write_text(json.dumps(proof,indent=2));print(json.dumps({'files':len(proof),'remoteReadback':all(x['remoteBytesEqual']for x in proof)}))
