"""Read existing PO directory and callback matcher outputs; no API/credential writes."""
from pathlib import Path
from datetime import datetime, timezone
import csv, json, os, uuid

def read(path, default):
    try:return json.loads(Path(path).read_text(encoding='utf-8-sig'))
    except FileNotFoundError:return default

def write(path, value):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    encoded=json.dumps(value,ensure_ascii=False,indent=1)
    if path.exists() and path.read_text(encoding='utf-8-sig')==encoded:return False
    temporary=path.with_name(path.name+'.'+uuid.uuid4().hex+'.r27.tmp')
    temporary.write_text(encoded,encoding='utf-8');os.replace(temporary,path);return True

def number(value):
    try:return float(value) if value not in (None,'') else None
    except (TypeError,ValueError):return None

def stamp(value):
    try:
        if isinstance(value,(int,float)) or str(value).isdigit():return datetime.fromtimestamp(float(value)/(1000 if float(value)>1e11 else 1),timezone.utc)
        result=datetime.fromisoformat(str(value).replace('Z','+00:00'))
        return result.replace(tzinfo=timezone.utc) if result.tzinfo is None else result
    except (ValueError,TypeError,OverflowError,OSError):return None

def run(root, agent=Path('C:/OmniAgent')):
    root=Path(root);agent=Path(agent);now=datetime.now(timezone.utc).isoformat()
    photo_status=read(root/'boards/field/source-status27.json',{})
    photo_state=read(Path(os.environ.get('LOCALAPPDATA',''))/'OmniJobBoard/state/photo_pull.json',{})
    last_photo=stamp(photo_state.get('lastOk'))
    if photo_status and last_photo:
        photo_status['lastGoodAsOf']=last_photo.isoformat()
        checked=stamp(photo_status.get('checkedAt'))
        if checked and last_photo>checked:photo_status.update(ok=True,needsSignIn=False,reason='The existing photo writer completed a successful authenticated pull after the failed check.')
        write(root/'boards/field/source-status27.json',photo_status)
    directory=read(agent/'leadtime/job-directory.json',[])
    pos=read(root/'boards/leadtime/pos.json',{})
    jobs={str(r['jobId']):{'status':r.get('sourceStatus'),'job':r.get('job'),'recordType':r.get('recordType')} for r in directory if r.get('jobId')}
    write(root/'boards/leadtime/job-status27.json',{'checkedAt':now,'asOf':pos.get('updatedAt'),'sourceUpdatedAt':pos.get('updatedAt'),'writer':'Existing Lead Times PO directory; operating_sources27.py','jobs':jobs})
    cached_ids=read(agent/'leadtime/po-ids27.json',{})
    candidates={}
    for row in cached_ids.get('items',[]):
        if row.get('po') and row.get('id'):candidates.setdefault(str(row['po']),set()).add(str(row['id']))
    # The daily exporter publishes items[]; also accept the legacy docs map.
    # Keep both read contracts, and refuse ambiguous PO-number -> source-ID links.
    for row in list(pos.get('docs',{}).values())+pos.get('items',[]):
        if row.get('po') and row.get('sourcePoId'):candidates.setdefault(str(row['po']),set()).add(str(row['sourcePoId']))
    po_links={number:{'id':next(iter(ids)),'url':'https://live.buildops.com/procurement/purchaseorders/view/'+next(iter(ids))} for number,ids in candidates.items() if len(ids)==1}
    write(root/'boards/leadtime/po-links27.json',{'checkedAt':now,'asOf':max(pos.get('updatedAt') or '',cached_ids.get('updatedAt') or ''),'writer':'Existing daily Lead Times PO IDs; projected by Parking Ingest','docs':po_links})
    source=agent/'scorecard/work/out/p_this_quarter/callbacks.csv'
    rows=[]
    if source.exists():
        with source.open(encoding='utf-8-sig') as stream:rows=list(csv.DictReader(stream))
    raw=read(root/'boards/maint/callbacks.json',{});by_number={str(r.get('customIdentifier')):(key,r) for key,r in raw.get('docs',{}).items()}
    score=read(agent/'scorecard/work/raw.json',{})
    originals={str(j.get('customIdentifier')):j for j in score.get('jobs',[])}
    originals.update({str(p.get('number')):p for p in score.get('projects',[])})
    times={str(t.get('id',i)):t for i,t in enumerate(score.get('timesheets',[])+read(agent/'scorecard/work/ts_prior.json',[]))}
    source_date=datetime.fromtimestamp(source.stat().st_mtime,timezone.utc) if source.exists() else datetime.now(timezone.utc)
    quarter_start=datetime(source_date.year,((source_date.month-1)//3)*3+1,1,tzinfo=timezone.utc)
    matches={};tech_summary={}
    for row in rows:
        ident,job=by_number.get(str(row.get('warranty_job')),(None,{}))
        if not ident:continue
        original=str(row.get('install') or '')
        matches[ident]={'originalNumber':original if original and not original.startswith('(') else None,'relationship':row.get('confidence') or 'No original job found',
            'callbackHours':number(row.get('hours')),'callbackCost':number(row.get('cost')),'costPeriod':'this quarter',
            'source':'Existing warranty-callback matcher / scorecard callbacks.csv','note':row.get('note')}
        job_id=job.get('id') or ident
        worked=[t for t in times.values() if str(t.get('jobId'))==str(job_id) and t.get('hourTypeAbbreviation') in {'RT','OT','DT','Shop','Training'} and stamp(t.get('actualStartTime'))]
        quarter=[t for t in worked if quarter_start<=stamp(t.get('actualStartTime'))<=source_date]
        technicians={}
        for t in quarter:
            name=t.get('employeeName') or 'Name not supplied';hours=number(t.get('duration'))
            if hours is not None:technicians[name]=technicians.get(name,0)+hours
        matches[ident]['tech']='; '.join(sorted(technicians)) or None
        matches[ident]['byTech']=[{'name':name,'hours':round(hours,2)} for name,hours in sorted(technicians.items())]
        for name,hours in technicians.items():
            summary=tech_summary.setdefault(name,{'name':name,'callbackCount':0,'hours':0})
            summary['callbackCount']+=1;summary['hours']=round(summary['hours']+hours,2)
        original_job=originals.get(original,{})
        completed=stamp(original_job.get('completedDate'))
        if worked and completed:
            gap=(min(stamp(t['actualStartTime']) for t in worked).date()-completed.date()).days
            if gap>=0:matches[ident]['daysAfterOriginal']=gap
        if original_job.get('id'):
            matches[ident]['originalProjectId' if original_job.get('number') else 'originalJobId']=original_job['id']
    result={'updatedAt':now,'sourceUpdatedAt':datetime.fromtimestamp(source.stat().st_mtime,timezone.utc).isoformat() if source.exists() else None,
        'asOf':datetime.fromtimestamp(source.stat().st_mtime,timezone.utc).isoformat() if source.exists() else None,
        'writer':'Existing scorecard warranty-callback matcher; projected by existing Parking Ingest','docs':matches,
        'sourceAvailable':source.exists(),'byTech':list(tech_summary.values()),'techSource':'Scorecard actual work timesheets in the matcher quarter; material cost is not allocated to technicians',
        'method':'Quarter costs/hours copied, never recomputed. No recorded quarter cost is not zero. Days after original uses recorded completion and first callback work dates only.'}
    write(root/'boards/maint/callback-matches27.json',result)
    return {'jobs':len(jobs),'quarterCallbacks':len(matches),'sourceAvailable':source.exists()}

if __name__=='__main__':
    root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    print(json.dumps(run(root)))
