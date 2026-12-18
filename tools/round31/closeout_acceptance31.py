"""One authorized internal draft acceptance; never duplicate an active ticket."""
import pathlib,json,uuid,datetime,subprocess,sys,ast,re
ROOT=pathlib.Path(__file__).resolve().parents[2];CO=pathlib.Path('C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');proof=pathlib.Path('C:/OmniAgent/local/round31/closeout-live-acceptance31.json')
if proof.exists():
 prior=json.loads(proof.read_text());done=CO/'dispatch/done'/(prior['id']+'.json')
 if not done.exists():raise SystemExit('Previous acceptance is still active; not duplicated')
 terminal=json.loads(done.read_text(encoding='utf-8-sig'))
 if terminal.get('status')=='done':raise SystemExit('Previous acceptance already completed; not duplicated')
 if terminal.get('status')not in {'failed','blocked'}:raise SystemExit('Previous outcome is unknown; not duplicated')
row=json.loads((CO/'boards/operations/closeout31.json').read_text())['docs']['5'];ident='cc-closeout31-'+str(uuid.uuid4());at=datetime.datetime.now(datetime.timezone.utc).isoformat();code="const m=require('./lib/closeout31'),r=JSON.parse(process.argv[1]),job=m.job(r.row,r.actor,r.id,r.at);process.stdout.write(JSON.stringify({job,filename:m.filename(job)}))";result=subprocess.run(['node','-e',code,json.dumps({'row':row,'actor':'codex-round31-acceptance','id':ident,'at':at})],cwd=ROOT,capture_output=True,text=True,check=True);built=json.loads(result.stdout);job=built['job'];filename=built['filename']
sys.path.insert(0,'C:/OmniAgent/dispatch');from contracts import validate,decision;from host import target_path
validate(job,'job');state,reason=decision(job)
if state!='run':raise RuntimeError('Closeout request blocked: '+str(reason))
for output in job['outputs']:target_path(job,output)
tree=ast.parse(pathlib.Path('C:/OmniAgent/dispatch/engine30.py').read_text());pattern=next(n.args[0].value for n in ast.walk(tree)if isinstance(n,ast.Call)and isinstance(n.func,ast.Attribute)and n.func.attr=='fullmatch'and n.args and isinstance(n.args[0],ast.Constant)and isinstance(n.args[0].value,str)and n.args[0].value.startswith('[0-9]{8}-[0-9]{4}'))
if not re.fullmatch(pattern,filename):raise ValueError('Filename rejected by actual installed dispatcher expression')
sys.path.insert(0,'C:/OmniAgent/common');from selected_token31 import graph_token
import requests
session=requests.Session();session.headers['Authorization']='Bearer '+graph_token();url='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/root:/Open Construction Projects/Claude outputs/dispatch/inbox/'+filename+':/content';data=json.dumps(job,ensure_ascii=False).encode();response=session.put(url,data=data,headers={'If-None-Match':'*','Content-Type':'application/json'},timeout=60);response.raise_for_status();checked=session.get(url,timeout=60)
if checked.content!=data:raise RuntimeError('Internal draft request readback failed')
(CO/'dispatch/inbox'/filename).write_bytes(data);value={'id':ident,'filename':filename,'job':'26105','createdBy':'codex-round31-acceptance','phase':'queued','inputs':job['brief']['inputs'],'outputs':job['outputs'],'remoteBytesEqual':True,'installedFilenameRulePassed':True};proof.write_text(json.dumps(value,indent=2));print(json.dumps({'id':ident,'filename':filename,'state':'queued, not complete','installedFilenameRulePassed':True}))
