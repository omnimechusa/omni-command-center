"""This broker's own machine heartbeat; fixed source/endpoint, KV key in RAM."""
import datetime as dt,json,os,socket,time,uuid
from pathlib import Path
from cloud_claim_health28 import SOURCE_ID,STATE as HEALTH_STATE
CONFIG=Path('C:/OmniAgent/runner/heartbeat28-config.stage.json')
DELIVERY=Path('C:/OmniAgent/local/cloud-claim-heartbeat-delivery28.json')
class HeartbeatSender:
    def __init__(self,*,config=None,session=None,secret_client=None,path=DELIVERY,health_path=HEALTH_STATE,sleep=time.sleep,clock=time.monotonic):
        self.config=config;self.session=session;self.secret_client=secret_client;self.path=Path(path);self.health_path=Path(health_path);self.sleep=sleep;self.clock=clock;self.key=None
    def _save(self,value):
        self.path.parent.mkdir(parents=True,exist_ok=True);temp=self.path.with_name(self.path.name+'.'+uuid.uuid4().hex+'.pending');temp.write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8');os.replace(temp,self.path)
    def _failure(self,reason):
        try:
            old=json.loads(self.health_path.read_text('utf-8-sig'));old.update(ok=False,error='SourceJobHealthpostFAIL: '+reason)
            # Keep actual source attempt/LastGood. A failed POST never restamps.
            temp=self.health_path.with_name(self.health_path.name+'.delivery.pending');temp.write_text(json.dumps(old,indent=2)+'\n',encoding='utf-8');os.replace(temp,self.health_path)
        except (OSError,ValueError):pass
    def send(self,body):
        now=dt.datetime.now(dt.timezone.utc);attempts=0;reason='unavailable';opened=0
        try:previous=json.loads(self.path.read_text('utf-8-sig'))
        except (OSError,ValueError):previous={}
        try:
            cfg=self.config or json.loads(CONFIG.read_text('utf-8-sig'))
            machine=socket.gethostname().upper()
            if cfg['machine'].upper()!=machine or SOURCE_ID not in cfg['sources'] or cfg.get('registrationVerified') is not True:raise ValueError('source_not_enrolled')
            if cfg['baseUrl'] not in {'https://omni-hub-f6df4a-staging.azurewebsites.net','https://omni-hub-f6df4a.azurewebsites.net'} or cfg['keyVault']!='https://omni-hub-kv-f6df4a.vault.azure.net/' or cfg['secretName']!='pc-heartbeat-key':raise ValueError('fixed_heartbeat_target_required')
            if body.get('sourceId')!=SOURCE_ID or set(body)-{'sourceId','at','ok','rows','error','lastWriterRun','lastWriterGood'}:raise ValueError('broker_source_only')
            if previous.get('circuitUntilEpoch',0)>time.time():reason='circuit_open';opened=previous['circuitUntilEpoch'];raise RuntimeError('circuit_open')
            if self.key is None:
                if self.secret_client is None:
                    from azure.identity import AzureCliCredential
                    from azure.keyvault.secrets import SecretClient
                    self.secret_client=SecretClient(cfg['keyVault'],AzureCliCredential(process_timeout=10),retry_total=0,connection_timeout=5,read_timeout=10)
                self.key=self.secret_client.get_secret('pc-heartbeat-key').value
                if not self.key:raise RuntimeError('empty_machine_key')
            if self.session is None:
                import requests
                self.session=requests.Session();self.session.trust_env=False
            started=self.clock()
            for index in range(4): # Initial request + at most three retries.
                if self.clock()-started>=35:reason='delivery_budget_exhausted';break
                attempts+=1
                try:
                    response=self.session.post(cfg['baseUrl']+'/v1/heartbeat',headers={'X-Omni-Machine':machine,'X-Omni-Machine-Key':self.key},json=body,timeout=(3,5),allow_redirects=False)
                    code=response.status_code
                    if 200<=code<300:
                        result={'sourceId':SOURCE_ID,'atUTC':now.isoformat(),'delivered':True,'selfDeliveryActive':True,'attempts':attempts,'lastWriterRun':body.get('lastWriterRun'),'lastWriterGood':body.get('lastWriterGood'),'keyPersisted':False,'circuitUntilEpoch':0};self._save(result);return result
                    reason='HTTP_'+str(code)
                    if code in (401,403):opened=time.time()+120;self.key=None;break
                    if code not in (408,429,500,502,503,504):break
                except Exception as error:reason='transport_'+type(error).__name__
                if index<3:self.sleep((1,2,4)[index])
        except Exception as error:
            if reason=='unavailable':reason='configuration_or_key_'+type(error).__name__
        if not opened:opened=time.time()+60
        result={'sourceId':SOURCE_ID,'atUTC':now.isoformat(),'delivered':False,'selfDeliveryActive':previous.get('selfDeliveryActive') is True,'attempts':attempts,'error':'SourceJobHealthpostFAIL','reason':reason,'lastWriterRun':body.get('lastWriterRun'),'lastWriterGood':body.get('lastWriterGood'),'keyPersisted':False,'circuitUntilEpoch':opened}
        self._save(result);self._failure(reason);return result
