# Dot-source explicitly in an approved writer launcher. No global PS profile/task edits.
# Policy is owned solely by the shared Python module, including backup redirects.
function New-SyncedIoGuard28 {
    param([Parameter(Mandatory)][string]$Job,[string]$Python='python',
          [string]$Module=(Join-Path $PSScriptRoot 'synced_io_guard.py'),[string[]]$SyncRoots=@(),[string]$LocalRoot='C:/OmniAgent')
    [pscustomobject]@{Job=$Job;RunId=[guid]::NewGuid().ToString();Python=$Python;Module=$Module;SyncRoots=$SyncRoots;LocalRoot=$LocalRoot;Bytes=[long]0;NewFiles=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)}
}
function Invoke-SyncedIoPolicy28 {
    param($Guard,[ValidateSet('check','record')][string]$Action,[hashtable]$Value)
    $input28=$Value | ConvertTo-Json -Compress
    $args28=@('-B',$Guard.Module,$Action,'--job',$Guard.Job,'--run-id',$Guard.RunId,'--redirect-artifacts','--local-root',$Guard.LocalRoot)
    foreach($root28 in $Guard.SyncRoots){$args28+=@('--sync-root',$root28)}
    $lines28=$input28 | & $Guard.Python @args28
    if($LASTEXITCODE -ne 0){throw 'synced_io_guard refused operation; no destination write authorized'}
    ($lines28 -join "`n") | ConvertFrom-Json
}
function Copy-SyncedGuarded28 {
    param($Guard,[Parameter(Mandatory)][string]$LiteralSource,[Parameter(Mandatory)][string]$LiteralDestination)
    $source28=Get-Item -LiteralPath $LiteralSource -Force -ErrorAction Stop
    if($source28.PSIsContainer){throw 'Directory copy requires a fully preflighted manifest; recursive native Copy-Item is not authorized by this file adapter'}
    $policy28=Invoke-SyncedIoPolicy28 $Guard check @{source=$source28.FullName;destination=$LiteralDestination}
    $fresh28=!(Test-Path -LiteralPath $policy28.destination)
    Copy-Item -LiteralPath $source28.FullName -Destination $policy28.destination -ErrorAction Stop
    $Guard.Bytes += (Get-Item -LiteralPath $policy28.destination).Length
    if($fresh28){[void]$Guard.NewFiles.Add([IO.Path]::GetFullPath($policy28.destination))}
    [void](Invoke-SyncedIoPolicy28 $Guard record @{destination=$policy28.destination;bytes=$Guard.Bytes;newFiles=$Guard.NewFiles.Count})
    $policy28.destination
}
function Write-SyncedGuardedBytes28 {
    param($Guard,[Parameter(Mandatory)][string]$LiteralDestination,[Parameter(Mandatory)][byte[]]$Bytes)
    $policy28=Invoke-SyncedIoPolicy28 $Guard check @{destination=$LiteralDestination}
    $fresh28=!(Test-Path -LiteralPath $policy28.destination)
    [IO.File]::WriteAllBytes($policy28.destination,$Bytes)
    $Guard.Bytes += $Bytes.Length
    if($fresh28){[void]$Guard.NewFiles.Add([IO.Path]::GetFullPath($policy28.destination))}
    [void](Invoke-SyncedIoPolicy28 $Guard record @{destination=$policy28.destination;bytes=$Guard.Bytes;newFiles=$Guard.NewFiles.Count})
    $policy28.destination
}
