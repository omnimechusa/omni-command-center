"""Strict Jack/Lucas Sales state requests. No mail, QBO, BuildOps or deletions."""
import copy,datetime,json
EDITORS={'lucas':'lucas.barker@omnimechusa.com','jack':'jack@omnimechusa.com'}
FIELDS={'followups':{'status','step','next_date','snooze_until','custom_next','picks','skipped_steps','draft','last_touch','relationship','lost','updated_at','_at','_by','board_sent_steps','board_sends','force_follow'},
'bids':{'status','section','stage','soldAt','crm','_at','_by','updated_at','updatedAt','hold_until','declineReason','not_bidding','notBidding','sent','sentAt','sent_date'},
'outreach':{'status','outcome','draftUrl','sentAt'},
'lead-sources':{'title','kind','source','detail'}}
SOURCES={'Existing customer','GC bid invite','Bid site','Referral','Google or website','AI assistant','Vendor or rep','Social','Omni reached out','Phone or email, not stated'}

def outreach_target(document,person,identity):
 parts=identity.split(':',2)
 if len(parts)!=3 or parts[0]not in {'calls','emails'} or document.get('day')!=parts[1]:raise ValueError('Daily Sales list changed; refresh before retrying')
 matches=[r for r in document.get('byPerson',{}).get(person.capitalize(),{}).get(parts[0],[]) if r.get('id')==parts[2]]
 if len(matches)!=1:raise ValueError('Daily Sales row is missing or ambiguous')
 return matches[0]
def validate(request,person):
 if person not in EDITORS or request.get('by')!=EDITORS[person] or request.get('actor')!=person:raise ValueError('Sales editing is limited to Tom, Jack and Lucas')
 if set(request)!={'id','by','actor','requestedAt','status','collection','operations'} or request['status']!='pending':raise ValueError('Sales request shape')
 at=datetime.datetime.fromisoformat(request['requestedAt'].replace('Z','+00:00'))
 if at.tzinfo is None or at>datetime.datetime.now(datetime.timezone.utc):raise ValueError('Sales request time')
 collection=request['collection'];ops=request['operations']
 if collection not in FIELDS or not isinstance(ops,list) or not 1<=len(ops)<=10 or len(json.dumps(request))>80000:raise ValueError('Sales request collection or size')
 for op in ops:
  if set(op)!={'id','patch','before'} or not isinstance(op['id'],str) or not 0<len(op['id'])<=300 or op['id']in{'__proto__','constructor','prototype'}:raise ValueError('Sales item identity')
  patch=op['patch']
  if not isinstance(patch,dict)or not patch or set(patch)-FIELDS[collection]or set(op['before'])!=set(patch):raise ValueError('Sales field is not editable')
  if collection=='outreach':
   parts=op['id'].split(':',2)
   if len(parts)!=3 or parts[0]not in {'calls','emails'} or not parts[2]:raise ValueError('Daily Sales row identity')
   datetime.date.fromisoformat(parts[1])
   if patch.get('status')not in ({'done','no answer','moved'}if parts[0]=='calls'else{'skip','draft in Outlook','sent'}):raise ValueError('Daily Sales status')
   if parts[0]=='calls'and set(patch)-{'status','outcome'}or parts[0]=='emails'and 'outcome'in patch:raise ValueError('Daily Sales fields')
   if 'outcome'in patch:
    outcome=patch['outcome']
    if not isinstance(outcome,dict)or set(outcome)!={'text','date'}or not all(isinstance(v,str)for v in outcome.values())or len(outcome['text'])>10000:raise ValueError('Daily Sales outcome')
    if outcome['date']:datetime.date.fromisoformat(outcome['date'])
   if any(not isinstance(patch[k],str)or len(patch[k])>2000 for k in ['draftUrl','sentAt']if k in patch):raise ValueError('Daily Sales mail receipt')
  if collection=='lead-sources':
   if any(not isinstance(v,str)or len(v)>300 for v in patch.values())or 'source'in patch and patch['source']not in SOURCES or patch.get('kind','bid')not in {'bid','service quote'}:raise ValueError('Lead source fields')
  for field,expected in op['before'].items():
   if not isinstance(expected,dict)or type(expected.get('exists'))is not bool or set(expected)-{'exists','value'} or expected['exists']!=('value'in expected):raise ValueError('Sales compare-and-save contract')
  for key,value in patch.items():
   if key in {'draft','last_touch','relationship','lost','crm'} and not isinstance(value,dict):raise ValueError('Sales structured field must remain an object')
   if key in {'picks','skipped_steps','board_sent_steps','board_sends'} and not isinstance(value,list):raise ValueError('Sales history must remain a list')
   if key in {'status','section','stage'} and (not isinstance(value,str)or len(value)>80):raise ValueError('Sales status must be text')
   if key in {'force_follow','not_bidding','notBidding','sent'} and type(value)is not bool:raise ValueError('Sales flag must be a boolean')
  if any(key in patch for key in ['_deleted','mailbox','finance']):raise ValueError('Restricted Sales mutation')
 return collection
def change(document,request,person):
 collection=validate(request,person);result=copy.deepcopy(document);docs={}if collection=='outreach'else result.setdefault('docs',{})
 for op in request['operations']:
  row=outreach_target(result,person,op['id'])if collection=='outreach'else docs.setdefault(op['id'],{})if collection=='lead-sources'else docs.get(op['id'])
  if not isinstance(row,dict)or row.get('_deleted'):raise ValueError('Sales item no longer exists')
  for field,expected in op['before'].items():
   if (field in row)!=expected['exists']or expected['exists']and row[field]!=expected['value']:raise ValueError('A newer Sales edit exists; refresh before retrying')
  row.update(copy.deepcopy(op['patch']))
  if collection!='outreach':row['_by']=EDITORS[person];row['_at']=request['requestedAt']
 if collection!='outreach':result['updatedAt']=request['requestedAt']
 return result
def apply_remote(request,person,graph):
 collection=validate(request,person);from urllib.parse import quote
 path='Open Construction Projects/Claude outputs/boards/proposal/'+collection+'.json';endpoint='/root:/'+quote(path,safe='/')+':'
 for attempt in range(3):
  meta=graph.request('GET',endpoint+'?$select=eTag')
  if meta.status_code!=200:raise ValueError('Shared Sales file metadata unavailable: '+str(meta.status_code))
  source=graph.request('GET',endpoint+'/content')
  if source.status_code!=200:raise ValueError('Shared Sales file unavailable: '+str(source.status_code))
  value=change(source.json(),request,person)
  saved=graph.request('PUT',endpoint+'/content',headers={'If-Match':meta.json()['eTag'],'Content-Type':'application/json'},data=json.dumps(value,ensure_ascii=False,allow_nan=False).encode())
  if saved.status_code in(409,412):continue
  if saved.status_code not in(200,201):raise ValueError('Sales change could not be saved: '+str(saved.status_code))
  checked=graph.request('GET',endpoint+'/content')
  if checked.status_code!=200:raise ValueError('Sales readback unavailable')
  for op in request['operations']:
   row=outreach_target(checked.json(),person,op['id'])if collection=='outreach'else checked.json().get('docs',{}).get(op['id'],{})
   if any(row.get(key)!=wanted for key,wanted in op['patch'].items()if key not in{'_at','_by'}):raise ValueError('Sales readback did not confirm the change')
  return 'applied'
 raise ValueError('Sales file changed repeatedly; refresh before retrying')

class SelectedSalesGraph31:
 def __init__(self):self.session=None
 def request(self,method,path,**kwargs):
  from urllib.parse import unquote
  decoded=unquote(path)
  prefix='/root:/Open Construction Projects/Claude outputs/boards/proposal/'
  if method not in {'GET','PUT'}or not any(decoded.startswith(prefix+name+'.json:')for name in FIELDS):raise ValueError('Sales transport path refused')
  if self.session is None:
   import requests,sys
   sys.path.insert(0,'C:/OmniAgent/common');from selected_token31 import graph_token
   self.session=requests.Session();self.session.headers['Authorization']='Bearer '+graph_token()
  return self.session.request(method,'https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'+path,timeout=45,allow_redirects=method=='GET',**kwargs)
