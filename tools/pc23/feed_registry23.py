"""Read actual feed timestamps and scheduler receipts; never refresh business timestamps."""
from pathlib import Path
from datetime import datetime,timezone
import json,subprocess,re,os,tempfile
ROOT=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'

def _heartbeat_after_publish():
    # Optional async metadata collector. Never changes this feed/return/exit.
    try:
        import importlib.util
        path=Path('C:/OmniAgent/runner/heartbeat_hook28.py')
        if not path.is_file():return
        spec=importlib.util.spec_from_file_location('pc_heartbeat_hook28',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        module.kick()
    except Exception:pass

def stamp(value):
    if not isinstance(value,dict):return None
    for key in ['source_updated_at','scorecard_as_of','asOf','updatedAt','updated','ranAt','checked_at']:
        v=value.get(key)
        if isinstance(v,str):
            try:return datetime.fromisoformat(v.replace('Z','+00:00')).replace(tzinfo=timezone.utc) if 'T' not in v else datetime.fromisoformat(v.replace('Z','+00:00'))
            except ValueError:pass

def publish(root=ROOT):
    root=Path(root);catalog=json.loads((Path(__file__).with_name('feed-catalog23.json')).read_text(encoding='utf-8-sig'))
    script="Get-ScheduledTask | Where-Object {$_.TaskName -match 'Omni'} | ForEach-Object {$t=$_;$i=Get-ScheduledTaskInfo -TaskName $t.TaskName -TaskPath $t.TaskPath;[pscustomobject]@{name=$t.TaskName;path=$t.TaskPath;last=$i.LastRunTime.ToUniversalTime().ToString('o');result=$i.LastTaskResult;state=[string]$t.State}} | ConvertTo-Json -Compress"
    result=subprocess.run(['powershell','-NoProfile','-Command',script],capture_output=True,text=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    tasks={(r.get('path','\\'),r['name']):r for r in json.loads(result.stdout or '[]')};now=datetime.now(timezone.utc);rows=[]
    for item in catalog:
        p=(root.parent.parent if item['path'].startswith('Marketing/') else root)/item['path'];asof=None;reason=''
        try:
            value=json.loads(p.read_text(encoding='utf-8-sig')) if p.suffix=='.json' else None
            asof=stamp(value) or datetime.fromtimestamp(p.stat().st_mtime,timezone.utc)
            if asof.tzinfo is None:asof=asof.replace(tzinfo=timezone.utc)
        except (OSError,ValueError):reason='Source not readable; last-good data must be retained'
        task=tasks.get((item.get('taskPath','\\'),item.get('task')));receipt=('Scheduler '+str(task['result'])+' at '+task['last']) if task else 'Existing '+item['writer']+'; next source publication pending'
        overdue=not asof or (item['hours'] is not None and (now-asof).total_seconds()>item['hours']*3600)
        rows.append({**item,'asOf':asof.isoformat() if asof else None,'overdue':bool(overdue),'result':reason or receipt,'cadence':'on change' if item['hours'] is None else str(item['hours'])+' hours'})
    target=root/'boards/infrastructure/feeds23.json';target.parent.mkdir(parents=True,exist_ok=True)
    body={'updatedAt':now.isoformat(),'feeds':rows}
    with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',dir=target.parent,delete=False) as f:json.dump(body,f,indent=1);name=f.name
    os.replace(name,target)
    _heartbeat_after_publish()
    return body

if __name__=='__main__':
    body=publish();print('Feed health:',len(body['feeds']),'sources;',sum(f['overdue'] for f in body['feeds']),'overdue')
