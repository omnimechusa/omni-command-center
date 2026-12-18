"""Collect dedicated, Tom-readable team outboxes. All Graph calls are GET only.

Settings/mail remain private in each drive. Company request identity/fields are
validated before the existing PC projector writes operating files as Tom.
"""
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import quote
import json,re,subprocess
from zoneinfo import ZoneInfo
try:from operating_sources27 import read,write
except ModuleNotFoundError:from pc27.operating_sources27 import read,write
try:from operating_requests26 import validate,run as project_ops,PEOPLE
except ModuleNotFoundError:from pc26.operating_requests26 import validate,run as project_ops,PEOPLE

UUID=re.compile(r'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$',re.I)
KINDS=('ops-requests','exception-requests','leadtime-requests','callback-link-requests','uniform-requests','sales-requests','closeout-requests','timecard-requests')

def run(root,graph,model=Path('C:/OmniAgent/command-center24/leadtime-model27.cjs')):
    sales_graph31=None
    root=Path(root);target=root/'boards/operations/drive-requests27.json';receipt=read(target,{'docs':{}});sources={};applied=0
    for person,email in PEOPLE.items():
        for kind in KINDS:
            base='/users/'+quote(email,safe='')+'/drive/root:/Apps/Omni%20Command%20Center/'+quote(email,safe='')+'/Requests/'+kind
            source_key=person+'/'+kind
            try:
                rows=list(graph.pages(base+':/children',{'$select':'id,name,file','$top':200}))
                sources[source_key]={'readable':True,'files':len(rows)}
            except Exception as error:
                sources[source_key]={'readable':False,'reason':str(error)[:180]};continue
            for item in rows:
                name=item.get('name','');ident=name.removesuffix('.json');key=person+'/'+ident
                if not name.endswith('.json') or not UUID.fullmatch(ident) or key in receipt['docs']:continue
                try:
                    raw=graph.request('GET',base+'/'+name+':/content',binary=True)
                    request=json.loads(raw.decode('utf-8-sig') if isinstance(raw,bytes) else raw) if not isinstance(raw,dict) else raw
                    if request.get('id')!=ident or request.get('by',request.get('requested_by'))!=email:raise ValueError('Request identity mismatch')
                    outcome='applied'
                    closeout_job31=None
                    if kind=='timecard-requests':
                        try:from timecard_requests31 import apply as apply_timecard31
                        except ModuleNotFoundError:from pc31.timecard_requests31 import apply as apply_timecard31
                        outcome=apply_timecard31(root,request,person)
                    elif kind=='closeout-requests':
                        try:from closeout_requests31 import enqueue as queue_closeout31
                        except ModuleNotFoundError:from pc31.closeout_requests31 import enqueue as queue_closeout31
                        closeout_job31=queue_closeout31(root,request,person);outcome='queued'
                    elif kind=='sales-requests':
                        try:from sales_actions31 import apply_remote,SelectedSalesGraph31
                        except ModuleNotFoundError:from pc31.sales_actions31 import apply_remote,SelectedSalesGraph31
                        if sales_graph31 is None:sales_graph31=SelectedSalesGraph31()
                        outcome=apply_remote(request,person,sales_graph31)
                    elif kind=='uniform-requests':
                        if set(request)!={'id','by','actor','requestedAt','status','fields'} or request['actor']!=person or request['status']!='pending':raise ValueError('Uniform request identity')
                        fields=request['fields'];allowed={'Title','EmployeeName','Department','GarmentType','GarmentLabel','Color','Size','Length','Quantity','OrderDate'}
                        if not isinstance(fields,dict) or set(fields)-allowed or type(fields.get('Quantity')) is not int or not 1<=fields['Quantity']<=2 or not fields.get('EmployeeName') or not fields.get('GarmentType'):raise ValueError('Uniform garment fields')
                        if any(not isinstance(v,str) or len(v)>250 for k,v in fields.items() if k!='Quantity'):raise ValueError('Uniform text')
                        datetime.strptime(fields.get('OrderDate',''),'%Y-%m-%d');at=datetime.fromisoformat(request['requestedAt'].replace('Z','+00:00'))
                        if at.tzinfo is None or at>datetime.now(timezone.utc):raise ValueError('Uniform request date')
                        file=root/'boards/uniform/lines.json';data=read(file,{'docs':{}})
                        data['docs'].setdefault(ident,{**fields,'_new':True,'addedBy':email,'_at':request['requestedAt'],'_by':email});data['updatedAt']=request['requestedAt'];write(file,data)
                    elif kind=='ops-requests':
                        validate(request,Path(name),person);destination=root/'boards'/person/kind/name
                        if destination.exists() and read(destination,{})!=request:raise ValueError('Immutable request changed')
                        write(destination,request);project_ops(root)
                        outcome=read(root/'boards/operations/request-receipts26.json',{}).get('docs',{}).get(key,{}).get('status','not confirmed')
                        if outcome=='not confirmed':raise ValueError('Operating request readback was not confirmed')
                    elif kind=='exception-requests':
                        if request.get('status')!='pending' or request.get('review_area') not in {'Construction','Service'} or set(request)-{'id','job','employee','phase','review_area','requested_by','requested_at','note','status'}:raise ValueError('Exception shape')
                        if not isinstance(request.get('note'),str) or len(request['note'])>4000:raise ValueError('Exception note')
                        write(root/'boards'/person/kind/name,request)
                        from exception_requests26 import run as project_exceptions
                        project_exceptions(root)
                        if not any(r.get('id')==ident for r in read(root/'boards/jobboard/exception-requests.json',{}).get('requests',[])):raise ValueError('Exception request readback was not confirmed')
                    else:
                        if set(request)!={'id','by','actor','requestedAt','status','area','itemId','change'} or request['actor']!=person or request['status']!='pending' or request['area'] not in {'construction','service'}:raise ValueError('Business request shape')
                        if not re.fullmatch(r'[-\w]{1,100}',str(request['itemId'])):raise ValueError('Item identity')
                        at=datetime.fromisoformat(request['requestedAt'].replace('Z','+00:00'))
                        if at.tzinfo is None or at>datetime.now(timezone.utc):raise ValueError('Request date')
                        if kind=='leadtime-requests':
                            change=request['change']
                            if set(change)-{'action','value'} or change.get('action') not in {'asked','eta','received','complete','cancelled','push','note'}:raise ValueError('Lead action')
                            if change['action']=='push' and int(change.get('value',0)) not in {1,7,14,30}:raise ValueError('Lead push')
                            if change['action']=='eta':datetime.strptime(str(change.get('value')),'%Y-%m-%d')
                            if change['action']=='note' and (not isinstance(change.get('value'),str) or not change['value'].strip() or len(change['value'])>1500):raise ValueError('Lead note')
                            file=root/'boards/leadtime/items.json';data=read(file,{});old=data.get('docs',{}).get(request['itemId'])
                            if not old or old.get('_deleted') or old.get('board','construction')!=request['area']:raise ValueError('Lead row not in this operating area')
                            if old.get('_at') and datetime.fromisoformat(old['_at'].replace('Z','+00:00'))>at:raise ValueError('A newer source edit exists; refresh before reapplying')
                            code="const fs=require('fs'),m=require(process.argv[1]),v=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(m.change(v.item,v.change,v.by,v.at,v.day)))"
                            payload={'item':old,'change':change,'by':email,'at':request['requestedAt'],'day':at.astimezone(ZoneInfo('America/Los_Angeles')).date().isoformat()}
                            result=subprocess.run(['node','-e',code,str(model)],input=json.dumps(payload),text=True,capture_output=True,timeout=20,check=True)
                            data['docs'][request['itemId']]={**json.loads(result.stdout),'actor':person};data['updatedAt']=request['requestedAt'];write(file,data)
                            if read(file,{})['docs'][request['itemId']].get('actor')!=person:raise ValueError('Lead request readback failed')
                        else:
                            if request['area']!='service' or set(request['change'])!={'originalNumber'}:raise ValueError('Original link shape')
                            number=str(request['change']['originalNumber']);index=read(root/'boards/service/jobs-index.json',{});jobs=[r for r in index.get('jobs',[]) if str(r.get('jobNumber'))==number]
                            if len(jobs)!=1:raise ValueError('Choose one original job from the published index')
                            file=root/'boards/maint/callback-links27.json';data=read(file,{'docs':{}})
                            if data['docs'].get(request['itemId'],{}).get('linkedAt','')>request['requestedAt']:raise ValueError('A newer original-job link exists; refresh before reapplying')
                            data['docs'][request['itemId']]={'originalNumber':number,'originalJobId':jobs[0]['jobId'],'relationship':'Manually linked by '+email,'linkedAt':request['requestedAt']};data['updatedAt']=request['requestedAt'];write(file,data)
                            if read(file,{})['docs'][request['itemId']]['originalJobId']!=jobs[0]['jobId']:raise ValueError('Callback link readback failed')
                    receipt['docs'][key]={'status':outcome,'kind':kind,'at':datetime.now(timezone.utc).isoformat(),'actor':person,**({'jobId':closeout_job31}if closeout_job31 else{})};applied+=1
                except Exception as error:
                    receipt['docs'][key]={'status':'rejected','kind':kind,'actor':person,'reason':str(error)[:180] if isinstance(error,ValueError) else type(error).__name__}
    try:from closeout_requests31 import reconcile as reconcile_closeouts31
    except ModuleNotFoundError:from pc31.closeout_requests31 import reconcile as reconcile_closeouts31
    reconcile_closeouts31(root,receipt)
    receipt.update(updatedAt=datetime.now(timezone.utc).isoformat(),writer='Existing PC Parking Ingest / team_requests27.py',sources=sources);write(target,receipt)
    try:from action_receipts31 import publish as publish_results31
    except ModuleNotFoundError:from pc31.action_receipts31 import publish as publish_results31
    publish_results31(root,receipt,write)
    return {'accepted':applied,'sources':sources}
