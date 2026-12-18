"""Photo acceptance: same reader/output paths, with sends and empty-folder deletions disabled."""
import datetime,importlib.util,json,os,pathlib,sys,traceback
ROOT=pathlib.Path('C:/OmniAgent/local/round31')
os.environ['OMNI_PHOTO_UPDATED']='1';os.environ['OMNI_SCHEDULED_HIDDEN31']='1'
path=pathlib.Path('C:/Users/Tom Mitchell/AppData/Local/OmniJobBoard/photo_pull.py');sys.path.insert(0,str(path.parent))
spec=importlib.util.spec_from_file_location('photo_accept31',path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
suppressed=[]
m.R.send_mail=lambda *a,**k:suppressed.append('notification suppressed during acceptance')
m._rmdir_quiet=lambda *a,**k:suppressed.append('empty-folder removal suppressed during acceptance')
opened=m.R.open_ctx
def ctx(p,headless=False):
 # A busy or unauthenticated profile is a genuine blocker; do not wait forty minutes.
 try:return opened(p,headless=headless)
 except Exception as e:raise RuntimeError('Photo acceptance cannot open the existing headless profile: '+type(e).__name__)from e
m.R.open_ctx=ctx
sleep=m.time.sleep
def wait(seconds):
 if seconds>=600:raise RuntimeError('Existing BuildOps profile is busy; no sign-in or forced close attempted')
 return sleep(seconds)
m.time.sleep=wait
result={'startedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'mode':'real reader; original output paths; no notifications or empty-folder deletions','mailSent':0,'deletes':0}
try:m.main();result['ok']=True
except BaseException as e:
 result.update(ok=False,error=type(e).__name__+': '+str(e)[:250]);traceback.print_exc()
result.update(at=datetime.datetime.now(datetime.timezone.utc).isoformat(),suppressed=suppressed);(ROOT/'photo-acceptance31.json').write_text(json.dumps(result,indent=2));print(json.dumps(result));raise SystemExit(0 if result['ok'] else 1)
