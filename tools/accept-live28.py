"""R28 real Microsoft-token Hub acceptance. No token is printed or persisted.

Staging is the default and mandatory for broad action tests. Production tests are
separate, explicit, narrowly bounded and always retain read-back/undo evidence.
"""
import argparse, copy, datetime, json, pathlib, subprocess, sys, uuid
import requests

AZ='C:/Program Files/Microsoft SDKs/Azure/CLI2/wbin/az.cmd'
BASE='https://omni-hub-f6df4a-staging.azurewebsites.net'
ROOT='Open Construction Projects/Claude outputs/boards/'
PRIVATE=pathlib.Path('C:/OmniAgent/runner/evidence28/live-hub')

class Live:
    def __init__(self,base=BASE):
        p=subprocess.run([AZ,'account','get-access-token','--subscription','f84cdcfc-23df-4903-8720-565585fa7f8e','--resource','api://f6df4acf-9197-40db-a065-b3fe92ac7bb8','-o','json'],capture_output=True,text=True)
        if p.returncode:raise RuntimeError('TCM Microsoft Hub token is unavailable; no fixture substituted')
        token=json.loads(p.stdout)['accessToken']
        import base64
        payload=token.split('.')[1];claims=json.loads(base64.urlsafe_b64decode(payload+'='*(-len(payload)%4)))
        if claims.get('upn')!='tcm@omnimechusa.com' or claims.get('aud')!='api://f6df4acf-9197-40db-a065-b3fe92ac7bb8':raise RuntimeError('Wrong actual acceptance identity/audience')
        self.session=requests.Session();self.session.headers['Authorization']='Bearer '+token;self.base=base
    def request(self,method,path,**kwargs):
        r=self.session.request(method,self.base+path,timeout=60,**kwargs)
        return r
    def read(self,path,op='json'):
        return self.request('GET','/v1/feeds/file',params={'path':path,'op':op})
    def action(self,path,content,etag=None,operation=None):
        body={'path':path,'content':content,'operationId':operation or str(uuid.uuid4())}
        if etag:body['ifMatch']=etag
        return self.request('POST','/v1/actions/file',json=body)

def check(response,expected=200):
    if response.status_code!=expected:
        try:e=response.json().get('error',{})
        except ValueError:e={}
        raise RuntimeError('HTTP '+str(response.status_code)+' '+str(e.get('code',''))+' '+str(e.get('reason','request failed')))
    return response

def stage_settings(api,receipt):
    path=ROOT+'cc/settings.json'
    prior=api.read(path)
    if prior.status_code not in [200,404]:check(prior)
    original=prior.json() if prior.ok else {}
    PRIVATE.mkdir(parents=True,exist_ok=True)
    (PRIVATE/('settings-before-'+str(uuid.uuid4())+'.private.json')).write_text(json.dumps({'original':original,'etag':prior.headers.get('ETag'),'wasPresent':prior.ok}),encoding='utf-8')
    etag=prior.headers.get('ETag')
    candidate={**original,'hubAcceptance28':{'kind':'staging-save-read-back','at':datetime.datetime.now(datetime.timezone.utc).isoformat()}}
    operation=str(uuid.uuid4())
    saved=check(api.action(path,candidate,etag,operation)).json()
    if saved.get('staging') is not True:raise RuntimeError('Refusing broad action acceptance outside the staging overlay')
    readback=check(api.read(path))
    strip_stamp=lambda value:{k:v for k,v in value.items() if k!='updatedAt'}
    if strip_stamp(readback.json())!=strip_stamp(candidate):raise RuntimeError('Staging settings read-back differs')
    again=check(api.action(path,candidate,etag,operation)).json()
    if again.get('operationId')!=saved.get('operationId'):raise RuntimeError('Idempotent operation receipt differs')
    conflict=api.action(path,{**candidate,'hubAcceptance28':{'kind':'stale-version-must-fail'}},etag or '"deliberately-stale"')
    check(conflict,409)
    restored=check(api.action(path,original,readback.headers.get('ETag'))).json()
    if strip_stamp(check(api.read(path)).json())!=strip_stamp(original):raise RuntimeError('Staging settings original preferences were not restored')
    receipt.extend([{'check':'settings-real-token-save-reload','result':'PASS','operationId':saved['operationId'],'staging':True,'serverUpdatedAtVerified':bool(readback.json().get('updatedAt'))},{'check':'settings-idempotent-replay','result':'PASS'},{'check':'settings-stale-ETag-rejected','result':'PASS','HTTP':409},{'check':'settings-original-preferences-restored','result':'PASS','operationId':restored['operationId'],'metadata':'server updates updatedAt; no production settings file created'}])

def stage_spend(api,receipt):
    path=ROOT+'spend/decisions.json';key='A4|Gensco|862434097'
    flags=check(api.read(ROOT+'spend/flags.json')).json()
    matches=[row for name in ['flags','history','doubtful','handled'] for row in flags.get(name,[]) if row.get('key')==key]
    if len(matches)!=1:raise RuntimeError('The specifically authorized Gensco flag is not uniquely present')
    prior=check(api.read(path));original=prior.json();candidate=copy.deepcopy(original)
    for name in ['keys','docs']:candidate.setdefault(name,{})[key]={'status':'ok','who':'tcm@omnimechusa.com','at':datetime.datetime.now(datetime.timezone.utc).isoformat()}
    operation=str(uuid.uuid4());saved=check(api.action(path,candidate,prior.headers.get('ETag'),operation)).json()
    if saved.get('staging') is not True:raise RuntimeError('Broad Spend test requires the staging overlay')
    try:
        readback=check(api.read(path));actual=readback.json()
        if actual.get('keys',{}).get(key,{}).get('status')!='ok' or actual.get('docs',{}).get(key,{}).get('who')!='tcm@omnimechusa.com':raise RuntimeError('Real Spend write/read-back mismatch')
        receipt.append({'check':'Gensco-862434097-OK-real-token-save-reload','result':'PASS','operationId':operation,'staging':True,'attributedTo':'tcm@omnimechusa.com'})
    finally:
        current=check(api.read(path))
        undo=check(api.request('POST','/v1/actions/restore',json={'restoreOf':operation,'ifMatch':current.headers.get('ETag'),'operationId':str(uuid.uuid4())})).json()
        if check(api.read(path)).json()!=original:raise RuntimeError('Audited Spend undo did not restore the original exact document')
        receipt.append({'check':'Gensco-exact-audited-undo','result':'PASS','operationId':undo['operationId'],'fileDeleted':False,'productionDataChanged':False})

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--stage-settings',action='store_true');parser.add_argument('--stage-spend',action='store_true');args=parser.parse_args()
    api=Live();receipt=[]
    me=check(api.request('GET','/v1/me')).json()
    if me['profile']['email']!='tcm@omnimechusa.com' or me['profile']['role']!='owner':raise RuntimeError('Actual owner profile mismatch')
    if (args.stage_settings or args.stage_spend) and me.get('capabilities',{}).get('staging') is not True:
        raise RuntimeError('Broad action acceptance refuses production before any write')
    receipt.append({'check':'real-token-owner-profile','result':'PASS','identity':me['profile']['email'],'writeMode':me.get('capabilities',{}).get('writeMode')})
    check(requests.get(api.base+'/v1/health',timeout=30),401)
    receipt.append({'check':'missing-token-denied','result':'PASS','HTTP':401})
    for name in ['service-index','leadtime-items']:
        r=check(api.request('GET','/v1/feeds/'+name));receipt.append({'check':'actual-feed-'+name,'result':'PASS','bytes':len(r.content),'etagPresent':bool(r.headers.get('ETag'))})
    h=check(api.request('GET','/v1/health')).json();receipt.append({'check':'durable-health-read','result':'PASS','sources':len(h['sources']),'red':h['red']})
    if args.stage_settings:stage_settings(api,receipt)
    if args.stage_spend:stage_spend(api,receipt)
    PRIVATE.mkdir(parents=True,exist_ok=True)
    result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'type':'real Microsoft TCM Hub token; actual deployed Hub; not installed-device/MSAL UI proof','base':api.base,'checks':receipt}
    (PRIVATE/'acceptance.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(result,indent=2))

if __name__=='__main__':
    try:main()
    except Exception as error:
        if isinstance(error,RuntimeError):print(str(error),file=sys.stderr)
        else:print(type(error).__name__+'; sensitive diagnostics suppressed',file=sys.stderr)
        sys.exit(1)
