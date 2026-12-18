# Morning recovery helper. Never closes Outlook, sends mail, or deletes anything.
[CmdletBinding()]
param([switch]$Apply,[switch]$OneDrivePausedConfirmed,[switch]$OutboxesEmptyConfirmed)
$ErrorActionPreference='Stop'
$archiveLocalRoot='C:\OmniAgent\local\mail-archives'
$archivePairs=@(
 @{Source=(Join-Path $env:USERPROFILE 'OneDrive - Omni Mechanical Inc\Documents\Outlook Files\archive.pst');Destination=(Join-Path $archiveLocalRoot 'Outlook Files\archive.pst')},
 @{Source=(Join-Path $env:USERPROFILE 'OneDrive - Omni Mechanical Inc\Documents - OMNI-HR\Tom Personal\archive.pst');Destination=(Join-Path $archiveLocalRoot 'Tom Personal\archive.pst')}
)
if(!$Apply){$archivePairs|ConvertTo-Json;Write-Output 'Plan only. No files/stores/settings changed.';exit 0}
if(!$OneDrivePausedConfirmed -or !$OutboxesEmptyConfirmed){throw 'First pause OneDrive and verify every sending account Outbox is empty. Then pass both confirmation switches.'}
if(Get-Process OUTLOOK -ErrorAction SilentlyContinue){throw 'Outlook is still running. Close it yourself only after checking the Outboxes; no file was moved.'}
$archiveReceipt=Join-Path $PSScriptRoot 'morning-moves.json'
$archiveResults=[Collections.Generic.List[object]]::new()
function Get-ArchiveHashExclusive([string]$LiteralPath){
 $archiveStream=[IO.File]::Open($LiteralPath,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None)
 try{$archiveSha=[Security.Cryptography.SHA256]::Create();try{[BitConverter]::ToString($archiveSha.ComputeHash($archiveStream)).Replace('-','').ToLowerInvariant()}finally{$archiveSha.Dispose()}}finally{$archiveStream.Dispose()}
}
foreach($archivePair in $archivePairs){
 $archiveMoved=$false
 $archiveRow=[ordered]@{Source=$archivePair.Source;Destination=$archivePair.Destination;Moved=$false;Verified=$false}
 try{
  $archiveSource=(Resolve-Path -LiteralPath $archivePair.Source -ErrorAction Stop).Path
  $archiveDestination=[IO.Path]::GetFullPath($archivePair.Destination)
  $archiveExpected=[IO.Path]::GetFullPath($archivePair.Source)
  if($archiveSource -ne $archiveExpected -or !$archiveDestination.StartsWith($archiveLocalRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Exact source/destination containment failed'}
  $archiveSourceInfo=Get-Item -LiteralPath $archiveSource -Force
  if($archiveSourceInfo.LinkType -or $archiveSourceInfo.Target.Count -gt 0){throw 'Source is a filesystem link; review manually'}
  if(Test-Path -LiteralPath $archiveDestination){throw 'Destination exists; no overwrite or merge allowed'}
  $archiveRow.SizeBefore=$archiveSourceInfo.Length
  $archiveRow.SHA256Before=Get-ArchiveHashExclusive $archiveSource
  $archiveAfterHash=Get-Item -LiteralPath $archiveSource
  if($archiveAfterHash.Length -ne $archiveSourceInfo.Length -or $archiveAfterHash.LastWriteTimeUtc -ne $archiveSourceInfo.LastWriteTimeUtc){throw 'Source changed during hashing; left in place'}
  $archiveParent=Split-Path -Parent $archiveDestination
  New-Item -ItemType Directory -Path $archiveParent -Force | Out-Null
  $archiveResolvedParent=(Resolve-Path -LiteralPath $archiveParent).Path
  if(!$archiveResolvedParent.StartsWith($archiveLocalRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Resolved destination escaped local archive directory'}
  Move-Item -LiteralPath $archiveSource -Destination $archiveDestination -ErrorAction Stop
  $archiveMoved=$true;$archiveRow.Moved=$true
  $archiveRow.SHA256After=Get-ArchiveHashExclusive $archiveDestination
  $archiveRow.SizeAfter=(Get-Item -LiteralPath $archiveDestination).Length
  $archiveRow.Verified=($archiveRow.SHA256Before -eq $archiveRow.SHA256After -and $archiveRow.SizeBefore -eq $archiveRow.SizeAfter -and !(Test-Path -LiteralPath $archiveSource))
  if(!$archiveRow.Verified){throw 'STOP: verification failed after move; retain both locations and inspect the receipt'}
  # Repoint only an exact existing AutoArchive preference, after a verified move.
  $archivePrefs='HKCU:\Software\Microsoft\Office\16.0\Outlook\Preferences'
  if(Test-Path $archivePrefs){
   $archiveOld=(Get-ItemProperty -LiteralPath $archivePrefs -Name ArchiveFile -ErrorAction SilentlyContinue).ArchiveFile
   if($archiveOld -and [IO.Path]::GetFullPath($archiveOld) -eq $archiveSource){Set-ItemProperty -LiteralPath $archivePrefs -Name ArchiveFile -Value $archiveDestination;$archiveRow.AutoArchiveRepointed=$true}
  }
 }catch{
  $archiveRow.Error=$_.Exception.Message
  if($archiveMoved){$archiveResults.Add([pscustomobject]$archiveRow);$archiveResults|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $archiveReceipt -Encoding UTF8;throw}
 }
 $archiveResults.Add([pscustomobject]$archiveRow)
 $archiveResults|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $archiveReceipt -Encoding UTF8
}
$archiveResults|ConvertTo-Json -Depth 8
Write-Output 'Reopen classic Outlook. Add each verified local data file, restore its recorded display name, and check folders before resuming OneDrive. No file was deleted.'
