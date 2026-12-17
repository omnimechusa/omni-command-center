param(
    [Parameter(Mandatory=$true)]
    [ValidateSet('reply-drafts','field-knowledge-delta','lucas-filing-backstop','todo-done-check','ideas-judgment-r27')]
    [string]$Job,
    [switch]$Live,
    [string]$Model,
    [ValidateRange(1,120)][int]$TimeoutSeconds=60,
    [ValidateRange(0,21600)][int]$JobBudgetSeconds=0
)
$ErrorActionPreference='Stop'
$runnerArgs=@('-X','utf8',(Join-Path $PSScriptRoot 'src\run.py'),'--job',$Job,'--timeout',[string]$TimeoutSeconds)
if($JobBudgetSeconds -gt 0){$runnerArgs+=@('--job-budget',[string]$JobBudgetSeconds)}
if($Live){$runnerArgs+='--live'}
if($Model){$runnerArgs+=@('--model',$Model)}
& python @runnerArgs
exit $LASTEXITCODE
