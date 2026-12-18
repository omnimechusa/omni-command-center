"""Read-only task/code/log inventory. Never runs jobs or edits definitions.

Writes only the requested sanitized coverage JSON. Does not enumerate raw data,
copy sources, expose task argument values, or infer threshold trips from sizes.
"""
import argparse
from datetime import datetime,timezone
import json
from pathlib import Path
import re
import subprocess

ROOT=Path('C:/OmniAgent')


def code(path):
    try:
        p=Path(path)
        if p.is_file() and p.stat().st_size<1024*1024:return p.read_text(encoding='utf-8-sig',errors='replace')
    except OSError:pass
    return ''


def tasks():
    script="[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); Get-ScheduledTask | Where-Object { $_.TaskName -match '^Omni' } | ForEach-Object { $t=$_; foreach($a in $t.Actions){ [pscustomobject]@{name=$t.TaskName;state=[string]$t.State;execute=$a.Execute;arguments=$a.Arguments;workingDirectory=$a.WorkingDirectory} } } | ConvertTo-Json -Depth 3"
    result=subprocess.run(['powershell','-NoProfile','-Command',script],capture_output=True,timeout=30)
    if result.returncode:raise RuntimeError('Task metadata read failed; no partial coverage claimed')
    return json.loads(result.stdout.decode('utf-8-sig'))


def scripts(row):
    # Retain executable/script paths only; all other argument tokens are dropped.
    found=[]
    text='"'+(row.get('execute') or '').strip('"')+'" '+(row.get('arguments') or '')
    for match in re.finditer(r'"([A-Za-z]:[^"\r\n]+\.(?:py|ps1|cmd|bat|vbs|cjs|mjs|js))"|([A-Za-z]:[^"\r\n&]*?\.(?:py|ps1|cmd|bat|vbs|cjs|mjs|js))(?=\s|$)',text,re.I):
        p=next(g for g in match.groups() if g).strip()
        if p not in found:found.append(p)
    for match in re.finditer(r'(?<![A-Za-z0-9])([A-Za-z0-9_-]+[/\\][A-Za-z0-9_./\\-]+\.py)',row.get('arguments') or ''):
        p=str(ROOT/match.group(1))
        if p not in found:found.append(p)
    return found


def inventory():
    entries=[]
    for row in tasks():
        paths=scripts(row);texts=[code(p) for p in paths]
        installed=any('synced_io_guard' in t and ('Guard' in t or 'synced_io_launcher' in t) for t in texts)
        entries.append({'task':row['name'],'state':row['state'],'entryPaths':paths,
            'ioGuardCoverage':'explicit_python_scope_installed' if installed else 'NOT_INTEGRATED',
            'integration': 'Existing parking launcher bootstrap; child native/subprocess writers still need explicit adapters' if installed else
                'Shared Graph child launcher patch available' if any(Path(p).name=='run_graph_job.py' for p in paths) else
                'Explicit entry bootstrap or reviewed launcher wrapper required; task definition unchanged',
            'volumeTripObserved':False})
    writers=[]
    folders=[ROOT,*[p for p in ROOT.iterdir() if p.is_dir() and not re.search(r'backup|proof|evidence|local-data|__pycache__|\.pytest',p.name,re.I)]]
    for folder in folders:
        for p in folder.iterdir():
            if p.is_file() and p.suffix.lower() in ('.py','.ps1','.cmd','.bat','.vbs','.cjs','.mjs','.js'):
                text=code(p)
                locations=[i for i,line in enumerate(text.splitlines(),1) if re.search(r'write_text\(|write_bytes\(|shutil\.copy|os\.replace\(|os\.rename\(|json\.dump\(|\.write\(|Copy-Item|Set-Content|Out-File|WriteAll|writeFile|copyFile|copytree\(',line,re.I)]
                if locations:writers.append({'path':str(p),'writeCallLines':locations,'explicitGuardMention':'synced_io_guard' in text})
    log=ROOT/'logs/synced-io-guard.jsonl';events=[]
    if log.exists():
        with log.open('rb') as stream:
            size=log.stat().st_size;stream.seek(max(0,size-1024*1024));raw=stream.read()
        for line in raw.decode('utf-8',errors='replace').splitlines():
            try:
                event=json.loads(line)
                if event.get('event') in ('bulk_observed_log_only','refused','run_finished'):events.append(event)
            except ValueError:pass
    trips=[{k:e.get(k) for k in ('at','job','runId','path','threshold','newFiles','publishedBytes','blocked')} for e in events if e.get('event')=='bulk_observed_log_only']
    return {'at':datetime.now(timezone.utc).isoformat(),'taskDefinitionsChanged':False,'jobsExecutedByInventory':False,
        'taskEntryCoverage':entries,'staticWriterCandidates':writers,'scope':'Immediate code files in active C:/OmniAgent job directories; no recursive raw/data scan. Dynamic/native/subprocess writes need owner review.',
        'allWritersProtected':False,'actualNormalRunThresholdTrips':trips,
        'thresholdObservation':'No trips observed in the current real local guard log' if not trips else 'Only actual local guard log events; no inferred job sizes',
        'recentGuardEvents':events[-20:]}


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',required=True);a=p.parse_args()
    result=inventory();Path(a.output).write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'tasks':len(result['taskEntryCoverage']),'staticWriterCandidates':len(result['staticWriterCandidates']),
        'guardedTaskEntries':sum(r['ioGuardCoverage']!='NOT_INTEGRATED' for r in result['taskEntryCoverage']),
        'actualNormalRunThresholdTripJobs':sorted({e['job'] for e in result['actualNormalRunThresholdTrips']}),'output':a.output}))
