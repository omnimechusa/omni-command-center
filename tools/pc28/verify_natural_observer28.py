"""GET-only staging proof after the next natural collector launch; no sends/settings."""
import datetime,importlib,json,pathlib,sys

def epoch(value):
 return datetime.datetime.fromisoformat(value.replace('Z','+00:00')).timestamp()

def main():
 runner=pathlib.Path('C:/OmniAgent/runner');out=runner/'evidence28/heartbeat28/observer/archive-task-delta'
 activation=json.loads((out/'activation.json').read_text());config=json.loads((runner/'heartbeat28-config.stage.json').read_text());launch=json.loads((runner/'heartbeat-launch28.json').read_text());result=json.loads((runner/'heartbeat-last28.json').read_text());state=json.loads((runner/'heartbeat-state28.json').read_text())
 if launch.get('status')!='launched' or launch['lastLaunchAt']<=epoch(activation['at']) or epoch(result['at'])<launch['lastLaunchAt']:raise RuntimeError('Next natural post-activation collection has not completed; no HTTP request made')
 assert len(set(config['sources']))==68 and result['tasks']==67
 assert result['failed']==result['snapshotErrors']==result['unenrolledTasks']==0 and result['sent']+result['unchanged']==68 and result['keyPersisted'] is False
 sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]));live=importlib.import_module('accept-live28');api=live.Live();api.session.trust_env=False
 me=live.check(api.request('GET','/v1/me')).json()
 if me.get('capabilities',{}).get('staging') is not True:raise RuntimeError('Not staging; no health request made')
 ids=[config['observerSourceId'],'pc-omni-coo-dispatch-55800f03','pc-omni-archive-relocation-addon4-once-b3ead3f4'];rows=[]
 for sid in ids:
  response=live.check(api.request('GET','/v1/health',params={'sourceId':sid}));body=response.json();assert len(body['sources'])==1 and body['sources'][0]['id']==sid;rows.append(body['sources'][0])
 observer,coo,archive=rows
 assert observer['status']=='green' and observer['rows']==67 and observer['sourceTask'] is None and observer['cadenceSeconds']==300
 assert epoch(observer['lastHeartbeat'])>=launch['lastLaunchAt'] and epoch(observer['writerLastGood'])==epoch(state[ids[0]]['lastWriterGood'])
 assert coo['cadenceSeconds']==120 and epoch(coo['writerLastGood'])==epoch(state[ids[1]]['lastWriterGood'])
 assert coo['observation']['observerSourceId']==ids[0] and coo['observation']['observerStatus']=='green'
 assert archive['status']=='unknown' and archive['lastRun'] is None and archive['writerLastGood'] is None and archive['rows'] is None and archive['cadenceSeconds'] is None
 assert archive['sourceTask']['taskName']=='\\Omni Archive Relocation Addon4 Once'
 proof={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'target':'staging','readOnly':True,'activation':activation,'naturalLaunch':launch,'collectorResult':result,'sources':rows,'checks':{'actualTaskCount':67,'enrolledSources':68,'naturalLaunchAfterActivation':True,'observerGreenActualCollectionCompletion':True,'cooActualLastGoodPreserved':True,'archiveNeverRunRemainsUnknown':True,'failed':0,'unenrolled':0,'keyPersisted':False},'manualSenderRunByThisProbe':False,'businessJobsRunByThisProbe':False,'cloudOrConfigChanged':False}
 path=out/'natural-health-readback.private.json';path.write_text(json.dumps(proof,indent=2)+'\n',encoding='utf-8');print(json.dumps({'evidence':str(path),'launchAt':datetime.datetime.fromtimestamp(launch['lastLaunchAt'],datetime.timezone.utc).isoformat(),'collectorAt':result['at'],'sent':result['sent'],'unchanged':result['unchanged'],'observerStatus':observer['status'],'cooStatus':coo['status'],'cooLastGood':coo['writerLastGood'],'archiveStatus':archive['status']}))

if __name__=='__main__':
 try:main()
 except Exception as error:
  print(type(error).__name__+': natural staging proof not established; token/response diagnostics suppressed',file=sys.stderr);raise SystemExit(1)
