# Run once as Tom in an elevated PowerShell. No secret is written or printed.
$existingTask24 = Get-ScheduledTask -TaskName 'Omni Parking Ingest' -ErrorAction Stop
$owner24 = $existingTask24.Principal.UserId
if ($owner24 -notmatch '[\\@]' -and $owner24 -notmatch '^S-1-') { $owner24 = $env:COMPUTERNAME+'\'+$owner24 }
$credential24 = Get-Credential -UserName $owner24 -Message 'Tom’s Windows password for the existing Omni Parking Ingest task (not the PIN)'
try {
 $task24 = Get-ScheduledTask -TaskName 'Omni Parking Ingest' -ErrorAction Stop
 $triggers24 = @($task24.Triggers)
 if (-not ($triggers24 | Where-Object { $_.Repetition.Interval -eq 'PT5M' -and -not $_.Repetition.Duration })) {
  $triggers24 += New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
 }
 foreach ($clock24 in @('05:52','12:52','18:52')) {
  if (-not ($triggers24 | Where-Object { $_.StartBoundary -match ('T'+[regex]::Escape($clock24)+':') -and $_.CimClass.CimClassName -eq 'MSFT_TaskDailyTrigger' })) {
   $triggers24 += New-ScheduledTaskTrigger -Daily -At $clock24
  }
 }
 Set-ScheduledTask -TaskName 'Omni Parking Ingest' -User $credential24.UserName -Password $credential24.GetNetworkCredential().Password -Trigger $triggers24 -ErrorAction Stop | Out-Null
 Start-ScheduledTask -TaskName 'Omni Parking Ingest' -ErrorAction Stop
 Write-Host 'Parking/report/chat task updated; check its last run result AND boards/cc/pc-status24.json for a new output timestamp.'
} finally { $credential24=$null }
