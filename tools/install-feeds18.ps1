$ErrorActionPreference='Stop'
$destination='C:\OmniAgent\command-center18'
New-Item -ItemType Directory -Path $destination -Force | Out-Null
foreach($file in @('folder-learn18.py','parking-ingest18.py')){Copy-Item -LiteralPath "$PSScriptRoot\$file" -Destination "$destination\$file"}
$python=(Get-Command pythonw.exe).Source
$principal=New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2)
$action=New-ScheduledTaskAction -Execute $python -Argument "-X utf8 $destination\folder-learn18.py" -WorkingDirectory $destination
Register-ScheduledTask -TaskName 'Omni Filing Learner' -Action $action -Trigger (New-ScheduledTaskTrigger -Daily -At '02:35') -Principal $principal -Settings $settings -Force | Out-Null
$action=New-ScheduledTaskAction -Execute $python -Argument "-X utf8 $destination\parking-ingest18.py" -WorkingDirectory $destination
$trigger=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
Register-ScheduledTask -TaskName 'Omni Parking Ingest' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Write-Output 'Filing learner nightly 02:35; parking phone-note ingest every five minutes. No site deployment.'
