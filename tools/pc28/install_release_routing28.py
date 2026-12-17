"""Install only Dewey fallback helper; read actual release; no definitions/claims."""
import datetime as dt,hashlib,importlib.util,json,subprocess,sys
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;LIVE=Path('C:/OmniAgent/shifts')
ORIGINAL='e94776ce65bcc0fb2307c903de5ca575908149f31ca5f5aeacd42cfcbad80bc6'
def sha(raw):return hashlib.sha256(raw).hexdigest()
def task_hash():
    p=subprocess.run(['powershell','-NoProfile','-Command',"Export-ScheduledTask -TaskName 'Omni Codex reply-drafts'"],capture_output=True,timeout=20)
    if p.returncode:raise RuntimeError('read_only_task_definition_hash_unavailable')
    return sha(p.stdout)
def main():
    sys.path.insert(0,str(LIVE));from runtime21 import lock
    path=LIVE/'fallback_pc_slots28.py';before=path.read_bytes()
    if sha(before)!=ORIGINAL:raise RuntimeError('Live fallback source changed; preserve Locke/main changes and merge before installation')
    candidate=(HERE/'fallback_pc_slots28.py').read_bytes()
    if b'\r\n' in before:candidate=candidate.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')
    task_before=task_hash()
    with lock(LIVE):
        if path.read_bytes()!=before:raise RuntimeError('Concurrent fallback edit; do not overwrite')
        backup=Path('C:/OmniAgent/round28-backups')/('release-routing28-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True)
        saved=backup/'fallback_pc_slots28.py';saved.write_bytes(before)
        if saved.read_bytes()!=before:raise RuntimeError('Exact backup failed')
        stage=backup/'candidate.pending';stage.write_bytes(candidate);stage.replace(path)
        if path.read_bytes()!=candidate:raise RuntimeError('Installed hash mismatch')
    spec=importlib.util.spec_from_file_location('actual_release_slots28',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    policy=module.snapshot();actual=policy['reply-drafts']
    at=dt.datetime(2026,12,17,5,30,tzinfo=module.PT)
    simulated={'date':at.date().isoformat(),'checked_at':at.isoformat(),'jobs':[{'job':'reply-drafts-morning','shift':'morning','has_work':True,'procedure':'gate/procedures/reply-drafts24.txt'}]}
    journal={'events':[]};plan,ledger=module.routing(simulated,policy,{'occurrences':{}},journal,at)
    pending=module.remaining(plan,journal,'morning')
    receipt={'at':dt.datetime.now(dt.timezone.utc).isoformat(),'installedPath':str(path),'backupPath':str(saved),'beforeSHA256':sha(before),
      'backupSHA256':sha(saved.read_bytes()),'afterSHA256':sha(candidate),'underExistingLock':True,
      'actualReadOnlyReleaseReadiness':actual.get('releaseReadiness'),'actualRegistryAdmission':actual,
      'morning0530SimulationWithActualCurrentReadiness':{'pending':pending,'sourceHasWork':plan['jobs'][0]['has_work'],
         'claudeHasWork':plan['jobs'][0].get('claude_has_work'),'newPCReservations':len(ledger['occurrences']),
         'journalEvents':len(journal['events']),'routing':plan.get('pcRouting28')},
      'futureReleasePredictionClaimed':False,'existingTaskXMLBeforeSHA256':task_before,'existingTaskXMLAfterSHA256':task_hash(),
      'procedureEdits':False,'taskDefinitionChanges':False,'ClaudeFired':False,'claimsCreated':0,'modelCalls':0}
    target=HERE/'evidence-fallback28/release-routing-installation.json';target.write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    if receipt['existingTaskXMLBeforeSHA256']!=receipt['existingTaskXMLAfterSHA256']:raise RuntimeError('Task definition changed externally during proof')
    if actual.get('releaseReadiness',{}).get('allowed') is not True:
        if actual['eligible'] or 'reply-drafts-morning' not in pending or ledger['occurrences'] or journal['events']:raise RuntimeError('Closed release did not preserve original Claude fallback')
    print(json.dumps({'installed':True,'backup':str(saved),'actualLiveVersion':actual.get('releaseReadiness',{}).get('liveVersion'),
       'actualReleaseAllowed':actual.get('releaseReadiness',{}).get('allowed'),'eligiblePC':actual['eligible'],'morningClaudePending':pending,'claimsCreated':0,'taskUnchanged':True}))
if __name__=='__main__':main()
