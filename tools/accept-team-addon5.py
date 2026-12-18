"""Real-data, owner-operated team policy acceptance on isolated staging only.
Never treats the owner JWT as a real team sign-in; no personal Graph substitution.
"""
import importlib.util,json,pathlib,uuid,datetime,hashlib
SPEC=importlib.util.spec_from_file_location('live28',pathlib.Path(__file__).with_name('accept-live28.py'));live=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(live)
OUT=pathlib.Path('C:/OmniAgent/local/addon5/team-api.json')
PEOPLE={'lucas':'lucas.barker@omnimechusa.com','josh':'josh.beggs@omnimechusa.com','jack':'jack@omnimechusa.com','tim':'timmitchell@omnimechusa.com'}
def run():
 api=live.Live();owner=live.check(api.request('GET','/v1/me')).json();assert owner['capabilities']['staging'] is True
 report={'operator':owner['profile']['email'],'staging':True,'realTeamSignIn':False,'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'profiles':[],'personalGraph':'Not substituted: owner-operated shared Hub test does not provide a team mailbox/To Do/calendar token.'}
 def save():OUT.write_text(json.dumps(report,indent=2),encoding='utf-8')
 for person,email in PEOPLE.items():
  api.session.headers['X-Omni-Acceptance-Profile']=email;r=api.request('GET','/v1/me');row={'person':person,'email':email,'checks':[]};report['profiles'].append(row);save()
  assert r.status_code==200,r.status_code
  me=r.json();assert me['profile']['email']==email and me['profile']['acceptancePrincipal']==report['operator'];row['tabs']=me['profile']['tabs'];row['checks'].append({'check':'real-server-profile','status':'PASS'})
  assert me['profile']['tabs']['command']==['today','email','todo','calendar'];assert me['profile']['tabs']['finance']==['score','paymix'];assert me['profile']['tabs']['tools']==['*']
  assert not any(k in me['profile']['tabs'] for k in ('bonus','ideas','admin','feeds','seats','systems'));assert ('sales' in me['profile']['tabs'])==(person=='lucas');assert ('marketing' in me['profile']['tabs'])==(person=='lucas')
  row['checks'].append({'check':'exact-team-lock','status':'PASS'})
  denies=['boards/cc/inbox.json','boards/cc/chats.json','boards/finance/pl_class.json','boards/finance/ar-latest.json','boards/jobboard/exception-requests.json','assistant/todo-snapshot.json','boards/'+('josh' if person=='lucas' else 'lucas')+'/settings.json']
  for path in denies:
   response=api.read('Open Construction Projects/Claude outputs/'+path);row['checks'].append({'check':'denied-source','path':path,'HTTP':response.status_code,'status':'PASS' if response.status_code==403 else 'FAIL'});assert response.status_code==403
  for area in ('construction','service'):
   path=live.ROOT+area+'/todo-state.json';before=api.read(path)
   if before.status_code==404:
    # Initialize only the previously absent staging state file, with an audited test + exact logical undo.
    op='seed-'+uuid.uuid4().hex;seed=live.check(api.request('POST','/v1/actions/operating',json={'area':area,'itemId':'acceptance28-state-initialize','patch':{'status':'open'},'operationId':op}));assert seed.json()['staging'] is True
    current=live.check(api.read(path));live.check(api.request('POST','/v1/actions/restore',json={'restoreOf':op,'ifMatch':current.headers.get('etag'),'operationId':'undo-'+uuid.uuid4().hex}));before=live.check(api.read(path));assert before.json()=={'docs':{}}
    row['checks'].append({'check':'empty-staging-state-initialized','status':'PASS','area':area,'productionChanged':False,'controlledRowRetained':False,'originalFileWasAbsent':True})
   if before.status_code!=200:row['checks'].append({'check':'operating-'+area,'status':'BLOCKED','HTTP':before.status_code});save();continue
   original=before.json();item=next((k for k in original.get('docs',{}) if k.replace('-','').replace('_','').isalnum()),'acceptance28-'+person)
   for patch in ({'status':'done'},{'due':'2026-12-23'},{'assignee':'Josh'}):
    operation='a5-'+uuid.uuid4().hex;input={'area':area,'itemId':item,'patch':patch,'ifMatch':before.headers.get('etag'),'operationId':operation};response=api.request('POST','/v1/actions/operating',json=input)
    if response.status_code!=200:row['checks'].append({'check':'operating-'+area,'patch':patch,'status':'FAIL','HTTP':response.status_code});save();raise RuntimeError('Operating acceptance failed '+person+' '+area)
    assert response.json().get('staging') is True
    try:
     after=live.check(api.read(path));value=after.json();assert all(value['docs'][item][k]==v for k,v in patch.items());assert value['docs'][item]['actor']==person
     row['checks'].append({'check':'operating-'+area,'patch':patch,'status':'PASS','operationId':operation,'actor':person})
    finally:
     current=live.check(api.read(path));undo=api.request('POST','/v1/actions/restore',json={'restoreOf':operation,'ifMatch':current.headers.get('etag'),'operationId':'undo-'+uuid.uuid4().hex});live.check(undo);restored=live.check(api.read(path));assert restored.json()==original;before=restored
     row['checks'].append({'check':'exact-undo','status':'PASS','operationId':operation})
    save()
  save()
 print(json.dumps({'profiles':len(report['profiles']),'checks':sum(len(p['checks']) for p in report['profiles']),'receipt':str(OUT)}))
if __name__=='__main__':run()
