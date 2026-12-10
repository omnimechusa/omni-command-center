$ErrorActionPreference = 'Stop'
$destination = 'C:/OmniAgent/service'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'service-jobs-index.py') -Destination "$destination/jobs-index.py"
$python = (Get-Command python.exe).Source
$action = New-ScheduledTaskAction -Execute $python -Argument "$destination/jobs-index.py" -WorkingDirectory $destination
$trigger = New-ScheduledTaskTrigger -Daily -At '6:10 AM'
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'Omni Service Jobs Index' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Round 17: BuildOps GET-only jobs and visits index; no sends, no photo copies' -Force
