# Only upgrades the already-disabled assigned task; no duplicate registration.
[CmdletBinding()]
param([string]$RuntimeRoot='C:\OmniAgent\dispatch')
$ErrorActionPreference='Stop'
if([IO.Path]::GetFullPath($RuntimeRoot).TrimEnd('\') -ne 'C:\OmniAgent\dispatch'){throw 'Assigned runtime only'}
$task=Get-ScheduledTask -TaskName 'Omni COO dispatch'
if($task.Settings.Enabled){throw 'Old dispatcher must remain disabled during upgrade'}
$old=Get-Content -LiteralPath (Join-Path $RuntimeRoot 'config.json') -Raw|ConvertFrom-Json
if($old.enabled){throw 'Old runtime must be paused before upgrade'}
$backup='C:\OmniAgent\dispatch-backups\round30-upgrade-'+[DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ')
New-Item -ItemType Directory -Path $backup|Out-Null
Copy-Item -LiteralPath (Join-Path $RuntimeRoot 'config.json') -Destination (Join-Path $backup 'config.before.private.json')
Export-ScheduledTask -TaskName 'Omni COO dispatch'|Set-Content -LiteralPath (Join-Path $backup 'task.before.xml') -Encoding utf8
foreach($name in @('contracts.py','spec_constants.py','schema.json','engine30.py','host.py','publisher.py','codex_runtime.py','process_tree.py','run_task30.py','router.py')){
 $dest=Join-Path $RuntimeRoot $name
 if(Test-Path -LiteralPath $dest){Copy-Item -LiteralPath $dest -Destination (Join-Path $backup $name)}
 Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $dest
}
$cfg=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'config.example.json') -Raw|ConvertFrom-Json
$cfg.queueRoot=$old.queueRoot;$cfg.codexExe=$old.codexExe
$cfg|Add-Member -NotePropertyName mailPython -NotePropertyValue (Get-Command python.exe).Source -Force
$cfg|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $RuntimeRoot 'config.json') -Encoding utf8
$vendor=Join-Path $RuntimeRoot 'vendor30'
if(!(Test-Path -LiteralPath (Join-Path $vendor 'jsonschema'))){
 & $cfg.pythonExe -m pip install --disable-pip-version-check --target $vendor 'jsonschema>=4.23,<5'
 if($LASTEXITCODE){throw 'Scoped schema dependency install failed; no other environment changed'}
}
$pythonw=Join-Path (Split-Path $cfg.pythonExe -Parent) 'pythonw.exe'
$action=New-ScheduledTaskAction -Execute $pythonw -Argument ('-B "'+(Join-Path $RuntimeRoot 'run_task30.py')+'"') -WorkingDirectory $RuntimeRoot
$settings=$task.Settings;$settings.Enabled=$false;$settings.StartWhenAvailable=$true;$settings.DisallowStartIfOnBatteries=$false;$settings.StopIfGoingOnBatteries=$false
$settings.MultipleInstances='IgnoreNew';$settings.ExecutionTimeLimit='PT35M'
Set-ScheduledTask -TaskName 'Omni COO dispatch' -Action $action -Settings $settings|Select-Object TaskName,State
Write-Output ('Backed-up R30 runtime prepared disabled. Backup: '+$backup)
