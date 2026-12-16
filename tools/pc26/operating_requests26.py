"""Apply team-owned operating requests on the existing PC writer cadence.

No API calls, mailbox writes, task changes, credentials or request deletions.
Team tokens never PUT shared files. A receipt is written only after readback.
"""
from pathlib import Path
from datetime import datetime,timezone,date
import json,os,uuid

PEOPLE={'lucas':'lucas.barker@omnimechusa.com','josh':'josh.beggs@omnimechusa.com','jack':'jack@omnimechusa.com','tim':'timmitchell@omnimechusa.com'}
ASSIGNEES={'Tom','Lucas','Josh','Jack','Tim','Crew'}

def read(path,default):
 try:return json.loads(path.read_text(encoding='utf-8-sig'))
 except FileNotFoundError:return default

def write(path,value):
 path.parent.mkdir(parents=True,exist_ok=True)
 tmp=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp')
 tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8');os.replace(tmp,path)

def validate(request,file,person):
 if set(request)!={'id','area','itemId','patch','by','actor','requestedAt','status'}:raise ValueError('Request shape')
 if str(uuid.UUID(file.stem))!=request['id'] or request['by']!=PEOPLE[person] or request['actor']!=person or request['status']!='pending':raise ValueError('Request identity')
 if request['area'] not in {'construction','service'}:raise ValueError('Operating area')
 import re
 if not re.fullmatch(r'[-\w]{1,80}',str(request['itemId'])):raise ValueError('Item identity')
 at=datetime.fromisoformat(request['requestedAt'].replace('Z','+00:00'))
 if at.tzinfo is None or at>datetime.now(timezone.utc):raise ValueError('Request time')
 patch=request['patch']
 if not isinstance(patch,dict) or not patch or set(patch)-{'status','due','assignee'}:raise ValueError('Operating fields')
 if 'status' in patch and patch['status'] not in {'open','done'}:raise ValueError('Status')
 if 'assignee' in patch and patch['assignee'] not in ASSIGNEES:raise ValueError('Assignee')
 if 'due' in patch:date.fromisoformat(patch['due'])
 return at

def run(root):
 root=Path(root);receipt_file=root/'boards/operations/request-receipts26.json';receipts=read(receipt_file,{'docs':{}});applied=rejected=older=0;pending=[]
 for person in PEOPLE:
  for file in (root/'boards'/person/'ops-requests').glob('*.json'):
   if person+'/'+file.stem in receipts['docs']:continue
   try:
    request=read(file,{});at=validate(request,file,person);pending.append((at,person,request))
   except (ValueError,KeyError,TypeError):rejected+=1
 for at,person,r in sorted(pending,key=lambda row:(row[0],row[1],row[2]['id'])):
  target=root/'boards'/r['area']/'todo-state.json';state=read(target,{'docs':{}});old=state['docs'].get(r['itemId'],{});old_at=old.get('_at')
  if old_at and datetime.fromisoformat(old_at.replace('Z','+00:00'))>=at:
   outcome='superseded';older+=1
  else:
   state['docs'][r['itemId']]={**{'status':'open'},**old,**r['patch'],'id':r['itemId'],'by':r['by'],'actor':person,'_at':r['requestedAt'],'revision':r['id']}
   state.update(updatedAt=r['requestedAt'],by=r['by'],actor=person,changedId=r['itemId']);write(target,state)
   if read(target,{})['docs'][r['itemId']]['revision']!=r['id']:raise RuntimeError('Operating write readback failed')
   outcome='applied';applied+=1
  receipts['docs'][person+'/'+r['id']]={'id':r['id'],'actor':person,'area':r['area'],'itemId':r['itemId'],'status':outcome,'checkedAt':datetime.now(timezone.utc).isoformat()}
 receipts.update(updatedAt=datetime.now(timezone.utc).isoformat(),writer='Existing Omni Parking Ingest / operating_requests26.py',rejectedFiles=rejected);write(receipt_file,receipts)
 return {'applied':applied,'superseded':older,'rejected':rejected,'checkedAt':receipts['updatedAt']}
