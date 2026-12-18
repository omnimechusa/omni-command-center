param([string]$Destination='C:\OmniAgent\runner')
$ErrorActionPreference='Stop'
if([IO.Path]::GetFullPath($Destination).TrimEnd('\') -ne 'C:\OmniAgent\runner'){throw 'Fixed deployment root required.'}
$source=$PSScriptRoot
$configuration=Get-Content (Join-Path $source 'jobs.json') -Raw | ConvertFrom-Json
if(@($configuration.jobs | Where-Object enabled).Count){throw 'Only disabled implementation may deploy in this phase.'}
& python -B -m unittest discover -s (Join-Path $source 'tests')
if($LASTEXITCODE -ne 0){throw 'Runner tests failed; nothing deployed.'}
foreach($job in $configuration.jobs){
    $receipts=@(Get-ChildItem -LiteralPath (Join-Path $source '_test') -Filter 'receipt.json' -File -Recurse | ForEach-Object {Get-Content -LiteralPath $_.FullName -Raw | ConvertFrom-Json} | Where-Object {$_.job -eq $job.name -and $_.mode -eq 'dry-run' -and $_.runtime.exitCode -eq 0 -and $_.runtime.toolEvents -eq 0})
    if(!$receipts.Count){throw "No safe bounded runtime dry-run receipt for $($job.name); nothing deployed."}
}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$snapshot=Join-Path $Destination ('snapshots\predeploy-'+$stamp)
New-Item -ItemType Directory -Path $snapshot -Force | Out-Null
# Snapshot only owned implementation. Never read/copy the other agent's evidence28.
$owned=@('src','jobs','tests','schemas','integration','jobs.json','dry-run-summary.json','deployment.json','run_job.ps1','register_tasks.ps1','deploy.ps1','README.md','.gitignore')
$manifest=@()
foreach($relative in $owned){
    $from=Join-Path $source $relative
    $to=Join-Path $Destination $relative
    if(!(Test-Path -LiteralPath $from)){continue}
    if(Test-Path -LiteralPath $to){Copy-Item -LiteralPath $to -Destination (Join-Path $snapshot $relative) -Recurse}
    if((Get-Item -LiteralPath $from).PSIsContainer){
        New-Item -ItemType Directory -Path $to -Force | Out-Null
        foreach($file in Get-ChildItem -LiteralPath $from -File -Recurse | Where-Object {$_.FullName -notmatch '__pycache__'}){
            $suffix=$file.FullName.Substring($from.Length).TrimStart('\')
            $target=Join-Path $to $suffix
            New-Item -ItemType Directory -Path ([IO.Path]::GetDirectoryName($target)) -Force | Out-Null
            Copy-Item -LiteralPath $file.FullName -Destination $target -Force
            if((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $target).Hash){throw 'Deployment hash mismatch'}
            $manifest+=[pscustomobject]@{path=$relative+'/'+$suffix.Replace('\','/');sha256=(Get-FileHash -LiteralPath $target).Hash}
        }
    }else{
        Copy-Item -LiteralPath $from -Destination $to -Force
        if((Get-FileHash -LiteralPath $from).Hash -ne (Get-FileHash -LiteralPath $to).Hash){throw 'Deployment hash mismatch'}
        $manifest+=[pscustomobject]@{path=$relative;sha256=(Get-FileHash -LiteralPath $to).Hash}
    }
}
$manifest | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $snapshot 'deployed-manifest.json') -Encoding UTF8
$receipt=[ordered]@{snapshot=$snapshot;destination=$Destination;filesHashVerified=$manifest.Count;allJobsDisabled=$true;centralPatchesApplied=$false;evidence28Excluded=$true}
$receipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $source 'deployment.json') -Encoding UTF8
Copy-Item -LiteralPath (Join-Path $source 'deployment.json') -Destination (Join-Path $Destination 'deployment.json') -Force
Write-Output ('Disabled implementation deployed; snapshot '+$snapshot)
