[CmdletBinding(SupportsShouldProcess)]
param([Parameter(Mandatory)][string]$PrivateBackupDirectory)

$ErrorActionPreference = 'Stop'
$taskName28 = 'Omni Lucas filing'
$task28 = Get-ScheduledTask -TaskName $taskName28
if ([string]$task28.Principal.LogonType -ne 'Interactive') {
    throw 'Expected the existing Interactive task; no principal change is permitted.'
}
$triggers28 = @($task28.Triggers)
foreach ($clock28 in @('12:10', '16:10')) {
    $present28 = @($triggers28 | Where-Object {
        ([datetime]$_.StartBoundary).ToString('HH:mm') -eq $clock28 -and $_.DaysOfWeek -eq 62
    }).Count -gt 0
    if (-not $present28) {
        $triggers28 += New-ScheduledTaskTrigger -Weekly -WeeksInterval 1 `
            -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At $clock28
    }
}
if (-not (@($triggers28 | Where-Object {
    ([datetime]$_.StartBoundary).ToString('HH:mm') -eq '17:40' -and $_.DaysOfWeek -eq 62
}).Count)) { throw 'The existing weekday 17:40 trigger must remain present.' }

if ($PSCmdlet.ShouldProcess($taskName28, 'Add weekday 12:10/16:10 triggers and enable catch-up')) {
    $backup28 = [IO.Path]::GetFullPath($PrivateBackupDirectory)
    $repo28 = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
    if ($backup28.StartsWith($repo28 + '\', [StringComparison]::OrdinalIgnoreCase) -or $backup28 -eq $repo28) {
        throw 'Backups must be outside the repository.'
    }
    New-Item -ItemType Directory -Path $backup28 -Force | Out-Null
    $stamp28 = Get-Date -Format 'yyyyMMddTHHmmssfff'
    Export-ScheduledTask -TaskName $taskName28 |
        Set-Content -LiteralPath (Join-Path $backup28 "Lucas-$stamp28.before.xml") -Encoding UTF8
    $settings28 = $task28.Settings
    $settings28.StartWhenAvailable = $true
    Set-ScheduledTask -TaskName $taskName28 -Trigger $triggers28 -Settings $settings28 | Out-Null
    $after28 = Get-ScheduledTask -TaskName $taskName28
    if ([string]$after28.Principal.LogonType -ne 'Interactive' -or -not $after28.Settings.StartWhenAvailable) {
        throw 'Task readback did not preserve Interactive logon and catch-up.'
    }
    Export-ScheduledTask -TaskName $taskName28 |
        Set-Content -LiteralPath (Join-Path $backup28 "Lucas-$stamp28.after.xml") -Encoding UTF8
    $after28.Triggers | Select-Object StartBoundary,DaysOfWeek
}
