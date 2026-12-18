# Read-only preflight. No cloud setting is changed by this script.
$ErrorActionPreference='Stop'
function ReadAz([string[]]$a) { $result=& az @a; if($LASTEXITCODE){throw 'Azure preflight GET failed'}; return ($result | ConvertFrom-Json) }
$app=ReadAz @('functionapp','show','-g',$env:AZURE_RESOURCE_GROUP,'-n',$env:AZURE_FUNCTIONAPP_NAME,'-o','json')
$slot=ReadAz @('functionapp','show','-g',$env:AZURE_RESOURCE_GROUP,'-n',$env:AZURE_FUNCTIONAPP_NAME,'--slot',$env:R28_HUB_SLOT,'-o','json')
$plan=ReadAz @('appservice','plan','show','--ids',$app.serverFarmId,'-o','json')
$swa=ReadAz @('staticwebapp','show','-g',$env:AZURE_RESOURCE_GROUP,'-n',$env:AZURE_SWA_NAME,'-o','json')
$settings=ReadAz @('functionapp','config','appsettings','list','-g',$env:AZURE_RESOURCE_GROUP,'-n',$env:AZURE_FUNCTIONAPP_NAME,'--slot',$env:R28_HUB_SLOT,'--query',"[?contains(['HUB_WRITE_MODE','HUB_STORAGE_MODE','HUB_AUTH_MODE','HUB_TIMERS_ENABLED','HUB_OVERLAY_CONTAINER','HUB_AUDIT_TABLE','HUB_HEALTH_TABLE','AzureFunctionsWebHost__hostid'],name)]",'-o','json')
$settingNames=ReadAz @('functionapp','config','appsettings','list','-g',$env:AZURE_RESOURCE_GROUP,'-n',$env:AZURE_FUNCTIONAPP_NAME,'--slot',$env:R28_HUB_SLOT,'--query','[].name','-o','json')
$productionSettingNames=@();if($env:DEPLOY_ENVIRONMENT -eq 'hub-production'){$productionSettingNames=ReadAz @('functionapp','config','appsettings','list','-g',$env:AZURE_RESOURCE_GROUP,'-n',$env:AZURE_FUNCTIONAPP_NAME,'--query','[].name','-o','json')}
$sticky=ReadAz @('rest','--method','GET','--url',($app.id+'/config/slotConfigNames?api-version=2023-12-01'),'-o','json')
$names='AZURE_CLIENT_ID','AZURE_TENANT_ID','AZURE_SUBSCRIPTION_ID','AZURE_RESOURCE_GROUP','AZURE_SWA_NAME','AZURE_FUNCTIONAPP_NAME','R28_HUB_SLOT','R28_HUB_URL','R28_OVERLAY_CONTAINER','R28_AUDIT_TABLE','R28_HEALTH_TABLE'
$values=@{DEPLOY_ENVIRONMENT=$env:DEPLOY_ENVIRONMENT};foreach($name in $names){$value=[Environment]::GetEnvironmentVariable($name);if(!$value){throw "Missing variable $name"};$values[$name]=$value}
@{app=$app;slot=$slot;plan=$plan;swa=$swa;settings=$settings;settingNames=@($settingNames);productionSettingNames=@($productionSettingNames);sticky=$sticky;env=$values} | ConvertTo-Json -Depth 12 | node "$PSScriptRoot/test-azure28.cjs"
if($LASTEXITCODE){exit $LASTEXITCODE}
