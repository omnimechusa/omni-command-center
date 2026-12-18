"""Ten-minute operator status publication, not a product/performance watch."""
import ctypes,datetime,json,os,pathlib,subprocess,time
ROOT=pathlib.Path(__file__).resolve().parents[2];LOCAL=pathlib.Path('C:/OmniAgent/local/round31');PY='C:/OmniAgent/runner/.venv28/Scripts/python.exe'
mutex=ctypes.windll.kernel32.CreateMutexW(None,False,'Local\\OmniStatus31Heartbeat')
if ctypes.windll.kernel32.GetLastError()==183:raise SystemExit(0)
last=0
try:
 while not(LOCAL/'status-stop31').exists():
  state=json.loads((LOCAL/'status-state31.json').read_text());manual=datetime.datetime.fromisoformat(state['manualAt']).timestamp()
  if time.time()-manual>1800:break
  age=time.time()-(ROOT/'STATUS-31.md').stat().st_mtime
  if age>=600:
   with (LOCAL/'status-heartbeat31.log').open('a',encoding='utf-8')as log:
    result=subprocess.run([PY,str(ROOT/'tools/round31/status31.py'),'--heartbeat'],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW)
    if result.returncode==0:subprocess.run([PY,str(ROOT/'tools/round31/publish31.py'),'--status-only'],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW,timeout=120)
  time.sleep(30)
finally:ctypes.windll.kernel32.CloseHandle(mutex)
