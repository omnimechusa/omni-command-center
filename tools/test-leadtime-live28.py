"""Real-source/real-Microsoft-token Lead Times acceptance, staging only.
Uses the existing UI model; each action is restored from its durable audit.
"""
import copy,datetime,importlib,json,math,pathlib,re,subprocess,sys,uuid
from zoneinfo import ZoneInfo
sys.path.insert(0,str(pathlib.Path(__file__).parent))
m=importlib.import_module('accept-live28')

def normal(value):return re.sub(r'[\s#]','',str(value or '')).lower().removeprefix('po')
def choose(api):
    document=m.check(api.read(m.ROOT+'leadtime/items.json')).json()
    day=datetime.datetime.now(ZoneInfo('America/Los_Angeles')).date().isoformat()
    code="const fs=require('fs'),r=require('./lib/restore27.js'),l=require('./lib/leadtime.js'),v=JSON.parse(fs.readFileSync(0,'utf8'));console.log(JSON.stringify(Object.entries(v.docs).filter(([id,x])=>!x._deleted&&r.holdingEligible(l.normalize(x),v.day)).map(([id])=>id)));"
    eligibility=subprocess.run(['node','-e',code],input=json.dumps({'docs':document.get('docs',{}),'day':day}),capture_output=True,text=True)
    if eligibility.returncode:raise RuntimeError('Existing UI eligibility model could not be checked')
    eligible=set(json.loads(eligibility.stdout))
    sys.path.insert(0,'C:/OmniAgent/common');import bo
    selection=pathlib.Path('C:/OmniAgent/runner/evidence28/live-hub/leadtime-selection.private.json')
    if selection.exists():
        prior=json.loads(selection.read_text(encoding='utf-8'))
        if prior.get('recordId') in eligible and datetime.datetime.now(datetime.timezone.utc).timestamp()-prior['atEpoch']<1800:
            status,po=bo.get('/v1/purchase-orders/'+str(prior['po']['id']))
            if status==200 and float(po.get('totalCost') or 0)==prior['cost']:return prior['cost'],prior['recordId'],po
    print(json.dumps({'step':'read-actual-PO-catalog','mutations':0}),flush=True)
    pulled=bo.pageall('purchase-orders')
    if isinstance(pulled,tuple):
        status,pos=pulled
        if status!=200:raise RuntimeError('Real PO catalog returned HTTP '+str(status))
    else:pos=pulled
    if not isinstance(pos,list):raise RuntimeError('Real PO catalog has an unrecognized shape')
    lookup={}
    for po in pos:
        try:cost=float(po.get('totalCost'))
        except (TypeError,ValueError):continue
        if not math.isfinite(cost) or cost<=0:continue
        for key in [po.get('id'),po.get('poNumber')]:lookup[normal(key)]=(cost,po)
    candidates=[]
    for rid,row in document.get('docs',{}).items():
        if rid not in eligible:continue
        if not isinstance(row,dict) or row.get('_deleted') or row.get('stage') in ['delivered','cancelled','closed'] or str(row.get('status','')).upper() in ['DELIVERED','CANCELLED','COMPLETE']:continue
        if re.search(r'\btest\b|prevent a void',str(row.get('item',''))+' '+str(row.get('detail','')),re.I):continue
        refs=[rid,row.get('po'),row.get('canonicalPo'),*(row.get('poRefs') if isinstance(row.get('poRefs'),list) else [])]
        pairs=[lookup[normal(value)] for value in refs if not isinstance(value,(dict,list)) and normal(value) in lookup]
        if pairs:
            cost,po=min(pairs,key=lambda p:p[0]);candidates.append((cost,rid,po))
    if not candidates:raise RuntimeError('No positive low-value real PO could be matched; no record invented')
    chosen=min(candidates,key=lambda p:p[0]);selection.parent.mkdir(parents=True,exist_ok=True)
    selection.write_text(json.dumps({'atEpoch':datetime.datetime.now(datetime.timezone.utc).timestamp(),'cost':chosen[0],'recordId':chosen[1],'po':chosen[2]}),encoding='utf-8')
    return chosen

def main():
    api=m.Live();me=m.check(api.request('GET','/v1/me')).json()
    if me.get('capabilities',{}).get('staging') is not True:raise RuntimeError('This test refuses production')
    day=datetime.datetime.now(ZoneInfo('America/Los_Angeles')).date()
    cost,rid,po=choose(api);eta=day+datetime.timedelta(days=1)
    while eta.weekday()>4:eta+=datetime.timedelta(days=1)
    cases=[{'action':'asked'},{'action':'eta','value':eta.isoformat()},{'action':'received'},{'action':'complete'},{'action':'cancelled'},*[{'action':'push','value':n} for n in [1,7,14,30]],{'action':'note','value':'R28 controlled staging acceptance; restored from its audit immediately.'}]
    receipts=[];path=m.ROOT+'leadtime/items.json'
    code="const fs=require('fs'),model=require('./lib/leadtime.js'),v=JSON.parse(fs.readFileSync(0,'utf8'));console.log(JSON.stringify(model.change(v.row,v.change,v.who,v.at,v.day)));"
    for change in cases:
        prior=m.check(api.read(path));before=prior.json();row=before['docs'][rid];at=datetime.datetime.now(datetime.timezone.utc).isoformat()
        p=subprocess.run(['node','-e',code],input=json.dumps({'row':row,'change':change,'who':'tcm@omnimechusa.com','at':at,'day':day.isoformat()}),capture_output=True,text=True)
        if p.returncode:raise RuntimeError('Existing UI model could not build '+change['action'])
        candidate=copy.deepcopy(before);wanted=json.loads(p.stdout);candidate['docs'][rid]=wanted
        op=str(uuid.uuid4());save=api.action(path,candidate,prior.headers.get('ETag'),op);receipt={'action':change['action'],'value':change.get('value') if change['action']=='push' else None,'HTTP':save.status_code,'operationId':op}
        if not save.ok:
            receipt.update(result='FAIL',code=save.json().get('error',{}).get('code'));receipts.append(receipt);print(json.dumps(receipt),flush=True);continue
        try:
            read=m.check(api.read(path));actual=read.json()['docs'][rid]
            strip=lambda x:{k:v for k,v in x.items() if k not in ['_at','_by']}
            receipt['result']='PASS' if strip(actual)==strip(wanted) and actual.get('_by')=='tcm@omnimechusa.com' else 'FAIL'
        finally:
            current=m.check(api.read(path));restore=m.check(api.request('POST','/v1/actions/restore',json={'restoreOf':op,'ifMatch':current.headers.get('ETag'),'operationId':str(uuid.uuid4())})).json()
            if m.check(api.read(path)).json()!=before:raise RuntimeError('Lead Times audited undo did not restore the exact before-state')
            receipt.update(restore='PASS',restoreOperationId=restore['operationId'])
        receipts.append(receipt);print(json.dumps(receipt),flush=True)
    out={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'mode':'staging only; actual current UI model, Microsoft TCM token, deployed Hub and real files','recordId':rid,'poId':po.get('id'),'poNumber':po.get('poNumber'),'actualTotalCost':cost,'sourceJobId':po.get('jobId'),'cases':receipts,'pass':sum(x['result']=='PASS' for x in receipts),'fail':sum(x['result']!='PASS' for x in receipts)}
    target=pathlib.Path('C:/OmniAgent/runner/evidence28/live-hub/leadtime-actions.private.json');target.write_text(json.dumps(out,indent=2),encoding='utf-8')
    print(json.dumps({'privateReceipt':str(target),'pass':out['pass'],'fail':out['fail'],'allSuccessfulActionsRestored':True,'productionDataChanged':False}))
    if out['fail']:sys.exit(1)
if __name__=='__main__':
    try:main()
    except Exception as e:
        print(str(e) if isinstance(e,RuntimeError) else type(e).__name__+': sensitive diagnostics suppressed',file=sys.stderr);sys.exit(1)
