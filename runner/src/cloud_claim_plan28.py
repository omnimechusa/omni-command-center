"""Read-only plan for claims: actual rule binding, truthful source fail-open."""
import copy,datetime as dt
def resolve(config,source,now,applicable):
    local=now.astimezone(dt.timezone.utc);source=source if isinstance(source,dict) else {}
    try:
        checked=dt.datetime.fromisoformat(source['checked_at'].replace('Z','+00:00'))
        fresh=checked.tzinfo is not None and 0<=(local-checked).total_seconds()<7200
    except (KeyError,TypeError,ValueError,AttributeError):fresh=False
    bound=source.get('date')==now.date().isoformat() and source.get('jobListSHA256')==config['jobListSHA256']
    source_jobs=source.get('jobs');source_jobs=source_jobs if isinstance(source_jobs,list) else []
    rows={}
    for row in source_jobs:
        if not isinstance(row,dict) or not isinstance(row.get('shift'),str) or not isinstance(row.get('job'),str):continue
        key=(row['shift'],row['job'])
        rows[key]={'blocked':True} if key in rows else row
    jobs=[]
    for original in config['jobs']:
        if not applicable(original,now):continue
        job=copy.deepcopy(original);old=rows.get((job['shift'],job['job']),{})
        empty=fresh and bound and old.get('has_work') is False and old.get('blocked') is not True
        job.update(has_work=not empty,blocked=not(fresh and bound),reason='fresh_bound_no_source_work' if empty else 'actual_source_work_or_missing_stale_fail_open',sourcePlanCheckedAt=source.get('checked_at'))
        jobs.append(job)
    return {'date':now.date().isoformat(),'checked_at':now.isoformat(),'serverPlanGeneratedAt':now.isoformat(),'sourcePlanCheckedAt':source.get('checked_at'),'sourcePlanFresh':fresh,'sourcePlanBoundToCurrentJOBLIST':bound,'jobListSHA256':config['jobListSHA256'],'shifts':config['shifts'],'jobs':jobs}
