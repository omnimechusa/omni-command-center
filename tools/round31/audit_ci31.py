"""Read-only GitHub run triage. Raw logs stay outside SharePoint and git."""
import concurrent.futures,json,pathlib,re,subprocess
ROOT=pathlib.Path('C:/OmniAgent/local/round31/ci');ROOT.mkdir(parents=True,exist_ok=True)
def gh(*args):
 r=subprocess.run(['gh',*args],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=180,creationflags=subprocess.CREATE_NO_WINDOW)
 if r.returncode:raise RuntimeError('GitHub read failed: '+str(r.returncode))
 return r.stdout
runs=[]
for page in range(1,6):
 items=json.loads(gh('api','repos/omnimechusa/omni-command-center/actions/runs?per_page=100&page='+str(page)))['workflow_runs'];runs+=items
 if not items or items[-1]['created_at']<'2026-12-17T08:00:00Z':break
(ROOT/'runs.json').write_text(json.dumps(runs,indent=2))
selected=[r for r in runs if r['created_at']>='2026-12-17T08:00:00Z' and r['conclusion']=='failure' and r['name'] in ['R28 checks','R28 preview','Board guards','Round30 dispatcher contracts']]
work=[(r,a)for r in selected for a in range(1,r.get('run_attempt',1)+1)]
def inspect(item):
 r,a=item
 try:
  text=gh('run','view',str(r['id']),'--repo','omnimechusa/omni-command-center','--attempt',str(a),'--log-failed');(ROOT/(str(r['id'])+'-'+str(a)+'.log')).write_text(text)
  lines=[re.sub(r'\x1b\[[0-9;]*m','',x)[-1400:] for x in text.splitlines() if re.search(r'##\[error\]|AssertionError|Error:|FAILED \(|FAIL |error TS|Traceback|not ok|Error from server|not found|exited with|ContractError',x,re.I)]
  return {'id':r['id'],'attempt':a,'workflow':r['name'],'sha':r['head_sha'],'branch':r['head_branch'],'url':r['html_url'],'errors':lines[-12:]}
 except Exception as e:return {'id':r['id'],'attempt':a,'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:result=list(pool.map(inspect,work))
(ROOT/'failure-summary.json').write_text(json.dumps(result,indent=2));print(json.dumps({'failedRuns':len(selected),'attempts':len(result),'summary':str(ROOT/'failure-summary.json')}))
