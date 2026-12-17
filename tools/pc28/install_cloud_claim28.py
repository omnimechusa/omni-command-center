"""Backed-up broker-only source install; never runs watcher or changes a task."""
import ast,datetime as dt,hashlib,json,msvcrt,subprocess,sys
from pathlib import Path
REPO=Path(__file__).resolve().parents[2]
WATCH=Path('C:/OmniAgent/cc-queue-wake/cc_queue_watch.py')
MARKER='# R28-CLOUD-CLAIM-BROKER-HOOK-V1'
def sha(raw):return hashlib.sha256(raw).hexdigest()
def patch(raw):
    text=raw.decode('utf-8');eol='\r\n' if b'\r\n' in raw else '\n';text=text.replace('\r\n','\n')
    if MARKER in text:raise ValueError('hook_already_installed_review_before_replacing')
    anchor="    with (HERE / 'watch.lock').open('a+b') as lock:\n"
    if text.count(anchor)!=1:raise ValueError('unexpected_watcher_shape')
    before,tail=text.split(anchor)
    # This wraps the existing lock/run block without changing its contents.
    hook='''    # R28-CLOUD-CLAIM-BROKER-HOOK-V1
    _claim_handle28 = None
    _claim_hook28 = None
    try:
        if not args.check:
            import importlib.util as _claim_import28
            _claim_spec28 = _claim_import28.spec_from_file_location('cloud_claim_watch_hook28', 'C:/OmniAgent/runner/src/cloud_claim_watch_hook28.py')
            _claim_hook28 = _claim_import28.module_from_spec(_claim_spec28)
            _claim_spec28.loader.exec_module(_claim_hook28)
            _claim_handle28 = _claim_hook28.start()
    except Exception as _claim_error28:
        log(type(_claim_error28).__name__ + ': claim broker startup blocked; normal queue preserved')
    try:
'''
    wrapped=''.join('    '+line if line.strip() else line for line in (anchor+tail).splitlines(keepends=True))
    final='''    finally:
        if _claim_hook28 is not None:
            try:
                _claim_hook28.finish(_claim_handle28)
            except Exception as _claim_error28:
                log(type(_claim_error28).__name__ + ': claim broker cooperative stop pending')
'''
    result=(before+hook+wrapped+final).replace('\n',eol).encode('utf-8');ast.parse(result);return result
def task_xml():
    cmd="[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Export-ScheduledTask -TaskName 'Omni CC queue watch'"
    result=subprocess.run(['powershell','-NoProfile','-Command',cmd],capture_output=True,check=True)
    return result.stdout
def install():
    # Guard the exact current watcher lock. An active normal worker is left alone.
    with WATCH.with_name('watch.lock').open('a+b') as lock:
        lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        raw=WATCH.read_bytes();new=patch(raw);xml=task_xml()
        snapshot=Path('C:/OmniAgent/round28-backups')/('cloud-claim-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
        snapshot.mkdir(parents=True,exist_ok=False);(snapshot/'queue-task-before.private.xml').write_bytes(xml)
        plan=[(WATCH,new)]
        for source in sorted((REPO/'runner/src').glob('cloud_claim_*28.py')):
            ast.parse(source.read_bytes());plan.append((Path('C:/OmniAgent/runner/src')/source.name,source.read_bytes()))
        receipt={'schemaVersion':1,'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'files':[],'taskDefinitionChanged':False,'watcherInvoked':False,'productionClaims':0,'brokerEnabled':json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'))['enabled']}
        for i,(target,content) in enumerate(plan):
            original=target.read_bytes() if target.exists() else None
            backup=snapshot/(str(i)+'-'+target.name+'.before') if original is not None else None
            if backup:backup.write_bytes(original)
            row={'path':str(target),'beforeSHA256':sha(original) if original is not None else None,'backup':str(backup) if backup else None,'backupType':'exact-before-edit' if backup else 'new-file-no-prior-version','afterSHA256':sha(content)}
            receipt['files'].append(row)
        # Capture every exact before version before the first mutation.
        (snapshot/'install.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
        for target,content in plan:target.write_bytes(content)
        for row in receipt['files']:
            if sha(Path(row['path']).read_bytes())!=row['afterSHA256']:raise RuntimeError('installed_hash_mismatch')
        after=task_xml();(snapshot/'queue-task-after.private.xml').write_bytes(after)
        receipt.update(taskXMLBeforeSHA256=sha(xml),taskXMLAfterSHA256=sha(after),taskDefinitionUnchanged=xml==after,allFileHashesReadbackMatch=True)
        (snapshot/'install.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
        Path('C:/OmniAgent/local/cloud-claim-install28.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
        if xml!=after:raise RuntimeError('task_XML_changed_during_source_install_review_required')
        print(json.dumps({'installedFiles':len(plan),'receipt':str(snapshot/'install.json'),'brokerEnabled':receipt['brokerEnabled'],'taskDefinitionUnchanged':True}))
if __name__=='__main__':install()
