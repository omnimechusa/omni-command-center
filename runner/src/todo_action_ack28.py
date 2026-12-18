"""Read-only, source-specific ACK for the existing Assistant ToDo actions Flow.

Integration: preflight -> mark_add_attempt (WAL BEFORE publishing ADD) ->
await_add -> publisher may consider COMPLETE under its own claim/CAS guards.
This module never publishes a request, invokes a Flow, or writes Graph.
An uncertain attempt is resume-only, including after timeout or process death.
"""
import base64
from datetime import datetime, timezone, timedelta
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.parse import quote, unquote_plus, urlsplit

from policy import Blocked
from storage import atomic, encoded, lock

FLOW = '3aa642ea-65a2-4505-84e7-5647ca10e043'
FLOW_BASE = '/providers/Microsoft.ProcessSimple/environments/Default-f84cdcfc-23df-4903-8720-565585fa7f8e/flows/' + FLOW
CONTENT_HOST = 'defaultf84cdcfc23df49038720565585fa7f.8e.environment.api.powerplatformusercontent.com'
WORKFLOW = 'c07c870f437c4da5b681f2d6be7ef722'
INSTALLED = Path('C:/OmniAgent/runner/src/todo_action_ack28.py')
LOCAL = Path('C:/OmniAgent/runner')
PREFIX = 'Shared Documents/Open Construction Projects/Claude outputs/'
ADD = 'Add_a_to-do_(V3)'
GET = 'Get_file_content'
MAX_WAIT = 239


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def utc(value):
    result = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if result.tzinfo is None:
        raise Blocked('todo_ack_timestamp_requires_zone')
    return result.astimezone(timezone.utc)


def identifier(value):
    if not isinstance(value, str):
        raise Blocked('todo_ack_identifier_missing')
    for _ in range(5):
        decoded = unquote_plus(value)
        if decoded == value:
            break
        value = decoded
    return value.lstrip('/')


def request(raw, path):
    if not isinstance(raw, bytes) or not 0 < len(raw) <= 65536:
        raise Blocked('todo_ack_request_bytes_required')
    if not re.fullmatch(r'assistant/todo-actions/[A-Za-z0-9_.-]+\.json', path):
        raise Blocked('todo_ack_request_path')
    try:
        value = json.loads(raw.decode('utf-8-sig'))
    except (ValueError, UnicodeError):
        raise Blocked('todo_ack_request_json') from None
    if not isinstance(value, dict) or value.get('action') != 'add' or set(value) - {'action', 'listId', 'title', 'due', 'owner', 'assignee', 'person'}:
        raise Blocked('todo_ack_add_only')
    if any(not isinstance(value.get(k), str) or not value[k].strip() for k in ('listId', 'title')):
        raise Blocked('todo_ack_add_fields')
    if 'due' in value and value['due'] is not None and not isinstance(value['due'], str):
        raise Blocked('todo_ack_due_invalid')
    if value.get('due'):
        try:
            datetime.fromisoformat(value['due'])
        except (ValueError, TypeError):
            raise Blocked('todo_ack_due_invalid') from None
    return value


def validate_definition(flow):
    """Bind the actual consumer seam, rather than relying on a display name."""
    try:
        props = flow['properties']; d = props['definition']; a = d['actions']
        trigger = d['triggers']['When_a_file_is_created_(properties_only)']
        add = a['Condition']['actions'][ADD]['inputs']
        valid = (props['state'] == 'Started'
            and trigger['inputs']['parameters']['folderPath'] == '/' + PREFIX + 'assistant/todo-actions'
            and a[GET]['inputs']['host']['operationId'] == 'GetFileContent'
            and a[GET]['inputs']['parameters']['id'] == "@triggerOutputs()?['body/{Identifier}']"
            and a['Req']['inputs'] == "@json(base64ToString(body('Get_file_content')?['$content']))"
            and add['host']['operationId'] == 'CreateToDoV3'
            and add['parameters']['body/title'] == "@string(outputs('Req')?['title'])"
            and "outputs('Req')?['listId']" in add['parameters']['folderId']
            and "outputs('Req')?['due']" in add['parameters']['body/dueDateTime/dateTime'])
        for action in (a[GET], a['Req'], a['Condition']['actions'][ADD]):
            config = action.get('runtimeConfiguration') or {}
            if config.get('secureData', {}).get('properties'):
                valid = False
        if not valid:
            raise Blocked('todo_ack_flow_contract_changed')
    except (KeyError, TypeError):
        raise Blocked('todo_ack_flow_contract_changed') from None


class PCReadOnly:
    """Only the installed worker; no worktree helper or inherited auth stdout."""
    def read(self, operation, *, timeout, **arguments):
        if not INSTALLED.is_file():
            raise Blocked('todo_ack_installed_helper_missing')
        try:
            result = subprocess.run([sys.executable, '-B', str(INSTALLED), '--worker'],
                input=encoded({'operation': operation, **arguments}), capture_output=True,
                timeout=timeout)
        except subprocess.TimeoutExpired:
            raise Blocked('todo_ack_source_deadline') from None
        if result.returncode:
            raise Blocked('todo_ack_source_unavailable')
        try:
            return json.loads(result.stdout.decode('utf-8'))
        except (ValueError, UnicodeError):
            raise Blocked('todo_ack_source_invalid_json') from None


class AddAck:
    def __init__(self, wal_root, provider=None, *, runtime_guard, progress=None,
                 seconds=210, clock=time.monotonic, sleep=time.sleep, now=None):
        self.root = Path(wal_root).resolve()
        if not self.root.is_relative_to(LOCAL.resolve()):
            raise Blocked('todo_ack_WAL_local_runner_only')
        if not callable(runtime_guard) or not 0 < seconds <= MAX_WAIT:
            raise Blocked('todo_ack_guard_and_bounded_budget_required')
        self.provider = provider or PCReadOnly(); self.guard = runtime_guard
        self.progress = progress; self.clock = clock; self.sleep = sleep
        self.now = now or (lambda: datetime.now(timezone.utc))
        self.deadline = clock() + seconds; self.seen = set(); self.sources = {}

    def check(self):
        self.guard()
        if self.clock() >= self.deadline:
            raise Blocked('todo_ack_deadline_no_complete_resume_only')

    def read(self, operation, **arguments):
        self.check()
        try:
            value = self.provider.read(operation, timeout=min(15, self.deadline-self.clock()), **arguments)
        except Blocked:
            raise
        except Exception:
            raise Blocked('todo_ack_source_unavailable') from None
        self.check()
        if not isinstance(value, dict):
            raise Blocked('todo_ack_source_shape')
        return value

    def observed(self, identity, value):
        """Only call AFTER response-specific validation, never on timer ticks."""
        key = sha(identity.encode() + b'\0' + encoded(value))
        self.sources[identity] = key
        if key not in self.seen:
            self.seen.add(key)
            if self.progress:
                self.progress(key)
        self.check()

    def file(self, value):
        # Canonical request identity also prevents formatting-only duplicate ADD.
        return self.root / (sha(encoded(value)) + '.json')

    def preflight(self, raw, path, *, since):
        value = request(raw, path); start = utc(since)
        if start > self.now() or self.now()-start > timedelta(minutes=10):
            raise Blocked('todo_ack_preflight_requires_fresh_start')
        flow = self.read('definition'); validate_definition(flow); self.observed('definition', flow)
        graph_list = self.read('list', list_id=value['listId'])
        if graph_list.get('id') != value['listId']:
            raise Blocked('todo_ack_list_source_mismatch')
        self.observed('list', graph_list)
        runs = self.runs(start)
        # Prove content-read availability before ADD: secureInputs/expired links
        # or an empty history cannot be silently treated as working ACK sources.
        if not runs:
            raise Blocked('todo_ack_content_source_not_proven')
        sample = self.read('snapshot', run_id=runs[0]['name'])
        self.validate_snapshot(sample, runs[0]['name'], require_source=True)
        self.observed('availability-snapshot', sample)
        previous = self.matches(runs, start-timedelta(seconds=30), raw, path)
        target = self.file(value)
        with lock(target.with_suffix('.lock')):
            if target.exists():
                state = json.loads(target.read_bytes())
                if state['requestSHA256'] != sha(raw) or state['requestPath'] != path:
                    raise Blocked('todo_ack_duplicate_request_identity')
            else:
                state = {'version': 1, 'flowId': FLOW, 'requestPath': path,
                    'requestSHA256': sha(raw), 'since': since,
                    'state': 'awaiting_ack' if previous else 'prepared',
                    'sourceSnapshots': dict(self.sources)}
                atomic(target, encoded(state))
        return {**state, 'resumeOnly': state['state'] != 'prepared'}

    def mark_add_attempt(self, ticket, raw):
        """Publisher must call BEFORE ADD write; never returns repeat permission."""
        value = request(raw, ticket['requestPath']); target = self.file(value)
        self.check()
        with lock(target.with_suffix('.lock')):
            state = json.loads(target.read_bytes())
            if state['state'] != 'prepared' or state['requestSHA256'] != sha(raw) or state['requestPath'] != ticket['requestPath']:
                raise Blocked('todo_ack_attempt_uncertain_no_reADD')
            state['state'] = 'awaiting_ack'; atomic(target, encoded(state))
        return state

    def runs(self, since):
        value = self.read('runs')
        rows = value.get('value')
        if not isinstance(rows, list) or len(rows) > 100:
            raise Blocked('todo_ack_history_shape')
        names = [r.get('name') for r in rows if isinstance(r, dict)]
        if len(names) != len(rows) or len(set(names)) != len(names):
            raise Blocked('todo_ack_duplicate_run_ids')
        times = []
        for row in rows:
            if not isinstance(row.get('name'), str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,128}', row['name']):
                raise Blocked('todo_ack_run_id')
            try:
                started = utc(row['properties']['startTime'])
            except (KeyError, ValueError, TypeError):
                raise Blocked('todo_ack_run_source_time') from None
            if started > self.now()+timedelta(seconds=30):
                raise Blocked('todo_ack_run_source_future')
            times.append(started)
        if times != sorted(times, reverse=True):
            raise Blocked('todo_ack_history_order_unproven')
        if value.get('nextLink') and (not rows or min(utc(r['properties']['startTime']) for r in rows) >= since):
            raise Blocked('todo_ack_history_coverage_incomplete')
        self.observed('runs', value)
        return rows

    @staticmethod
    def validate_snapshot(snapshot, run_id, require_source=False):
        if snapshot.get('runId') != run_id or not isinstance(snapshot.get('actions'), dict):
            raise Blocked('todo_ack_run_source_mismatch')
        get = snapshot['actions'].get(GET, {})
        if require_source or get.get('status') == 'Succeeded':
            try:
                if get['status'] != 'Succeeded' or not isinstance(get['inputs']['parameters']['id'], str):
                    raise ValueError()
                raw = base64.b64decode(get['outputs']['body']['$content'], validate=True)
                if not isinstance(json.loads(raw.decode('utf-8-sig')), dict):
                    raise ValueError()
            except (KeyError, ValueError, TypeError):
                raise Blocked('todo_ack_request_content_source_unavailable') from None

    def await_add(self, ticket, raw):
        expected = request(raw, ticket['requestPath']); target = self.file(expected)
        state = json.loads(target.read_bytes())
        if state['state'] not in ('awaiting_ack', 'verified') or state['requestSHA256'] != sha(raw) or state['requestPath'] != ticket['requestPath'] or state['flowId'] != FLOW:
            raise Blocked('todo_ack_no_matching_attempt')
        since = utc(state['since']) - timedelta(seconds=30)
        while True:
            matches = self.matches(self.runs(since), since, raw, ticket['requestPath'])
            if matches:
                run, snapshot = matches[0]; add = snapshot['actions'].get(ADD, {})
                if add.get('status') in ('Failed', 'Cancelled', 'TimedOut', 'Skipped'):
                    raise Blocked('todo_ack_ADD_not_succeeded_no_complete_no_reADD')
                if add.get('status') == 'Succeeded':
                    ack = self.confirm(run, snapshot, expected, state)
                    with lock(target.with_suffix('.lock')):
                        current = json.loads(target.read_bytes())
                        if current['requestSHA256'] != sha(raw):
                            raise Blocked('todo_ack_WAL_conflict')
                        if current.get('taskId') and current['taskId'] != ack['taskId']:
                            raise Blocked('todo_ack_task_id_changed_no_reADD')
                        self.check(); atomic(target, encoded(ack))
                    self.check()
                    return ack
            self.check(); self.sleep(min(2, max(0, self.deadline-self.clock())))

    def matches(self, runs, since, raw, path):
        matches = []; expected = request(raw, path)
        for run in runs:
            if utc(run['properties']['startTime']) < since:
                continue
            snapshot = self.read('snapshot', run_id=run['name'])
            self.validate_snapshot(snapshot, run['name'])
            actions = snapshot['actions']; get = actions.get(GET, {})
            if get.get('status') != 'Succeeded':
                continue
            source_id = identifier(get['inputs']['parameters']['id'])
            content = base64.b64decode(get['outputs']['body']['$content'], validate=True)
            if source_id != PREFIX + path:
                if sha(content) == sha(raw):
                    raise Blocked('todo_ack_same_request_wrong_path')
                continue
            if content != raw:
                raise Blocked('todo_ack_request_bytes_mismatch')
            req = actions.get('Req', {})
            if req.get('status') != 'Succeeded' or req.get('outputs') != expected:
                raise Blocked('todo_ack_Req_mismatch')
            self.observed('matched-request-'+run['name'], snapshot)
            matches.append((run, snapshot))
        if len(matches) > 1:
            raise Blocked('todo_ack_duplicate_matching_runs_no_reADD')
        return matches

    def confirm(self, run, snapshot, expected, state):
        actions = snapshot['actions']; add = actions[ADD]
        try:
            parameters = add['inputs']['parameters']; body = add['outputs']['body']
            task_id = body['id']
            valid = (isinstance(task_id, str) and bool(task_id)
                and parameters['folderId'] == expected['listId']
                and parameters['body/title'] == expected['title']
                and (parameters.get('body/dueDateTime/dateTime') or None) == (expected.get('due') or None))
            if not valid:
                raise ValueError()
        except (KeyError, TypeError, ValueError):
            raise Blocked('todo_ack_ADD_output_or_inputs_mismatch_no_reADD') from None
        # Preserve discovered side effects even if subsequent Graph GET/auth or
        # bookkeeping fails. This is evidence of ADD only, never a COMPLETE ACK.
        target = self.file(expected)
        with lock(target.with_suffix('.lock')):
            current = json.loads(target.read_bytes())
            prior_id = current.get('taskId') or current.get('observedAdd', {}).get('taskId')
            if current['requestSHA256'] != state['requestSHA256'] or prior_id and prior_id != task_id:
                raise Blocked('todo_ack_task_id_changed_no_reADD')
            current['observedAdd'] = {'runId': run['name'], 'taskId': task_id,
                'flowAddSucceeded': True, 'GraphTaskVerifiedByThisRead': False,
                'cleanupPending': actions.get('Move_file', {}).get('status') != 'Succeeded' or run['properties'].get('status') != 'Succeeded',
                'sourceSnapshots': dict(self.sources)}
            self.check(); atomic(target, encoded(current)); state = current
        task = self.read('task', list_id=expected['listId'], task_id=task_id)
        due = task.get('dueDateTime') or {}
        if not isinstance(due, dict) or not isinstance(due.get('dateTime') or '', str):
            raise Blocked('todo_ack_Graph_task_mismatch_no_complete_no_reADD')
        if task.get('id') != task_id or task.get('title') != expected['title'] or (due.get('dateTime') or '')[:10] != (expected.get('due') or '')[:10]:
            raise Blocked('todo_ack_Graph_task_mismatch_no_complete_no_reADD')
        self.observed('Graph-task-'+task_id, task)
        return {**state, 'state': 'verified', 'verified': True, 'runId': run['name'],
            'observedAdd': {**state['observedAdd'], 'GraphTaskVerifiedByThisRead': True},
            'addAction': ADD, 'taskId': task_id, 'listId': expected['listId'],
            'flowAddSucceeded': True, 'graphTaskMatched': True,
            'getContentSHA256': state['requestSHA256'],
            'createdTaskId': task_id, 'graphTaskId': task_id, 'flowRunId': run['name'],
            'cleanupPending': actions.get('Move_file', {}).get('status') != 'Succeeded' or run['properties'].get('status') != 'Succeeded',
            'observedAt': self.now().isoformat(), 'sourceSnapshots': dict(self.sources),
            'resumeOnly': True}


class HostAckProvider:
    """Publisher's available()/wait_for_add seam, constructed from final bytes.

    available() performs mandatory source preflight for EVERY ADD and records
    attempts BEFORE any shared ADD publication. It is idempotent on this object,
    not a repeat permission for another transaction. A new instance seeing an
    uncertain/verified attempt fails closed for explicit WAL reconciliation.
    Bind progress to WorkFence.completed_work('source_completed', digest).
    """
    def __init__(self, documents, wal_root, *, runtime_guard, progress=None,
                 provider=None, since=None, seconds=210, **clock_options):
        self.adds = {path: raw for path, raw in documents.items()
            if path.startswith('assistant/todo-actions/') and json.loads(raw.decode('utf-8-sig')).get('action') == 'add'}
        if not self.adds:
            raise Blocked('todo_ack_no_add_requests')
        self.session = AddAck(wal_root, provider, runtime_guard=runtime_guard,
            progress=progress, seconds=seconds, **clock_options)
        self.since = since or self.session.now().isoformat()
        self.tickets = {}; self.ready = False; self.last_error = None

    def available(self):
        self.session.check()
        if self.ready:
            return True
        try:
            tickets = {path: self.session.preflight(raw, path, since=self.since)
                for path, raw in self.adds.items()}
            if any(ticket['resumeOnly'] for ticket in tickets.values()):
                raise Blocked('todo_ack_existing_attempt_reconcile_no_reADD')
            for path, ticket in tickets.items():
                self.session.mark_add_attempt(ticket, self.adds[path])
            self.tickets = tickets; self.ready = True
            return True
        except Blocked as error:
            self.last_error = str(error)
            return False

    def wait_for_add(self, *, relative_path, raw_body, runtime_guard=None):
        if runtime_guard:
            runtime_guard()
        if not self.ready or relative_path not in self.tickets or self.adds[relative_path] != raw_body:
            raise Blocked('todo_ack_request_not_preflighted')
        result = self.session.await_add(self.tickets[relative_path], raw_body)
        result['ackWAL'] = str(self.session.file(request(raw_body, relative_path)))
        if runtime_guard:
            runtime_guard()
        return result


def _worker(command):
    """Narrow installed GET adapter. Signed content URLs never escape IPC RAM."""
    operation = command.get('operation')
    if operation not in ('list', 'task', 'definition', 'runs', 'snapshot'):
        raise Blocked('todo_ack_worker_operation')
    if operation == 'snapshot' and not re.fullmatch(r'[A-Za-z0-9_-]{1,128}', command.get('run_id', '')):
        raise Blocked('todo_ack_worker_run_id')
    if operation in ('list', 'task'):
        from sources import existing_pc_get
        path = '/me/todo/lists/' + quote(command['list_id'], safe='')
        if operation == 'task':
            path += '/tasks/' + quote(command['task_id'], safe='')
        return existing_pc_get(path, timeout=12)
    sys.path.insert(0, 'C:/OmniAgent/fieldknowledge')
    import flow_tom
    get = lambda suffix: flow_tom.api.call('GET', FLOW_BASE + suffix)
    if operation == 'definition':
        return get('?api-version=2016-11-01')
    if operation == 'runs':
        page = get('/runs?api-version=2016-11-01&$top=100')
        # Signed link expiry/URI changes are not new completed work. Neither
        # those links nor service connection settings belong in progress hashes.
        return {'nextLink': bool(page.get('nextLink')), 'value': [
            {'name': row['name'], 'properties': {key: row['properties'].get(key)
                for key in ('startTime', 'endTime', 'status')}}
            for row in page.get('value', [])]}
    if operation != 'snapshot' or not re.fullmatch(r'[A-Za-z0-9_-]{1,128}', command.get('run_id', '')):
        raise Blocked('todo_ack_worker_operation')
    import requests
    run_id = command['run_id']; page = get('/runs/'+run_id+'/actions?api-version=2016-11-01')
    if page.get('nextLink'):
        raise Blocked('todo_ack_action_coverage_incomplete')
    actions = {}
    for row in page.get('value', []):
        name = row['name']; props = row['properties']
        if name in actions:
            raise Blocked('todo_ack_duplicate_action_ids')
        actions[name] = {'status': props.get('status')}
        if name not in (GET, 'Req', ADD):
            continue
        for side in ('inputs', 'outputs'):
            link = props.get(side+'Link')
            if not link:
                continue
            uri = link['uri']; parsed = urlsplit(uri)
            expected = '/powerautomate/automations/direct/workflows/'+WORKFLOW+'/runs/'+run_id+'/actions/'+name+'/contents/Action'+side.title()
            if parsed.scheme != 'https' or parsed.hostname != CONTENT_HOST or parsed.port not in (None, 443) or parsed.username or unquote_plus(parsed.path) != expected:
                raise Blocked('todo_ack_content_link_not_this_run_action')
            response = requests.get(uri, timeout=12, allow_redirects=False)
            if response.status_code != 200 or len(response.content) > 2_000_000:
                raise Blocked('todo_ack_content_unavailable')
            actions[name][side] = response.json()
    return {'runId': run_id, 'actions': actions}


if __name__ == '__main__':
    if sys.argv[1:] != ['--worker'] or Path(__file__).resolve() != INSTALLED.resolve():
        raise SystemExit('installed_read_only_worker_only')
    try:
        command = json.loads(sys.stdin.buffer.read(65537))
        sys.stdout.buffer.write(encoded(_worker(command)))
    except Exception:
        # Never print auth output, signed links, source bodies, or exception text.
        sys.stderr.write('todo_ack_GET_source_unavailable\n')
        raise SystemExit(2)
