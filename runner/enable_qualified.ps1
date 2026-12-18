param([Parameter(Mandatory)][ValidateSet('reply-drafts','field-knowledge-delta','lucas-filing-backstop','todo-done-check','ideas-judgment-r27')][string]$Job)
$ErrorActionPreference='Stop'
$root28='C:\OmniAgent\runner'
$configuration28=Get-Content -LiteralPath (Join-Path $root28 'jobs.json') -Raw | ConvertFrom-Json
$job28=$configuration28.jobs | Where-Object name -eq $Job
$proof28=Get-Content -LiteralPath (Join-Path $root28 ('proofs\'+$Job+'.json')) -Raw | ConvertFrom-Json
$full28=$proof28.qualityAcceptance -eq $true -and $proof28.substanceMatch -eq $true
$partial28=$Job -eq 'ideas-judgment-r27' -and $proof28.activationMode -eq 'incremental' -and $proof28.recordQualityAcceptance -eq $true -and $proof28.recordSubstanceMatch -eq $true
if(!$job28.enabled -or $job28.blockers.Count -or !$proof28.realInputsReviewed -or !$proof28.sourceHashes -or !($full28 -or $partial28) -or $job28.approvedModel -ne $proof28.model){throw 'Actual job/model/source qualification required before enable'}
$name28='Omni Codex '+$Job
$task28=Get-ScheduledTask -TaskName $name28 -ErrorAction Stop
if(@($task28.Actions).Count -ne 1 -or $task28.Actions.Arguments -notlike '*C:\OmniAgent\runner\run_job.ps1*' -or $task28.Actions.Arguments -notmatch ('(?i)(?:^|\s)-Job\s+'+[regex]::Escape($Job)+'(?:\s|$)')){throw 'Existing task action does not match; preserved'}
if([string]$task28.Principal.LogonType -ne 'Interactive'){throw 'Existing task is not Interactive; preserved'}
$times28=@($task28.Triggers | ForEach-Object {([datetime]$_.StartBoundary).ToString('HH:mm')} | Sort-Object)
if(($times28 -join ',') -ne (($job28.times | Sort-Object) -join ',')){throw 'Existing task trigger times differ; preserved'}
$folder28=Join-Path $root28 ('task-plans\activation-'+$Job+'-'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $folder28 -Force | Out-Null
$before28=Export-ScheduledTask -TaskName $name28
[IO.File]::WriteAllText((Join-Path $folder28 'before.xml'),$before28,[Text.UTF8Encoding]::new($false))
Enable-ScheduledTask -TaskName $name28 | Out-Null
$after28=Export-ScheduledTask -TaskName $name28
[IO.File]::WriteAllText((Join-Path $folder28 'after.xml'),$after28,[Text.UTF8Encoding]::new($false))
[xml]$beforeXml28=$before28;[xml]$afterXml28=$after28
foreach($element28 in @('Actions','Triggers','Principals')){
    $first28=$beforeXml28.SelectSingleNode("//*[local-name()='$element28']").OuterXml
    $second28=$afterXml28.SelectSingleNode("//*[local-name()='$element28']").OuterXml
    if($first28 -ne $second28){throw "Unexpected $element28 change; inspect activation snapshots"}
}
$final28=Get-ScheduledTask -TaskName $name28
$receipt28=[ordered]@{job=$Job;task=$name28;state=[string]$final28.State;enabled=[bool]$final28.Settings.Enabled;model=$proof28.model;times=$times28;interactive=$true;actionsTriggersPrincipalsUnchanged=$true;taskCreated=$false;normalJobStartedByEnable=$false;snapshot=$folder28}
$receipt28 | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $folder28 'activation.json') -Encoding UTF8
$receipt28 | ConvertTo-Json -Depth 5
