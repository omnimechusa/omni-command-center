"""Two exact PSTs: guarded move/repoint, quiet-hours Classic close, logon fallback.

No process termination, mail submission, profile creation, recursive copy/delete,
credential values or arbitrary source/destination parameters.
"""
import argparse,contextlib,ctypes,datetime,hashlib,json,os,pathlib,stat,subprocess,sys,time,uuid
from zoneinfo import ZoneInfo

ROOT=pathlib.Path('C:/OmniAgent/local/mail-archive28')
DEST=pathlib.Path('C:/OmniAgent/local/mail-archives')
PAIRS=[(pathlib.Path(r'C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents\Outlook Files\archive.pst'),DEST/'outlook-files/archive.pst'),(pathlib.Path(r'C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents - OMNI-HR\Tom Personal\archive.pst'),DEST/'omni-hr-tom-personal/archive.pst')]
CLIENTS={'outlook.exe','olk.exe','olkexthost.exe'}
TASK='Omni Archive Relocation Addon4 Once'
PT=ZoneInfo('America/Los_Angeles')

def now():return datetime.datetime.now(datetime.timezone.utc)
def write(path,value):
    path=pathlib.Path(path);path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_name(path.name+'.tmp');temp.write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8');os.replace(temp,path)
def quiet_window(at):return 2<=at.astimezone(PT).hour<4
def ps(script):
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-Command',script],capture_output=True,encoding='utf-8-sig',timeout=45,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    if result.returncode:raise RuntimeError('PowerShell metadata/control failed; exit '+str(result.returncode))
    return json.loads(result.stdout) if result.stdout.strip() else None
def processes_named(names):
    quoted=','.join("'"+name.replace("'","''")+"'" for name in names)
    # Missing processes are the desired quiet state, not PowerShell exit 1.
    rows=ps("$items=@(Get-Process -ErrorAction Stop | Where-Object {$_.ProcessName -in @("+quoted+")} | Select-Object Id,ProcessName); ConvertTo-Json -InputObject $items -Compress")
    return rows if isinstance(rows,list) else [rows] if rows else []
def clients():return processes_named(['OUTLOOK','olk','olkexthost'])
def probe():
    script=ROOT/'probe_archive_holders28.ps1'
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-File',str(script),'-OutputRoot',str(ROOT)],capture_output=True,encoding='utf-8-sig',timeout=60,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    if result.returncode:raise RuntimeError('Restart Manager probe failed; no move attempted')
    output=json.loads(result.stdout);return json.loads(pathlib.Path(output['evidence']).read_text(encoding='utf-8'))
def safe_node(path):
    path=pathlib.Path(os.path.abspath(path));current=path
    while True:
        try:meta=current.lstat()
        except FileNotFoundError:meta=None
        if meta:
            tag=getattr(meta,'st_reparse_tag',0)
            if stat.S_ISLNK(meta.st_mode) or tag and tag&0xffff0fff!=0x9000001a:raise ValueError('Unsupported link/junction: '+str(current))
        if current.parent==current:break
        current=current.parent
    return path
def policy(row,profile_refs,active):
    failures=[]
    if row.get('restartManagerError'):failures.append('Restart Manager query failed')
    if row.get('holders'):failures.append('Holders: '+', '.join(str(r.get('processName'))+' PID '+str(r.get('pid')) for r in row['holders']))
    if not row.get('exclusiveReadOpen'):failures.append('Exclusive read-open rejected')
    if active:failures.append('Outlook/New Outlook clients remain running')
    if any(not r.get('sourceMatches') or not r.get('displayName') or not r.get('serviceUID') for r in profile_refs):failures.append('Complete original profile/StoreName mapping is unavailable')
    return failures
def hash_handle(handle):
    import win32file
    win32file.SetFilePointer(handle,0,0);digest=hashlib.sha256()
    while True:
        _,block=win32file.ReadFile(handle,1024*1024)
        if not block:break
        digest.update(block)
    return digest.hexdigest()
def file_identity(info):return (info[4],info[8],info[9])
def stable_info(info):return (info[0],info[3],info[4],info[5],info[6],info[8],info[9])
def guarded_move(source,target,journal,*,gate=lambda:None,before_metadata=None):
    """Native same-volume rename while denying every other data reader/writer.

    Generic primitive is independently tested with synthetic local files. The
    production caller validates the two fixed pairs; no CLI path overrides.
    """
    import win32file,win32con
    source=safe_node(source);target=safe_node(target)
    if target.exists():raise FileExistsError('Destination exists; no overwrite/merge: '+str(target))
    if source.drive.casefold()!=target.drive.casefold():raise ValueError('Same-volume rename required')
    meta=source.stat()
    if getattr(meta,'st_file_attributes',0)&(0x1000|0x40000|0x400000):raise RuntimeError('PST is not fully resident; no implicit bulk hydration')
    target.parent.mkdir(parents=True,exist_ok=True);safe_node(target.parent)
    gate()
    handle=win32file.CreateFile(str(source),win32con.GENERIC_READ|0x10000,win32con.FILE_SHARE_DELETE,None,win32con.OPEN_EXISTING,win32con.FILE_FLAG_SEQUENTIAL_SCAN,None)
    try:
        before=win32file.GetFileInformationByHandle(handle);before_sha=hash_handle(handle)
        if stable_info(win32file.GetFileInformationByHandle(handle))!=stable_info(before):raise RuntimeError('PST metadata changed during prehash')
        gate()
        row={'source':str(source),'destination':str(target),'bytes':(before[5]<<32)+before[6],'sha256Before':before_sha,'originalProfileBindings':before_metadata or [],'phase':'before-native-move','at':now().isoformat()};write(journal,row)
        win32file.MoveFileEx(str(source),str(target),0)
        row['phase']='moved-pending-posthash';write(journal,row)
        after_sha=hash_handle(handle)
        other=win32file.CreateFile(str(target),0,7,None,win32con.OPEN_EXISTING,0,None)
        try:identity=win32file.GetFileInformationByHandle(other)
        finally:other.Close()
        if source.exists() or not target.exists() or after_sha!=before_sha or file_identity(before)!=file_identity(identity):raise RuntimeError('Post-move hash/identity/path verification failed; preserve destination and STOP')
        row.update(sha256After=after_sha,phase='hash-verified-repoint-pending',completedAt=now().isoformat(),nativeSameVolume=True,sourceCopies=0,otherDeletes=0);write(journal,row);return row
    finally:handle.Close()
def iid(value):
    import pywintypes
    return pywintypes.IID('{'+str(uuid.UUID(bytes_le=bytes.fromhex(value)))+'}')
def profile_refs(source):
    data=json.loads((ROOT/'extended-mapi-readonly.json').read_text(encoding='utf-8'))
    return [r for r in data['rows'] if r['expectedSource'].casefold()==str(source).casefold()]
def path_bindings(source):
    """Enumerate only the two PST-path property names, never profile blobs."""
    import winreg
    found=set();visited=0
    for root in [r'Software\Microsoft\Office\16.0\Outlook\Profiles',r'Software\Microsoft\Windows NT\CurrentVersion\Windows Messaging Subsystem\Profiles']:
        pending=[root]
        while pending:
            path=pending.pop();visited+=1
            if visited>4096:raise RuntimeError('Profile metadata enumeration bound reached')
            try:
                with winreg.OpenKey(winreg.HKEY_CURRENT_USER,path,0,winreg.KEY_READ) as key:
                    for name in ['001f6700','001e6700']:
                        try:value,_=winreg.QueryValueEx(key,name)
                        except FileNotFoundError:continue
                        if isinstance(value,bytes):value=value.decode('utf-16le' if name.startswith('001f') else 'cp1252',errors='strict').rstrip('\x00')
                        if isinstance(value,str) and value.casefold()==str(source).casefold():found.add(tuple(path.split('\\')[-2:]))
                    index=0
                    while True:
                        try:pending.append(path+'\\'+winreg.EnumKey(key,index));index+=1
                        except OSError as error:
                            if getattr(error,'winerror',None)!=259:raise
                            break
            except FileNotFoundError:continue
    return found

def verify_profile_snapshot(source,refs):
    """Fresh whitelisted path enumeration, then actual read-only MAPI proof."""
    from win32com.mapi import mapi
    known={(r['profile'],r['sectionUID']) for r in refs}
    if path_bindings(source)!=known:raise RuntimeError('Original PST profile references changed; refresh mapping before moving')
    mapi.MAPIInitialize((0,0));admin=None;service=None;section=None
    try:
        admin=mapi.MAPIAdminProfiles(0)
        for ref in refs:
            service=admin.AdminServices(ref['profile'],None,0,0);section=service.OpenProfileSection(iid(ref['sectionUID']),None,getattr(mapi,'MAPI_FORCE_ACCESS',0x80000));_,props=section.GetProps((0x6700001f,0x3001001f,0x3d0c0102),0);values=dict(props);section=None
            if str(values.get(0x6700001f)).casefold()!=str(source).casefold() or values.get(0x3001001f)!=ref['displayName'] or values.get(0x3d0c0102)!=bytes.fromhex(ref['serviceUID']):raise RuntimeError('Fresh MAPI original path/StoreName/service readback differs')
    finally:
        section=None;service=None;admin=None;mapi.MAPIUninitialize()
def unattached_proven(source):
    data=json.loads((ROOT/'profile-pst-metadata-readonly.json').read_text(encoding='utf-8'))
    return not data.get('errors') and data.get('visitedKeys',4096)<4096 and not any(r['source'].casefold()==str(source).casefold() for r in data['matches'])
def repoint(source,target,refs):
    from win32com.mapi import mapi
    if clients():raise RuntimeError('Client appeared before profile repoint; preserve moved archive and STOP')
    if (not refs and not unattached_proven(source)) or any(not r.get('sourceMatches') or not r.get('displayName') or not r.get('serviceUID') for r in refs):raise RuntimeError('Missing verified profile/StoreName/service identity')
    mapi.MAPIInitialize((0,0));admin=None;services={};section=None;changes=[]
    try:
        admin=mapi.MAPIAdminProfiles(0)
        for ref in refs:
            if clients():raise RuntimeError('Client appeared during repoint; STOP without reopening Outlook')
            service=services.setdefault(ref['profile'],admin.AdminServices(ref['profile'],None,0,0))
            section=service.OpenProfileSection(iid(ref['sectionUID']),None,getattr(mapi,'MAPI_FORCE_ACCESS',0x80000));_,props=section.GetProps((0x6700001f,0x3001001f),0);values=dict(props);section=None
            if values.get(0x3001001f)!=ref['displayName']:raise RuntimeError('Original StoreName changed; no repoint')
            current=values.get(0x6700001f)
            if not isinstance(current,str) or current.casefold() not in (str(source).casefold(),str(target).casefold()):raise RuntimeError('Profile path changed outside this relocation')
            if current.casefold()!=str(target).casefold():service.ConfigureMsgService(iid(ref['serviceUID']),0,0,[(0x6700001f,str(target)),(0x3001001f,ref['displayName'])])
            section=service.OpenProfileSection(iid(ref['sectionUID']),None,getattr(mapi,'MAPI_FORCE_ACCESS',0x80000));_,props=section.GetProps((0x6700001f,0x3001001f),0);values=dict(props);section=None
            if str(values.get(0x6700001f)).casefold()!=str(target).casefold() or values.get(0x3001001f)!=ref['displayName']:raise RuntimeError('MAPI path/StoreName readback differs')
            changes.append({'profile':ref['profile'],'sectionUID':ref['sectionUID'],'source':str(source),'destination':str(target),'displayName':ref['displayName'],'method':'ConfigureMsgService, no UI/no profile creation','verified':True})
    finally:
        section=None;services.clear();service=None;admin=None
        mapi.MAPIUninitialize()
    # Only the single exact existing AutoArchive preference, never profile blobs.
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER,r'Software\Microsoft\Office\16.0\Outlook\Preferences',0,winreg.KEY_QUERY_VALUE|winreg.KEY_SET_VALUE) as key:
            try:value,kind=winreg.QueryValueEx(key,'ArchiveFile')
            except FileNotFoundError:value=None
            if isinstance(value,str) and value.casefold()==str(source).casefold():winreg.SetValueEx(key,'ArchiveFile',0,kind,str(target));changes.append({'autoArchivePreference':'exact existing source path repointed'})
    except FileNotFoundError:pass
    verify_repoint_bindings(source,target,refs)
    return changes

def verify_repoint_bindings(source,target,refs):
    if path_bindings(source):raise RuntimeError('Old PST source path remains bound in a profile; preserve destination and do not reopen')
    if path_bindings(target)!={(r['profile'],r['sectionUID']) for r in refs}:raise RuntimeError('Destination PST profile bindings differ from original complete mapping')

def fresh_holder_gate(source):
    snapshot=probe();verify_sync_quiet(snapshot);rows=snapshot.get('files',[])
    row=next((r for r in rows if r['source'].casefold()==str(source).casefold()),None)
    if row is None or row.get('restartManagerError'):raise RuntimeError('Fresh Restart Manager holder proof unavailable')
    # Our own verified read/delete lease is held during the second gate.
    others=[r for r in row.get('holders',[]) if r.get('pid')!=os.getpid()]
    if others:raise RuntimeError('Fresh holder check found other processes: '+', '.join(str(r.get('processName'))+' PID '+str(r.get('pid')) for r in others))

def verify_sync_quiet(snapshot):
    processes=snapshot.get('processes')
    if not isinstance(processes,list):raise RuntimeError('OneDrive process-state proof unavailable; PST remains in place')
    if any(str(r.get('ProcessName','')).casefold()=='onedrive' for r in processes):raise RuntimeError('OneDrive client is present and global pause state is unverified; pending/process-alive does not prove safe paused sync')
def relocate_available(snapshot):
    results=[]
    for index,(source,target) in enumerate(PAIRS):
        journal=ROOT/f'move-{index+1}.json'
        if not source.exists() and target.exists() and journal.exists() and json.loads(journal.read_text())['phase']=='complete':results.append({'source':str(source),'status':'complete','receipt':str(journal)});continue
        row=next((r for r in snapshot['files'] if r['source'].casefold()==str(source).casefold()),None)
        if row is None:results.append({'source':str(source),'status':'blocked','reasons':['No current holder/exclusive-open evidence']});continue
        refs=profile_refs(source);blocked=policy(row,refs,clients())
        try:verify_sync_quiet(snapshot)
        except RuntimeError as error:blocked.append(str(error))
        if blocked:results.append({'source':str(source),'status':'blocked','reasons':blocked});continue
        if not refs and not unattached_proven(source):results.append({'source':str(source),'status':'blocked','reasons':['Cannot prove all original store references from metadata; no blind move']});continue
        def gate():
            if clients():raise RuntimeError('Outlook client started during prehash; archive stays in place')
            fresh_holder_gate(source)
            verify_profile_snapshot(source,refs)
        try:moved=guarded_move(source,target,journal,gate=gate,before_metadata=refs)
        except Exception as error:
            if source.exists() and not target.exists():results.append({'source':str(source),'status':'blocked','reasons':[type(error).__name__+': '+str(error)]});continue
            raise
        moved['repoint']=repoint(source,target,refs);moved['phase']='complete';write(journal,moved);results.append({'source':str(source),'status':'complete','receipt':str(journal)})
    return results
def sending_quiet(namespace):
    try:
        if namespace.Offline is True:return {'safe':True,'method':'Existing namespace offline; not changed by helper'}
        from win32com.mapi import mapi
        session=namespace.MAPIOBJECT.QueryInterface(mapi.IID_IMAPISession);table=session.GetStatusTable(0);table.SetColumns((0x3e030003,0x3e040003),0);raw=table.QueryRows(128,0)
        if len(raw)>=128:return {'safe':False,'reason':'Status table completeness unknown'}
        rows=[dict(row) for row in raw];transports=[r for r in rows if r.get(0x3e030003)==36]
        if not transports:return {'safe':False,'reason':'No verified transport status rows'}
        codes=[r.get(0x3e040003) for r in transports]
        safe=all(isinstance(code,int) and not code&0x00600004 for code in codes)
        return {'safe':safe,'method':'Read-only MAPI transport status: no outbound active/flush/failure','transportStatusCodes':codes}
    except Exception as error:return {'safe':False,'reason':'Sending status unavailable: '+type(error).__name__}
def classic_close():
    import win32com.client
    result={'route':'B-classic-graceful','at':now().isoformat(),'closed':False}
    if not quiet_window(now()):return {**result,'blocked':'Outside 02:00–04:00 America/Los_Angeles'}
    try:
        app=win32com.client.GetActiveObject('Outlook.Application');namespace=app.GetNamespace('MAPI');samples=[];sending=[]
        for attempt in range(2):
            counts=[]
            for index in range(1,namespace.Accounts.Count+1):counts.append(namespace.Accounts.Item(index).DeliveryStore.GetDefaultFolder(4).Items.Count)
            samples.append(counts)
            if not counts or any(counts):return {**result,'blocked':'All account Outboxes could not be proved empty','outboxSamples':samples}
            sending.append(sending_quiet(namespace))
            if not sending[-1]['safe']:return {**result,'blocked':'Nothing-sending safety check failed','outboxSamples':samples,'sendingProof':sending}
            if attempt==0:time.sleep(10)
        sending.append(sending_quiet(namespace))
        if not sending[-1]['safe']:return {**result,'blocked':'Sending state changed before Quit','sendingProof':sending}
        if not quiet_window(now()):return {**result,'blocked':'Quiet-hours boundary passed before Quit'}
        result['quitRequested']=True;app.Quit();app=None;namespace=None
        for _ in range(60):
            active=clients()
            if not any(r['ProcessName'].lower()=='outlook' for r in active):return {**result,'closed':True,'outboxSamples':samples,'sendingProof':sending}
            time.sleep(1)
        return {**result,'blocked':'Graceful Quit did not exit within 60s; no force termination'}
    except Exception as error:return {**result,'blocked':'Classic attach/Outbox/quiet proof unavailable','errorType':type(error).__name__,'hresult':getattr(error,'hresult',None)}
def register_logon():
    import win32com.client
    service=win32com.client.Dispatch('Schedule.Service');service.Connect();folder=service.GetFolder('\\')
    try:folder.GetTask(TASK);return {'status':'already_registered','task':TASK}
    except Exception:pass
    definition=service.NewTask(0);definition.RegistrationInfo.Description='User Addon4: one interactive least-privilege attempt before Outlook; exact two PSTs, SHA before/after and same StoreName; no process kills.'
    user=os.environ['USERDOMAIN']+'\\'+os.environ['USERNAME'];definition.Principal.UserId=user;definition.Principal.LogonType=3;definition.Principal.RunLevel=0
    settings=definition.Settings;settings.Enabled=True;settings.Hidden=True;settings.StartWhenAvailable=True;settings.MultipleInstances=2;settings.AllowHardTerminate=False;settings.ExecutionTimeLimit='PT0S';settings.DisallowStartIfOnBatteries=False;settings.StopIfGoingOnBatteries=False
    trigger=definition.Triggers.Create(9);trigger.UserId=user;trigger.Enabled=True
    action=definition.Actions.Create(0);python=pathlib.Path(sys.executable).with_name('pythonw.exe');action.Path=str(python if python.exists() else pathlib.Path(sys.executable));action.Arguments=subprocess.list2cmdline(['-B','-X','utf8',str(pathlib.Path(__file__).resolve()),'--logon-once']);action.WorkingDirectory=str(ROOT)
    folder.RegisterTaskDefinition(TASK,definition,2,user,None,3)
    return {'status':'registered','task':TASK,'logonType':'InteractiveToken','runLevel':'least privilege','oneAttemptThenDisable':True,'notStartedNow':True}
def pause_index_if_useful(snapshot):
    holders=[r for row in snapshot['files'] for r in row.get('holders',[])]
    if clients() or not holders or any(r.get('processName','').lower() not in ('searchprotocolhost','searchindexer') for r in holders):return {'route':'C-supported-index-pause','status':'blocked','reason':'Other Outlook/client holders remain; pausing indexing cannot safely unlock these files and would not justify touching New Outlook','newOutlookClose':'Not attempted: its own Outbox and nothing-sending state cannot be verified; Classic proof is not New Outlook proof'}
    state=ps("Get-Service WSearch | Select-Object Status,CanPauseAndContinue | ConvertTo-Json -Compress")
    if not state or not state.get('CanPauseAndContinue'):return {'route':'C-supported-index-pause','status':'blocked','reason':'Windows Search does not support native Pause; no Stop-Service/kill or guessed control was substituted'}
    try:
        ps("Suspend-Service WSearch -ErrorAction Stop; '{\"paused\":true}'")
        return {'route':'C-supported-index-pause','status':'attempted','files':relocate_available(probe())}
    finally:ps("Resume-Service WSearch -ErrorAction Stop; '{\"resumed\":true}'")
def restore_classic_if_closed(result):
    if not (result.get('closed') or result.get('quitRequested')):return None
    import win32com.client
    # Restore a process this worker gracefully closed. Do not display UI, send,
    # log on a new account, or reopen during a moved-but-unrepointed failure.
    app=win32com.client.Dispatch('Outlook.Application');namespace=app.GetNamespace('MAPI')
    return {'reopened':True,'storeCount':namespace.Stores.Count,'at':now().isoformat()}
def run_window():
    if not quiet_window(now()):raise RuntimeError('Window helper may execute only 02:00–04:00 America/Los_Angeles')
    attempts={'startedAt':now().isoformat(),'routeA':relocate_available(probe()),'routeB':None,'routeC':None,'fallback':None}
    write(ROOT/'window-attempt.json',attempts)
    try:
        attempts['routeB']=classic_close();write(ROOT/'window-attempt.json',attempts)
        attempts['afterClassic']=relocate_available(probe());attempts['routeC']=pause_index_if_useful(probe());write(ROOT/'window-attempt.json',attempts)
        all_done=all((not source.exists()) and target.exists() and json.loads((ROOT/f'move-{index+1}.json').read_text())['phase']=='complete' for index,(source,target) in enumerate(PAIRS))
        if not all_done:attempts['fallback']=register_logon()
        attempts['allArchivesComplete']=all_done
    finally:
        journals=[json.loads(p.read_text()) for p in ROOT.glob('move-*.json')]
        unsafe=any(r.get('phase') in ('moved-pending-posthash','hash-verified-repoint-pending') for r in journals)
        if unsafe:attempts['restoreClassic']={'deferred':'Moved archive is not fully verified/repointed; preserve files and do not reopen into an old path'}
        else:attempts['restoreClassic']=restore_classic_if_closed(attempts.get('routeB') or {})
        attempts['completedAt']=now().isoformat();write(ROOT/'window-attempt.json',attempts)
def main():
    parser=argparse.ArgumentParser();group=parser.add_mutually_exclusive_group(required=True);group.add_argument('--watch-window',action='store_true');group.add_argument('--logon-once',action='store_true');args=parser.parse_args()
    ROOT.mkdir(parents=True,exist_ok=True)
    if args.watch_window:
        current=now().astimezone(PT);target=current.replace(hour=2,minute=0,second=0,microsecond=0)
        if current.hour>=4:target+=datetime.timedelta(days=1)
        write(ROOT/'window-pending.json',{'pid':os.getpid(),'state':'WAITING_FOR_02_WINDOW','targetLocal':target.isoformat(),'startedAt':now().isoformat(),'neverKill':True})
        checked=0
        while now().astimezone(PT)<target:
            control=ROOT/'window-control.json'
            if control.is_file() and json.loads(control.read_text(encoding='utf-8-sig')).get('cancel') is True:
                write(ROOT/'window-pending.json',{'pid':os.getpid(),'state':'CANCELLED_BEFORE_ACTIONS','at':now().isoformat()});return
            # User separately permits an already-unlocked offline move NOW;
            # only a Classic close is constrained to the quiet-hours window.
            if time.monotonic()-checked>=60:
                checked=time.monotonic()
                if not clients():
                    immediate=relocate_available(probe());complete=bool(immediate) and all(row['status']=='complete' for row in immediate)
                    write(ROOT/'unlocked-route-attempt.json',{'at':now().isoformat(),'results':immediate,'allArchivesComplete':complete,'outlookClosed':False})
                    if complete:
                        write(ROOT/'window-pending.json',{'pid':os.getpid(),'state':'ARCHIVES_COMPLETE_WITHOUT_CLOSE','at':now().isoformat(),'receipt':str(ROOT/'unlocked-route-attempt.json')});return
            time.sleep(15)
        run_window();write(ROOT/'window-pending.json',{'pid':os.getpid(),'state':'WINDOW_ATTEMPT_FINISHED','at':now().isoformat(),'receipt':str(ROOT/'window-attempt.json')});return
    try:
        if clients():raise RuntimeError('Before-Outlook precondition failed: a client already started; no close/kill/move')
        result=relocate_available(probe());complete=bool(result) and all(row['status']=='complete' for row in result)
        write(ROOT/'logon-attempt.json',{'at':now().isoformat(),'results':result,'allArchivesComplete':complete,'outlookKilled':False})
        if not complete:raise RuntimeError('Before-Outlook archive attempt remains blocked; originals retained; inspect logon-attempt.json. No completion was claimed.')
    finally:
        import win32com.client
        service=win32com.client.Dispatch('Schedule.Service');service.Connect();service.GetFolder('\\').GetTask(TASK).Enabled=False

if __name__=='__main__':
    try:
        import win32file,win32con
        ROOT.mkdir(parents=True,exist_ok=True)
        lock=win32file.CreateFile(str(ROOT/'archive-helper28.lock'),win32con.GENERIC_READ|win32con.GENERIC_WRITE,0,None,win32con.OPEN_ALWAYS,0,None)
        try:main()
        finally:lock.Close()
    except Exception as error:
        write(ROOT/'helper-error.json',{'at':now().isoformat(),'type':type(error).__name__,'reason':str(error)[:1000],'noAutomaticDataRollbackOrCleanup':True});raise
