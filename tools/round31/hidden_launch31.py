"""Windowless Scheduled Task entry, retaining original Windows argv/cwd/exit code."""
import ctypes,json,os,pathlib,subprocess,sys,uuid,datetime

def argv_windows(command):
 argc=ctypes.c_int();parse=ctypes.windll.shell32.CommandLineToArgvW;parse.argtypes=[ctypes.c_wchar_p,ctypes.POINTER(ctypes.c_int)];parse.restype=ctypes.POINTER(ctypes.c_wchar_p)
 value=parse(command,ctypes.byref(argc))
 if not value:raise ctypes.WinError()
 try:return [value[i] for i in range(argc.value)]
 finally:ctypes.windll.kernel32.LocalFree(value)

def original(spec):
 value=json.loads(pathlib.Path(spec).read_text(encoding='utf-8-sig'));exe=os.path.expandvars(value['execute']).strip(chr(34));args=argv_windows('"'+exe+'" '+os.path.expandvars((value.get('arguments') or '')))
 if pathlib.Path(args[0]).name.lower() in ('pythonw.exe','pyw.exe'):
  counterpart=pathlib.Path(args[0]).with_name('python.exe' if pathlib.Path(args[0]).name.lower()=='pythonw.exe' else 'py.exe')
  if counterpart.exists():args[0]=str(counterpart)
 if pathlib.Path(exe).suffix.lower() in ('.cmd','.bat'):
  comspec=os.environ.get('COMSPEC','C:/Windows/System32/cmd.exe');args='"'+comspec+'" /d /s /c ""'+exe+'" '+os.path.expandvars((value.get('arguments') or ''))+'"'
 return args,os.path.expandvars(value.get('workingDirectory') or str(pathlib.Path(os.environ.get('WINDIR','C:/Windows'))/'System32'))

def main(spec):
 args,cwd=original(spec)
 receipt=pathlib.Path('C:/OmniAgent/local/round31/hidden-exits')/(uuid.uuid4().hex+'.json');receipt.parent.mkdir(parents=True,exist_ok=True)
 exe=str(pathlib.Path(sys.executable).with_name('python.exe'))
 env=os.environ.copy();env['OMNI_SCHEDULED_HIDDEN31']='1';env['PYTHONPATH']=str(pathlib.Path(__file__).parent)+os.pathsep+env.get('PYTHONPATH','')
 host=subprocess.run(['C:/Windows/System32/conhost.exe','--headless',exe,__file__,'--relay',str(spec),str(receipt)],env=env,creationflags=subprocess.CREATE_NO_WINDOW)
 if not receipt.exists():return host.returncode or 1
 return int(json.loads(receipt.read_text())['exitCode'])
if __name__=='__main__':
 try:
  if sys.argv[1]=='--relay':
   args,cwd=original(sys.argv[2]);meta=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8-sig'));started=datetime.datetime.now(datetime.timezone.utc).isoformat();code=subprocess.run(args,cwd=cwd).returncode;pathlib.Path(sys.argv[3]).write_text(json.dumps({'exitCode':code,'task':meta.get('taskPath','')+meta.get('taskName','probe'),'startedAt':started,'finishedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}));sys.exit(code)
  sys.exit(main(sys.argv[1]))
 except Exception as e:
  home=pathlib.Path('C:/OmniAgent/local/round31');home.mkdir(parents=True,exist_ok=True)
  with (home/'hidden-launch-failures.log').open('a')as stream:stream.write(type(e).__name__+'\n')
  sys.exit(1)
