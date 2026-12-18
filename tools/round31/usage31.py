"""Read plan usage without a model call; persist only budget counters, not account details."""
import datetime,json,pathlib,queue,subprocess,threading,time
ROOT=pathlib.Path('C:/OmniAgent/local/round31')
def check():
 cfg=json.loads(pathlib.Path('C:/OmniAgent/dispatch/config.json').read_text(encoding='utf-8-sig'))
 p=subprocess.Popen([cfg['codexExe'],'app-server','--stdio'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,encoding='utf-8',creationflags=subprocess.CREATE_NO_WINDOW);q=queue.Queue()
 def pump():
  for line in p.stdout:
   try:q.put(json.loads(line))
   except ValueError:pass
 threading.Thread(target=pump,daemon=True).start()
 def request(value):
  p.stdin.write(json.dumps(value)+'\n');p.stdin.flush();deadline=time.monotonic()+20
  while time.monotonic()<deadline:
   try:item=q.get(timeout=1)
   except queue.Empty:continue
   if item.get('id')==value['id']:
    if 'error'in item:raise RuntimeError('Usage RPC error: '+str(item['error'].get('code')))
    return item['result']
  raise TimeoutError('Usage RPC did not reply')
 try:
  request({'id':1,'method':'initialize','params':{'clientInfo':{'name':'round31_usage_readonly','version':'1.0.0'},'capabilities':{}}})
  p.stdin.write(json.dumps({'method':'initialized','params':{}})+'\n');p.stdin.flush()
  result=request({'id':2,'method':'account/rateLimits/read','params':{}});limits=result['rateLimits'];windows=[limits.get(k)for k in ['primary','secondary']];weekly=next(w for w in windows if w and w.get('windowDurationMins')==10080)
  target=ROOT/'usage-budget31.json';budget=json.loads(target.read_text());budget.update(currentUsedPercent=weekly['usedPercent'],checkedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),cutoffReached=not budget.get('cutoffCancelledByTomAt') and weekly['usedPercent']>=budget['stopAtUsedPercent']);target.write_text(json.dumps(budget,indent=2));print(json.dumps({k:budget[k]for k in ['currentUsedPercent','stopAtUsedPercent','cutoffReached','checkedAt']}));return budget['cutoffReached']
 finally:
  try:p.stdin.close();p.wait(timeout=4)
  except subprocess.TimeoutExpired:p.terminate();p.wait(timeout=4)
if __name__=='__main__':raise SystemExit(40 if check() else 0)
