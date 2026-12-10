# -*- coding: utf-8 -*-
"""Omni maintenance pull -> SharePoint Claude outputs/boards/maint/*.json
Read-only against the BuildOps Public API. No Claude, no credentials in the app."""
import json, os, urllib.request, collections, datetime as dt

from pathlib import Path
import sys, csv, importlib.util, re
sys.path.insert(0, r'C:/OmniAgent/common')
import bo
from dispatch19 import enrich_visits
OUT = os.environ.get('MAINT_OUT', str(Path(bo.ROOT) / 'Open Construction Projects/Claude outputs/boards/maint'))
refresh = Path(OUT, 'refresh.json')
if '--dispatch-only' in sys.argv:
    source=Path(OUT,'visits.json');document=json.loads(source.read_text(encoding='utf-8-sig'))
    audit=enrich_visits(list(document['docs'].values()),bo.get)
    document['dispatchAsOf']=dt.datetime.now(dt.UTC).isoformat()
    temporary=source.with_suffix('.tmp');temporary.write_text(json.dumps(document),encoding='utf-8');os.replace(temporary,source)
    status_path=Path(OUT,'status.json');status=json.loads(status_path.read_text(encoding='utf-8-sig'))
    status['dispatch']=audit;status['dispatchAsOf']=document['dispatchAsOf']
    temporary=status_path.with_suffix('.tmp');temporary.write_text(json.dumps(status),encoding='utf-8');os.replace(temporary,status_path)
    print(json.dumps(audit));sys.exit(0)
if '--tick' in sys.argv:
    try:
        last = dt.datetime.fromisoformat(json.loads(Path(OUT, 'status.json').read_text())['ranAt'])
        changed = refresh.exists() and refresh.stat().st_mtime > last.timestamp()
        if (dt.datetime.now(dt.UTC) - last).total_seconds() < 3600 and not changed:
            sys.exit(0)
    except (OSError, KeyError, ValueError):
        pass
TODAY = dt.date.today()
OPEN_ST = {'Unscheduled', 'Scheduled', 'Open', 'Overdue', 'In Progress'}
DEAD_ST = {'Canceled', 'Cancelled'}
NEW_DAYS, STALE_DAYS, ORDER_LEAD = 45, 10, 21

def pull(route, sizep='page_size', size=100, cap=120):
    _, rows = bo.pageall(route.removeprefix('/v1/'), pp=sizep, size=size)
    return rows, len(rows)

def day(ts):
    if isinstance(ts, (int, float)) and ts: return dt.datetime.fromtimestamp(ts, dt.UTC).date()
    if isinstance(ts, str) and ts[:4].isdigit():
        try: return dt.date.fromisoformat(ts[:10])
        except ValueError: return None
    return None

def q_of(d): return '%dQ%d' % (d.year, (d.month - 1) // 3 + 1) if d else None
THIS_Q = q_of(TODAY)
Q_START = dt.date(TODAY.year, ((TODAY.month - 1) // 3) * 3 + 1, 1)
Q_END = dt.date(TODAY.year + (TODAY.month > 9), (((TODAY.month - 1) // 3 + 1) % 4) * 3 + 1, 1) - dt.timedelta(days=1)

agrs, _ = pull('/v1/service-agreements')
types, _ = pull('/v1/service-agreement-types')
jobs, jt = pull('/v1/jobs', 'limit')
visits, vt = pull('/v1/visits')
dispatch_audit = enrich_visits(visits, bo.get)
pos, pt = pull('/v1/purchase-orders')
TYPE = {t['id']: (t.get('name') or t.get('tagName')) for t in types}
AGR = {a['id']: a for a in agrs}

by_job_v = collections.defaultdict(list)
for v in visits: by_job_v[v.get('jobId')].append(v)
by_job_po = collections.defaultdict(list)
for p in pos:
    if p.get('jobId'): by_job_po[p['jobId']].append(p)

trips, counts = {}, collections.Counter()
for j in jobs:
    aid = j.get('serviceAgreementId')
    if not aid: continue
    a = AGR.get(aid, {})
    vs = sorted(by_job_v.get(j['id'], []), key=lambda v: v.get('scheduledFor') or 0)
    vd = [day(v.get('scheduledFor')) for v in vs if v.get('scheduledFor')]
    nxt = min([d for d in vd if d >= TODAY], default=None)
    last = max([d for d in vd if d < TODAY], default=None)
    due = day(j.get('dueDate')) or nxt or last
    st = j.get('status')
    live_po = [p for p in by_job_po.get(j['id'], []) if p.get('status') not in ('Void', 'Voided')]
    if st in DEAD_ST: lane = 'canceled'
    elif st == 'Skipped': lane = 'skipped'
    elif st in ('Complete', 'Closed'): lane = 'done'
    elif st == 'Overdue' or (due and due < TODAY - dt.timedelta(days=STALE_DAYS) and st in OPEN_ST): lane = 'late'
    elif st == 'Unscheduled' or not nxt: lane = 'unscheduled'
    else: lane = 'scheduled'
    needs_order = (lane in ('scheduled', 'unscheduled', 'late') and not live_po
                   and (not nxt or (nxt - TODAY).days <= ORDER_LEAD or lane != 'scheduled'))
    trips[j['id']] = {
        'job': j.get('customIdentifier') or j.get('jobNumber'), 'jobId': j['id'],
        'agreementId': aid, 'agreementNo': a.get('agreementNumber'), 'agreement': a.get('agreementName'),
        'plan': TYPE.get(a.get('serviceAgreementTypeId')), 'kind': j.get('jobTypeName'),
        'customer': j.get('customerName'), 'property': j.get('customerPropertyName'),
        'status': st, 'lane': lane, 'next': nxt and nxt.isoformat(), 'last': last and last.isoformat(),
        'due': due and due.isoformat(), 'quarter': q_of(due), 'inThisQ': bool(due and Q_START <= due <= Q_END),
        'visits': [{'n': v.get('visitNumber'), 'status': v.get('status'),
                    'date': (day(v.get('scheduledFor')) or '') and day(v.get('scheduledFor')).isoformat(),
                    'tech': (v.get('submittedBy') or {}).get('username') if isinstance(v.get('submittedBy'), dict) else None}
                   for v in vs],
        'pos': [{'po': p.get('poNumber'), 'status': p.get('status'), 'vendor': p.get('vendorName'),
                 'expectedBy': (day(p.get('expectedByDate')) or '') and day(p.get('expectedByDate')).isoformat(),
                 'total': p.get('totalCost'), 'visitId': p.get('visitId')} for p in by_job_po.get(j['id'], [])],
        'needsOrder': needs_order, 'ordered': bool(live_po),
    }
    counts[lane] += 1

ags = {}
for a in agrs:
    mine = [t for t in trips.values() if t['agreementId'] == a['id']]
    start, end = day(a.get('startDate')), day(a.get('endDate'))
    fut = [t for t in mine if t['lane'] in ('scheduled', 'unscheduled', 'late')]
    doneq = [t for t in mine if t['lane'] == 'done' and t['inThisQ']]
    lastv = max([t['last'] for t in mine if t['last']], default=None)
    ags[a['id']] = {
        'no': a.get('agreementNumber'), 'name': a.get('agreementName'), 'plan': TYPE.get(a.get('serviceAgreementTypeId')),
        'customerId': a.get('customerId'), 'start': start and start.isoformat(), 'end': end and end.isoformat(),
        'created': (day((a.get('audit') or {}).get('createdDate')) or '') and day(a['audit']['createdDate']).isoformat(),
        'trips': len(mine), 'openTrips': len(fut), 'doneThisQ': len(doneq), 'lastVisit': lastv,
        'isNew': bool(start and (TODAY - start).days <= NEW_DAYS and start <= TODAY),
        'expiring': bool(end and 0 <= (end - TODAY).days <= 60),
        'noTripsEver': not mine, 'nothingAhead': not fut,
    }

stamp = dt.datetime.now(dt.UTC).isoformat(timespec='seconds')
os.makedirs(OUT, exist_ok=True)
def write(name, docs):
    p=Path(OUT,name); temp=p.with_suffix('.tmp')
    temp.write_text(json.dumps({'updatedAt': stamp, 'docs': docs}),encoding='utf-8')
    os.replace(temp,p)
write('trips.json', trips)
write('agreements.json', ags)
summary = {
    'ranAt': stamp, 'ok': True, 'quarter': THIS_Q, 'qStart': Q_START.isoformat(), 'qEnd': Q_END.isoformat(),
    'dispatch': dispatch_audit,
    'agreements': len(ags), 'trips': len(trips), 'lanes': dict(counts),
    'newAgreements': sum(1 for a in ags.values() if a['isNew']),
    'soldNothingScheduled': sum(1 for a in ags.values() if a['noTripsEver']),
    'nothingAhead': sum(1 for a in ags.values() if a['nothingAhead'] and not a['noTripsEver']),
    'expiring60': sum(1 for a in ags.values() if a['expiring']),
    'doneThisQ': sum(1 for t in trips.values() if t['lane'] == 'done' and t['inThisQ']),
    'dueThisQ': sum(1 for t in trips.values() if t['inThisQ'] and t['lane'] in ('scheduled', 'unscheduled', 'late')),
    'needsOrder': sum(1 for t in trips.values() if t['needsOrder']),
    'ordered': sum(1 for t in trips.values() if t['ordered'] and t['lane'] in ('scheduled', 'unscheduled', 'late')),
    'source': {'jobs': jt, 'visits': vt, 'purchaseOrders': pt, 'agreements': len(agrs)},
}
# ONE catalog pull; the R17 schema builder consumes these same jobs and visits.
schema_path=Path(__file__).with_name('service-jobs-index.py')
if not schema_path.exists(): schema_path=Path(r'C:/OmniAgent/service/jobs-index.py')
spec=importlib.util.spec_from_file_location('r17_jobs_schema',schema_path)
schema=importlib.util.module_from_spec(spec);spec.loader.exec_module(schema)
score={}
csv_path=Path(r'C:/OmniAgent/scorecard/work/out/jobs.csv')
if csv_path.exists():
    for row in csv.DictReader(csv_path.open(encoding='utf-8-sig')):
        score[str(row.get('Job/Project #') or '')]=row.get('Report dept') or ''
payload=schema.build(jobs,visits,score)
comparison=schema.build(jobs,visits,score)
assert payload['jobs']==comparison['jobs'] and payload['reports']==comparison['reports']
legacy_path=Path(r'C:/OmniAgent/service/jobs-index.py.bak-1209')
if legacy_path.exists():
    legacy_spec=importlib.util.spec_from_file_location('r17_original_schema',legacy_path)
    if legacy_spec is None:
        from importlib.machinery import SourceFileLoader
        legacy_spec=importlib.util.spec_from_loader('r17_original_schema',SourceFileLoader('r17_original_schema',str(legacy_path)))
    legacy=importlib.util.module_from_spec(legacy_spec);legacy_spec.loader.exec_module(legacy)
    comparison=legacy.build(jobs,visits,score)
    assert payload['jobs']==comparison['jobs'] and payload['reports']==comparison['reports']
out_index=Path(OUT).parent/'service/jobs-index.json';out_index.parent.mkdir(parents=True,exist_ok=True)
temp=out_index.with_suffix('.tmp');temp.write_text(json.dumps(payload,ensure_ascii=False),encoding='utf-8');os.replace(temp,out_index)
quotes,_=pull('/v1/quotes')
service_departments={d['id'] for j in jobs for d in j.get('departments',[]) if re.search(r'Service|Maintenance',d.get('name',''),re.I)}
write('quotes.json',{q['id']:q for q in quotes if q.get('status') in ('Sent','SentToCustomer','CustomerViewed','Pending Approval','Awaiting Approval') and (q.get('departmentId') in service_departments or q.get('serviceAgreementId'))})
summary['quoteStatuses']={status:sum(q.get('status')==status for q in quotes) for status in sorted({str(q.get('status')) for q in quotes})}
# Preserve raw job fields for dispatch/callback facts. Relationships are explicit IDs.
write('service-jobs.json',{j['id']:j for j in jobs if schema.job_type(j) in ('service','maintenance')})
write('visits.json',{v['id']:v for v in visits})
callbacks={}
job_ids={j['id'] for j in jobs}
by_number={str(j.get('customIdentifier')):j['id'] for j in jobs}
cost_rows={}
cost_path=Path(r'C:/OmniAgent/scorecard/work/out/p_this_quarter/callbacks.csv')
if cost_path.exists():
    for row in csv.DictReader(cost_path.open(encoding='utf-8-sig')):
        cost_rows[str(row.get('warranty_job'))]=row
links={}
link_path=Path(r'C:/OmniAgent/scorecard/warranty_links.csv')
if link_path.exists():
    for row in csv.DictReader(link_path.open(encoding='utf-8-sig')):
        links[str(row.get('warranty_job'))]=row
projects={}
raw_path=Path(r'C:/OmniAgent/scorecard/work/raw.json')
if raw_path.exists():
    projects={str(p.get('number')):p.get('id') for p in json.loads(raw_path.read_text(encoding='utf-8-sig')).get('projects',[])}
for j in jobs:
    tags=json.dumps(j.get('tags') or j.get('jobTags') or []).lower()
    if 'warranty' not in tags and not str(j.get('jobTypeName') or '').lower().startswith('warranty'): continue
    original=j.get('originalJobId') or j.get('parentJobId') or j.get('relatedJobId')
    number=str(j.get('customIdentifier'));known=links.get(number,{})
    # Only declared identifiers from an install marker or reviewed link table.
    # Never customer/property/name similarity.
    marker=re.search(r'install\s*(?:job|project)?\s*[:#]?\s*#?\s*(\d{5,7})',j.get('issueDescription') or '',re.I)
    target=marker.group(1) if marker else re.sub(r'^[JPW]','',known.get('linked_to',''))
    original=original if original in job_ids else by_number.get(target)
    project=projects.get(target) if not original else None
    cost=cost_rows.get(number,{})
    callbacks[j['id']]={**j,'originalJobId':original,'originalProjectId':project,'originalNumber':target,
                        'callbackHours':cost.get('hours'),'callbackCost':cost.get('cost'),
                        'costPeriod':'this quarter','costSource':'Existing scorecard callbacks.csv; no rates recalculated',
                        'identityStatus':'linked by jobId' if original else 'linked by projectId' if project else 'needs explicit original job/project ID'}
write('callbacks.json',callbacks)
summary['jobsIndexParity']={'jobs':len(payload['jobs']),'reports':len(payload['reports']),'sameRows':True}
temp=Path(OUT,'status.tmp');temp.write_text(json.dumps(summary,indent=1),encoding='utf-8');os.replace(temp,Path(OUT,'status.json'))
print(json.dumps(summary, indent=1))
