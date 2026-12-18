param([string]$OutputRoot='C:\OmniAgent\local\mail-archive28')
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class ArchiveRM28 {
 [StructLayout(LayoutKind.Sequential)] public struct UniqueProcess {public uint ProcessId;public System.Runtime.InteropServices.ComTypes.FILETIME StartTime;}
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public struct ProcessInfo {
  public UniqueProcess Process;
  [MarshalAs(UnmanagedType.ByValTStr,SizeConst=256)] public string AppName;
  [MarshalAs(UnmanagedType.ByValTStr,SizeConst=64)] public string ServiceName;
  public uint AppType;public uint AppStatus;public uint SessionId;
  [MarshalAs(UnmanagedType.Bool)] public bool Restartable;
 }
 [DllImport("rstrtmgr.dll",CharSet=CharSet.Unicode)] public static extern uint RmStartSession(out uint session,uint flags,StringBuilder key);
 [DllImport("rstrtmgr.dll",CharSet=CharSet.Unicode)] public static extern uint RmRegisterResources(uint session,uint count,string[] paths,uint appCount,IntPtr apps,uint serviceCount,IntPtr services);
 [DllImport("rstrtmgr.dll")] public static extern uint RmGetList(uint session,out uint needed,ref uint count,[In,Out] ProcessInfo[] apps,ref uint reboot);
 [DllImport("rstrtmgr.dll")] public static extern uint RmEndSession(uint session);
}
'@
$pairs=@(
 @{source='C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents\Outlook Files\archive.pst';destination='C:\OmniAgent\local\mail-archives\outlook-files\archive.pst'},
 @{source='C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents - OMNI-HR\Tom Personal\archive.pst';destination='C:\OmniAgent\local\mail-archives\omni-hr-tom-personal\archive.pst'}
)
$shell=New-Object -ComObject Shell.Application
$files=@(foreach($pair in $pairs){
 $row=[ordered]@{source=$pair.source;intendedDestination=$pair.destination;atUtc=[DateTime]::UtcNow.ToString('o');metadata=$null;holders=@();restartManagerError=$null;exclusiveReadOpen=$false;exclusiveReadError=$null;shellAvailability=$null;storageProviderState=$null}
 try{$item=Get-Item -LiteralPath $pair.source;$row.metadata=@{bytes=$item.Length;lastWriteTimeUtc=$item.LastWriteTimeUtc.ToString('o');attributes=[string]$item.Attributes;attributesValue=[long]$item.Attributes}}catch{$row.metadata=@{errorType=$_.Exception.GetType().Name;hresult=$_.Exception.HResult}}
 [uint32]$session=0;$started=$false
 try{
  $key=New-Object Text.StringBuilder 33;$code=[ArchiveRM28]::RmStartSession([ref]$session,0,$key)
  if($code-ne 0){throw "RmStartSession Win32=$code"};$started=$true
  $code=[ArchiveRM28]::RmRegisterResources($session,1,[string[]]@($pair.source),0,[IntPtr]::Zero,0,[IntPtr]::Zero)
  if($code-ne 0){throw "RmRegisterResources Win32=$code"}
  [uint32]$needed=0;[uint32]$count=0;[uint32]$reboot=0
  $code=[ArchiveRM28]::RmGetList($session,[ref]$needed,[ref]$count,$null,[ref]$reboot)
  if($code-ne 0 -and $code-ne 234){throw "RmGetList Win32=$code"}
  for($attempt=0;$code-eq 234 -and $attempt-lt 3;$attempt++){
   $apps=New-Object 'ArchiveRM28+ProcessInfo[]' $needed;$count=$needed
   $code=[ArchiveRM28]::RmGetList($session,[ref]$needed,[ref]$count,$apps,[ref]$reboot)
  }
  if($code-ne 0){throw "RmGetList Win32=$code"}
  if($count-gt 0){$row.holders=@(for($i=0;$i-lt$count;$i++){$app=$apps[$i];$processName=$null;try{$processName=(Get-Process -Id $app.Process.ProcessId -ErrorAction Stop).ProcessName}catch{};[ordered]@{pid=$app.Process.ProcessId;processName=$processName;appName=$app.AppName;serviceName=$app.ServiceName;appType=$app.AppType;appStatus=$app.AppStatus;sessionId=$app.SessionId;restartable=$app.Restartable}})}
 }catch{$row.restartManagerError=$_.Exception.Message}finally{if($started){[void][ArchiveRM28]::RmEndSession($session)}}
 $handle=$null
 try{$handle=[IO.File]::Open($pair.source,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None);$row.exclusiveReadOpen=$true}catch{$row.exclusiveReadError=@{type=$_.Exception.GetType().Name;hresult=$_.Exception.HResult;message=$_.Exception.Message}}finally{if($handle){$handle.Dispose()}}
 try{$folder=$shell.NameSpace([IO.Path]::GetDirectoryName($pair.source));$entry=$folder.ParseName([IO.Path]::GetFileName($pair.source));$row.shellAvailability=$folder.GetDetailsOf($entry,311);$row.storageProviderState=$entry.ExtendedProperty('System.StorageProviderState')}catch{$row.shellAvailability='UNKNOWN: '+$_.Exception.GetType().Name}
 $row
})
$processes=@(Get-Process -Name OUTLOOK,olk,OneDrive,SearchIndexer,SearchProtocolHost -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,SessionId)
$result=[ordered]@{atUtc=[DateTime]::UtcNow.ToString('o');scope='Read-only Restart Manager resource query, zero-byte exclusive read-open probe, file/Shell metadata and named-process metadata. No shutdown/restart/Outlook close, content hashing, move or task change.';files=$files;processes=$processes;oneDriveGlobalPauseState='UNKNOWN; process alive/pending does not prove paused';pluginPriority='Probes only; no archive execution authorized before plugin checkpoint';archivesMoved=0}
[IO.Directory]::CreateDirectory($OutputRoot)|Out-Null
$target=Join-Path $OutputRoot ('holders-'+[DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ')+'.json')
$json=ConvertTo-Json -InputObject $result -Depth 12
[IO.File]::WriteAllText($target,$json,(New-Object Text.UTF8Encoding($false)))
[pscustomobject]@{evidence=$target;files=@($files|ForEach-Object {[pscustomobject]@{source=$_.source;holders=$_.holders;restartManagerError=$_.restartManagerError;exclusiveReadOpen=$_.exclusiveReadOpen;exclusiveReadError=$_.exclusiveReadError;shellAvailability=$_.shellAvailability}})} | ConvertTo-Json -Depth 8
