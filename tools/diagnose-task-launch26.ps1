# Run in an elevated PowerShell. No task definition, password or credential changes.
$ErrorActionPreference = 'Stop'
$identity26 = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal26 = New-Object Security.Principal.WindowsPrincipal($identity26)
if (-not $principal26.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Open PowerShell with Run as administrator, then run this script again.'
}
$started26 = Get-Date
& wevtutil sl Microsoft-Windows-TaskScheduler/Operational /e:true
if ($LASTEXITCODE -ne 0) { throw 'Task Scheduler history could not be enabled.' }
Start-ScheduledTask -TaskPath '\' -TaskName 'Omni Maintenance Pull'
Start-Sleep -Seconds 10
$tasks26 = Get-ScheduledTask | Where-Object TaskName -Match 'Omni' | ForEach-Object {
    $task26 = $_
    $info26 = Get-ScheduledTaskInfo -TaskPath $task26.TaskPath -TaskName $task26.TaskName
    [pscustomobject]@{path=$task26.TaskPath;name=$task26.TaskName;user=$task26.Principal.UserId;
        logon=[string]$task26.Principal.LogonType;state=[string]$task26.State;
        last=$info26.LastRunTime.ToUniversalTime().ToString('o');result=$info26.LastTaskResult;
        missed=$info26.NumberOfMissedRuns}
}
$events26 = Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-TaskScheduler/Operational';StartTime=$started26} -ErrorAction SilentlyContinue |
    Where-Object Message -Match 'Omni' | Select-Object TimeCreated,Id,LevelDisplayName,Message
$batchFailures26 = @(Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625;StartTime=$started26.AddMinutes(-5)} -ErrorAction SilentlyContinue | ForEach-Object {
    $event26 = $_
    $xml26 = [xml]$event26.ToXml()
    $data26 = @{}
    foreach ($item26 in $xml26.Event.EventData.Data) { $data26[$item26.Name] = $item26.'#text' }
    if ($data26.LogonType -eq '4') {
        [pscustomobject]@{time=$event26.TimeCreated;user=$data26.TargetUserName;domain=$data26.TargetDomainName;
            status=$data26.Status;substatus=$data26.SubStatus;reason=$data26.FailureReason}
    }
})
$rightsFile26 = 'C:\OmniAgent\round26-user-rights.inf'
& secedit /export /cfg $rightsFile26 /areas USER_RIGHTS /quiet
$rightsExit26 = $LASTEXITCODE
$batchRights26 = if ($rightsExit26 -eq 0) {
    @(Get-Content -LiteralPath $rightsFile26 | Where-Object { $_ -match '^Se(BatchLogonRight|DenyBatchLogonRight)\s*=' })
} else { @('Read-only security-policy export failed: '+$rightsExit26) }
@{at=(Get-Date).ToUniversalTime().ToString('o');tasks=@($tasks26);events=@($events26);
    batchLogonFailures=$batchFailures26;batchLogonRights=$batchRights26} |
    ConvertTo-Json -Depth 6 | Set-Content -LiteralPath 'C:\OmniAgent\round26-task-launch-diagnostic.json' -Encoding UTF8
Write-Output 'Diagnostic: C:\OmniAgent\round26-task-launch-diagnostic.json. No task definitions or credentials changed.'
