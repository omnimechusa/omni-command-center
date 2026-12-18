"""Merge only the R31 Sales homes into existing live profiles; keep all other locks."""
import importlib.util,json,pathlib,requests,datetime
ROOT=pathlib.Path(__file__).resolve().parents[2];spec=importlib.util.spec_from_file_location('p28','C:/AI/round28/hub/infra/provision28.py');setup=importlib.util.module_from_spec(spec);spec.loader.exec_module(setup);session=requests.Session();session.headers['Authorization']='Bearer '+setup.graph_token();base='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/root:/Open Construction Projects/Claude outputs/boards/people/'
backup=pathlib.Path('C:/OmniAgent/local/round31/profile-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);proof=[]
def tabs(value):
 old=json.loads(json.dumps(value));value.setdefault('tabs',{})['sales']=['act','construction','service']
 if 'service'in value['tabs']:
  value['tabs']['service']=[k for k in value['tabs']['service']if k not in ['jobs','agreements','quotes']]
  if 'closing'not in value['tabs']['service']:value['tabs']['service'].append('closing')
 if 'construction'in value['tabs']:
  for key in ['materials','closeout','warranty']:
   if key not in value['tabs']['construction']:value['tabs']['construction'].append(key)
 # No other profile field or area is permitted to change.
 for key in set(old)|set(value):
  if key!='tabs':assert old.get(key)==value.get(key)
 for key in set(old.get('tabs',{}))|set(value['tabs']):
  if key not in {'sales','service','construction'}:assert old['tabs'].get(key)==value['tabs'].get(key)
 return value
names=['jack@omnimechusa.com.json','josh.beggs@omnimechusa.com.json','lucas.barker@omnimechusa.com.json','timmitchell@omnimechusa.com.json','roles.json']
for name in names:
 endpoint=base+name+':';meta=session.get(endpoint,timeout=45);source=session.get(endpoint+'/content',timeout=45)
 if meta.status_code!=200 or source.status_code!=200:raise RuntimeError(name+' profile read unavailable; no new board is created')
 before=source.json();(backup/name).write_bytes(source.content)
 if name=='roles.json':
  value=json.loads(json.dumps(before))
  for role in ['construction','service','sales']:value['roles'][role]=tabs(value['roles'][role])
 else:
  if before.get('email','').lower()!=name[:-5]:raise RuntimeError('Profile identity mismatch')
  value=tabs(json.loads(json.dumps(before)))
 if value!=before:
  response=session.put(endpoint+'/content',data=json.dumps(value).encode(),headers={'If-Match':meta.json()['eTag'],'Content-Type':'application/json'},timeout=60)
  if response.status_code not in (200,201):raise RuntimeError(name+' profile merge failed '+str(response.status_code))
 checked=session.get(endpoint+'/content',timeout=45)
 if checked.status_code!=200 or checked.json()!=value:raise RuntimeError('Profile readback mismatch')
 proof.append({'file':name,'changed':value!=before,'confirmed':True})
pathlib.Path('C:/OmniAgent/local/round31/profile-merge31.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
