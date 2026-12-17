"""Per-machine PC task provenance; machine key fetched from Key Vault into memory.

No argument/credential inspection, no task mutation, no mailbox/business writes.
Filesystem writes are confined to the runner directory. Failed delivery is spooled.
"""
import argparse,datetime,hashlib,json,os,pathlib,re,socket,sys,time
from urllib.parse import urlsplit
import requests

RUNNER=pathlib.Path('C:/OmniAgent/runner')
UTC=datetime.timezone.utc
def stamp(value):
    if not isinstance(value,str):return None
    try:
        result=datetime.datetime.fromisoformat(value.replace('Z','+00:00'))
        return result.astimezone(UTC).isoformat() if result.year>=2020 and result.tzinfo else None
    except (TypeError,ValueError):return None
def source_id(row):
    name=row['folder']+row['name'];slug=re.sub('[^a-z0-9]+','-',row['name'].lower()).strip('-')[:48]
    return 'pc-'+slug+'-'+hashlib.sha256(name.encode()).hexdigest()[:8]
def seconds(value):
    m=re.fullmatch(r'P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?',value or '')
    return sum(float(v or 0)*unit for v,unit in zip(m.groups(),[86400,3600,60,1])) if m else None
def cadence(row):
    periods=[]
    for trigger in row.get('triggers',[]):
        if trigger.get('enabled') is False:continue
        period=seconds(trigger.get('interval'))
        if period and trigger.get('kind')=='MSFT_TaskTimeTrigger' and not trigger.get('duration') and not trigger.get('end'):periods.append(period)
    # Calendar schedules are shown as unverified here, not invented as 24/7 cadences.
    # Feed-specific verified publication policies remain in the Hub registry.
    return min(periods) if periods else None
def definitions(rows):
    return {source_id(row):{'path':None,'cadenceSeconds':cadence(row),'writer':'PC Task Scheduler: '+row['folder']+row['name'],'cadenceVerified':cadence(row) is not None,'optional':row['state']=='Disabled'} for row in rows}

def payload(row,prior,now):
    state=row['state'] if row['state'] in ['Ready','Running','Disabled','Queued'] else 'Unknown'
    run=stamp(row.get('last'));result=int(row['result']);never=run is None
    known_good=prior.get('lastWriterGood') if not never else None
    success=state in ['Ready','Disabled'] and result==0 and not never
    if success:known_good=run
    bad=state!='Disabled' and state not in ['Running','Queued'] and result not in [0,267011]
    error=('The last task run failed with result '+str(result)+'. Check the task log for '+row['name']+'.') if bad else ''
    return {'sourceId':source_id(row),'at':now.isoformat(),'ok':not bad,'rows':None,'error':error,'lastWriterRun':run,'lastWriterGood':known_good,'sourceTask':{'taskName':row['folder']+row['name'],'state':state,'result':result}}

def atomic(path,value):
    path=pathlib.Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_name(path.name+'.tmp')
    temp.write_text(json.dumps(value,ensure_ascii=True,separators=(',',':')),encoding='utf-8');os.replace(temp,path)

def validate_config(config):
    if set(config)-{'baseUrl','machine','keyVault','secretName','sources','budgetSeconds','hookEnabled','registrationVerified','manualDeliveryVerified','observerSourceId'}:raise ValueError('Unexpected heartbeat config fields; no credential values belong in config')
    url=urlsplit(config['baseUrl'])
    if url.scheme!='https' or url.netloc not in ['omni-hub-f6df4a-staging.azurewebsites.net','omni-hub-f6df4a.azurewebsites.net'] or url.path not in ('','/') or url.query or url.fragment:
        raise ValueError('Only the configured Hub app endpoint is supported')
    if config['keyVault']!='https://omni-hub-kv-f6df4a.vault.azure.net/' or not re.fullmatch('[a-zA-Z0-9-]{1,127}',config['secretName']):raise ValueError('Unexpected machine Key Vault configuration')
    if not isinstance(config['sources'],list) or len(config['sources'])!=len(set(config['sources'])) or not all(re.fullmatch('[a-zA-Z0-9_.-]{1,100}',s) for s in config['sources']):raise ValueError('Explicit unique enrollment source IDs required')
    if config.get('observerSourceId') and config['observerSourceId'] not in config['sources']:raise ValueError('Observer must be explicitly enrolled')
    return config

def collect(rows,config,*,session=None,secret_client=None,now=None,sleep=time.sleep,clock=time.monotonic):
    validate_config(config)
    now=now or datetime.datetime.now(UTC);machine=socket.gethostname().upper()
    if machine!=config['machine'].upper():raise RuntimeError('Heartbeat enrollment does not match this machine')
    known=set(config['sources']);state_file=RUNNER/'heartbeat-state28.json';state={}
    if state_file.exists():state=json.loads(state_file.read_text(encoding='utf-8'))
    if session is None:session=requests.Session();session.trust_env=False
    sent=failed=unchanged=unknown=invalid=attempts=0;pending=[];unenrolled=[]
    spool=RUNNER/'heartbeat-spool28';spool.mkdir(parents=True,exist_ok=True)
    for row in rows:
        sid=source_id(row)
        if sid not in known:
            unknown+=1;unenrolled.append({'sourceId':sid,'taskName':row['folder']+row['name']})
            atomic(spool/(sid+'.json'),{'status':'unenrolled','sourceId':sid,'taskName':row['folder']+row['name'],'at':now.isoformat(),'reason':'Main must register this actual task source before delivery.'});continue
        if row.get('snapshotError') or not isinstance(row.get('result'),int):
            invalid+=1;atomic(spool/(sid+'.json'),{'status':'snapshot_incomplete','sourceId':sid,'at':now.isoformat(),'reason':'Task metadata unavailable; no numeric result/last-good was fabricated.'});continue
        body=payload(row,state.get(sid,{}),now)
        identity=hashlib.sha256(json.dumps({k:v for k,v in body.items() if k!='at'},sort_keys=True).encode()).hexdigest()
        old=state.get(sid,{})
        state[sid]={**old,'lastWriterGood':body['lastWriterGood'],'observedAt':now.isoformat()}
        # The existing five-minute publisher has normal scheduler jitter.
        if identity==old.get('digest') and (now.timestamp()-old.get('deliveredAt',0))<270:unchanged+=1;continue
        pending.append((sid,body,identity))
    observer=config.get('observerSourceId')
    if observer:
        if observer in {source_id(row) for row in rows}:raise ValueError('Observer cannot impersonate a task source')
        state.setdefault(observer,{})
        pending.append((observer,None,None))
    atomic(state_file,state)
    def spool_failure(sid,body,reason):atomic(spool/(sid+'.json'),{'status':'pending','payload':body,'reason':reason,'keyPersisted':False})
    key=None
    if pending:
        try:
            if secret_client is None:
                from azure.identity import AzureCliCredential
                from azure.keyvault.secrets import SecretClient
                secret_client=SecretClient(config['keyVault'],AzureCliCredential(process_timeout=10),retry_total=3,connection_timeout=5,read_timeout=10)
            key=secret_client.get_secret(config['secretName']).value
            if not key:raise RuntimeError('empty key')
        except Exception:
            for sid,body,_ in pending:spool_failure(sid,body,'machine_key_unavailable')
            failed=len(pending);pending=[]
    started=clock();budget=min(300,max(10,float(config.get('budgetSeconds',90))));circuit=False;consecutive=0
    for sid,body,identity in pending:
        if sid==observer:
            completed=datetime.datetime.now(UTC).isoformat();complete=not(failed or invalid or unknown)
            body={'sourceId':sid,'at':completed,'ok':complete,'rows':len(rows),'error':'' if complete else 'Scheduler observation incomplete: '+str(failed)+' failed deliveries, '+str(invalid)+' snapshot errors, '+str(unknown)+' unenrolled tasks.','lastWriterRun':completed,'lastWriterGood':completed if complete else state[sid].get('lastWriterGood')}
            identity=hashlib.sha256(json.dumps(body,sort_keys=True).encode()).hexdigest()
            if complete:state[sid]['lastWriterGood']=completed
        reason='collection_budget_or_circuit';delivered=False
        if not circuit and clock()-started<budget:
            for attempt in range(4):
                if clock()-started>=budget:break
                attempts+=1
                try:
                    response=session.post(config['baseUrl'].rstrip('/')+'/v1/heartbeat',headers={'X-Omni-Machine':machine,'X-Omni-Machine-Key':key},json=body,timeout=(5,10),allow_redirects=False)
                    if 200<=response.status_code<300:delivered=True;break
                    reason='HTTP '+str(response.status_code)
                    try:
                        code=response.json().get('error',{}).get('code')
                        if isinstance(code,str) and re.fullmatch('[a-z][a-z0-9_]{0,60}',code):reason+=' '+code
                    except (AttributeError,ValueError,TypeError):pass
                    if response.status_code in (401,403):circuit=True;break
                    if response.status_code not in (408,429,500,502,503,504):break
                except requests.RequestException:reason='network_unavailable'
                if attempt<3:sleep((1,2,4)[attempt])
        if delivered:
            state[sid]={**state[sid],'digest':identity,'deliveredAt':now.timestamp()};atomic(state_file,state)
            atomic(spool/(sid+'.json'),{'status':'delivered','sourceId':sid,'at':now.isoformat(),'keyPersisted':False});sent+=1;consecutive=0
        else:
            failed+=1;consecutive+=1;spool_failure(sid,body,reason)
            if consecutive>=3:circuit=True
    key=None
    return {'machine':machine,'tasks':len(rows),'sent':sent,'failed':failed,'unchanged':unchanged,'unenrolledTasks':unknown,'unenrolledSources':unenrolled,'snapshotErrors':invalid,'httpAttempts':attempts,'keyPersisted':False}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--collect',action='store_true');parser.add_argument('--definitions',action='store_true');parser.add_argument('--config',default=str(RUNNER/'heartbeat28-config.stage.json'));args=parser.parse_args()
    rows=json.load(sys.stdin)
    if args.definitions:print(json.dumps(definitions(rows),separators=(',',':')));return
    if not args.collect:raise RuntimeError('Choose snapshot definitions or collection explicitly')
    config_path=pathlib.Path(args.config).resolve()
    if not config_path.is_relative_to(RUNNER.resolve()):raise ValueError('Heartbeat config must stay in the local runner')
    config=json.loads(config_path.read_text(encoding='utf-8'))
    from heartbeat_hook28 import lease
    with lease(RUNNER/'heartbeat-collector28.lock') as acquired:
        if not acquired:print(json.dumps({'status':'already_running','keyPersisted':False}));return
        result=collect(rows,config);atomic(RUNNER/'heartbeat-last28.json',{'at':datetime.datetime.now(UTC).isoformat(),**result});print(json.dumps(result))
    if result['failed'] or result['snapshotErrors']:sys.exit(1)
if __name__=='__main__':
    try:main()
    except Exception as error:
        print(type(error).__name__+': heartbeat delivery unavailable; no secret or credential fallback was written',file=sys.stderr);sys.exit(1)
