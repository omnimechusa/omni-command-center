$ErrorActionPreference='Stop'
$rows=@(Get-ScheduledTask | Where-Object {$_.TaskName -like '*Omni*'} | ForEach-Object {
 $t=$_;$info=Get-ScheduledTaskInfo -TaskName $t.TaskName -TaskPath $t.TaskPath
 [pscustomobject]@{Name=$t.TaskName;Path=$t.TaskPath;State=[string]$t.State;Last=if($info.LastRunTime){$info.LastRunTime.ToString('o')}else{$null};Next=if($info.NextRunTime){$info.NextRunTime.ToString('o')}else{$null};Result=$info.LastTaskResult;Logon=[string]$t.Principal.LogonType}
})
$rows | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath 'C:\OmniAgent\local\round31\task-status-current31.json' -Encoding UTF8
[pscustomobject]@{Tasks=$rows.Count;Interactive=@($rows|Where-Object {$_.Logon -eq 'Interactive'}).Count;NonzeroEnabled=@($rows|Where-Object {$_.State -ne 'Disabled' -and $_.Result -ne 0}).Count} | ConvertTo-Json
