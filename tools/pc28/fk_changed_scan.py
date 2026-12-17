"""fk_changed_scan.py - what the 5:33 AM Field Knowledge sync needs to look at (card field-knowledge-change-scan, CARD-JOBS-2026-11-21).
Read-only except Field Knowledge\\_system\\changed.json. Digests live in Field Knowledge\\Jobs\\<job#> <name> - Field Digest.md
(SYNC-PROCEDURE.md step 3), matched by job number only.
- newJobs: job folders (2xxxx / 9xxxxxx) under Open Construction Projects with no digest
- changed: {job folder: [relpaths]} field folders at any depth (Project Manual / Job Manual / Controls Manuals / Safety / KPI Reports) newer than that job's digest; also explicitly job-numbered field files still in Bidding Jobs
- inbox:   Field Knowledge\\Inbox items modified since the last scan (first run: since the newest _system\\runs log)
--dry-run prints the JSON and writes nothing. Task: "OmniAgent FK change scan" daily 5:15 AM."""
import os, re, sys, json, datetime
from zoneinfo import ZoneInfo

PT = ZoneInfo('America/Los_Angeles')
DOCS = os.path.join(os.path.expanduser('~'), 'Omni Mechanical Inc', 'OmniMech - Documents')
JOBS_ROOT = os.path.join(DOCS, 'Open Construction Projects')
FK = os.path.join(DOCS, 'Field Information', 'Field Knowledge')
DIGESTS = os.path.join(FK, 'Jobs')
INBOX = os.path.join(FK, 'Inbox')
RUNS = os.path.join(FK, '_system', 'runs')
OUT = os.path.join(FK, '_system', 'changed.json')
WATCH = ('Project Manual', 'Job Manual', 'Safety', 'KPI Reports')
FIELD_FOLDERS = {x.casefold() for x in WATCH} | {'controls manuals'}
SKIP = {'quotes', 'proposals and change orders', 'change orders', 'receipts and packers', 'bidding jobs', 'accounting', 'admin', 'hr'}
JOBNUM = re.compile(r'^(2\d{4}|9\d{6})(?!\d)')
LOG = r'C:\OmniAgent\logs\fk-change-scan.log'


def skip(name):
    n = name.lower()
    return n in SKIP or name.startswith('_') or n.startswith('claude outputs')


def iso(ts): return datetime.datetime.fromtimestamp(ts, PT).isoformat(timespec='seconds')


def field_files(base):
    """Find field folders at any depth, including packages still under Bidding Jobs."""
    for root, dirs, files in os.walk(base):
        dirs[:] = [d for d in dirs if not skip(d)]
        relative = os.path.relpath(root, base).replace('\\', '/').split('/')
        if not any(part.casefold() in FIELD_FOLDERS for part in relative): continue
        for name in files:
            yield os.path.join(root, name)


def bidding_changes(base, digests):
    """Only include explicitly numbered files for existing active-job digests."""
    result = {}
    for path in field_files(base):
        match = JOBNUM.match(os.path.basename(path))
        if not match or match.group(1) not in digests: continue
        num = match.group(1)
        try:
            if os.path.getmtime(path) > digests[num]:
                result.setdefault(num, []).append('Bidding Jobs/' + os.path.relpath(path, base).replace('\\', '/'))
        except OSError: pass
    return result


def main(dry):
    now = datetime.datetime.now(PT)
    digests = {}
    for f in os.listdir(DIGESTS):
        m = JOBNUM.match(f)
        if m and f.lower().endswith('field digest.md'):
            p = os.path.join(DIGESTS, f); digests[m.group(1)] = max(digests.get(m.group(1), 0), os.path.getmtime(p))
    new_jobs, changed, njobs = [], {}, 0
    for d in sorted(os.listdir(JOBS_ROOT)):
        full = os.path.join(JOBS_ROOT, d)
        m = JOBNUM.match(d)
        if not m or skip(d) or not os.path.isdir(full): continue
        njobs += 1
        num = m.group(1)
        if num not in digests:
            new_jobs.append(d); continue
        dt = digests[num]; hits = []
        for p in field_files(full):
            try:
                if os.path.getmtime(p) > dt: hits.append(os.path.relpath(p, full).replace('\\', '/'))
            except OSError: pass
        if hits: changed[d] = sorted(hits)
    external = bidding_changes(os.path.join(DOCS, 'Bidding Jobs'), digests)
    for d in sorted(os.listdir(JOBS_ROOT)):
        m = JOBNUM.match(d)
        if m and m.group(1) in external and os.path.isdir(os.path.join(JOBS_ROOT,d)):
            changed[d] = sorted(set(changed.get(d, []) + external[m.group(1)]))
    prev = None
    try: prev = json.load(open(OUT, encoding='utf-8')).get('asOf')
    except Exception: pass
    if prev:
        since = datetime.datetime.fromisoformat(prev).timestamp(); since_src = 'last scan'
    else:
        logs = [os.path.join(RUNS, f) for f in os.listdir(RUNS)] if os.path.isdir(RUNS) else []
        since = max((os.path.getmtime(p) for p in logs), default=0); since_src = 'newest sync log'
    inbox = []
    for root, dirs, files in os.walk(INBOX):
        dirs[:] = [x for x in dirs if not x.startswith('_')]
        for fn in files:
            p = os.path.join(root, fn)
            if os.path.getmtime(p) > since: inbox.append(os.path.relpath(p, INBOX).replace('\\', '/'))
    out = {'asOf': now.isoformat(timespec='seconds'), 'jobFolders': njobs, 'digests': len(digests), 'inboxSince': iso(since) if since else None,
           'inboxSinceSource': since_src, 'newJobs': new_jobs, 'changed': changed, 'inbox': sorted(inbox)}
    summary = 'jobs %d, digests %d, newJobs %d, changed %d jobs / %d files, inbox %d' % (
        njobs, len(digests), len(new_jobs), len(changed), sum(len(v) for v in changed.values()), len(inbox))
    if dry:
        print(json.dumps(out, indent=1, ensure_ascii=False)); print(summary); return 0
    tmp = OUT + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(out, f, indent=1, ensure_ascii=False)
    os.replace(tmp, OUT)
    line = now.strftime('%Y-%m-%d %H:%M') + ' ' + summary
    print(line)
    with open(LOG, 'a', encoding='utf-8') as f: f.write(line + '\n')
    return 0


if __name__ == '__main__':
    try: sys.exit(main('--dry-run' in sys.argv))
    except Exception as e:
        msg = datetime.datetime.now(PT).strftime('%Y-%m-%d %H:%M') + ' ERROR ' + repr(e)[:300]
        print(msg)
        try:
            with open(LOG, 'a', encoding='utf-8') as f: f.write(msg + '\n')
        except Exception: pass
        sys.exit(1)
