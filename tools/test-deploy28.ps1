# Invoked only by protected GitHub environment jobs; never run locally for evidence.
param([switch]$ValidateOnly)
$ErrorActionPreference='Stop'
if(!$ValidateOnly -and $env:GITHUB_ACTIONS -ne 'true'){throw 'Cloud deployment requires an explicit protected GitHub Actions job'}
if($env:DEPLOY_ENVIRONMENT -notin @('hub-preview','hub-production')){throw 'Protected deployment environment required'}
if($env:R28_HUB_SLOT -ne 'staging'){throw 'Deploy only to the existing staging slot'}
if(!$env:R28_PACKAGE_ZIP -or !$env:R28_PACKAGE_SHA){throw 'Pinned package path and digest are required'}
if($env:R28_EXPECTED_PACKAGE_COMMIT -notmatch '^[0-9a-f]{40}$' -or $env:R28_EXPECTED_RUN_ID -notmatch '^[0-9]+$'){throw 'Exact source commit and successful CI run identity required'}
$expected=(Get-Content -LiteralPath $env:R28_PACKAGE_SHA -Raw).Trim().ToLower()
$actual=(Get-FileHash -LiteralPath $env:R28_PACKAGE_ZIP -Algorithm SHA256).Hash.ToLower()
if($expected -notmatch '^[0-9a-f]{64}$' -or $actual -ne $expected){throw 'Pinned package digest mismatch'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[System.IO.Compression.ZipFile]::OpenRead($env:R28_PACKAGE_ZIP)
try {
 $entries=@($archive.Entries.FullName)
 $seen=@{}
 foreach($file in $entries){
  if(!$file -or $file -match '\\|:|(^|/)\.\.(/|$)|(^|/)\.(?:/|$)|(^|/)local\.settings\.json$|(^|/)\.env|(^|/)\.git(?:/|$)' -or $file.StartsWith('/')){throw 'Unsafe package entry'}
  if($seen.ContainsKey($file.ToLowerInvariant())){throw 'Duplicate/case-colliding package entry'};$seen[$file.ToLowerInvariant()]=$true
  if($file -notmatch '^(?:host\.json|package(?:-lock)?\.json|release28\.json|(?:src|schemas|node_modules)/.*)$'){throw 'Unexpected package root entry'}
 }
 foreach($required in @('host.json','package.json','src/index.js','node_modules/@azure/functions/package.json','release28.json')){if($required -notin $entries){throw "Package missing root/runtime entry $required"}}
 $stream=[IO.StreamReader]::new($archive.GetEntry('release28.json').Open());try{$release=$stream.ReadToEnd()|ConvertFrom-Json}finally{$stream.Dispose()}
 if($release.commit -ne $env:R28_EXPECTED_PACKAGE_COMMIT -or [string]$release.runId -ne $env:R28_EXPECTED_RUN_ID){throw 'Package provenance does not match exact source commit and CI run'}
} finally {$archive.Dispose()}
if($ValidateOnly){Write-Output 'PASS offline package digest/path/runtime/provenance validation; zero Azure calls';return}
if($env:R28_DEPLOY_METHOD -ne 'blob-mi'){throw 'Only confirmed keyless Blob package deployment is supported'}
./tools/test-azure28.ps1
if($LASTEXITCODE){exit $LASTEXITCODE}
if($env:R28_DEPLOY_METHOD -eq 'blob-mi'){
 foreach($key in @('R28_PACKAGE_STORAGE_ACCOUNT','R28_PACKAGE_CONTAINER','R28_RUNTIME_MI_RESOURCE_ID')){if(![Environment]::GetEnvironmentVariable($key)){throw "Missing $key for confirmed secretless Blob package mode"}}
 if($env:R28_PACKAGE_STORAGE_ACCOUNT -notmatch '^[a-z0-9]{3,24}$' -or $env:R28_PACKAGE_CONTAINER -ne 'hub-packages'){throw 'Only the configured existing private package container is allowed'}
 if($env:R28_RUNTIME_MI_RESOURCE_ID -notmatch '^/subscriptions/[0-9a-f-]+/resourceGroups/[^/]+/providers/Microsoft.ManagedIdentity/userAssignedIdentities/[^/]+$'){throw 'Runtime UAMI resource ID required'}
 $assigned=az functionapp show -g $env:AZURE_RESOURCE_GROUP -n $env:AZURE_FUNCTIONAPP_NAME --slot $env:R28_HUB_SLOT --query identity.userAssignedIdentities -o json
 if($LASTEXITCODE){exit $LASTEXITCODE};$identities=$assigned|ConvertFrom-Json -AsHashtable
 if(@($identities.Keys | Where-Object {[string]::Equals([string]$_,$env:R28_RUNTIME_MI_RESOURCE_ID,[StringComparison]::OrdinalIgnoreCase)}).Count -ne 1){throw 'Package-reading runtime MI is not assigned to staging'}
 if($env:DEPLOY_ENVIRONMENT -eq 'hub-production'){
  $productionAssigned=az functionapp show -g $env:AZURE_RESOURCE_GROUP -n $env:AZURE_FUNCTIONAPP_NAME --query identity.userAssignedIdentities -o json
  if($LASTEXITCODE){exit $LASTEXITCODE};$productionIdentities=$productionAssigned|ConvertFrom-Json -AsHashtable
  if(@($productionIdentities.Keys | Where-Object {[string]::Equals([string]$_,$env:R28_RUNTIME_MI_RESOURCE_ID,[StringComparison]::OrdinalIgnoreCase)}).Count -ne 1){throw 'Package-reading MI is not assigned to production before swap'}
  $productionMI=az functionapp config appsettings list -g $env:AZURE_RESOURCE_GROUP -n $env:AZURE_FUNCTIONAPP_NAME --query "[?name=='WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID'].value | [0]" -o tsv
  if($LASTEXITCODE -or $productionMI -ne $env:R28_RUNTIME_MI_RESOURCE_ID){throw 'Production package-reading sticky MI differs; refuse swap'}
 }
 $container=az storage container show --account-name $env:R28_PACKAGE_STORAGE_ACCOUNT --name $env:R28_PACKAGE_CONTAINER --auth-mode login --query properties.publicAccess -o tsv
 if($LASTEXITCODE){exit $LASTEXITCODE};if($container){throw 'Package container must be private'}
 $name="$expected.zip"
 $exists=az storage blob exists --account-name $env:R28_PACKAGE_STORAGE_ACCOUNT --container-name $env:R28_PACKAGE_CONTAINER --name $name --auth-mode login --query exists -o tsv
 if($LASTEXITCODE){exit $LASTEXITCODE}
 if($exists -eq 'true'){
  $check=Join-Path $env:RUNNER_TEMP ('hub28-verify-'+[Guid]::NewGuid().ToString()+'.zip')
  az storage blob download --account-name $env:R28_PACKAGE_STORAGE_ACCOUNT --container-name $env:R28_PACKAGE_CONTAINER --name $name --file $check --auth-mode login --no-progress --output none
  if($LASTEXITCODE){exit $LASTEXITCODE}
  if((Get-FileHash -LiteralPath $check -Algorithm SHA256).Hash.ToLower() -ne $expected){throw 'Existing hash-named package has different content'}
 }else{
  az storage blob upload --account-name $env:R28_PACKAGE_STORAGE_ACCOUNT --container-name $env:R28_PACKAGE_CONTAINER --name $name --file $env:R28_PACKAGE_ZIP --auth-mode login --overwrite false --metadata "sha256=$expected" --no-progress --output none
  if($LASTEXITCODE){exit $LASTEXITCODE}
 }
 $url="https://$($env:R28_PACKAGE_STORAGE_ACCOUNT).blob.core.windows.net/$($env:R28_PACKAGE_CONTAINER)/$name"
 az functionapp config appsettings set -g $env:AZURE_RESOURCE_GROUP -n $env:AZURE_FUNCTIONAPP_NAME --slot $env:R28_HUB_SLOT --settings "WEBSITE_RUN_FROM_PACKAGE=$url" --slot-settings "WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID=$env:R28_RUNTIME_MI_RESOURCE_ID" --output none
 if($LASTEXITCODE){exit $LASTEXITCODE}
 Write-Output "Deployed staging ARM/managed-identity package $expected (no SAS, no SCM credentials)."
}else{throw 'R28_DEPLOY_METHOD must explicitly be blob-mi; SCM/publishing credential fallback is prohibited'}
az functionapp restart -g $env:AZURE_RESOURCE_GROUP -n $env:AZURE_FUNCTIONAPP_NAME --slot $env:R28_HUB_SLOT --output none
if($LASTEXITCODE){exit $LASTEXITCODE}
$slotResourceId=az functionapp show -g $env:AZURE_RESOURCE_GROUP -n $env:AZURE_FUNCTIONAPP_NAME --slot $env:R28_HUB_SLOT --query id -o tsv
if($LASTEXITCODE -or $slotResourceId -notmatch '/providers/Microsoft.Web/sites/[^/]+/slots/staging$'){throw 'Exact staging ARM resource required for trigger sync'}
az rest --method POST --url "https://management.azure.com$slotResourceId/syncfunctiontriggers?api-version=2022-03-01" --output none
if($LASTEXITCODE){exit $LASTEXITCODE}
$ready=$false
for($attempt=0;$attempt -lt 18;$attempt++){
 try{$response=Invoke-WebRequest -Uri ($env:R28_HUB_URL.TrimEnd('/')+'/v1/health') -SkipHttpErrorCheck -TimeoutSec 15;if([int]$response.StatusCode -eq 401){$ready=$true;break}}catch{}
 Start-Sleep -Seconds 10
}
if(!$ready){throw 'Staging host did not reach the expected token-required 401 response; no live identity is supplied by CI'}
Write-Output 'Staging startup/authentication boundary reached (401 without token); real-person acceptance remains separate.'
