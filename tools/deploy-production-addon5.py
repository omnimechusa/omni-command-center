"""Deploy the already-tested immutable Hub package; never changes board/profile flags."""
import argparse,hashlib,importlib.util,json,pathlib,subprocess,time,zipfile,requests
ROOT=pathlib.Path(__file__).resolve().parents[1]
sp=importlib.util.spec_from_file_location('setup28',ROOT/'hub/infra/provision28.py');setup=importlib.util.module_from_spec(sp);sp.loader.exec_module(setup)
OUT=pathlib.Path('C:/OmniAgent/local/addon5/production-deploy.json')
def run():
 p=argparse.ArgumentParser();p.add_argument('--apply',action='store_true');p.add_argument('--package',required=True);a=p.parse_args();package=pathlib.Path(a.package);digest=hashlib.sha256(package.read_bytes()).hexdigest();assert digest==package.with_suffix('.sha256').read_text().strip()
 with zipfile.ZipFile(package)as archive:release=json.loads(archive.read('release28.json'))
 ci=json.loads(subprocess.check_output(['gh','api','repos/omnimechusa/omni-command-center/actions/runs/'+str(release['runId'])],text=True));assert ci['head_sha']==release['commit'] and ci['status']=='completed' and ci['conclusion']=='success' and ci['event']=='pull_request'
 def settings(slot=None):return {v['name']:v['value'] for v in setup.cli('functionapp','config','appsettings','list','-g',setup.RG,'-n',setup.FUNCTION,*(['--slot',slot]if slot else []))}
 stage=settings('staging');prior=settings();url='https://'+setup.STORAGE+'.blob.core.windows.net/hub-packages/'+digest+'.zip';assert stage['WEBSITE_RUN_FROM_PACKAGE']==url and '?'not in url
 identity=setup.cli('functionapp','show','-g',setup.RG,'-n',setup.FUNCTION)['identity'];mi=stage['WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID'];assert mi.lower() in {x.lower()for x in identity['userAssignedIdentities']}
 for name in ('HUB_GRAPH_KEY_ID','HUB_GRAPH_CERT_SHA256','HUB_KEY_VAULT_URL','AZURE_CLIENT_ID','HUB_TABLE_URL','HUB_BLOB_URL'):assert prior.get(name)==stage.get(name) and prior[name]
 receipt={'commit':release['commit'],'CI':release['runId'],'packageSHA256':digest,'profilesChanged':0,'timersEnabled':False,'newResources':0,'applied':a.apply}
 if not a.apply:print(json.dumps(receipt));return
 armToken=setup.credential.get_token('https://management.azure.com/.default').token
 settingsUrl='https://management.azure.com/subscriptions/'+setup.SUB+'/resourceGroups/'+setup.RG+'/providers/Microsoft.Web/sites/'+setup.FUNCTION+'/config/appsettings?api-version=2022-03-01'
 def replaceSettings(values):
  response=requests.put(settingsUrl,headers={'Authorization':'Bearer '+armToken},json={'properties':values},timeout=90)
  if not response.ok:raise RuntimeError('Host settings update HTTP '+str(response.status_code))
 old={k:prior.get(k) for k in ('WEBSITE_RUN_FROM_PACKAGE','HUB_WRITE_MODE','HUB_ALLOWED_ORIGINS','HUB_OVERLAY_CONTAINER')};receipt['before']=old;OUT.write_text(json.dumps(receipt,indent=2))
 flags={'WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID':mi,'HUB_WRITE_MODE':'production','HUB_TIMERS_ENABLED':'false','HUB_ENABLED_JOBS':'[]','HUB_ALERTS_ENABLED':'0','HUB_ALLOWED_ORIGINS':'https://omnimechusa.github.io','HUB_OVERLAY_CONTAINER':'hub-production','HUB_AUDIT_TABLE':'HubAudit','HUB_HEALTH_TABLE':'HubHealth','AzureFunctionsWebHost__hostid':'omni-hub-f6df4a-production'}
 try:
  updated={**prior,**flags,'WEBSITE_RUN_FROM_PACKAGE':url}
  obsolete=('WEBSITE_CONTENTAZUREFILECONNECTIONSTRING','WEBSITE_CONTENTSHARE','WEBSITE_SKIP_CONTENTSHARE_VALIDATION')
  receipt['obsoleteAzureFilesMountSettingsRemoved']=[k for k in obsolete if k in updated]
  for name in obsolete:updated.pop(name,None)
  # Match the working staging host: external immutable package and managed identity.
  # No Azure Files share, blob or business data is deleted. Prior settings stay in RAM for rollback.
  replaceSettings(updated)
  setup.cli('functionapp','restart','-g',setup.RG,'-n',setup.FUNCTION)
  syncURL=settingsUrl.split('/config/appsettings?')[0]+'/syncfunctiontriggers?api-version=2022-03-01'
  triggerSync=requests.post(syncURL,headers={'Authorization':'Bearer '+armToken},timeout=90)
  receipt['triggerSyncHTTP']=triggerSync.status_code
  ready=False
  for attempt in range(24):
   try:
    if requests.get('https://omni-hub-f6df4a.azurewebsites.net/v1/health',timeout=10).status_code==401:ready=True;break
   except requests.RequestException:pass
   time.sleep(5)
  assert ready,'Production host did not reach token-required401'
  sp=importlib.util.spec_from_file_location('live28',ROOT/'tools/accept-live28.py');live=importlib.util.module_from_spec(sp);sp.loader.exec_module(live);api=live.Live(base='https://omni-hub-f6df4a.azurewebsites.net');me=live.check(api.request('GET','/v1/me')).json();assert me['capabilities']['staging'] is False, 'Production profile still reports staging';assert me['profile']['email']=='tcm@omnimechusa.com', 'Production resolved an unexpected owner profile'
  checks=[]
  for relative in ['service/jobs-index.json','leadtime/items.json','proposal/followups.json']:
   response=live.check(api.read(live.ROOT+relative));checks.append({'source':relative,'HTTP':response.status_code,'bytes':len(response.content)})
  forbidden=api.request('GET','/v1/me',headers={'X-Omni-Acceptance-Profile':'lucas.barker@omnimechusa.com'});assert forbidden.status_code==403, 'Production acceptance header returned HTTP '+str(forbidden.status_code)
  receipt.update(status='PASS_BACKEND_ONLY',unauthenticatedHTTP=401,ownerProfileHTTP=200,writeMode='production',acceptanceHeaderRefused=403,checks=checks,profilesChanged=0,UIStillV61=True)
 except Exception as error:
  replaceSettings(prior)
  setup.cli('functionapp','restart','-g',setup.RG,'-n',setup.FUNCTION);receipt.update(status='FAILED_REVERTED',reason=type(error).__name__+': '+str(error)[:300],profilesChanged=0);OUT.write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt));raise SystemExit(1)
 OUT.write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt))
if __name__=='__main__':run()
