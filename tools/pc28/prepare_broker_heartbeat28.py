"""Local registration/collector patch only. No cloud/config/task mutation."""
import datetime as dt,difflib,hashlib,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'runner/src'))
from cloud_claim_health28 import SOURCE_ID,observe,heartbeat_row
ROOT=Path('C:/OmniAgent/runner');OUT=ROOT/'evidence28/heartbeat28/broker'
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    config=json.loads((ROOT/'heartbeat28-config.stage.json').read_text('utf-8-sig'))
    observer=config.get('observerSourceId')
    definition={'path':None,'cadenceSeconds':120,'cadenceVerified':True,'writer':'PC shared claim broker: actual Graph authority probe and request processing; parent Omni CC queue watch result is not broker health','optional':False,'observerCadenceSeconds':300,'executionDeadlineSeconds':None}
    if observer:definition['observerSourceId']=observer
    definitions={SOURCE_ID:definition};machines={config['machine']:{'secretName':config['secretName'],'sources':[SOURCE_ID]}}
    prepared=json.loads(json.dumps(config));prepared['sources']=sorted(set(prepared['sources'])|{SOURCE_ID})
    raw=(ROOT/'heartbeat28.py').read_bytes();nl='\r\n' if b'\r\n' in raw else '\n';text=raw.decode('utf-8-sig').replace('\r\n','\n')
    anchor="    observer=config.get('observerSourceId')\n"
    if text.count(anchor)!=1:raise ValueError('collector_shape_changed_review_required')
    hook='''    # R28-BROKER-INDEPENDENT-HEALTH-V1: only after Main enrolls this ID.
    if 'pc-cloud-claim-broker28-desktop-8gpdpu7' in known:
        import importlib.util
        health_spec=importlib.util.spec_from_file_location('broker_health28','C:/OmniAgent/runner/src/cloud_claim_health28.py')
        broker_health=importlib.util.module_from_spec(health_spec);health_spec.loader.exec_module(broker_health)
        broker_health.append_pending(known,state,pending,now)
'''
    patched=text.replace(anchor,hook+anchor,1);compile(patched,'heartbeat28.py.prepared','exec')
    for name,value in {'HUB_SOURCE_DEFINITIONS.merge.json':definitions,'HUB_MACHINE_SOURCES.merge.json':machines,'heartbeat28-config.stage.prepared.json':prepared}.items():(OUT/name).write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8')
    (OUT/'heartbeat28.py.prepared').write_bytes(patched.replace('\n',nl).encode('utf-8'))
    diff=''.join(difflib.unified_diff(text.splitlines(keepends=True),patched.splitlines(keepends=True),fromfile='heartbeat28.py',tofile='heartbeat28.py'))
    (OUT/'collector.patch').write_text(diff,encoding='utf-8')
    # Until the new worker actually observes authority, no last-good is invented.
    health_path=Path('C:/OmniAgent/local/cloud-claim-health28.json')
    if not health_path.exists():observe(json.loads((ROOT/'cloud-claims28.json').read_text('utf-8-sig')),error_type='awaiting_instrumented_natural_tick')
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'sourceId':SOURCE_ID,'registrationStatus':'PENDING_MAIN_AFTER_HARNESS_FREEZE','AzureConfigChanged':False,'activeCollectorChanged':False,'activeHeartbeatConfigChanged':False,'sourceDefinition':definition,'producerTaskCadenceSeconds':120,'pumpPollSeconds':15,'maxRequestsPerTick':8,'observerMaximumExpectedCadenceSeconds':300,'observerDeliveryGuarantee':False,'longInflightOperation':'One bounded request may overrun the 15s poll; age beyond300s reports stale rather than restamping successful dates.','parentStatePath':str(health_path),'heartbeatRow':heartbeat_row(),'collectorBeforeSHA256':hashlib.sha256(raw).hexdigest(),'collectorPreparedSHA256':hashlib.sha256((OUT/'heartbeat28.py.prepared').read_bytes()).hexdigest(),'handleFailure':{'input':'actual broker exception or missing/stale authority, never parent task 0','output':'ok=false/error with actual lastAttemptAt; retain only previously confirmed lastGood','lastGoodAdvance':'only after actual Graph journal authority probe and successful broker processing','unknownCreatorDenied':'working safety control; does not fabricate owner E2E','HubSchema':'Only existing supported heartbeat fields emitted. No unsupported handleFailure property inserted into strict source definitions.'},'installOrder':['Main/Jason registers fixed source and merges machine enrollment after harness freeze; no new key.','Install reviewed collector patch/helper with exact backups, then add fixed ID to active local config.','Use existing heartbeat collector/hook, no new task; verify Hub source row/error propagation and natural cadence.']}
    (OUT/'handoff.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    Path('C:/OmniAgent/local/cloud-claim-heartbeat-handoff28.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'sourceId':SOURCE_ID,'metadata':str(OUT),'registration':'PENDING_MAIN_AFTER_HARNESS_FREEZE','AzureConfigChanged':False,'lastGood':report['heartbeatRow']['lastWriterGood']}))
if __name__=='__main__':main()
