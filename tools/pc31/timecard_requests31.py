"""Identity-checked SharePoint approvals. No BuildOps approval API is called."""
import pathlib,json,datetime,re,subprocess,copy,os
PEOPLE={'lucas':'lucas.barker@omnimechusa.com','josh':'josh.beggs@omnimechusa.com','jack':'jack@omnimechusa.com','tim':'timmitchell@omnimechusa.com'}
def apply(root,request,person,model=pathlib.Path('C:/OmniAgent/command-center24/timecards-model31.cjs'),graph=None):
 root=pathlib.Path(root)
 if person not in PEOPLE or set(request)!={'id','by','actor','requestedAt','status','family','groupId','sourceVersion'}or request['by']!=PEOPLE[person]or request['actor']!=person or request['status']!='pending'or request['family']not in {'Construction','Service'}or not re.fullmatch(r'[a-f0-9-]{36}',request['id']):raise ValueError('Timecard approval identity or shape')
 if not isinstance(request['sourceVersion'],str)or len(request['sourceVersion'])>30000 or not isinstance(request['groupId'],str)or len(request['groupId'])>1000:raise ValueError('Timecard approval size')
 at=datetime.datetime.fromisoformat(request['requestedAt'].replace('Z','+00:00'))
 if at.tzinfo is None or at>datetime.datetime.now(datetime.timezone.utc):raise ValueError('Timecard approval date')
 feed=json.loads((root/'boards/timecards/people.json').read_text(encoding='utf-8-sig'));code="const fs=require('fs'),m=require(process.argv[1]),r=JSON.parse(fs.readFileSync(0,'utf8')),g=m.find(r.feed,r.family,r.id);process.stdout.write(JSON.stringify(g?{version:g.version}:null))";result=subprocess.run(['node','-e',code,str(model)],input=json.dumps({'feed':feed,'family':request['family'],'id':request['groupId']}),text=True,capture_output=True,check=True,timeout=20);row=json.loads(result.stdout)
 if not row or row['version']!=request['sourceVersion']:raise ValueError('The source timecard changed; refresh and review the new times before approving')
 graph=graph or ApprovalGraph31();path='/root:/Open%20Construction%20Projects/Claude%20outputs/boards/timecards/approvals31.json:'
 for attempt in range(3):
  meta=graph.request('GET',path)
  if meta.status_code not in(200,404):raise ValueError('Approval metadata could not be read: '+str(meta.status_code))
  response=graph.request('GET',path+'/content')if meta.status_code==200 else None
  if response is not None and response.status_code!=200:raise ValueError('Approval state could not be read')
  state=response.json()if response is not None else{'docs':{}};prior=state.setdefault('docs',{}).get(request['groupId'],{});history=prior.get('history',[])
  if any(r.get('requestId')==request['id']for r in history):return 'applied'
  event={'requestId':request['id'],'by':request['by'],'actor':person,'at':request['requestedAt'],'family':request['family'],'status':'approved','sourceVersion':request['sourceVersion'],'buildopsApplied':False};state['docs'][request['groupId']]={**event,'history':history+[event]};state.update(updatedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),writer='Omni CC Parking Ingest / timecard_requests31.py');saved=graph.request('PUT',path+'/content'+(''if meta.status_code==200 else'?@microsoft.graph.conflictBehavior=fail'),data=json.dumps(state,ensure_ascii=False).encode(),headers={'Content-Type':'application/json',**({'If-Match':meta.json()['eTag']}if meta.status_code==200 else{'If-None-Match':'*'})})
  if saved.status_code in(409,412):continue
  if saved.status_code not in(200,201):raise ValueError('Approval could not be saved: '+str(saved.status_code))
  checked=graph.request('GET',path+'/content')
  if checked.status_code!=200 or not any(r.get('requestId')==request['id']for r in checked.json().get('docs',{}).get(request['groupId'],{}).get('history',[])):raise ValueError('Approval readback did not confirm the actor')
  return 'applied'
 raise ValueError('Another approval changed this file repeatedly; refresh and try again')

class ApprovalGraph31:
 def __init__(self):self.session=None
 def request(self,method,path,**kwargs):
  from urllib.parse import unquote
  if method not in {'GET','PUT'}or unquote(path).split(':/content')[0].rstrip(':')!='/root:/Open Construction Projects/Claude outputs/boards/timecards/approvals31.json':raise ValueError('Approval transport path refused')
  if self.session is None:
   import sys,requests
   sys.path.insert(0,'C:/OmniAgent/common');from selected_token31 import graph_token
   self.session=requests.Session();self.session.headers['Authorization']='Bearer '+graph_token()
  return self.session.request(method,'https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'+path,timeout=45,allow_redirects=method=='GET',**kwargs)
