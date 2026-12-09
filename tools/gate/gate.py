"""ORG-059 deterministic gate. No model calls, CLI launches, sends, or BuildOps writes.

Work-file fallback only: never starts Claude or calls an Anthropic endpoint.
Missing data is BLOCKED and publishes has_work=true so Claude cannot skip it.
"""
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
import msvcrt
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
AGENT = Path('C:/OmniAgent')
ROOT = Path(os.environ.get('OMNI_SYNC_ROOT') or Path.home() / 'Omni Mechanical Inc/OmniMech - Documents')
OUTPUT = ROOT / 'Open Construction Projects/Claude outputs'
BOARDS = OUTPUT / 'boards'
PT = ZoneInfo('America/Los_Angeles')


class Blocked(Exception):
    """Only fixed/sanitized operational messages may reach gate.log."""


def read(path):
    try:
        return json.loads(Path(path).read_text(encoding='utf-8-sig'))
    except (OSError, ValueError, TypeError):
        raise Blocked('source_missing_or_invalid') from None


def save(path, value):
    path = Path(path)
    fd, temporary = tempfile.mkstemp(dir=path.parent, prefix='gate-', suffix='.tmp')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            json.dump(value, stream, ensure_ascii=False, indent=2)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, default=str).encode()).hexdigest()


def docs(path):
    value = read(path)
    if not isinstance(value, dict) or not isinstance(value.get('docs'), dict):
        raise Blocked('collection_shape_invalid')
    return {key: row for key, row in value['docs'].items()
            if isinstance(row, dict) and not row.get('_deleted') and not row.get('_mergedInto')}


def module(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    if not spec or not spec.loader:
        raise Blocked('existing_helper_missing')
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def files(paths):
    """Metadata-only walk; os.walk errors must block rather than erase a baseline."""
    if not paths:
        raise Blocked('source_paths_not_configured')
    result = {}
    def fail(_):
        raise Blocked('source_walk_failed')
    for value in paths:
        path = Path(value)
        if not path.exists():
            raise Blocked('source_path_missing')
        if path.is_file():
            entries = [path]
        else:
            entries = []
            for folder, _, names in os.walk(path, onerror=fail):
                entries.extend(Path(folder) / name for name in names
                               if not name.startswith('~$') and name.lower() not in ('desktop.ini','thumbs.db'))
        for item in entries:
            stat = item.stat()
            result[str(item)] = [stat.st_size, stat.st_mtime_ns]
    return result


def changed(current, previous):
    return [key for key, value in current.items() if previous.get(key) != value]


def item(kind, key, version):
    # Work-list IDs and versions stay private. Gate.log stores only a count/hash.
    return {'kind': kind, 'id': str(key), 'version': version}


def bidboard(cfg, previous):
    """Refresh scan in dry-run/Graph mode, avoiding scan.py's normal bidmail tail."""
    env = {**os.environ, 'MAIL_BACKEND':'graph', 'PYTHONIOENCODING':'utf-8'}
    try:
        run = subprocess.run([sys.executable, '-X', 'utf8', str(AGENT / 'bidboard/scan.py'), '--dry-run'],
                             cwd=AGENT / 'bidboard', env=env, capture_output=True, text=True,
                             timeout=600, creationflags=subprocess.CREATE_NO_WINDOW)
        if run.returncode:
            raise Blocked('bid_scan_failed')
        plan = json.loads(run.stdout)
    except (subprocess.TimeoutExpired, ValueError, OSError):
        raise Blocked('bid_scan_failed') from None
    if plan.get('problems') or not plan.get('outlookAvailable'):
        raise Blocked('bid_scan_incomplete')
    person = plan.get('people', {}).get('tom')
    if not isinstance(person, dict):
        raise Blocked('bid_scan_tom_missing')
    work = []
    for key in ('new', 'vanished', 'dateMismatch'):
        for row in person.get('folders', {}).get(key, []):
            work.append(item('bid_' + key, row.get('bid_id') or row.get('name') or row.get('sp_name'), digest(row)))
    for row in person.get('duePush', []):
        work.append(item('bid_due_change', row.get('bid_id'), digest(row)))
    # Detect board changes separately from scan counts; counts miss edited bids.
    bids = docs(BOARDS / 'proposal/bids.json')
    current = {key:digest(row) for key,row in bids.items() if str(row.get('estimator','')).lower() == 'tom'}
    if 'bids' in previous:
        work += [item('bid_changed',key,current[key]) for key in changed(current,previous['bids'])]
    for name, status in (('filing','ready'),('crm','approved')):
        for key,row in docs(BOARDS / ('proposal/' + name + '.json')).items():
            if str(row.get('estimator','')).lower() == 'tom' and row.get('status') == status and not (name == 'crm' and row.get('writes')):
                work.append(item(name,key,digest(row)))
    today = datetime.now(PT).date().isoformat()
    for key,row in docs(BOARDS / 'proposal/followups.json').items():
        if str(row.get('estimator','')).lower() != 'tom' or row.get('status') in ('closed','won','lost','skipped','cancelled'):
            continue
        if str(row.get('next_date',''))[:10] == today and str(row.get('snooze_until') or '')[:10] <= today:
            work.append(item('followup_due_today',key,digest(row)))
    return work, {'bids':current}


def closeout(cfg, previous):
    inbox = files(cfg.get('inbox_paths'))
    field = cfg.get('status_field')
    values = cfg.get('status_values')
    if not field or not values:
        raise Blocked('closeout_status_mapping_not_confirmed')
    bo = module(AGENT / 'common/bo.py', 'gate_existing_bo')
    status, rows = bo.pageall('jobs')
    if status != 200 or not isinstance(rows, list):
        raise Blocked('buildops_jobs_failed')
    current = {}
    for row in rows:
        if not row.get('id') or field not in row:
            raise Blocked('buildops_job_schema_changed')
        value = row[field]
        if isinstance(value, dict):
            value = value.get('name')
        if not isinstance(value, str):
            raise Blocked('buildops_status_schema_changed')
        current[str(row['id'])] = value
    work = []
    if 'jobs' in previous:
        accepted = {str(v).casefold() for v in values}
        work += [item('job_entered_closeout',key,current[key]) for key in changed(current,previous['jobs'])
                 if current[key].casefold() in accepted]
    if 'files' in previous:
        work += [item('closeout_file',key,inbox[key]) for key in changed(inbox,previous['files'])]
    return work, {'jobs':current, 'files':inbox}


def folder_sync(cfg, previous):
    # Reuse its established local filters and authenticated, read-only attachment helper.
    helper = module(AGENT / 'foldersync/folder_sync.py', 'gate_existing_folders')
    folders = {}
    for path in Path(helper.JOBS_ROOT).iterdir():
        match = helper.JOBNUM.match(path.name)
        if match and path.is_dir():
            folders.setdefault(match.group(1), []).append(path)
    if not folders:
        raise Blocked('job_folders_missing')
    response = helper.fetch_attachments(sorted(folders))
    if response.get('error') or response.get('errs') or set(response.get('out',{})) != set(folders):
        raise Blocked('attachment_listing_incomplete')
    work = []
    for number, paths in folders.items():
        have = {}
        for attachment in response['out'][number]:
            for name in (attachment.get('name'),attachment.get('file'),attachment.get('orig')):
                if name:
                    have.setdefault(name.casefold(),set()).add(attachment.get('size'))
        local_names = set()
        for path in paths:
            # Walk independently first so access errors cannot look like an empty directory.
            files([str(path)])
            local = helper.local_files(str(path))
            for relative,name,size,_ in local:
                alternatives = [name.casefold()]
                if '/' in relative:
                    alternatives.append((relative.split('/')[0] + ' - ' + name).casefold())
                local_names.update(alternatives)
                sizes = set().union(*(have.get(key,set()) for key in alternatives))
                if not sizes or (None not in sizes and size not in sizes):
                    work.append(item('attachment_missing',number + '/' + relative,size))
            for relative in helper.kpi_dupes(local):
                work.append(item('kpi_duplicate',number + '/' + relative,'review_only'))
        for attachment in response['out'][number]:
            names = {str(attachment.get(key) or '').casefold() for key in ('name','file','orig')} - {''}
            if names and not names.intersection(local_names):
                work.append(item('attachment_remote_only',number + '/' + sorted(names)[0],attachment.get('size')))
    return work, {}


def systems(cfg, previous):
    work = [item('approved_systems_card',key,digest(row))
            for key,row in docs(BOARDS / 'content/findings.json').items() if row.get('status') == 'approved']
    return work, {}


def pricer(cfg, previous):
    current = files(cfg.get('source_paths'))
    work = [item('pricer_source_changed',key,current[key]) for key in changed(current,previous['files'])] if 'files' in previous else []
    return work, {'files':current}


def content(cfg, previous):
    work = []
    for key,row in docs(BOARDS / 'content/posts.json').items():
        status = str(row.get('status','')).casefold()
        if status in ('fix','needs fixes','needs-fixes','changes requested','approved','drafted on site') or row.get('tomNote') and status not in ('posted','skipped','cancelled'):
            if status != 'approved' or not row.get('scheduledIn'):
                work.append(item('content_fix_or_schedule',key,digest(row)))
    comments = docs(BOARDS / 'content/replies.json')
    for key,row in comments.items():
        if row.get('status') not in ('sent','done','skipped','cancelled'):
            work.append(item('content_comment',key,digest(row)))
    return work, {}


CHECKS = {'bidboard':bidboard,'closeout':closeout,'folder-sync':folder_sync,
          'systems':systems,'pricer':pricer,'content':content}
ITEM_CAP = 30
FRESH_SECONDS = 7200


@contextmanager
def lock(path):
    with path.open('a+b') as stream:
        stream.seek(0)
        try:
            msvcrt.locking(stream.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:
            raise Blocked('check_already_running') from None
        try:
            yield
        finally:
            stream.seek(0)
            msvcrt.locking(stream.fileno(),msvcrt.LK_UNLCK,1)


def run(name, cfg, observe=False, home=HERE, checker=None, work_dir=None):
    """Publish a capped work list, with fail-open output on every blocked check."""
    home = Path(home)
    work_dir = Path(work_dir) if work_dir is not None else OUTPUT / 'gate'
    home.mkdir(parents=True,exist_ok=True)
    event = {'at':datetime.now(PT).isoformat(timespec='seconds'), 'check':name,
             'mode':'observe' if observe else 'work-file'}
    code = 0
    try:
        with lock(home / (name + '.lock')):
            path = home / (name + '-state.json')
            state = read(path) if path.exists() else {}
            if state.get('fire_intent'):
                raise Blocked('legacy_fire_intent_needs_receipt_review')
            if cfg.get('mode','work-file') != 'work-file':
                raise Blocked('only_work_file_mode_is_supported')
            work, snapshot = (checker or CHECKS[name])(cfg,state.get('snapshot',{}))
            checked = datetime.now(timezone.utc)
            # Do not let a second check consume event-based changes before the
            # imminent Claude task reads them. Hold pending events for two hours.
            pending = state.get('pending_work',[])
            since = state.get('pending_since')
            if since:
                age = (checked - datetime.fromisoformat(since)).total_seconds()
                if 0 <= age < FRESH_SECONDS:
                    combined = {digest(row):row for row in pending + work}
                    work = list(combined.values())
            work.sort(key=lambda row:(row['kind'],row['id']))
            event.update(count=len(work),fingerprint=digest(work))
            event['status'] = ('work_detected_no_fire' if observe else 'work_file_written') if work else ('no_work' if state.get('initialized') else 'baseline')
            if not observe:
                work_dir.mkdir(parents=True,exist_ok=True)
                payload = {'checked_at':checked.isoformat(timespec='seconds'),
                           'has_work':bool(work),'items':work[:ITEM_CAP],
                           'item_count':len(work),'truncated':len(work)>ITEM_CAP,'complete':True}
                save(work_dir / (name + '.json'),payload)
                # Only consume source snapshots after publishing successfully.
                state.update(snapshot=snapshot,initialized=True,pending_work=work)
                if work:
                    # Retain the original window; repeated checks cannot extend it forever.
                    if not since or not 0 <= (checked-datetime.fromisoformat(since)).total_seconds() < FRESH_SECONDS:
                        state['pending_since'] = checked.isoformat()
                else:
                    state.pop('pending_since',None)
                save(path,state)
    except Blocked as error:
        event.update(status='blocked',reason=str(error))
        code = 2
    except BaseException as error:
        if isinstance(error,KeyboardInterrupt):
            raise
        event.update(status='blocked',reason='check_failed_' + type(error).__name__)
        code = 2
    if code and not observe:
        try:
            work_dir.mkdir(parents=True,exist_ok=True)
            # Unknown work MUST NOT be represented as an empty/no-work day.
            save(work_dir / (name + '.json'),{
                'checked_at':datetime.now(timezone.utc).isoformat(timespec='seconds'),
                'has_work':True,'items':[],'complete':False,'blocked':True,
                'error':event['reason']})
        except (OSError,Blocked):
            event['work_file_error'] = 'could_not_publish_fail_open_status'
    with (home / 'gate.log').open('a',encoding='utf-8') as stream:
        stream.write(json.dumps(event,separators=(',',':')) + '\n')
    print(json.dumps(event))
    return code


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',choices=list(CHECKS),required=True)
    parser.add_argument('--mode',choices=['work-file'],default='work-file')
    parser.add_argument('--observe',action='store_true',help='Diagnostic read/log only; do not publish files or consume snapshots.')
    args = parser.parse_args()
    try:
        config = read(HERE / 'config.json')
        settings = config['checks'][args.check]
        if not isinstance(settings,dict):
            raise ValueError()
    except (Blocked, KeyError, TypeError, ValueError):
        def missing_config(*_):
            raise Blocked('gate_configuration_missing_or_invalid')
        return run(args.check,{},observe=args.observe,checker=missing_config)
    return run(args.check,settings,observe=args.observe)


if __name__ == '__main__':
    raise SystemExit(main())
