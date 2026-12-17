$ErrorActionPreference='Stop'
. 'C:/OmniAgent/common/synced_io_native.ps1'
$base28=Join-Path 'C:/OmniAgent/guard-native-final-tests' ([guid]::NewGuid().ToString('N'))
$sync28=Join-Path $base28 'fixture-sync';[void][IO.Directory]::CreateDirectory($sync28)
$env:OneDriveWriterHookTest=$sync28
$nativeAgentIo28=New-SyncedNativeScope28 -Job 'fixture-final-native'
$utf8=New-Object Text.UTF8Encoding($false)
$plan28=Get-Content -LiteralPath 'C:/OmniAgent/raw27-fix/guard-final-plan.json' -Raw | ConvertFrom-Json
foreach($item28 in $plan28.files){
 if([IO.Path]::GetExtension($item28.path)-ne '.ps1'){continue}
 $errors28=$null;$ast28=[Management.Automation.Language.Parser]::ParseFile($item28.prepared,[ref]$null,[ref]$errors28)
 if($errors28.Count){throw ($errors28|ForEach-Object {$_.Message})}
 if($item28.path -eq 'C:\AI\run-agents.ps1'){
  foreach($name28 in @('Write-Text','Invoke-Worker')){
   $function28=$ast28.Find({param($node28) $node28 -is [Management.Automation.Language.FunctionDefinitionAst] -and $node28.Name -eq $name28},$true)
   if(!$function28){throw 'Prepared function missing'}
   Invoke-Expression $function28.Extent.Text
  }
 }
}
$feed28=Join-Path $sync28 'feed.json'
Write-Text $feed28 '{"docs":{"fixture":{"value":1}},"asOf":"source-time-retained"}'
Write-Text $feed28 '{"docs":{"fixture":{"value":2}},"asOf":"source-time-retained"}'
$expected28=[Text.Encoding]::UTF8.GetBytes('{"docs":{"fixture":{"value":2}},"asOf":"source-time-retained"}')
if([Convert]::ToBase64String([IO.File]::ReadAllBytes($feed28)) -ne [Convert]::ToBase64String($expected28)){throw 'Final native writer changed original UTF8 bytes'}
if(@(Get-ChildItem -LiteralPath $sync28 -File).Count -ne 1){throw 'Transient/backup leaked into synthetic sync'}
$blocked28=$false
try{Write-Text (Join-Path $sync28 'raw27/refused.json') '{}'}catch{$blocked28=$true}
if(!$blocked28 -or (Test-Path -LiteralPath (Join-Path $sync28 'raw27'))){throw 'Known native raw sink was not refused before creation'}
$fake28=Join-Path $base28 'synthetic-worker.cmd'
[IO.File]::WriteAllText($fake28,"@echo off`r`necho fixture-only`r`nexit /b 7`r`n",[Text.Encoding]::ASCII)
$cliLog28=Join-Path $sync28 'cli.log'
$status28=Invoke-Worker ([pscustomobject]@{Name='codex';Path=$fake28}) $base28 'synthetic input only' $cliLog28
if($status28-ne 7 -or $LASTEXITCODE-ne 7){throw 'Native policy logging changed child exit status'}
if((Get-Content -LiteralPath $cliLog28 -Raw).Trim() -ne 'fixture-only'){throw 'Synthetic child output changed'}
$result28=[ordered]@{tests=6;success=$true;kind='Synthetic functions from prepared actual launchers, no real agent/PC job/auth/task mutation';fixtures=$base28;businessJobsExecuted=$false;taskDefinitionsChanged=$false}
[IO.File]::WriteAllText('C:/OmniAgent/raw27-fix/native-final-tests.json',($result28|ConvertTo-Json),(New-Object Text.UTF8Encoding($false)))
$result28|ConvertTo-Json -Compress
