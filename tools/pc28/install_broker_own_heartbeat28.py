"""Backed-up PC-only broker sender amendment; no task/Azure configuration."""
import datetime as dt,hashlib,json,subprocess,sys
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'runner/src'))
from storage import lock
def sha(raw):return hashlib.sha256(raw).hexdigest()
def task_xml():
    r=subprocess.run(['powershell','-NoProfile','-Command',"[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Export-ScheduledTask -TaskName 'Omni CC queue watch'"],capture_output=True,timeout=15)
    if r.returncode:raise RuntimeError('queue_task_metadata_unavailable')
    return r.stdout
def main():
    names=['cloud_claim_heartbeat28.py','cloud_claim_health28.py','cloud_claim_worker28.py']
    expected=json.loads(Path('C:/OmniAgent/local/cloud-claim-production-ready28.json').read_text('utf-8-sig'))['sourceSHA256']
    backup=Path('C:/OmniAgent/round28-backups')/('broker-own-heartbeat-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'status':'preparing','files':[],'AzureConfigChanged':False,'taskChanges':False,'jobsFired':False,'credentialsChanged':False,'keyValuePersisted':False,'ownerE2EInferred':False,'sourceFreshnessInferred':False,'testEvidence':{'pythonFocusedTestsPass':46,'actualHealthFreshAndStaleFixtureTestsPass':1},'sourceDelivery':'Fixed broker source only; each actual completed Graph probe/tick, existing machine enrollment + new-KV key RAM. Initial request plus <=3 retries; auth circuit120s, other failure circuit60s.','observerHandoff':'After first successful own POST, slow collector stops emitting this same broker source. Machine enrollment69 retained; natural collector68 + own source1, preventing older observation conflicts.','rollback':'Restore exact worker/health backups; set selfDeliveryActive=false in local delivery state to resume collector fallback. No task/cloud/key change needed.'}
    out=Path('C:/OmniAgent/local/broker-own-heartbeat-install28.json')
    def save():
        text=json.dumps(report,indent=2)+'\n';out.write_text(text,encoding='utf-8');(backup/'receipt.json').write_text(text,encoding='utf-8')
    with lock(Path('C:/OmniAgent/runner/locks/cloud-claim-broker28.lock'),timeout=45):
        before_xml=task_xml();(backup/'queue-task.before.private.xml').write_bytes(before_xml);plans=[]
        for name in names:
            target=Path('C:/OmniAgent/runner/src')/name;old=target.read_bytes() if target.exists() else None;new=(REPO/'runner/src'/name).read_bytes();compile(new,str(target),'exec')
            if old is not None and sha(old) not in (expected.get(name),sha(new)):raise RuntimeError('unexpected_broker_source_edit_do_not_overwrite')
            b=backup/(name+'.before') if old is not None else None
            if b:b.write_bytes(old)
            report['files'].append({'path':str(target),'backup':str(b) if b else None,'backupType':'exact-before-edit' if b else 'new-file-no-prior-version','beforeSHA256':sha(old) if old is not None else None,'afterSHA256':sha(new)});plans.append((target,new))
        save()
        for target,new in plans:
            temp=target.with_name(target.name+'.own-heartbeat.pending');temp.write_bytes(new);temp.replace(target)
        after_xml=task_xml();(backup/'queue-task.after.private.xml').write_bytes(after_xml)
        report.update(status='DEPLOYED_WAIT_NATURAL_TICK',taskXMLBeforeSHA256=sha(before_xml),taskXMLAfterSHA256=sha(after_xml),taskXMLUnchanged=before_xml==after_xml,allInstalledHashesMatch=all(sha(Path(r['path']).read_bytes())==r['afterSHA256'] for r in report['files']),sourceFrozen=True)
        if not report['taskXMLUnchanged'] or not report['allInstalledHashesMatch']:save();raise RuntimeError('readback_mismatch')
        save()
    print(json.dumps({'status':report['status'],'receipt':str(out),'taskXMLUnchanged':True,'sourceFrozen':True}))
if __name__=='__main__':main()
