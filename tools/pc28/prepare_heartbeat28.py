"""Read-only Task Scheduler snapshot and secret-free stage registration artifacts.

This does not fetch a key, contact Azure, send a heartbeat or enable the hook.
"""
import datetime,hashlib,json,pathlib,socket,subprocess,sys
import heartbeat28 as collector

def main():
    runner=pathlib.Path('C:/OmniAgent/runner');out=runner/'evidence28/heartbeat28';out.mkdir(parents=True,exist_ok=True)
    script=pathlib.Path(__file__).with_name('heartbeat28.ps1')
    command=['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-File',str(script),'-Snapshot']
    result=subprocess.run(command,capture_output=True,encoding='utf-8-sig',check=True,timeout=90,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    rows=json.loads(result.stdout)
    if not isinstance(rows,list) or not rows:raise ValueError('No task inventory returned')
    definitions=collector.definitions(rows)
    if len(definitions)!=len(rows):raise ValueError('Duplicate Task Scheduler source identity')
    machine=socket.gethostname().upper();ids=sorted(definitions)
    config={'baseUrl':'https://omni-hub-f6df4a-staging.azurewebsites.net','machine':machine,'keyVault':'https://omni-hub-kv-f6df4a.vault.azure.net/','secretName':'pc-heartbeat-key','sources':ids,'budgetSeconds':90,'hookEnabled':False,'registrationVerified':False,'manualDeliveryVerified':False}
    collector.validate_config(config)
    at=datetime.datetime.now(datetime.timezone.utc).isoformat()
    state_file=runner/'heartbeat-state28.json';state=json.loads(state_file.read_text(encoding='utf-8')) if state_file.is_file() else {}
    previews=[collector.payload(row,state.get(collector.source_id(row),{}),datetime.datetime.fromisoformat(at)) for row in rows if not row.get('snapshotError') and isinstance(row.get('result'),int)]
    artifacts={'task-snapshot.private.json':rows,'heartbeat-preview.private.json':previews,'HUB_SOURCE_DEFINITIONS.json':definitions,'HUB_MACHINE_SOURCES.merge.json':{machine:{'secretName':config['secretName'],'sources':ids}},'heartbeat28-config.stage.prepared.json':config,'source-map.json':[{'sourceId':collector.source_id(row),'taskPath':row['folder'],'taskName':row['name'],'cadenceSeconds':collector.cadence(row),'cadenceVerified':collector.cadence(row) is not None,'snapshotError':row.get('snapshotError')} for row in rows]}
    hashes={}
    for name,value in artifacts.items():
        path=out/name;path.write_text(json.dumps(value,ensure_ascii=True,indent=2)+'\n',encoding='utf-8');hashes[name]=hashlib.sha256(path.read_bytes()).hexdigest()
    summary={'at':at,'machine':machine,'taskCount':len(rows),'sourceCount':len(definitions),'allTaskFoldersQueried':True,'taskFoldersMatched':sorted({r['folder'] for r in rows}),'selection':'TaskPath+TaskName matches Omni or R30; no Actions/Arguments/credentials inspected','codexTasks':[r['folder']+r['name'] for r in rows if 'codex' in r['name'].lower()],'r30Tasks':[r['folder']+r['name'] for r in rows if 'r30' in (r['folder']+r['name']).lower()],'snapshotErrors':[r['folder']+r['name'] for r in rows if r.get('snapshotError')],'verifiedRepeatCount':sum(d['cadenceVerified'] for d in definitions.values()),'unknownOrCalendarCadenceCount':sum(d['cadenceSeconds'] is None for d in definitions.values()),'files':hashes,'configInstall':str(runner/'heartbeat28-config.stage.json'),'hookEnabled':False,'keysReadOrPersisted':False,'azureMutations':False,'manualCommand':'powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -File C:\\OmniAgent\\runner\\heartbeat28.ps1 -Config C:\\OmniAgent\\runner\\heartbeat28-config.stage.json','activationSequence':['Main merges source definitions and enrolled IDs; retain other machines/definitions.','Main runs the manual sender once and inspects actual Hub task provenance and local spool.','Main reviews loop guard then explicitly sets registrationVerified/manualDeliveryVerified/hookEnabled true in local config. No task/trigger changes.']}
    (out/'registration-handoff.json').write_text(json.dumps(summary,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:summary[k] for k in ['taskCount','sourceCount','codexTasks','r30Tasks','snapshotErrors','verifiedRepeatCount','unknownOrCalendarCadenceCount']}))

if __name__=='__main__':main()
