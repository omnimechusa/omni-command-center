param([switch]$Register)
$ErrorActionPreference='Stop'
if((Get-TimeZone).Id -ne 'Pacific Standard Time'){throw 'PT recurrence requires Pacific Standard Time; machine timezone is not changed.'}
$config=Get-Content (Join-Path $PSScriptRoot 'jobs.json') -Raw | ConvertFrom-Json
$identity=[System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$plans=@()
foreach($job in $config.jobs){
    if($job.enabled){throw 'This installer only stages disabled tasks; live admission needs separate proven integration.'}
    $taskName='Omni Codex '+$job.name
    $arguments='-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $PSScriptRoot 'run_job.ps1')+'" -Job '+$job.name+' -Live'
    $existing=Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if($existing){
        if($existing.Actions.Arguments -ne $arguments){throw "Existing task name collision, preserved: $taskName"}
        if($existing.State -ne 'Disabled'){throw "Existing task is not disabled, preserved: $taskName"}
        $plans+=[pscustomobject]@{name=$taskName;status='existing_disabled_preserved';times=$job.times;days=$job.days}
        continue
    }
    # Refuse a duplicate runner action under another name, not just a name collision.
    $duplicates=@(Get-ScheduledTask | Where-Object {($_.Actions.Arguments -join ' ') -like ('*run_job.ps1* -Job '+$job.name+' *')})
    if($duplicates.Count){throw "Runner action already registered under another task name: $($job.name)"}
    $triggers=@()
    foreach($time in $job.times){
        if($job.days -eq 'daily'){$triggers+=New-ScheduledTaskTrigger -Daily -At $time}
        else{$triggers+=New-ScheduledTaskTrigger -Weekly -WeeksInterval 1 -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At $time}
    }
    $action=New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arguments -WorkingDirectory $PSScriptRoot
    $principal=New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
    $settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -Hidden
    $settings.Enabled=$false
    $task=New-ScheduledTask -Action $action -Trigger $triggers -Principal $principal -Settings $settings -Description 'R28 pc-codex: disabled until substantive dry-run match, shared journal and failure handoff are proven. No credentials.'
    if($Register){Register-ScheduledTask -TaskName $taskName -InputObject $task | Out-Null}
    $plans+=[pscustomobject]@{name=$taskName;status=$(if($Register){'registered_disabled'}else{'planned_disabled'});times=$job.times;days=$job.days;logon='Interactive';catchup=$true}
}
$planDir=Join-Path $PSScriptRoot 'task-plans'
New-Item -ItemType Directory -Path $planDir -Force | Out-Null
$plans | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $planDir 'tasks.json') -Encoding UTF8
$plans | ConvertTo-Json -Depth 6
