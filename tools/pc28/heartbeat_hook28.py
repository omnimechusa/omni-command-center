"""Debounced hidden collector launch from successful feed publication only.

No task registration and no network/auth on this path. Configuration defaults off.
"""
from contextlib import contextmanager
from pathlib import Path
import datetime,json,os,subprocess,time

RUNNER=Path('C:/OmniAgent/runner')
CONFIG=RUNNER/'heartbeat28-config.stage.json'

@contextmanager
def lease(path):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('a+b') as stream:
        if stream.seek(0,2)==0:stream.write(b'0');stream.flush()
        stream.seek(0);locked=False
        try:
            try:
                if os.name=='nt':
                    import msvcrt
                    msvcrt.locking(stream.fileno(),msvcrt.LK_NBLCK,1)
                else:
                    import fcntl
                    fcntl.flock(stream.fileno(),fcntl.LOCK_EX|fcntl.LOCK_NB)
                locked=True
            except OSError:pass
            yield locked
        finally:
            if locked:
                stream.seek(0)
                if os.name=='nt':msvcrt.locking(stream.fileno(),msvcrt.LK_UNLCK,1)
                else:fcntl.flock(stream.fileno(),fcntl.LOCK_UN)

def atomic(path,value):
    path=Path(path);temp=path.with_name(path.name+'.tmp')
    temp.write_text(json.dumps(value,separators=(',',':')),encoding='utf-8');os.replace(temp,path)

def kick(config_path=CONFIG,*,runner=RUNNER,launch=subprocess.Popen,now=time.time):
    """Never propagate a collector/config/spawn failure into feed publication."""
    try:
        runner=Path(runner).resolve();config_path=Path(config_path).resolve()
        if not config_path.is_relative_to(runner):return {'status':'config_outside_runner'}
        if not config_path.is_file():return {'status':'not_configured'}
        config=json.loads(config_path.read_text(encoding='utf-8'))
        if config.get('hookEnabled') is not True:return {'status':'disabled'}
        if config.get('registrationVerified') is not True or config.get('manualDeliveryVerified') is not True:return {'status':'awaiting_main_proof'}
        with lease(runner/'heartbeat-launch28.lock') as acquired:
            if not acquired:return {'status':'already_launching'}
            state_path=runner/'heartbeat-launch28.json';state=json.loads(state_path.read_text(encoding='utf-8')) if state_path.is_file() else {}
            at=now()
            if 0<=at-state.get('lastLaunchAt',0)<270:return {'status':'debounced'}
            python=runner/'.venv28/Scripts/python.exe';script=runner/'heartbeat28.ps1'
            if not python.is_file() or not script.is_file():return {'status':'runtime_missing'}
            command=['powershell.exe','-NoProfile','-NonInteractive','-WindowStyle','Hidden','-ExecutionPolicy','Bypass','-File',str(script),'-Config',str(config_path)]
            atomic(state_path,{'lastLaunchAt':at,'status':'starting','config':str(config_path)})
            with (runner/'heartbeat-process28.log').open('ab') as log:
                child=launch(command,stdin=subprocess.DEVNULL,stdout=log,stderr=log,cwd=str(runner),close_fds=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)|getattr(subprocess,'CREATE_NEW_PROCESS_GROUP',0))
            atomic(state_path,{'lastLaunchAt':at,'status':'launched','pid':child.pid,'config':str(config_path)})
            return {'status':'launched','pid':child.pid}
    except Exception as error:
        # Do not persist exception strings: CLI/HTTP errors may embed sensitive data.
        return {'status':'collector_unavailable','reason':type(error).__name__}
