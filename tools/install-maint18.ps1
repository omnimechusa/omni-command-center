$ErrorActionPreference='Stop'
$target='C:\OmniAgent\maint'
New-Item -ItemType Directory -Path $target -Force | Out-Null
if((Test-Path "$target\pull.py") -and !(Test-Path "$target\pull.py.bak-1209")){Copy-Item -LiteralPath "$target\pull.py" -Destination "$target\pull.py.bak-1209"}
Copy-Item -LiteralPath "$PSScriptRoot\maint-pull.py" -Destination "$target\pull.py"
$python=(Get-Command pythonw.exe).Source
$action=New-ScheduledTaskAction -Execute $python -Argument '-X utf8 C:\OmniAgent\maint\pull.py --tick' -WorkingDirectory $target
$triggers=5..19 | ForEach-Object { New-ScheduledTaskTrigger -Daily -At ("{0:00}:00" -f $_) }
# Five-minute refresh polling only runs the catalogs when hourly data is due or a
# new refresh.json was requested. It does not add a second set of BuildOps pulls.
$refreshTrigger=New-ScheduledTaskTrigger -Daily -At '05:05'
$refreshTrigger.Repetition=(New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Hours 14)).Repetition
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 45)
$principal=New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'Omni Maintenance Pull' -Action $action -Trigger (@($triggers)+@($refreshTrigger)) -Settings $settings -Principal $principal -Force | Out-Null
Write-Output 'Installed Omni Maintenance Pull; hourly 05:00-19:00 plus refresh flag polling.'
$flag=Join-Path $env:USERPROFILE 'Omni Mechanical Inc\OmniMech - Documents\Open Construction Projects\Claude outputs\boards\maint\refresh.json'
if(!(Test-Path -LiteralPath $flag)){Set-Content -LiteralPath $flag -Value '{"requestedAt":null}' -Encoding utf8}
