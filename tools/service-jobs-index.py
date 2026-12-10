"""Daily BuildOps GET-only export. Uses the existing OmniAgent helper/credentials.
No photos are copied. Run with the existing PC Python, without -I.
"""
import csv
import datetime as dt
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, r'C:\OmniAgent\common')
import bo


def job_type(job):
    department = (job.get('departments') or [{}])[0].get('name') or ''
    name = job.get('jobTypeName') or ''
    agreement = bool(job.get('serviceAgreementId')) or 'Maintenance Member' in name or department == 'Maintenance' or 'On Maintenance' in name
    if agreement:
        return 'maintenance'
    return 'service' if 'Service' in department or not department else 'construction'


def build(jobs, visits, scorecard):
    by_job = {}
    for visit in visits:
        by_job.setdefault(visit.get('jobId'), []).append(visit)
    result, reports = [], []
    for job in jobs:
        number = str(job.get('customIdentifier') or '')
        if not number or not job.get('id'):
            continue
        department = scorecard.get(number) or (job.get('departments') or [{}])[0].get('name') or ''
        item = dict(jobNumber=number, jobId=job['id'], projectId=job.get('projectId'), department=department,
                    jobType=job_type(job), buildOpsJobType=job.get('jobTypeName'), customer=job.get('customerName'),
                    property=job.get('customerPropertyName'), visitDates=[], reportIds=[])
        for visit in by_job.get(job['id'], []):
            stamp = visit.get('startTime') or visit.get('scheduledFor') or visit.get('submittedDate') or ''
            if isinstance(stamp,(int,float)):
                stamp = dt.datetime.fromtimestamp(stamp / (1000 if stamp > 1e11 else 1), dt.timezone.utc).astimezone(__import__('zoneinfo').ZoneInfo('America/Los_Angeles')).isoformat()
            day = str(stamp)[:10]
            if day:
                item['visitDates'].append(day)
            if visit.get('id'):
                item['reportIds'].append(visit['id'])
            text = visit.get('technicianReport') or visit.get('notes') or ''
            url = visit.get('techReport') or ''
            if text or url:
                reports.append(dict(id=visit.get('id'),jobId=job['id'],jobNumber=number,date=day,
                                    author=visit.get('technicianName') or visit.get('submittedBy') or '',text=text if isinstance(text,str) else json.dumps(text),url=url,kind='visit'))
        item['visitDates'] = sorted(set(item['visitDates']))
        result.append(item)
    return dict(updatedAt=dt.datetime.now(dt.timezone.utc).isoformat(),source='BuildOps Public API (GET only)',jobs=result,reports=reports)


def main():
    _, jobs = bo.pageall('jobs', pp='limit')
    _, visits = bo.pageall('visits')
    scorecard = {}
    csv_path = Path(r'C:\OmniAgent\scorecard\work\out\jobs.csv')
    if csv_path.exists():
        for row in csv.DictReader(csv_path.open(encoding='utf-8-sig')):
            scorecard[str(row.get('Job/Project #') or '')] = row.get('Report dept') or ''
    payload = build(jobs, visits, scorecard)
    out = Path(bo.ROOT) / 'Open Construction Projects/Claude outputs/boards/service/jobs-index.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    temp = out.with_suffix('.tmp')
    temp.write_text(json.dumps(payload,ensure_ascii=False),encoding='utf-8')
    os.replace(temp,out)
    print(json.dumps(dict(jobs=len(payload['jobs']),visits=len(visits),reports=len(payload['reports']),updatedAt=payload['updatedAt'])))


if __name__ == '__main__':
    main()
