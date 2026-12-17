"""Independent broker health, never inferred from the parent task exit code."""
import datetime as dt,hashlib,json,os,uuid
from pathlib import Path
SOURCE_ID='pc-cloud-claim-broker28-desktop-8gpdpu7'
STATE=Path('C:/OmniAgent/local/cloud-claim-health28.json')
def stamp(value):
    try:
        parsed=dt.datetime.fromisoformat(value.replace('Z','+00:00'))
        return parsed if parsed.tzinfo is not None else None
    except (AttributeError,ValueError,TypeError):return None
def observe(config,result=None,error_type=None,*,now=None,path=STATE,authority_confirmed=False):
    now=now or dt.datetime.now(dt.timezone.utc);path=Path(path)
    try:old=json.loads(path.read_text('utf-8-sig'))
    except (OSError,ValueError):old={}
    good=old.get('lastGood');prior=stamp(good)
    if prior is None or prior>now:good=None
    rejected=(result or {}).get('rejected',[])
    # A denied malformed/unknown actor request is a working safety control;
    # unexpected broker/transport errors and missing authority are failures.
    ok=not error_type and authority_confirmed and isinstance(result,dict) and result.get('status')=='completed'
    if ok:good=now.isoformat()
    state={'schemaVersion':1,'sourceId':SOURCE_ID,'checkedAtUTC':now.isoformat(),'lastAttemptAt':now.isoformat(),'lastGood':good,'ok':bool(ok),'error':'' if ok else 'Broker authority/processing unavailable: '+(error_type or 'authority_not_confirmed'),
      'requestNamespace':config.get('root'),'production':config.get('root','').endswith('/dispatch/claims28'),'processedRequests':len((result or {}).get('processed',[])),'rejectedRequests':len(rejected),'parentTask':'Omni CC queue watch','taskCadenceSeconds':120,'pumpPollSeconds':15,'maxRequestsPerTick':config.get('maxRequests',8),'observerMaxCadenceSeconds':300,'freshnessLimitSeconds':300,'ownerConnectorE2E':'PENDING until actual owner request/receipt','taskResultIsNotBrokerHealth':True}
    path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_name(path.name+'.'+uuid.uuid4().hex+'.pending');temp.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8');os.replace(temp,path);return state
def heartbeat_row(*,now=None,path=STATE):
    now=now or dt.datetime.now(dt.timezone.utc)
    try:state=json.loads(Path(path).read_text('utf-8-sig'))
    except (OSError,ValueError):state={}
    run=stamp(state.get('lastAttemptAt'));good=stamp(state.get('lastGood'))
    if run is None or run>now:run=None
    if good is None or run is None or good>run:good=None
    fresh=run is not None and 0<=(now-run).total_seconds()<=300
    ok=fresh and state.get('ok') is True
    return {'sourceId':SOURCE_ID,'at':now.isoformat(),'ok':bool(ok),'rows':state.get('processedRequests',0) if ok else None,'error':'' if ok else 'Broker observation missing/stale beyond 300s.' if not fresh else state.get('error','Broker processing unavailable.'),'lastWriterRun':run.isoformat() if run else None,'lastWriterGood':good.isoformat() if good else None}
def append_pending(known,state,pending,now):
    if SOURCE_ID not in known:return
    # Once the first real own-source POST succeeds, the slow task observer no
    # longer races this source's newer observations. Enrollment stays intact.
    try:
        own=json.loads(Path('C:/OmniAgent/local/cloud-claim-heartbeat-delivery28.json').read_text('utf-8-sig'))
        if own.get('sourceId')==SOURCE_ID and own.get('selfDeliveryActive') is True:return
    except (OSError,ValueError):pass
    body=heartbeat_row(now=now);old=state.get(SOURCE_ID,{})
    state[SOURCE_ID]={**old,'lastWriterGood':body['lastWriterGood'],'observedAt':now.isoformat()}
    identity=hashlib.sha256(json.dumps({k:v for k,v in body.items() if k!='at'},sort_keys=True).encode()).hexdigest()
    if identity!=old.get('digest') or now.timestamp()-old.get('deliveredAt',0)>=270:pending.append((SOURCE_ID,body,identity))
