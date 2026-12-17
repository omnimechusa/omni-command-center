"""Exact backed-up healthy_pc-only fix under the existing central shift lock."""
import datetime as dt,hashlib,importlib.util,json,subprocess,sys
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;SOURCE=HERE/'fallback_pc_slots28.py';LIVE=Path('C:/OmniAgent/shifts/fallback_pc_slots28.py')
EXPECTED='52810ed3e6adf6bd35d5cd0339746483533176165ccf7e542fd023486e85606a'
INSERT='''        if row.get('overallDeadline'):
            deadline=datetime.fromisoformat(row['overallDeadline'].replace('Z','+00:00'))
            if not row.get('claimId'):return False
            if row['status']=='claimed':
                if type(row.get('completedProgressSequence')) is not int or row['completedProgressSequence']<1:return False
                if not re.fullmatch('[0-9a-f]{64}',row.get('completedProgressDigest') or ''):return False
                if row.get('completedWorkKind') not in ('completed-source','validated-result','completed-unit'):return False
            # PC adapter enforces exact server job/runtime and Scheduler limits.
            # Central must not revoke a valid progress-renewed 2h/4h/6h claim.
            return (beat<=now<lease<=deadline and timedelta(0)<lease-beat<=timedelta(seconds=900)
                and timedelta(0)<deadline-beat<=timedelta(seconds=21600))
'''
def sha(raw):return hashlib.sha256(raw).hexdigest()
def main():
    source=SOURCE.read_bytes();live=LIVE.read_bytes()
    if sha(source)!=EXPECTED or source!=live:raise ValueError('source_baseline_changed_do_not_overwrite')
    nl=b'\r\n' if b'\r\n' in source else b'\n';anchor=b"        ceiling=datetime.fromisoformat(entry['slotAt'])+timedelta(minutes=30)"
    if source.count(anchor)!=1:raise ValueError('health_function_anchor_not_unique')
    new=source.replace(anchor,INSERT.encode().replace(b'\n',nl)+anchor,1);compile(new,str(SOURCE),'exec')
    backup=Path('C:/OmniAgent/round28-backups')/('central-runtime-health-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
    (backup/'source.before').write_bytes(source);(backup/'live.before').write_bytes(live)
    receipt={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'status':'BACKED_UP_BEFORE_EDIT','source':str(SOURCE),'deployed':str(LIVE),'beforeSHA256':sha(source),'afterSHA256':sha(new),'sourceBackup':str(backup/'source.before'),'liveBackup':str(backup/'live.before'),'scope':'healthy_pc only; all release admission/procedure/JOB LIST rules unchanged','taskChanges':False,'productionClaims':0,'journalWrites':0,'SendInputAvailable':False}
    def save():
        (backup/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
        Path('C:/OmniAgent/local/central-runtime-health-deployed28.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    save();SOURCE.write_bytes(new)
    result=subprocess.run([sys.executable,'-B','-m','unittest','test_central_pc_health28','test_fallback_pc_slots28','test_slots_central28','-q'],cwd=HERE,capture_output=True,timeout=60)
    receipt['focusedTestsExitCode']=result.returncode;receipt['focusedTestsOutput']=(result.stdout+result.stderr).decode('utf-8','replace')[-1800:];save()
    if result.returncode:raise RuntimeError('central_health_tests_failed_not_deployed')
    sys.path.insert(0,'C:/OmniAgent/shifts');from runtime21 import lock
    with lock(Path('C:/OmniAgent/shifts')):
        if LIVE.read_bytes()!=live or SOURCE.read_bytes()!=new:raise ValueError('concurrent_central_edit_refuse_overwrite')
        temporary=LIVE.with_name(LIVE.name+'.health28.pending');temporary.write_bytes(new);temporary.replace(LIVE)
        spec=importlib.util.spec_from_file_location('installed_health_proof28',LIVE);installed=importlib.util.module_from_spec(spec);spec.loader.exec_module(installed)
        sys.path.insert(0,str(HERE));from test_central_pc_health28 import cases
        actual=cases(installed);receipt.update(installedCases=actual,installedCasesPass=sum(r['pass'] for r in actual),sourceAndInstalledByteMatch=SOURCE.read_bytes()==LIVE.read_bytes(),status='DEPLOYED_PASS_READY_FOR_LOCKE_APPLY')
        if not receipt['sourceAndInstalledByteMatch'] or not all(r['pass'] for r in actual):raise RuntimeError('installed_health_readback_failed')
        save()
    request=Path('C:/OmniAgent/local/central-runtime-health-request28.json');current=json.loads(request.read_text('utf-8-sig'));current.update(resolved=True,sourceApplied=True,deployed=True,deployedSHA256=sha(new),deploymentReceipt='C:/OmniAgent/local/central-runtime-health-deployed28.json',LockeMayApply=True,remainingBlocker=None);request.write_text(json.dumps(current,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':receipt['status'],'installedCasesPass':receipt['installedCasesPass'],'afterSHA256':receipt['afterSHA256'],'receipt':'C:/OmniAgent/local/central-runtime-health-deployed28.json'}))
if __name__=='__main__':main()
