# Existing hidden scheduled action/arguments retained; all working output is local C:.
param([switch]$Install,[switch]$Force)
$ErrorActionPreference='Stop'
if($Install){[Console]::Error.WriteLine('Schedule installation/self-upgrade is intentionally separate. Existing task is unchanged; no installation or split was run.');exit 2}
$python28=Join-Path $env:LOCALAPPDATA 'Programs/Python/Python312/python.exe'
$worker28='C:/OmniAgent/common/split_texts_local28.py'
if(!(Test-Path -LiteralPath $python28) -or !(Test-Path -LiteralPath $worker28)){throw 'Local guarded SMS worker/runtime missing; legacy writer was not used.'}
$args28=@('-B','-X','utf8',$worker28)
if($Force){$args28+='--force'}
& $python28 @args28
exit $LASTEXITCODE
