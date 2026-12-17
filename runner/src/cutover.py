"""Conditional three-clean-live-day decision; never edits central JOB LIST."""
from datetime import datetime,timedelta,timezone
from consumer28 import SLOTS, canonical, occurrence, latest, all_events
from journal import PT


def readiness(document,job,now=None):
    name=canonical(job)
    if name not in SLOTS:raise ValueError('unknown_fixed_job')
    local=(now or datetime.now(timezone.utc)).astimezone(PT)
    days=[];cursor=local.date()
    while len(days)<3:
        if name=='ideas-judgment-r27' or cursor.weekday()<5:days.append(cursor.isoformat())
        cursor-=timedelta(days=1)
    clean=[];blockers=[]
    for day in days:
        okay=True
        for slot in SLOTS[name].values():
            key=occurrence(name,day,slot=slot)
            row=latest(document,key)
            failed=any(r.get('occurrence')==key and r.get('status') in ('failed','handoff') for r in all_events(document))
            if not row or row.get('owner')!='pc-codex' or row.get('status')!='done' or row.get('liveVerified') is not True or failed:
                okay=False;blockers.append(key+':not_clean_verified_live')
        if okay:clean.append(day)
    return {'job':name,'cleanLiveDates':clean,'requiredDates':days,'eligible':len(clean)==3,
            'blockers':blockers,'extraHumanApprovalRequired':False,'jobListEdited':False}
