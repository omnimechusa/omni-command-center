"""Bounded GET-only Public API discovery and exact file comparison. Never mutates PC sources."""
import argparse,hashlib,json,sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

def probe():
    sys.dont_write_bytecode=True
    sys.path.insert(0,'C:/OmniAgent/common')
    import bo
    status,first=bo.get('/v1/jobs?page=0&limit=1',tries=1)
    items=first.get('items',first.get('data',[])) if isinstance(first,dict) else []
    job=items[0].get('id') if items else None
    endpoints=['/v1/projects?page=0&page_size=1','/v1/purchaseorders?page=0&page_size=1','/v1/purchase-orders?page=0&page_size=1','/v1/crm?page=0&page_size=1','/v1/opportunities?page=0&page_size=1','/v1/job-reports?page=0&page_size=1','/v1/customers?page=0&page_size=1','/v1/properties?page=0&page_size=1','/v1/visits?page=0&page_size=1','/v1/attachments?page=0&page_size=1','/v1/photos?page=0&page_size=1','/v1/quotes?page=0&page_size=1','/v1/assets?page=0&page_size=1']
    if job:endpoints+=['/v1/jobs/'+str(job)+'/attachments','/v1/jobs/'+str(job)+'?include=attachments','/v1/jobs/'+str(job)+'/job-reports']
    def summarize(path,response):
        code,body=response
        rows=body.get('items',body.get('data',[])) if isinstance(body,dict) else body if isinstance(body,list) else []
        return {'endpoint':path.replace(str(job),'{sample-job-id}') if job else path,'status':code,'keys':sorted(body) if isinstance(body,dict) else [],'sampleCount':len(rows) if isinstance(rows,list) else None,'recordFields':sorted(rows[0]) if isinstance(rows,list) and rows and isinstance(rows[0],dict) else [],'completeCatalog':False}
    result=[summarize('/v1/jobs?page=0&limit=1',(status,first))]
    with ThreadPoolExecutor(max_workers=4) as pool:result+=list(pool.map(lambda path:summarize(path,bo.get(path,tries=1)),endpoints))
    return {'source':'normal common/bo.py GET helper','noWrites':True,'probes':result}

def compare(left,right):
    left,right=Path(left),Path(right)
    def files(root):return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
    a,b=files(left),files(right)
    return {'match':a==b,'missing':sorted(set(a)-set(b)),'extra':sorted(set(b)-set(a)),'different':sorted(k for k in a.keys()&b.keys() if a[k]!=b[k]),'files':len(a),'kind':'actual byte comparison; not evidence of independently executed runs'}

def service_compare():
    """Two independent actual API snapshots; no live output publication or scheduler change."""
    import importlib.util,csv,subprocess,datetime
    sys.dont_write_bytecode=True
    sys.path.insert(0,'C:/OmniAgent/common')
    import bo
    spec=importlib.util.spec_from_file_location('r28_legacy_service',Path('C:/OmniAgent/service/jobs-index.py'))
    legacy=importlib.util.module_from_spec(spec);spec.loader.exec_module(legacy)
    scorecard={}
    score=Path('C:/OmniAgent/scorecard/work/out/jobs.csv')
    if score.exists():
        with score.open(encoding='utf-8-sig') as stream:
            scorecard={str(row.get('Job/Project #') or ''):row.get('Report dept') or '' for row in csv.DictReader(stream)}
    evidence=[]
    for run in range(2):
        _,jobs=bo.pageall('jobs',pp='limit');_,visits=bo.pageall('visits')
        expected=legacy.build(jobs,visits,scorecard)
        inputs={'jobs':jobs,'visits':visits,'scorecard':scorecard,'updatedAt':expected['updatedAt']}
        result=subprocess.run(['node','hub/src/jobs/compare-service.mjs'],input=json.dumps(inputs),capture_output=True,text=True,encoding='utf-8')
        if result.returncode:raise RuntimeError('node_builder_failed')
        actual=json.loads(result.stdout)
        def digest(value):return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()).hexdigest()
        evidence.append({'run':run+1,'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'jobs':len(jobs),'visits':len(visits),'reports':len(expected['reports']),'match':expected==actual,'pcProjectionSHA256':digest(expected),'hubProjectionSHA256':digest(actual),'changedTopLevelFields':[k for k in expected if expected[k]!=actual.get(k)],'actual':True,'published':False,'scope':'Same independently fetched actual API snapshot passed to legacy Python and Hub Node projections; not two published Hub/PC scheduled runs','baselineSourceSHA256':hashlib.sha256(Path('C:/OmniAgent/service/jobs-index.py').read_bytes()).hexdigest()})
    return evidence

def projection_checks():
    """Synthetic differential checks against actual legacy pure functions; no auth, sends or writes."""
    import ast,datetime,html,re,subprocess
    from urllib.parse import quote
    source=Path('C:/OmniAgent/qbolive/qbolive.py')
    names={'number','extract_aging','extract_balance_sheet','extract_invoice_aging','parse_qbo_date','sum_field','attach_customer_credits'}
    tree=ast.parse(source.read_text(encoding='utf-8-sig'));space={'date':datetime.date,'datetime':datetime.datetime,'re':re}
    exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in names],type_ignores=[]),'legacy-pure','exec'),space)
    def cells(*values):return {'ColData':[{'value':v} for v in values]}
    aging={'Columns':{'Column':[{'ColTitle':c} for c in ['Name','Current','61-90','Total']]},'Rows':{'Row':[{'Header':cells('Fixture'), 'Summary':cells('',100,20,120)},{'group':'GrandTotal','Summary':cells('',100,20,120)}]}}
    balance={'Rows':{'Row':[{'Header':cells('Bank Accounts'),'Rows':{'Row':[{'type':'Data',**cells('Checking',200)},{'type':'Data',**cells('Payments to deposit',50)}]}}]}}
    invoices={'Columns':{'Column':[{'ColTitle':c} for c in ['Type','Due Date','Open Balance','Customer']]},'Rows':{'Row':[{'type':'Data',**cells('Invoice','2026-09-01',100,'Fixture')},{'type':'Data',**cells('Payment','2026-09-01',-20,'Fixture')}]}}
    q={'mode':'qbo','aging':aging,'balance':balance,'invoices':invoices,'today':'2026-12-16','customers':[{'name':'Fixture','total':100,'over60':100}],'payments':[{'UnappliedAmt':10,'CustomerRef':{'name':'Fixture'}}],'credits':[],'rounding':[2.675,2.685,-2.675,0.125,0.375,100.005]}
    expected={'aging':space['extract_aging'](aging,'over60'),'balance':space['extract_balance_sheet'](balance),'invoices':space['extract_invoice_aging'](invoices,q['today']),'credits':space['attach_customer_credits'](q['customers'],q['payments'],q['credits']),'rounding':[round(n,2) for n in q['rounding']]}
    checks=[]
    def node(payload):
        result=subprocess.run(['node','hub/src/jobs/compare-projections.mjs'],input=json.dumps(payload),capture_output=True,text=True,encoding='utf-8')
        if result.returncode:raise RuntimeError('node_projection_check_failed')
        return json.loads(result.stdout)
    checks.append({'projection':'QBO pure parsers + Python cents rounding','match':node(q)==expected,'fixture':True,'actualPublishedRun':False})
    import collections,textwrap
    maintenance_source=Path('C:/OmniAgent/maint/pull.py').read_text(encoding='utf-8-sig')
    maintenance_tree=ast.parse(maintenance_source);main=next(n for n in maintenance_tree.body if isinstance(n,ast.FunctionDef) and n.name=='main')
    defs=[n for n in main.body if isinstance(n,ast.FunctionDef) and n.name in ['day','q_of']]
    today=datetime.date(2026,12,16);ns={'dt':datetime,'collections':collections,'TODAY':today,'NEW_DAYS':45,'STALE_DAYS':10,'ORDER_LEAD':21,'OPEN_ST':{'Unscheduled','Scheduled','Open','Overdue','In Progress'},'DEAD_ST':{'Canceled','Cancelled'},'THIS_Q':'2026Q4','Q_START':datetime.date(2026,10,1),'Q_END':datetime.date(2026,12,31)}
    exec(compile(ast.Module(body=defs,type_ignores=[]),'legacy-maint-pure','exec'),ns)
    maint={'jobs':[{'id':'job1','customIdentifier':'9260001','serviceAgreementId':'a','status':'Scheduled','dueDate':'2026-12-05'},{'id':'job2','customIdentifier':'9260002','serviceAgreementId':'a','status':'Complete','dueDate':'2026-12-01'},{'id':'job3','customIdentifier':'9260003','serviceAgreementId':'a','status':'Unscheduled'}],'visits':[{'id':'v','jobId':'job1','scheduledFor':1797508800,'visitNumber':1,'submittedBy':{'username':'Fixture'}}],'agreements':[{'id':'a','agreementNumber':'A1','serviceAgreementTypeId':'t','startDate':'2026-12-01','endDate':'2027-01-05'},{'id':'empty'}],'agreementTypes':[{'id':'t','name':'Plan'}],'purchaseOrders':[{'id':'po','jobId':'job1','status':'Ordered','poNumber':'PO1'}],'today':today.isoformat(),'updatedAt':'2026-12-17T02:00:00Z'}
    ns.update(jobs=maint['jobs'],visits=maint['visits'],agrs=maint['agreements'],types=maint['agreementTypes'],pos=maint['purchaseOrders'])
    block=maintenance_source[maintenance_source.index('    TYPE = {'):maintenance_source.index('    stamp = dt.datetime.now')]
    exec(textwrap.dedent(block),ns)
    expected={'trips':{'updatedAt':maint['updatedAt'],'docs':ns['trips']},'agreements':{'updatedAt':maint['updatedAt'],'docs':ns['ags']},'lanes':dict(ns['counts'])}
    checks.append({'projection':'Actual PC Maintenance trips/agreements pure transforms','match':node({'mode':'maintenance','input':maint})==expected,'fixture':True,'actualPublishedRun':False})

    renderer=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/wrapup/project-docs/newsletter-render.py.md'
    ns={'__name__':'legacy_renderer_pure'};exec(compile(renderer.read_text(encoding='utf-8-sig'),str(renderer),'exec'),ns)
    fixture={'asof':'2026-12-16','_today':'2026-12-16','week':'Week fixture','prepared':'Prepared fixture','jobs':[{'job':'26119','crew':'Crew','s':'new','label':'New','r':'ok','rl':'Ready'}],'grid':[{'name':'Crew','days':[{'j':'26119','t':'Site','new':True}]}],'days':['MON'],'upcoming':[],'lists':[{'who':'Tom','items':[['Do work',1,'2026-12-16']]}],'ready':[],'needs':[],'orders':[],'permits':[],'leads':[],'notes':[],'mat_kind':{},'sources':'Actual sources required'}
    old=ns['render'](fixture)
    new=node({'mode':'wrapup','input':fixture,'options':{'today':'2026-12-16','listBase':ns['LISTV']}})
    checks.append({'projection':'Wrapup full legacy table renderer (score fragment separate)','match':old==new,'fixture':True,'actualPublishedRun':False,'pythonBytes':len(old.encode()),'nodeBytes':len(new.encode()),'firstDifference':next((i for i,(a,b) in enumerate(zip(old,new)) if a!=b),None),'legacyRendererSHA256':hashlib.sha256(renderer.read_bytes()).hexdigest()})
    fixture.update(upcoming=[{'when':'Next week','job':'26119','what':'Return','s':'ret','label':'Return'}],ready=[{'job':'26119','nr':'Return','crew':'Crew','mat':'Equipment','rk':'wait','rl':'Confirm','rd':'Source detail','ml':'Ready','mt':'Materials confirmed'}],needs=[{'item':'Pump','job':'26119','who':'Owner','by':'Friday'}],orders=[{'item':'Pump','job':'26119','s':'ordered','label':'Ordered','ml':'Ready','detail':'PO proof','id':4}],permits=[{'permit':'Mechanical','job':'26119','todo':'Inspect','when':'Friday'}],leads=[{'item':'Pump','lead':'2 weeks','note':'Confirmed'}],notes=[{'title':'Heads up','items':['Plain source',{'t':'Current','until':'2026-12-16'},{'t':'Expired','until':'2026-12-15'}]}],mat_kind={'Ready':'ok'})
    fixture['lists'][0]['items']+=[{'t':'Moved task','id':2,'due':'2026-12-17','was':'2026-12-15'},['Old task',3,'2026-11-01'],['Future task',5,'2027-01-01']]
    old=ns['render'](fixture);new=node({'mode':'wrapup','input':fixture,'options':{'today':'2026-12-16','listBase':ns['LISTV']}})
    checks.append({'projection':'Wrapup all sections and expired/moved/old/future source rows','match':old==new,'fixture':True,'actualPublishedRun':False,'pythonBytes':len(old.encode()),'nodeBytes':len(new.encode()),'firstDifference':next((i for i,(a,b) in enumerate(zip(old,new)) if a!=b),None)})
    return checks

def current_contracts():
    import datetime,subprocess
    from zoneinfo import ZoneInfo
    root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents'
    day=datetime.datetime.now(ZoneInfo('America/Los_Angeles')).date().isoformat()
    checks=[('service-index','Open Construction Projects/Claude outputs/boards/service/jobs-index.json'),('photo-manifest','Marketing/Social Media/BuildOps Photos/'+day+'/manifest.json'),('fieldreports-media','Open Construction Projects/Claude outputs/boards/cc/fieldreports-media.json'),('qbo-live','Open Construction Projects/Claude outputs/boards/finance/qbo/live.json')]
    results=[]
    for name,relative in checks:
        p=root/relative
        try:
            value=json.loads(p.read_text(encoding='utf-8-sig'));result=subprocess.run(['node','hub/src/jobs/compare-projections.mjs'],input=json.dumps({'mode':'contract','name':name,'value':value}),capture_output=True,text=True,encoding='utf-8')
            results.append({'schema':name,'path':relative,'valid':result.returncode==0,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'privateValuesLogged':False})
        except (OSError,ValueError):results.append({'schema':name,'available':False,'privateValuesLogged':False})
    return results

def cloud_service_run(operation_id,include_pc_reference=False):
    """One fixed staging owner action via existing Azure CLI sign-in; no token output/storage."""
    import base64,os,re,subprocess,time,urllib.request,urllib.error
    if not operation_id or not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',operation_id):raise ValueError('bounded_operation_id_required')
    audience='api://f6df4acf-9197-40db-a065-b3fe92ac7bb8'
    # Same normal, existing tcm tenant-only CLI auth route as test-hub28-live.cjs.
    command='az account get-access-token --subscription f84cdcfc-23df-4903-8720-565585fa7f8e --resource '+audience+' --query accessToken --output tsv'
    cli=subprocess.run([os.environ.get('ComSpec','cmd.exe'),'/d','/s','/c',command],capture_output=True,text=True,timeout=45)
    if cli.returncode or not cli.stdout.strip():return {'httpStatus':None,'error':'existing_tcm_hub_cli_auth_unavailable','tokenLogged':False}
    token=cli.stdout.strip();part=token.split('.')[1];claims=json.loads(base64.urlsafe_b64decode(part+'='*(-len(part)%4)))
    identity=str(claims.get('preferred_username') or claims.get('upn') or claims.get('unique_name') or '').lower()
    if identity!='tcm@omnimechusa.com' or claims.get('aud')!=audience or 'access_as_user' not in claims.get('scp','').split() or claims.get('exp',0)<time.time()+60:return {'httpStatus':None,'error':'existing_tcm_hub_token_context_mismatch','tokenLogged':False}
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs):return None
    endpoint='https://omni-hub-f6df4a-staging.azurewebsites.net/v1/actions/job-run'
    preflight=urllib.request.Request('https://omni-hub-f6df4a-staging.azurewebsites.net/v1/me',headers={'Authorization':'Bearer '+token},method='GET')
    try:
        with urllib.request.build_opener(NoRedirect).open(preflight,timeout=30) as response:capabilities=json.loads(response.read()).get('capabilities',{})
        if capabilities.get('staging') is not True or 'service-index' not in capabilities.get('manualJobs',[]):return {'httpStatus':None,'error':'core_manual_service_job_not_enabled','manualCapabilityAdvertised':'manualJobs' in capabilities,'staging':capabilities.get('staging'),'tokenLogged':False}
    except Exception as error:return {'httpStatus':None,'error':'core_preflight_'+type(error).__name__,'tokenLogged':False}
    payload={'job':'service-index','operationId':operation_id}
    if include_pc_reference:
        if capabilities.get('pcProducerReferenceUpload') is not True:return {'httpStatus':None,'error':'core_pc_reference_upload_not_enabled','tokenLogged':False}
        import datetime
        source=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/service/jobs-index.json'
        raw=source.read_bytes();document=json.loads(raw.decode('utf-8-sig'))
        producer_hash=hashlib.sha256(Path('C:/OmniAgent/maint/pull.py').read_bytes()).hexdigest()
        if producer_hash!='97cc0f543f1592730753d10f199a6b1d1dfaccb062a96f3d430c39eb835906d3':return {'error':'pc_writer_source_changed_requires_review','tokenLogged':False}
        if source.read_bytes()!=raw:return {'error':'pc_writer_file_changed_during_capture','tokenLogged':False}
        payload['pcReference']={'contentBase64':base64.b64encode(raw).decode('ascii'),'sha256':hashlib.sha256(raw).hexdigest(),'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'writerTask':'Omni Maintenance Pull','writerSourceSHA256':producer_hash}
        if len(json.dumps(payload).encode())>1024*1024:return {'error':'pc_reference_upload_exceeds_core_limit','tokenLogged':False}
    request=urllib.request.Request(endpoint,data=json.dumps(payload).encode(),headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},method='POST')
    try:
        with urllib.request.build_opener(NoRedirect).open(request,timeout=220) as response:
            data=json.loads(response.read());status=response.status
    except urllib.error.HTTPError as error:
        try:data=json.loads(error.read())
        except ValueError:data={}
        return {'httpStatus':error.code,'error':data.get('error',{}).get('code') if isinstance(data.get('error'),dict) else data.get('code','cloud_action_failed'),'operationId':operation_id,'tokenLogged':False}
    except Exception as error:return {'httpStatus':None,'error':type(error).__name__,'operationId':operation_id,'tokenLogged':False}
    return {'httpStatus':status,'operationId':operation_id,'status':data.get('status'),'published':data.get('published'),'mode':data.get('mode'),'publication':data.get('publication'),'comparison':data.get('comparison'),'cutoverPermitted':data.get('cutoverPermitted'),'tokenLogged':False}

def inspect_cloud_service(operation_id):
    """Read actual saved private artifacts through normal admin CLI data access; metadata only out."""
    import os,re,subprocess
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',operation_id or ''):raise ValueError('operation_id_invalid')
    receipt_path=Path('C:/OmniAgent/runner/evidence28/live-hub')/('service-index-'+operation_id+'.private.json')
    receipt=json.loads(receipt_path.read_text(encoding='utf-8-sig'));result=receipt.get('result',receipt)
    payload={'publication':result['publication'],'localPath':str(Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/service/jobs-index.json')}
    program=r"""
import {readFileSync} from 'node:fs';import {AzureCliCredential} from '@azure/identity';import {BlobServiceClient} from '@azure/storage-blob';import {createHash} from 'node:crypto';import {compareLegacy} from './src/jobs/comparison.mjs';
let input='';for await(const c of process.stdin)input+=c;const info=JSON.parse(input),hash=b=>createHash('sha256').update(b).digest('hex');
try{
 const container=new BlobServiceClient('https://omnisharedblobkxzes2tldz.blob.core.windows.net',new AzureCliCredential({tenantId:'f84cdcfc-23df-4903-8720-565585fa7f8e'})).getContainerClient('hub-staging');const values=[];
 for(const name of ['Open Construction Projects/Claude outputs/boards/service/jobs-index.json','jobs-evidence/service-index/pc-reference.json']){const artifact=info.publication.artifacts.find(a=>a.path===name);if(!artifact?.blobKey.startsWith('jobs-runs/service-index/'))throw Error('artifact route invalid');const bytes=await container.getBlockBlobClient(artifact.blobKey).downloadToBuffer();if(hash(bytes)!==artifact.sha256)throw Error('artifact hash mismatch');values.push(JSON.parse(bytes.toString()));}
 const localBytes=readFileSync(info.localPath),local=JSON.parse(localBytes.toString('utf8').replace(/^\uFEFF/,''));
 function keyed(a,b){const out={};for(const [group,key] of [['jobs','jobId'],['reports','id']]){const am=new Map(a[group].map(r=>[r[key],r])),bm=new Map(b[group].map(r=>[r[key],r])),fields={};let changed=0;for(const [id,row] of am){if(!bm.has(id))continue;let any=false;for(const k of new Set([...Object.keys(row),...Object.keys(bm.get(id))]))if(JSON.stringify(row[k])!==JSON.stringify(bm.get(id)[k])){fields[k]=(fields[k]||0)+1;any=true;}if(any)changed++;}out[group]={left:a[group].length,right:b[group].length,leftOnly:[...am.keys()].filter(k=>!bm.has(k)).length,rightOnly:[...bm.keys()].filter(k=>!am.has(k)).length,sameOrder:a[group].map(r=>r[key]).join('|')===b[group].map(r=>r[key]).join('|'),matchedRowsChanged:changed,fieldsChanged:fields};}return out;}
 const raw=compareLegacy(local,values[0]);console.log(JSON.stringify({artifactHashesVerified:true,candidateUpdatedAt:values[0].updatedAt,cloudReferenceUpdatedAt:values[1].updatedAt,localPCUpdatedAt:local.updatedAt,localPCSHA256:hash(localBytes),localStableDuringRead:hash(localBytes)===hash(readFileSync(info.localPath)),candidateVsCloudReference:keyed(values[0],values[1]),candidateVsLocalPC:keyed(values[0],local),candidateVsLocalPCRaw:{exactMatch:raw.exactMatch,businessFieldsMatch:raw.businessFieldsMatch,allFields:raw.allFieldDifferenceCount,businessFields:raw.businessFieldDifferenceCount,first40Paths:raw.differences.slice(0,40)},privateValuesLogged:false}));
}catch(error){console.log(JSON.stringify({artifactReadAvailable:false,status:error.statusCode??null,code:error.code??error.name,tokenLogged:false}));}
"""
    process=subprocess.run(['node','--input-type=module','-e',program],input=json.dumps(payload),capture_output=True,text=True,encoding='utf-8',cwd=str(Path(__file__).resolve().parents[2]/'hub'),timeout=90)
    if process.returncode:return {'artifactReadAvailable':False,'error':'artifact_inspector_failed','privateValuesLogged':False}
    return json.loads(process.stdout)

def capture_legacy_service_reference():
    """Run unchanged actual PC API/data pipeline independently into PRIVATE evidence only."""
    import csv,datetime,importlib.util
    sys.dont_write_bytecode=True
    sys.path.insert(0,'C:/OmniAgent/common')
    import bo
    start=datetime.datetime.now(datetime.timezone.utc).isoformat()
    _,jobs=bo.pageall('jobs',pp='limit');_,visits=bo.pageall('visits')
    for route,count in [('/v1/jobs?page=0&limit=1',len(jobs)),('/v1/visits?page=0&page_size=1',len(visits))]:
        status,data=bo.get(route,tries=1)
        if status!=200 or data.get('totalCount')!=count:raise RuntimeError('actual_catalog_incomplete_or_changed')
    def load(name,path):
        spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
    dispatch=load('r28_actual_pc_dispatch','C:/OmniAgent/maint/dispatch19.py');audit=dispatch.enrich_visits(visits,bo.get)
    legacy=load('r28_actual_pc_service','C:/OmniAgent/service/jobs-index.py')
    score_path=Path('C:/OmniAgent/scorecard/work/out/jobs.csv')
    with score_path.open(encoding='utf-8-sig') as f:score={str(r.get('Job/Project #') or ''):r.get('Report dept') or '' for r in csv.DictReader(f)}
    value=legacy.build(jobs,visits,score);raw=json.dumps(value,ensure_ascii=False).encode();digest=hashlib.sha256(raw).hexdigest()
    folder=Path('C:/OmniAgent/runner/evidence28/live-hub');snapshot=folder/('pc-api-source-'+digest+'.private.json')
    if not snapshot.exists():
        with snapshot.open('xb') as f:f.write(raw)
    assert snapshot.read_bytes()==raw
    receipt={'startedAt':start,'completedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'pcRunId':'pc-api-source-'+digest,'sourceUpdatedAt':value['updatedAt'],'snapshot':str(snapshot),'snapshotSHA256':digest,'jobs':len(jobs),'visits':len(visits),'reports':len(value['reports']),'dispatchDetailReads':audit['detailReads'],'dispatchFailures':audit['failedReads'],'actual':True,'scheduledTaskRun':False,'productionOutputWritten':False,'mode':'independent API-only execution of exact unchanged PC writer transform into private evidence','sourceHashes':{name:hashlib.sha256(Path(path).read_bytes()).hexdigest() for name,path in [('maintenance','C:/OmniAgent/maint/pull.py'),('dispatch','C:/OmniAgent/maint/dispatch19.py'),('builder','C:/OmniAgent/service/jobs-index.py'),('scorecard',str(score_path))]},'tokenLogged':False}
    metadata=folder/('pc-api-source-'+digest+'.receipt.private.json')
    if not metadata.exists():
        with metadata.open('x',encoding='utf-8') as f:json.dump(receipt,f,indent=2)
    return receipt

def photo_pull_once():
    """User-authorized legacy pull through existing no-send wrapper; no source/task edits."""
    import importlib.util,io,os,subprocess,datetime
    from contextlib import redirect_stdout,redirect_stderr
    check=subprocess.run(['powershell','-NoProfile','-Command',"$photoActive28=Get-ScheduledTask | Where-Object { $_.TaskName -eq 'Omni BuildOps photo pull' -and $_.State -eq 'Running' }; $photoProcesses28=Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^python(w)?\\.exe$' -and $_.CommandLine -match 'photo_pull\\.py|photo_refresh27\\.py' }; if($photoActive28 -or $photoProcesses28){exit 2}; exit 0"],capture_output=True)
    if check.returncode:return {'status':'blocked','reason':'photo_task_or_process_running_or_check_failed'}
    home=Path(os.environ['LOCALAPPDATA'])/'OmniJobBoard'
    before=json.loads((home/'state/photo_pull.json').read_text(encoding='utf-8-sig'))
    spec=importlib.util.spec_from_file_location('r28_photo_wrapper',Path(__file__).resolve().parent.parent/'pc27/photo_refresh27.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    checked=datetime.datetime.now(datetime.timezone.utc).isoformat()
    try:
        with redirect_stdout(io.StringIO()),redirect_stderr(io.StringIO()):code=module.run()
        reason=None
    except Exception as error:code=1;reason=type(error).__name__
    after=json.loads((home/'state/photo_pull.json').read_text(encoding='utf-8-sig'))
    return {'checkedAt':checked,'exitCode':code,'errorType':reason,'lastGoodBefore':before.get('lastOk'),'lastGoodAfter':after.get('lastOk'),'seenBefore':len(before.get('seen',[])),'seenAfter':len(after.get('seen',[])),'sendsSuppressed':True,'selfUpdateAndBackfillSuppressed':True,'taskDefinitionsChanged':False,'sourceFilesChanged':False,'apiOnlyMigrationProof':False}

if __name__=='__main__':
    p=argparse.ArgumentParser();group=p.add_mutually_exclusive_group(required=True);group.add_argument('--probe',action='store_true');group.add_argument('--service-compare',action='store_true');group.add_argument('--photo-pull',action='store_true');group.add_argument('--projection-checks',action='store_true');group.add_argument('--current-contracts',action='store_true');group.add_argument('--cloud-service-run',metavar='OPERATION_ID');group.add_argument('--inspect-cloud-service',metavar='OPERATION_ID');group.add_argument('--cloud-service-with-pc-reference',metavar='OPERATION_ID');group.add_argument('--capture-legacy-service-reference',action='store_true');group.add_argument('--compare',nargs=2);args=p.parse_args()
    print(json.dumps(capture_legacy_service_reference() if args.capture_legacy_service_reference else cloud_service_run(args.cloud_service_with_pc_reference,True) if args.cloud_service_with_pc_reference else inspect_cloud_service(args.inspect_cloud_service) if args.inspect_cloud_service else cloud_service_run(args.cloud_service_run) if args.cloud_service_run else current_contracts() if args.current_contracts else projection_checks() if args.projection_checks else photo_pull_once() if args.photo_pull else probe() if args.probe else service_compare() if args.service_compare else compare(*args.compare),indent=2))
