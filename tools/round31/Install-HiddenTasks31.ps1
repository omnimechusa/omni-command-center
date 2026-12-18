param([switch]$Apply)
$ErrorActionPreference='Stop'
$targetRoot='C:\OmniAgent\common\hidden31'
$backupRoot='C:\OmniAgent\local\round31\task-xml-before'
New-Item -ItemType Directory -Force -Path $targetRoot,$backupRoot | Out-Null
$worker='C:\OmniAgent\runner\.venv28\Scripts\pythonw.exe'
if (!(Test-Path -LiteralPath $worker)) {throw 'Existing Pythonw runtime is required'}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'hidden_launch31.py') -Destination (Join-Path $targetRoot 'hidden_launch31.py') -Force
$rows=@()
foreach($task in (Get-ScheduledTask | Where-Object TaskName -Like '*Omni*')) {
 $actions=@();$changed=$false
 for($index=0;$index -lt @($task.Actions).Count;$index++) {
  $original=$task.Actions[$index]
  if (!$original.Execute -or $original.Arguments -match 'hidden_launch31.py') {$actions+=$original;continue}
  $leaf=[IO.Path]::GetFileName($original.Execute.Trim('"'))
  if ($leaf -notmatch '^(?:pythonw?|pyw?|powershell|pwsh|cmd|node|wscript|cscript)(?:\.exe|\.cmd)?$' -and $leaf -notmatch '\.(?:cmd|bat)$') {$actions+=$original;continue}
  $sha=[Security.Cryptography.SHA256]::Create();$key=([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($task.TaskPath+$task.TaskName+':'+$index)))).Replace('-','').Substring(0,20)
  $spec=Join-Path $targetRoot ($key+'.json')
  @{execute=$original.Execute;arguments=$original.Arguments;workingDirectory=$original.WorkingDirectory;taskPath=$task.TaskPath;taskName=$task.TaskName} | ConvertTo-Json | Set-Content -LiteralPath $spec
  $actions+=New-ScheduledTaskAction -Execute $worker -Argument ('-B "'+(Join-Path $targetRoot 'hidden_launch31.py')+'" "'+$spec+'"') -WorkingDirectory $targetRoot
  $changed=$true
 }
 if($changed -and $Apply) {
  Export-ScheduledTask -TaskName $task.TaskName -TaskPath $task.TaskPath | Set-Content -LiteralPath (Join-Path $backupRoot ($key+'.xml'))
  $before=Export-ScheduledTask -TaskName $task.TaskName -TaskPath $task.TaskPath
  Set-ScheduledTask -TaskName $task.TaskName -TaskPath $task.TaskPath -Action $actions | Out-Null
  $after=Get-ScheduledTask -TaskName $task.TaskName -TaskPath $task.TaskPath
  if($after.Principal.LogonType -ne $task.Principal.LogonType){throw 'Principal changed unexpectedly'}
  $bx=[xml]$before;$ax=[xml](Export-ScheduledTask -TaskName $task.TaskName -TaskPath $task.TaskPath)
  if($bx.Task.Triggers.OuterXml -ne $ax.Task.Triggers.OuterXml){throw 'Triggers changed unexpectedly'}
 }
 $rows+=@{task=$task.TaskPath+$task.TaskName;changed=$changed;applied=($Apply -and $changed);logon=[string]$task.Principal.LogonType;state=[string]$task.State;actions=@($actions | ForEach-Object { @{execute=$_.Execute;hidden=($_.Execute -match 'pythonw|pyw|wscript' -or $_.Arguments -match '--headless')} })}
}
$rows | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath C:\OmniAgent\local\round31\hidden-tasks.json
@{tasks=$rows.Count;converted=@($rows | Where-Object applied).Count;unexpectedLogon=@($rows|Where-Object logon -NE Interactive).Count} | ConvertTo-Json -Compress
