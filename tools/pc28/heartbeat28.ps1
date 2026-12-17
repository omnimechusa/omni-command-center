param([switch]$Snapshot,[string]$Config=(Join-Path $PSScriptRoot 'heartbeat28-config.stage.json'))
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
$OutputEncoding=[Console]::OutputEncoding
$rows=@(Get-ScheduledTask | Where-Object {($_.TaskPath+$_.TaskName) -match 'Omni|R30'} | Sort-Object TaskPath,TaskName | ForEach-Object {
 $task=$_;$info=$null;$metadataError=$null
 try{$info=$task | Get-ScheduledTaskInfo}catch{$metadataError='Task metadata read failed: '+$_.Exception.GetType().Name}
 [pscustomobject]@{folder=$task.TaskPath;name=$task.TaskName;state=[string]$task.State;result=$(if($null-ne$info){[long]$info.LastTaskResult}else{$null});last=$(if($info -and $info.LastRunTime -and $info.LastRunTime.Year -ge 2020){$info.LastRunTime.ToUniversalTime().ToString('o')}else{$null});next=$(if($info -and $info.NextRunTime){$info.NextRunTime.ToUniversalTime().ToString('o')}else{$null});missed=$(if($info){$info.NumberOfMissedRuns}else{$null});snapshotError=$metadataError;triggers=@($task.Triggers | ForEach-Object {[pscustomobject]@{start=$_.StartBoundary;end=$_.EndBoundary;enabled=$_.Enabled;kind=$_.CimClass.CimClassName;interval=$_.Repetition.Interval;duration=$_.Repetition.Duration;days=$_.DaysOfWeek;daily=$_.DaysInterval;weeks=$_.WeeksInterval}})}
})
$payload=ConvertTo-Json -InputObject $rows -Depth 8 -Compress
if($Snapshot){$payload;exit 0}
$python=Join-Path $PSScriptRoot '.venv28\Scripts\python.exe'
if(!(Test-Path -LiteralPath $python)){throw 'Hub heartbeat Python environment is missing; no credential fallback is used.'}
$payload | & $python -B -X utf8 (Join-Path $PSScriptRoot 'heartbeat28.py') --collect --config $Config
exit $LASTEXITCODE
