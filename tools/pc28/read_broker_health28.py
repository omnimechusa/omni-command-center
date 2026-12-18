"""Normal owner GET only; observes natural existing collector, never posts."""
import datetime as dt,importlib,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'tools'))
SOURCE='pc-cloud-claim-broker28-desktop-8gpdpu7';ROOT=Path('C:/OmniAgent/runner')
def stamp(value):return dt.datetime.fromisoformat(value.replace('Z','+00:00')) if value else None
def main():
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'readOnly':True,'heartbeatPostedByProbe':False,'jobsFired':False,'AzureConfigChanged':False,'sourceId':SOURCE,'nativeOwnerE2EInferred':False,'sourceFreshnessInferred':False}
    try:
        live=importlib.import_module('accept-live28');api=live.Live()
        me=live.check(api.request('GET','/v1/me')).json()
        if me.get('capabilities',{}).get('staging') is not True:raise RuntimeError('not_staging')
        health=live.check(api.request('GET','/v1/health')).json();rows={r['id']:r for r in health['sources']};row=rows.get(SOURCE)
        cfg=json.loads((ROOT/'heartbeat28-config.stage.json').read_text('utf-8-sig'));collector=json.loads((ROOT/'heartbeat-last28.json').read_text('utf-8-sig'));cached=json.loads((ROOT/'heartbeat-state28.json').read_text('utf-8-sig')).get(SOURCE,{})
        registered=json.loads(Path('C:/OmniAgent/local/broker-health-registration28.json').read_text('utf-8-sig'))
        fresh_after_registration=bool(row and stamp(row.get('lastHeartbeat')) and stamp(row['lastHeartbeat'])>=stamp(registered['at']))
        good_matches=bool(row and row.get('writerLastGood') and stamp(row['writerLastGood'])==stamp(cached.get('lastWriterGood')))
        flow=sum(sid in rows for sid in cfg['sources'])
        verified=fresh_after_registration and good_matches and collector['failed']==0 and collector['snapshotErrors']==0 and flow==len(cfg['sources'])
        report.update(status='PASS_NATURAL_COLLECTOR_READBACK' if verified else 'NOT_YET_VERIFIED',broker=row,registeredMachineSourceCount=len(cfg['sources']),actualMachineSourcesInHub=flow,collector=collector,afterRegistration=fresh_after_registration,writerLastGoodMatchesActualCollectorCache=good_matches,naturalDeliveryVerified=verified)
    except Exception as error:report.update(status='BLOCKED',errorType=type(error).__name__,naturalDeliveryVerified=False)
    out=Path('C:/OmniAgent/local/broker-health-natural-readback28.json');out.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'naturalDeliveryVerified':report['naturalDeliveryVerified'],'actualMachineSourcesInHub':report.get('actualMachineSourcesInHub'),'collectorSent':report.get('collector',{}).get('sent'),'brokerStatus':report.get('broker',{}).get('status'),'evidence':str(out)}))
if __name__=='__main__':main()
