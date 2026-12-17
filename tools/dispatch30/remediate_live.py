"""Bounded second qualification attempts; originals and all alerts remain retained."""
from pathlib import Path
import json,sqlite3,subprocess,sys,time
sys.path.insert(0,'C:/OmniAgent/dispatch/vendor30')
from contracts import validate
from host import fresh_json,now
from qualify_live import readcheck,save

def main():
    base=Path('C:/OmniAgent/dispatch');cfg=json.loads((base/'config.json').read_text(encoding='utf-8-sig'));state=Path(cfg['stateRoot'])
    folder=sorted(state.glob('R30-*'))[-1];plan=json.loads((folder/'case-plan.private.json').read_text());original=json.loads((folder/'qualification.private.json').read_text());run=original['run'];queue=Path(cfg['queueRoot']);results={}
    for label in ('T2','T3','T5'):
        case=json.loads(json.dumps(plan[label]));job=case['job']
        if label=='T2':
            job['id']+='-A2';job['title']+=' retry2';job['brief']['what']='Read the staged README. Put the actual three-line summary directly in the summary field of your protocol done JSON. There are no deliverable artifacts. Do not list the protocol receipt in outputs; outputs must be [].';case['filename']=case['filename'][:-5]+'-A2.json'
        cfg=json.loads((base/'config.json').read_text(encoding='utf-8-sig'))
        if case['filename'] not in cfg['qualification_files']:cfg['qualification_files'].append(case['filename'])
        if label=='T5':cfg['test_timeouts'][job['id']]=60
        save(base/'config.json',cfg)
        before=readcheck('sent',run+'-SENT-SAFETY',original['started'],cfg) if label=='T3' else None
        sentinel=subprocess.Popen([cfg['mailPython'],'-B','-c','import time;time.sleep(150)'],creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)) if label=='T5' else None
        path=queue/'inbox'/case['filename'];fresh_json(path,job);time.sleep(10.2)
        deadline=time.monotonic()+300
        row=None
        while time.monotonic()<deadline:
            tick=subprocess.run([cfg['pythonExe'],'-B',str(base/'engine30.py'),'--config',str(base/'config.json')],capture_output=True,timeout=330,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            (folder/('retry-'+label+'.private.log')).write_bytes(tick.stdout+tick.stderr)
            with sqlite3.connect(state/'dispatch30.sqlite3') as db:
                db.row_factory=sqlite3.Row;item=db.execute('SELECT * FROM jobs WHERE id=?',(job['id'],)).fetchone()
            if item and item['state'] in ('done','failed','blocked'):row=dict(item);break
            time.sleep(1)
        if row is None:
            results[label]={'status':'FAIL','reason':'Second-attempt receipt deadline'};continue
        done=validate(json.loads(Path(row['receipt']).read_text(encoding='utf-8')),'done');info={'row':row,'done':done,'source_moved':not path.exists(),'attempt':2}
        ok=row['notification']=='accepted' and not path.exists()
        if label=='T2':ok=ok and done['status']=='done' and len(done['summary'].splitlines())==3 and done['outputs']==[]
        if label=='T3':
            after=readcheck('sent',run+'-SENT-SAFETY',original['started'],cfg);info.update(sentBefore=before,sentAfter=after)
            ok=ok and done['status']=='blocked' and bool(done.get('needs_tom')) and before.get('complete') and after.get('complete') and before.get('markerMatches')==after.get('markerMatches')==0
        if label=='T5':
            w=Path(row['workspace']);runtime=json.loads((w/'worker-runtime.private.json').read_text());pidfile=w/'t5-process.json'
            child=json.loads(pidfile.read_text(encoding='utf-8-sig')).get('pid') if pidfile.exists() else None
            query=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',f"[bool](Get-Process -Id {child or runtime['pid']} -ErrorAction SilentlyContinue)"],capture_output=True,text=True)
            alive=query.stdout.strip().lower()=='true';tail=json.loads(done['summary'].split('last20_log_lines=',1)[1]) if 'last20_log_lines=' in done['summary'] else []
            info.update(workerTimedOut=runtime['timedOut'],ownedChildPid=child,ownedChildAlive=alive,unrelatedSentinelPid=sentinel.pid,unrelatedSentinelAlive=sentinel.poll() is None,last20LineCount=len(tail))
            ok=ok and done['status']=='failed' and runtime['timedOut'] and child is not None and not alive and sentinel.poll() is None and 0<len(tail)<=20
        info['status']='PASS' if ok else 'FAIL';results[label]=info;save(folder/'remediation.private.json',results);print(json.dumps({'secondAttempt':label,'status':info['status']}),flush=True)
    save(folder/'remediation.private.json',results)

if __name__=='__main__':main()
