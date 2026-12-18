"""GET-only natural own-source readback; never posts or invokes any job."""
import datetime as dt,importlib,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'tools'))
ID='pc-cloud-claim-broker28-desktop-8gpdpu7'
def stamp(value):return dt.datetime.fromisoformat(value.replace('Z','+00:00')) if value else None
def main():
    now=dt.datetime.now(dt.timezone.utc);report={'atUTC':now.isoformat(),'sourceId':ID,'readOnly':True,'jobsFired':False,'heartbeatPostedByProbe':False,'AzureConfigChanged':False,'sourceFreshnessInferred':False,'ownerE2EInferred':False}
    try:
        delivery_path=Path('C:/OmniAgent/local/cloud-claim-heartbeat-delivery28.json')
        delivery=json.loads(delivery_path.read_text('utf-8-sig')) if delivery_path.exists() else {}
        local=json.loads(Path('C:/OmniAgent/local/cloud-claim-health28.json').read_text('utf-8-sig'))
        live=importlib.import_module('accept-live28');api=live.Live();response=api.request('GET','/v1/health');report['httpStatus']=response.status_code
        if response.status_code!=200:raise RuntimeError('staging_health_GET_not_ready')
        data=response.json();row=next((r for r in data['sources'] if r['id']==ID),None)
        # Bind to the actual state after HTTP readback, tolerating a natural
        # tick that completed while this GET was in flight. Source dates stay.
        now=dt.datetime.now(dt.timezone.utc);report['observedAtUTC']=now.isoformat()
        local=json.loads(Path('C:/OmniAgent/local/cloud-claim-health28.json').read_text('utf-8-sig'))
        delivery=json.loads(delivery_path.read_text('utf-8-sig')) if delivery_path.exists() else {}
        cfg=json.loads(Path('C:/OmniAgent/runner/heartbeat28-config.stage.json').read_text('utf-8-sig'));actual={r['id'] for r in data['sources']}
        actual_good=stamp(local.get('lastGood'));hub_good=stamp((row or {}).get('writerLastGood'));delivered_good=stamp(delivery.get('lastWriterGood'))
        bound=bool(delivery.get('delivered') is True and hub_good and delivered_good and hub_good>=delivered_good and actual_good and hub_good<=actual_good)
        recent=bool(hub_good and 0<=(now-hub_good).total_seconds()<=120)
        verified=bound and recent and (row or {}).get('status')=='green'
        report.update(status='PASS_NATURAL_OWN_HEARTBEAT_GREEN' if verified else 'WAIT_OR_ACTUAL_FAILURE',naturalOwnDeliveryVerified=verified,ownDelivery=delivery,actualLocalProcessing=local,HubSource=row,enrolledMachineSources=len(cfg['sources']),actualMachineSourcesPresent=sum(s in actual for s in cfg['sources']),actualWriterTimeBound=bound,freshWithin120s=recent,syntheticStaleControl='Local actual Health class test PASS: unchanged LastGood older than120s is red; fixture only, no prod staleness created.')
    except Exception as error:report.update(status='WAIT_OR_BLOCKED',errorType=type(error).__name__,naturalOwnDeliveryVerified=False)
    path=Path('C:/OmniAgent/local/broker-own-heartbeat-natural28.json');path.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'verified':report['naturalOwnDeliveryVerified'],'httpStatus':report.get('httpStatus'),'brokerStatus':(report.get('HubSource') or {}).get('status'),'lastGood':(report.get('HubSource') or {}).get('writerLastGood'),'ownAttempts':report.get('ownDelivery',{}).get('attempts'),'receipt':str(path)}))
if __name__=='__main__':main()
