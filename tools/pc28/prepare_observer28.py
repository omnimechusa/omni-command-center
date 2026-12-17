"""Prepare metadata-only observer enrollment; never changes config/cloud/tasks."""
import datetime,hashlib,json,pathlib,re,socket,subprocess
import heartbeat28 as collector

def main():
 runner=pathlib.Path('C:/OmniAgent/runner');out=runner/'evidence28/heartbeat28/observer';out.mkdir(parents=True,exist_ok=True)
 result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-File',str(pathlib.Path(__file__).with_name('heartbeat28.ps1')),'-Snapshot'],capture_output=True,encoding='utf-8-sig',check=True,timeout=90,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
 rows=json.loads(result.stdout);producer=next(r for r in rows if r['folder']=='\\' and r['name']=='Omni Parking Ingest')
 interval=collector.cadence(producer)
 if not interval:raise RuntimeError('Actual publication producer trigger cadence unverified; no guessed observer interval')
 machine=socket.gethostname().upper();sid='pc-scheduler-observer-'+re.sub('[^a-z0-9-]','-',machine.lower())
 defs=collector.definitions(rows)
 for value in defs.values():value['observerSourceId']=sid
 defs[sid]={'path':None,'cadenceSeconds':interval,'cadenceVerified':True,'writer':'PC Scheduler observer: successful feed_registry23.publish tail in Omni Parking Ingest; expected interval from actual unbounded PT5M trigger, not a delivery guarantee'}
 config=json.loads((runner/'heartbeat28-config.stage.json').read_text(encoding='utf-8-sig'));config['observerSourceId']=sid;config['sources']=sorted(defs);collector.validate_config(config)
 values={'task-snapshot.private.json':rows,'HUB_SOURCE_DEFINITIONS.merge.json':defs,'HUB_MACHINE_SOURCES.merge.json':{machine:{'secretName':config['secretName'],'sources':sorted(defs)}},'heartbeat28-config.stage.prepared.json':config,'producer-evidence.json':{'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'producer':producer,'expectedIntervalSeconds':interval,'deliveryGuarantee':False,'runtimeCode':'C:/OmniAgent/command-center18/parking-ingest18.py:49-51','knownLimitation':'Task ignores overlaps; a busy preceding run or failed publish can delay/miss collection. Observer goes red honestly; task completion timestamps are not restamped.'}}
 hashes={}
 for name,value in values.items():
  p=out/name;p.write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8');hashes[name]=hashlib.sha256(p.read_bytes()).hexdigest()
 summary={'observerSourceId':sid,'taskSources':len(rows),'totalSources':len(defs),'cadenceSeconds':interval,'path':str(out),'files':hashes,'noCloudOrTaskOrActiveConfigChanges':True,'activationOrder':['Main merge source definitions and machine enrollment on STAGING, retaining other definitions/IDs.','Install tested collector code; replace local config with prepared config only after registration.','One manual STAGING collection verifies actual observer row plus all tasks; then allow natural hook.','GET filtered observer + COO; no production alert/timer activation.'],'rollback':'Remove observerSourceId from local config to stop extra delivery; retain task sources. Cloud deletion is unnecessary.'}
 (out/'handoff.json').write_text(json.dumps(summary,indent=2)+'\n',encoding='utf-8');print(json.dumps(summary))

if __name__=='__main__':main()
