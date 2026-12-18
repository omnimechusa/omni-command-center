"""Prepare/apply exact reviewed entry/native hooks; never run a business job."""
import argparse,difflib,hashlib,importlib.util,json,pathlib,os
OUT=pathlib.Path('C:/OmniAgent/raw27-fix');REPO=pathlib.Path(__file__).resolve().parents[2]
def replace_once(text,before,after):
    if text.count(before)!=1:raise ValueError('Concurrent source/anchor drift: '+before[:90])
    return text.replace(before,after,1)
def prepare():
    spec=importlib.util.spec_from_file_location('guard_hook_installer',OUT/'install_writer_hooks.py');installer=importlib.util.module_from_spec(spec);spec.loader.exec_module(installer)
    live=pathlib.Path('C:/OmniAgent/dispatch/run_task30.py');repo=pathlib.Path('C:/AI/round30-dispatch/tools/dispatch30/run_task30.py');raw=live.read_bytes()
    if repo.read_bytes()!=raw:raise ValueError('R30 repo/runtime drift; review instead of overwrite')
    changes=[(path,installer.hooked_bytes(raw,path),'Python entry bootstrap; engine/host imports inherit; existing explicit Graph publication checks retained') for path in (live,repo)]
    path=pathlib.Path('C:/AI/run-agents.ps1');before=path.read_text(encoding='utf-8-sig');text=before
    anchor="$env:Path += ';' + (Join-Path $env:APPDATA 'npm')"
    text=replace_once(text,anchor,"# OMNI-NATIVE-IO-v1: named native sinks only; external agent writes are not globally guarded.\n. 'C:/OmniAgent/common/synced_io_native.ps1'\n$nativeAgentIo28=New-SyncedNativeScope28 -Job 'run-agents-native'\n$Root=Test-SyncedNativeDestination28 $nativeAgentIo28 $Root\n$QueueRoot=Test-SyncedNativeDestination28 $nativeAgentIo28 $QueueRoot\n"+anchor)
    text=replace_once(text,"$log = Join-Path $logs 'dispatcher.log'","$log = Test-SyncedNativeDestination28 $nativeAgentIo28 (Join-Path $logs 'dispatcher.log')")
    text=replace_once(text,'    $temporary = "$Path.$([guid]::NewGuid().ToString(\'N\')).tmp"\n    $backup = "$temporary.bak"',"    $Path=Test-SyncedNativeDestination28 $nativeAgentIo28 $Path\n    $token28=[guid]::NewGuid().ToString('N')\n    $temporary=Join-Path $nativeAgentIo28.TempRoot ($token28+'.tmp')\n    $backup=Join-Path $nativeAgentIo28.BackupRoot ($token28+'.bak')\n    [void][IO.Directory]::CreateDirectory($nativeAgentIo28.BackupRoot)")
    text=replace_once(text,'        else { [IO.File]::Move($temporary,$Path) }','        else { [IO.File]::Move($temporary,$Path) }\n        Record-SyncedNativePublished28 $nativeAgentIo28 $Path')
    text=replace_once(text,'    foreach ($item in $move) { [IO.File]::Move($item[0],$item[1]) }','    foreach ($item in $move) {\n        $target28=Test-SyncedNativeDestination28 $nativeAgentIo28 $item[1] -Source $item[0]\n        [IO.File]::Move($item[0],$target28)\n        Record-SyncedNativePublished28 $nativeAgentIo28 $target28\n    }')
    text=replace_once(text,"    $name = $Worker.Name\n    $arguments = switch", "    $RunLog=Test-SyncedNativeDestination28 $nativeAgentIo28 $RunLog\n    $name = $Worker.Name\n    $arguments = switch")
    text=replace_once(text,'        return $LASTEXITCODE\n    } finally { Pop-Location }','        $nativeExit28=$LASTEXITCODE\n        Record-SyncedNativePublished28 $nativeAgentIo28 $RunLog\n        $global:LASTEXITCODE=$nativeExit28\n        return $nativeExit28\n    } finally { Pop-Location }')
    text=replace_once(text,'    foreach ($directory in @($inbox,$imported,$outbox)) { [void][IO.Directory]::CreateDirectory($directory) }','    foreach ($directory in @($inbox,$imported,$outbox)) {\n        $directory=Test-SyncedNativeDestination28 $nativeAgentIo28 $directory\n        [void][IO.Directory]::CreateDirectory($directory)\n    }')
    changes.append((path,text.encode('utf-8'),'Named queue/status/atomic-file sinks preflight+record; TEMP/backup local; serializers and final paths unchanged; arbitrary external worker writes excluded'))
    path=pathlib.Path('C:/OmniAgent/resume-round10-revf-0330.ps1');text=path.read_text(encoding='utf-8-sig')
    text=replace_once(text,"$log = 'C:\\OmniAgent\\resume-round10-revf-0330.log'","# OMNI-NATIVE-IO-v1: fixed local log only; arbitrary resumed-agent writes are not globally guarded.\n. 'C:/OmniAgent/common/synced_io_native.ps1'\n$resumeIo28=New-SyncedNativeScope28 -Job 'resume-round10-native'\n$log = Test-SyncedNativeDestination28 $resumeIo28 'C:\\OmniAgent\\resume-round10-revf-0330.log'")
    changes.append((path,text.encode('utf-8'),'Fixed local log is explicitly preflighted and child TMP local; external resumed-agent work remains a boundary'))
    rows=[];review=REPO/'tools/pc28/guard-patches';review.mkdir(exist_ok=True)
    for index,(path,after,why) in enumerate(changes):
        before=path.read_bytes();name=f'{index:02d}-{path.name}';prepared=OUT/'code-prepared-final'/name;prepared.parent.mkdir(parents=True,exist_ok=True);prepared.write_bytes(after)
        if path.suffix=='.py':compile(after,str(path),'exec')
        diff=''.join(difflib.unified_diff(before.decode('utf-8-sig').replace('\r\n','\n').splitlines(keepends=True),after.decode('utf-8-sig').replace('\r\n','\n').splitlines(keepends=True),fromfile=str(path),tofile=str(path)))
        patch=review/(name+'.patch');patch.write_text(diff,encoding='utf-8')
        rows.append({'path':str(path),'prepared':str(prepared),'beforeSHA256':hashlib.sha256(before).hexdigest(),'afterSHA256':hashlib.sha256(after).hexdigest(),'patch':str(patch),'reason':why})
    plan={'files':rows,'jobsExecuted':False,'taskDefinitionsChanged':False,'authLibrariesChanged':False};(OUT/'guard-final-plan.json').write_text(json.dumps(plan,indent=2)+'\n');print(json.dumps({'planned':len(rows),'plan':str(OUT/'guard-final-plan.json')}))
def apply():
    plan=json.loads((OUT/'guard-final-plan.json').read_text())
    for row in plan['files']:
        target=pathlib.Path(row['path']);assert hashlib.sha256(target.read_bytes()).hexdigest()==row['beforeSHA256'],'Concurrent source changed: '+str(target)
        assert hashlib.sha256(pathlib.Path(row['prepared']).read_bytes()).hexdigest()==row['afterSHA256']
    for index,row in enumerate(plan['files']):
        target=pathlib.Path(row['path']);backup=OUT/'code-before'/('final-'+str(index)+'-'+target.name)
        with backup.open('xb') as stream:stream.write(target.read_bytes())
        temp=target.with_name(target.name+'.guard28.tmp')
        with temp.open('xb') as stream:stream.write(pathlib.Path(row['prepared']).read_bytes())
        os.replace(temp,target);row.update(backup=str(backup),applied=True)
    (OUT/'guard-final-install.json').write_text(json.dumps(plan,indent=2)+'\n');print(json.dumps({'applied':len(plan['files']),'jobsExecuted':False,'taskDefinitionsChanged':False}))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--apply',action='store_true');args=parser.parse_args();apply() if args.apply else prepare()
