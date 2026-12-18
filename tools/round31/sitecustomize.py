"""Only scheduled Omni child processes inherit this no-console policy."""
import os
if os.name=='nt' and os.environ.get('OMNI_SCHEDULED_HIDDEN31')=='1':
 import subprocess
 OriginalPopen=subprocess.Popen
 class HiddenPopen(OriginalPopen):
  def __init__(self,*args,**kw):
   kw['creationflags']=(kw.get('creationflags',0)&~subprocess.CREATE_NEW_CONSOLE)|subprocess.CREATE_NO_WINDOW
   startup=kw.get('startupinfo') or subprocess.STARTUPINFO();startup.dwFlags|=subprocess.STARTF_USESHOWWINDOW;startup.wShowWindow=0;kw['startupinfo']=startup
   super().__init__(*args,**kw)
 subprocess.Popen=HiddenPopen
