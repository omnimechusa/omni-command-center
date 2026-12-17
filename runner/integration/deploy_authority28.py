"""One coordinated, backed-up PC control-plane cutover; never starts a job.

Default is preparation only. Main/Dewey's staged production broker plan is
required for --apply; no remote journal PUT is performed by this installer.
"""
from contextlib import ExitStack
from datetime import datetime,timezone
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import uuid

REPO=Path(__file__).resolve().parents[2]
LIVE=Path('C:/OmniAgent/runner')
LOCAL=Path('C:/OmniAgent/local')
SRC=REPO/'runner/src'
sys.path.insert(0,str(SRC))
from runtime_budget28 import DEFAULT_SECONDS
from scheduler_budget28 import plan_xml,require_actual_limit
from runtime21_seam28 import patch_runtime21

OWN_FILES=('storage.py','publish.py','run.py','qualification.py','sources.py','graph_journal28.py',
 'graph_journal_auth28.py','selected_read28.py','pc_lease28.py','runtime_budget28.py',
 'candidate_runtime28.py','scheduler_budget28.py')
RUNTIME_PATTERN=r'(runner[\\/]src[\\/]run\.py|shifts[\\/]shifts\.py|runtime21\.py|gatedispatch[\\/]dispatch\.py|cc_queue_watch\.py|cloud_claim_worker28\.py)'


def sha(raw):return hashlib.sha256(raw).hexdigest()
def encoded(value):return (json.dumps(value,indent=2,ensure_ascii=False)+'\n').encode('utf-8')
def ps(command):
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',
        '[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false); $ErrorActionPreference="Stop"; '+command],capture_output=True,timeout=30)
    if result.returncode:raise RuntimeError('cutover_powershell_failed_no_output_logged')
    return result.stdout.decode('utf-8-sig').strip()


def child(code,source=LIVE/'src',timeout=120):
    result=subprocess.run([str(LIVE/'.venv28/Scripts/python.exe'),'-B','-c',
        'import sys;sys.path.insert(0,'+repr(str(source))+');'+code],capture_output=True,timeout=timeout)
    if result.returncode:raise RuntimeError('cutover_preflight_child_failed_no_payload_logged')
    return json.loads(result.stdout.decode('utf-8-sig'))


def quiescent():
    raw=ps("@(Get-ScheduledTask | Where-Object {$_.TaskName -like 'Omni Codex *'} | Select-Object TaskName,State) | ConvertTo-Json -Compress")
    tasks=json.loads(raw)
    if len(tasks)!=5 or any(t['State']==4 for t in tasks):raise RuntimeError('five_runner_tasks_not_quiescent')
    raw=ps(r"@(Get-CimInstance Win32_Process | Where-Object {$_.Name -match '^(python|pythonw)(\.exe)?$' -and $_.CommandLine -match '"+RUNTIME_PATTERN+"'} | Select-Object ProcessId,Name) | ConvertTo-Json -Compress")
    processes=json.loads(raw or '[]')
    if isinstance(processes,dict):processes=[processes]
    if processes:raise RuntimeError('old_loaded_runtime_process_present:'+','.join(str(p['ProcessId']) for p in processes))
    return {'tasksNotRunning':True,'oldLoadedProcesses':[]}


def baseline():
    return child("import graph_journal28 as g,hashlib,json,subprocess;"
        "s=g.GraphStore({'name':'production-readonly-preflight','relative':g.PRODUCTION_RELATIVE,'enabled':True}).read_snapshot();"
        "r=subprocess.run([sys.executable,'-B','-c','import pathlib,sys;sys.stdout.buffer.write(pathlib.Path(sys.argv[1]).read_bytes())',str(g.PRODUCTION)],capture_output=True,timeout=10,check=True);"
        "print(json.dumps({'remoteSHA256':s.content_sha256,'localSHA256':hashlib.sha256(r.stdout).hexdigest(),'ETag':s.etag,'equal':s.content_sha256==hashlib.sha256(r.stdout).hexdigest()}))")


def binding_map(source):
    return child("import json;from qualification import code_hashes;print(json.dumps({j:code_hashes(j) for j in "+repr(list(DEFAULT_SECONDS))+" if j!='field-knowledge-delta'}))",source=source)


def put_local(path,raw):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    pending=path.with_name(path.name+'.cutover-'+uuid.uuid4().hex+'.pending')
    with pending.open('wb') as stream:stream.write(raw);stream.flush();os.fsync(stream.fileno())
    os.replace(pending,path)


def unchanged_except_limit(before,after):
    import re
    clean=lambda s:re.sub(r'<ExecutionTimeLimit>[^<]*</ExecutionTimeLimit>','<ExecutionTimeLimit>BOUND</ExecutionTimeLimit>',s)
    return clean(before)==clean(after)


def broker_writes(plan):
    if plan.get('schemaVersion')!=1 or plan.get('ready') is not True:raise RuntimeError('broker_plan_not_ready')
    out=[]
    co=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    for row in plan['writes']:
        target=Path(row['target']).resolve();source=Path(row['source']).resolve()
        allowed=(target==LIVE/'cloud-claims28.json' or target==co/'gate/procedures/shift-rules.txt'
            or target.parent==LIVE/'src' and target.name.startswith('cloud_claim') and target.suffix=='.py'
            or target==Path('C:/OmniAgent/cc-queue-wake/cc_queue_watch.py'))
        if not allowed:raise RuntimeError('broker_install_target_not_allowlisted')
        raw=source.read_bytes()
        if sha(raw)!=row['afterSHA256']:raise RuntimeError('broker_staged_source_changed')
        old=target.read_bytes() if target.exists() else None
        if (sha(old) if old is not None else None)!=row['beforeSHA256']:raise RuntimeError('broker_target_changed')
        out.append((target,raw))
    return out


def prepare():
    tested=json.loads((LOCAL/'runner-runtime-tests28.json').read_text('utf-8-sig'))
    if tested.get('errors')!=0 or tested.get('failures')!=0 or tested.get('tests',0)<379:raise RuntimeError('full_runner_suite_not_green')
    for name in OWN_FILES:
        if sha((SRC/name).read_bytes())!=tested['sourceSHA256'][name]:raise RuntimeError('tested_source_changed:'+name)
    if sha((REPO/'runner/run_job.ps1').read_bytes())!=tested['wrapperSHA256']:raise RuntimeError('tested_wrapper_changed')
    actual=json.loads((LOCAL/'cloud-claim-final-proof28.json').read_text('utf-8-sig'))
    steps=actual['steps']
    if not all(steps.get(k) is True for k in ('authoritativeRead','realKVSignatureVerified','immutableConflictDenied','actualProgressRenewed','oneTestSTART','legacyTokenPreserved','remoteETagChanged','appCreatedRequestDenied')) or steps.get('actualCASClaimWinners')!=1:
        raise RuntimeError('isolated_cloud_technical_proofs_incomplete')
    snapshot=LIVE/'snapshots'/('authority-runtime-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
    snapshot.mkdir(parents=True,exist_ok=False)
    old_bindings=binding_map(LIVE/'src');new_bindings=binding_map(SRC)
    writes=[(LIVE/'src'/name,(SRC/name).read_bytes()) for name in OWN_FILES]
    central_source=REPO/'tools/pc28/fallback_pc_slots28.py'
    central_live=Path('C:/OmniAgent/shifts/fallback_pc_slots28.py')
    health=json.loads((LOCAL/'central-runtime-health-installed28.json').read_text('utf-8-sig'))
    if health.get('centralRegressionsPass')!=14 or health.get('newDeadlineCasesPass')!=7:
        raise RuntimeError('central_deadline_regressions_not_passed')
    if central_source.read_bytes()!=central_live.read_bytes() or sha(central_live.read_bytes())!=health['files'][1]['afterSHA256']:
        raise RuntimeError('central_health_installed_hash_changed')
    # Already applied backwards-compatible predicate is still part of this
    # complete bundle's backup/readback and its exact source-hash inventory.
    writes.append((central_live,central_source.read_bytes()))
    writes.append((LIVE/'run_job.ps1',(REPO/'runner/run_job.ps1').read_bytes()))
    runtime=Path('C:/OmniAgent/shifts/runtime21.py')
    writes.append((runtime,patch_runtime21(runtime.read_bytes())))
    config=json.loads((LIVE/'journal-store28.json').read_text('utf-8-sig'));config['productionEnabled']=True
    writes.append((LIVE/'journal-store28.json',encoded(config)))
    for job,old in old_bindings.items():
        target=LIVE/'proofs'/(job+'.json');proof=json.loads(target.read_text('utf-8-sig'))
        if proof['codeHashes']!=old:raise RuntimeError('deployed_proof_binding_changed:'+job)
        before=sha(encoded(proof['codeHashes']))
        proof['codeHashes']=new_bindings[job]
        proof.setdefault('transportRuntimeAmendments',[]).append({'at':datetime.now(timezone.utc).isoformat(),
            'authority':'Main authorized mechanical transport/runtime-only binding amendment',
            'receipt':str(snapshot/'receipt.json'),'previousCodeHashesSHA256':before,
            'newCodeHashesSHA256':sha(encoded(new_bindings[job])),
            'qualityModelSourceContractUnchanged':True,'nativeCloudOwnerE2E':False})
        writes.append((target,encoded(proof)))
    tasks=[]
    for job in DEFAULT_SECONDS:
        xml=ps("Export-ScheduledTask -TaskName 'Omni Codex "+job+"'")
        plan=plan_xml(job,xml);plan['beforeXML']=xml;plan.pop('xml');tasks.append(plan)
        (snapshot/(job+'.before.xml')).write_text(xml,encoding='utf-8')
    return snapshot,writes,tasks,new_bindings


def deploy(apply=False):
    snapshot,writes,tasks,bindings=prepare()
    if not apply:
        (snapshot/'prepare.json').write_bytes(encoded({'readyForBrokerPlan':True,'tasks':tasks,'targets':[str(p) for p,_ in writes]}))
        print(json.dumps({'prepared':str(snapshot),'applied':False}));return
    external_path=LOCAL/'cloud-claim-production-plan28.json'
    callback=None
    if external_path.exists():
        writes+=broker_writes(json.loads(external_path.read_text('utf-8-sig')))
    else:
        prepared=json.loads((LOCAL/'cloud-claim-production-ready28.json').read_text('utf-8-sig'))
        callback=REPO/'tools/pc28/cloud_claim_production28.py'
        callback_sha=sha(callback.read_bytes())
        for name,expected in prepared['sourceSHA256'].items():
            if sha((SRC/name).read_bytes())!=expected:raise RuntimeError('prepared_broker_source_changed')
    if len({str(p).casefold() for p,_ in writes})!=len(writes):raise RuntimeError('duplicate_install_target')
    records=[]
    for index,(target,raw) in enumerate(writes):
        before=target.read_bytes() if target.exists() else None
        backup=snapshot/(str(index)+'.before')
        if before is not None:backup.write_bytes(before)
        records.append({'target':str(target),'beforeSHA256':sha(before) if before is not None else None,
            'afterSHA256':sha(raw),'backup':str(backup) if before is not None else None})
    if callback:
        target=LIVE/'cloud-claims28.json';raw=target.read_bytes();backup=snapshot/'broker-config.before'
        backup.write_bytes(raw)
        intended=json.dumps(prepared['config'],sort_keys=True,separators=(',',':'),ensure_ascii=False).encode('utf-8')
        records.append({'target':str(target),'beforeSHA256':sha(raw),'afterSHA256':sha(intended),
            'backup':str(backup),'callbackOwned':True})
    receipt={'at':datetime.now(timezone.utc).isoformat(),'snapshot':str(snapshot),'files':records,
        'tasks':tasks,'productionJournalWrites':0,'businessJobsStarted':0,'nativeCloudOwnerE2E':False,
        'nativeCloudOwnerE2EStatus':'PENDING actual scheduled05:30 connector; no extra activation approval gate'}
    (snapshot/'receipt.json').write_bytes(encoded(receipt))
    from storage import lock
    with ExitStack() as stack:
        for job in sorted(DEFAULT_SECONDS):stack.enter_context(lock(LIVE/'locks'/(job+'.lock')))
        receipt['quiescence']=quiescent();before=baseline()
        if not before['equal']:raise RuntimeError('production_local_cloud_baseline_not_exact')
        receipt['baselineBefore']=before
        # Final source and target compare before the first hook changes.
        for row in records:
            target=Path(row['target']);actual=sha(target.read_bytes()) if target.exists() else None
            if actual!=row['beforeSHA256']:raise RuntimeError('cutover_target_changed_before_boundary')
        receipt['quiescenceImmediatelyBeforeBoundary']=quiescent()
        cloud_callback_started=False
        try:
            # Configuration last: no task/model/job is fired during this boundary.
            ordered=sorted(writes,key=lambda x:x[0].name in ('journal-store28.json','cloud-claims28.json'))
            for target,raw in ordered:put_local(target,raw)
            for task in tasks:
                name='Omni Codex '+task['job'];limit=task['schedulerLimitISO']
                ps("$t=Get-ScheduledTask -TaskName '"+name+"'; $t.Settings.ExecutionTimeLimit='"+limit+"'; Set-ScheduledTask -TaskName '"+name+"' -Settings $t.Settings | Out-Null")
                actual=ps("Export-ScheduledTask -TaskName '"+name+"'")
                if not unchanged_except_limit(task['beforeXML'],actual):raise RuntimeError('task_other_fields_changed:'+task['job'])
                import xml.etree.ElementTree as ET
                iso=ET.fromstring(actual).find('{http://schemas.microsoft.com/windows/2004/02/mit/task}Settings/{http://schemas.microsoft.com/windows/2004/02/mit/task}ExecutionTimeLimit').text
                task['actualReadback']=require_actual_limit(task['job'],iso)
                (snapshot/(task['job']+'.after.xml')).write_text(actual,encoding='utf-8')
            if binding_map(LIVE/'src')!=bindings:raise RuntimeError('installed_binding_readback_changed')
            if callback:
                if sha(callback.read_bytes())!=callback_sha:raise RuntimeError('production_callback_source_changed')
                cloud_callback_started=True
                result=subprocess.run([str(LIVE/'.venv28/Scripts/python.exe'),'-B',str(callback),'--activate'],capture_output=True,timeout=240)
                if result.returncode:raise RuntimeError('production_broker_callback_failed_see_private_receipt')
                broker_receipt=json.loads((LOCAL/'cloud-claim-production-activation28.json').read_text('utf-8-sig'))
                if broker_receipt.get('status')!='PRODUCTION_CONTROL_PLANE_ENABLED_OWNER_E2E_PENDING' or broker_receipt.get('journalUnchangedDuringActivation') is not True:
                    raise RuntimeError('production_broker_readback_not_verified')
                receipt['brokerActivationReceipt']=str(LOCAL/'cloud-claim-production-activation28.json')
                receipt['brokerCloudInstructionsVerified']=True
            after=baseline();receipt['baselineAfter']=after
            if not after['equal'] or before['remoteSHA256']!=after['remoteSHA256']:raise RuntimeError('production_journal_changed_during_cutover')
            for row in records:
                if sha(Path(row['target']).read_bytes())!=row['afterSHA256']:raise RuntimeError('installed_file_readback_changed')
            # A fresh interpreter must read through installed storage/runtime21.
            receipt['authoritativeHookProbe']=child("import storage,graph_journal28 as g,json;"
                "sys.path.insert(0,'C:/OmniAgent/shifts');import runtime21;"
                "d=storage.read_authoritative(g.PRODUCTION);r=runtime21.read(g.PRODUCTION);"
                "p=runtime21.OUTPUT/'gate/dayplan.json';normal=runtime21.read(p);"
                "assert normal==json.loads(p.read_text(encoding='utf-8-sig'));"
                "assert r._journal_etag==d._journal_etag;"
                "print(json.dumps({'remoteETag':d._journal_etag,'runtime21RemoteReadOK':True,'normalDayplanReadUnchanged':True,'mirrorWritten':False,'readOK':True}))")
            receipt['status']='APPLIED_READBACK_VERIFIED_NO_PRODUCTION_START'
            put_local(LIVE/'runtime-limits28.json',encoded({'at':datetime.now(timezone.utc).isoformat(),'tasks':tasks,'source':'actual exported Scheduler XML readback','observerMustUseActual':True}))
        except Exception as error:
            receipt['status']='FAILED_ROLLED_BACK_EXISTING_FILES_NO_JOB_STARTED';receipt['errorClass']=type(error).__name__
            # Once Cloud routing may have changed, never resurrect a local-only
            # journal writer. Keep Graph hooks/config and new bindings together;
            # the broker callback itself disables ingress on any failed publish.
            if cloud_callback_started:
                receipt['status']='BROKER_CALLBACK_FAILED_GRAPH_HOOKS_RETAINED_NO_LEGACY_LOCAL_WRITER_RESTORED'
                put_local(snapshot/'receipt.json',encoded(receipt));put_local(LOCAL/'authority-runtime-cutover28.json',encoded(receipt))
                raise
            for row in reversed(records):
                if row['backup']:put_local(Path(row['target']),Path(row['backup']).read_bytes())
            # New inert helper modules remain, no file moves/deletes occur.
            for task in tasks:
                original='PT'+str(task['previousSchedulerLimitSeconds'])+'S';name='Omni Codex '+task['job']
                ps("$t=Get-ScheduledTask -TaskName '"+name+"'; $t.Settings.ExecutionTimeLimit='"+original+"'; Set-ScheduledTask -TaskName '"+name+"' -Settings $t.Settings | Out-Null")
            put_local(snapshot/'receipt.json',encoded(receipt));put_local(LOCAL/'authority-runtime-cutover28.json',encoded(receipt))
            raise
    put_local(snapshot/'receipt.json',encoded(receipt));put_local(LOCAL/'authority-runtime-cutover28.json',encoded(receipt))
    print(json.dumps({'status':receipt['status'],'receipt':str(snapshot/'receipt.json'),'productionJournalWrites':0,'nativeCloudOwnerE2E':False}))


if __name__=='__main__':
    if sys.argv[1:] not in ([],['--apply']):raise SystemExit('Only --apply is accepted')
    deploy(sys.argv[1:]==['--apply'])
