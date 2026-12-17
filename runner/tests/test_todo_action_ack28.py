"""Real ACK verifier with recorded-shape synthetic GETs; no auth/actions/models."""
import base64
import copy
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import types
from unittest.mock import Mock, patch
from urllib.parse import quote_plus

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'src'))
import todo_action_ack28 as ack
from policy import Blocked
from storage import encoded

NOW = datetime(2026, 12, 17, 16, 0, tzinfo=timezone.utc)
REQUEST = {'action': 'add', 'listId': 'FAKE_LIST_28', 'title': 'FAKE REMAINDER 28', 'due': '2026-12-18T17:00:00'}
RAW = encoded(REQUEST)
PATH = 'assistant/todo-actions/todo-done-check-2026-12-17-0545-00-add-FAKE.json'


def definition():
    return {'properties': {'state': 'Started', 'definition': {
        'triggers': {'When_a_file_is_created_(properties_only)': {'inputs': {'parameters': {
            'folderPath': '/'+ack.PREFIX+'assistant/todo-actions'}}}},
        'actions': {
            ack.GET: {'inputs': {'host': {'operationId': 'GetFileContent'}, 'parameters': {
                'id': "@triggerOutputs()?['body/{Identifier}']"}}},
            'Req': {'inputs': "@json(base64ToString(body('Get_file_content')?['$content']))"},
            'Condition': {'actions': {ack.ADD: {'inputs': {'host': {'operationId': 'CreateToDoV3'},
                'parameters': {'folderId': "@string(outputs('Req')?['listId'])",
                    'body/title': "@string(outputs('Req')?['title'])",
                    'body/dueDateTime/dateTime': "@string(outputs('Req')?['due'])"}}}}}}}}}


def snapshot(run='RUN1', status='Succeeded'):
    # Same live Get_file_content inputs/output envelope and base64 body shape.
    source = quote_plus(quote_plus('/'+ack.PREFIX+PATH))
    return {'runId': run, 'actions': {
        ack.GET: {'status': 'Succeeded', 'inputs': {'parameters': {'id': source}},
            'outputs': {'statusCode': 200, 'body': {'$content-type': 'application/json',
                '$content': base64.b64encode(RAW).decode()}}},
        'Req': {'status': 'Succeeded', 'outputs': copy.deepcopy(REQUEST)},
        ack.ADD: {'status': status, 'inputs': {'parameters': {'folderId': REQUEST['listId'],
            'body/title': REQUEST['title'], 'body/dueDateTime/dateTime': REQUEST['due']}},
            'outputs': {'statusCode': 201, 'body': {'id': 'FAKE_CREATED_TASK_28'}}},
        'Move_file': {'status': 'Succeeded'}}}


class Provider:
    def __init__(self):
        self.started = False; self.calls = []; self.statuses = ['Succeeded']; self.snapshots = 0
        self.mutate = lambda s: None; self.task_mutate = lambda t: None
        self.runs_mutate = lambda r: None; self.cleanup = False; self.fail = None

    def read(self, operation, *, timeout, **args):
        assert 0 < timeout <= 15
        self.calls.append((operation, args))
        if operation == self.fail:
            raise RuntimeError('FAKE_SOURCE_UNAVAILABLE')
        if operation == 'definition':
            return definition()
        if operation == 'list':
            return {'id': REQUEST['listId']}
        if operation == 'runs':
            rows = [{'name': 'SAMPLE', 'properties': {'startTime': (NOW-timedelta(minutes=2)).isoformat(), 'status': 'Succeeded'}}]
            if self.started:
                rows.insert(0, {'name': 'RUN1', 'properties': {'startTime': (NOW-timedelta(seconds=1)).isoformat(), 'status': 'Failed' if self.cleanup else 'Succeeded'}})
            result = {'value': rows}; self.runs_mutate(result)
            return result
        if operation == 'snapshot':
            if args['run_id'] == 'SAMPLE':
                result = snapshot('SAMPLE'); result['actions'][ack.GET]['inputs']['parameters']['id'] = '/'+ack.PREFIX+'assistant/todo-actions/OTHER.json'
                return result
            status = self.statuses[min(self.snapshots, len(self.statuses)-1)]; self.snapshots += 1
            result = snapshot(args['run_id'], status)
            if self.cleanup:
                result['actions']['Move_file']['status'] = 'Failed'
            self.mutate(result)
            return result
        if operation == 'task':
            assert args == {'list_id': REQUEST['listId'], 'task_id': 'FAKE_CREATED_TASK_28'}
            result = {'id': 'FAKE_CREATED_TASK_28', 'title': REQUEST['title'], 'dueDateTime': {'dateTime': REQUEST['due']}}
            self.task_mutate(result)
            return result
        raise AssertionError(operation)


class TodoActionAck(unittest.TestCase):
    def setUp(self):
        base = Path('C:/OmniAgent/runner/_test'); base.mkdir(parents=True, exist_ok=True)
        self.tmp = tempfile.TemporaryDirectory(prefix='todo-ack28-', dir=base); self.addCleanup(self.tmp.cleanup)
        self.provider = Provider(); self.elapsed = 0; self.progress = []; self.guard = Mock()
        self.service = self.create(); self.complete = Mock()

    def create(self, **kw):
        return ack.AddAck(Path(self.tmp.name), self.provider, runtime_guard=self.guard,
            progress=self.progress.append, seconds=kw.get('seconds', 10),
            clock=lambda: self.elapsed, sleep=self.sleep, now=lambda: NOW)

    def sleep(self, seconds):
        self.elapsed += seconds

    def prepare(self):
        ticket = self.service.preflight(RAW, PATH, since=NOW.isoformat())
        self.service.mark_add_attempt(ticket, RAW); self.provider.started = True
        return ticket

    def complete_after_ack(self, ticket):
        result = self.service.await_add(ticket, RAW)
        self.guard(); self.complete(result)
        return result

    def test_success_binds_bytes_run_action_and_Graph_then_returns_ACK(self):
        ticket = self.prepare(); result = self.complete_after_ack(ticket)
        self.assertTrue(result['verified']); self.assertFalse(result['cleanupPending'])
        self.assertEqual(result['requestSHA256'], ack.sha(RAW)); self.assertEqual(result['runId'], 'RUN1')
        self.assertTrue(result['sourceSnapshots']); self.complete.assert_called_once()
        self.assertEqual(json.loads(self.service.file(REQUEST).read_bytes())['taskId'], 'FAKE_CREATED_TASK_28')

    def test_delayed_ADD_never_calls_COMPLETE_until_succeeded(self):
        self.provider.statuses = ['Running', 'Running', 'Succeeded']
        result = self.complete_after_ack(self.prepare())
        self.assertTrue(result['verified']); self.assertEqual(self.elapsed, 4)
        self.assertEqual(self.provider.snapshots, 3); self.complete.assert_called_once()

    def test_failed_ADD_no_complete_and_no_blind_reADD(self):
        self.provider.statuses = ['Failed']; ticket = self.prepare()
        with self.assertRaisesRegex(Blocked, 'ADD_not_succeeded'):
            self.complete_after_ack(ticket)
        self.complete.assert_not_called()
        with self.assertRaisesRegex(Blocked, 'no_reADD'):
            self.service.mark_add_attempt(ticket, RAW)

    def test_timeout_keeps_uncertain_WAL_and_no_COMPLETE(self):
        self.provider.statuses = ['Running']; ticket = self.prepare()
        with self.assertRaisesRegex(Blocked, 'deadline'):
            self.complete_after_ack(ticket)
        self.complete.assert_not_called()
        self.assertEqual(json.loads(self.service.file(REQUEST).read_bytes())['state'], 'awaiting_ack')

    def test_repeat_unchanged_GETs_do_not_fake_progress(self):
        self.provider.statuses = ['Running']; ticket = self.prepare()
        with self.assertRaises(Blocked):
            self.service.await_add(ticket, RAW)
        self.assertEqual(len(self.progress), len(set(self.progress)))
        self.assertGreater(self.provider.snapshots, 2)

    def test_bookkeeping_failed_after_created_task_can_ACK_cleanupPending(self):
        self.provider.cleanup = True
        result = self.complete_after_ack(self.prepare())
        self.assertTrue(result['verified']); self.assertTrue(result['cleanupPending'])
        with self.assertRaisesRegex(Blocked, 'no_reADD'):
            self.service.mark_add_attempt(result, RAW)

    def test_wrong_request_bytes_Req_path_or_run_denies(self):
        mutations = [
            lambda s: s['actions'][ack.GET]['outputs']['body'].update({'$content': base64.b64encode(RAW+b' ').decode()}),
            lambda s: s['actions']['Req']['outputs'].update(title='WRONG'),
            lambda s: s['actions'][ack.GET]['inputs']['parameters'].update(id='/'+ack.PREFIX+'assistant/todo-actions/WRONG.json'),
            lambda s: s.update(runId='OTHER_RUN')]
        for index, mutate in enumerate(mutations):
            with self.subTest(index=index):
                self.provider.mutate = mutate
                ticket = self.prepare() if index == 0 else json.loads(self.service.file(REQUEST).read_bytes())
                with self.assertRaises(Blocked): self.complete_after_ack(ticket)
                self.complete.assert_not_called()

    def test_wrong_Graph_id_title_or_date_denies(self):
        ticket = self.prepare()
        for mutate in [lambda t: t.update(id='WRONG'), lambda t: t.update(title='WRONG'),
                       lambda t: t['dueDateTime'].update(dateTime='2099-01-01T17:00:00')]:
            with self.subTest(mutate=mutate):
                self.provider.task_mutate = mutate
                with self.assertRaisesRegex(Blocked, 'Graph_task_mismatch'): self.complete_after_ack(ticket)
                self.complete.assert_not_called()

    def test_wrong_add_target_input_or_output_denies(self):
        ticket = self.prepare()
        for mutate in [lambda s: s['actions'][ack.ADD]['inputs']['parameters'].update(folderId='ROUTED_ELSEWHERE'),
                       lambda s: s['actions'][ack.ADD]['inputs']['parameters'].update({'body/title': 'WRONG'}),
                       lambda s: s['actions'][ack.ADD]['outputs'].update(body={})]:
            self.provider.mutate = mutate
            with self.assertRaisesRegex(Blocked, 'ADD_output_or_inputs_mismatch'): self.complete_after_ack(ticket)
            self.complete.assert_not_called()

    def test_duplicate_run_ID_and_duplicate_matching_runs_both_deny(self):
        ticket = self.prepare()
        self.provider.runs_mutate = lambda r: r['value'].append(copy.deepcopy(r['value'][0]))
        with self.assertRaisesRegex(Blocked, 'duplicate_run_ids'): self.complete_after_ack(ticket)
        def duplicate(r):
            second = copy.deepcopy(r['value'][0]); second['name'] = 'RUN2'; r['value'].insert(1, second)
        self.provider.runs_mutate = duplicate
        with self.assertRaisesRegex(Blocked, 'duplicate_matching_runs'): self.complete_after_ack(ticket)
        self.complete.assert_not_called()

    def test_verified_idempotent_ACK_still_requires_fresh_Graph_no_reADD(self):
        ticket = self.prepare(); first = self.service.await_add(ticket, RAW)
        self.assertTrue(self.service.await_add(first, RAW)['verified'])
        self.provider.fail = 'task'
        with self.assertRaisesRegex(Blocked, 'source_unavailable'): self.complete_after_ack(first)
        self.complete.assert_not_called()

    def test_crash_after_attempt_is_resume_only(self):
        ticket = self.prepare(); self.service = self.create()
        resumed = self.service.preflight(RAW, PATH, since=NOW.isoformat())
        self.assertTrue(resumed['resumeOnly'])
        with self.assertRaisesRegex(Blocked, 'no_reADD'): self.service.mark_add_attempt(resumed, RAW)

    def test_preexisting_matching_Flow_without_WAL_forces_resume_not_ADD(self):
        self.provider.started = True
        ticket = self.service.preflight(RAW, PATH, since=NOW.isoformat())
        self.assertTrue(ticket['resumeOnly'])
        with self.assertRaisesRegex(Blocked, 'no_reADD'): self.service.mark_add_attempt(ticket, RAW)

    def test_missing_source_preflight_has_no_attempt_permission(self):
        for operation in ['definition', 'list', 'runs', 'snapshot']:
            self.provider.fail = operation
            with self.subTest(operation=operation), self.assertRaises(Blocked):
                self.service.preflight(RAW, PATH, since=NOW.isoformat())
            self.assertFalse(self.service.file(REQUEST).exists())

    def test_lost_runtime_guard_denies_even_after_successful_GET(self):
        ticket = self.prepare()
        self.guard.side_effect = Blocked('claim_lost')
        with self.assertRaisesRegex(Blocked, 'claim_lost'): self.complete_after_ack(ticket)
        self.complete.assert_not_called()

    def test_history_truncation_and_future_sources_are_not_certified(self):
        self.provider.runs_mutate = lambda r: r.update(nextLink=True, value=[])
        with self.assertRaisesRegex(Blocked, 'coverage_incomplete'):
            self.service.preflight(RAW, PATH, since=NOW.isoformat())
        self.provider.runs_mutate = lambda r: r['value'][0]['properties'].update(startTime=(NOW+timedelta(hours=1)).isoformat())
        with self.assertRaisesRegex(Blocked, 'source_future'):
            self.service.preflight(RAW, PATH, since=NOW.isoformat())

    def test_WAL_cannot_use_checkout_or_sync_and_budget_below240(self):
        with self.assertRaisesRegex(Blocked, 'local_runner_only'):
            ack.AddAck(Path(__file__).parent, runtime_guard=lambda: None)
        for seconds in (240, 500, 0):
            with self.assertRaises(Blocked): self.create(seconds=seconds)

    def test_PCprovider_uses_fixed_installed_helper_captured_IPC(self):
        result = subprocess.CompletedProcess([], 0, stdout=b'{"id":"FAKE"}', stderr=b'')
        with patch.object(Path, 'is_file', return_value=True), patch.object(ack.subprocess, 'run', return_value=result) as run:
            self.assertEqual(ack.PCReadOnly().read('list', timeout=3, list_id='FAKE')['id'], 'FAKE')
            call = run.call_args
            self.assertEqual(call.args[0][2], str(ack.INSTALLED)); self.assertTrue(call.kwargs['capture_output'])
            self.assertEqual(call.kwargs['timeout'], 3); self.assertNotIn('C:/AI', str(call))

    def test_source_definition_changed_or_secured_inputs_denies(self):
        for mutation in [lambda d: d['properties'].update(state='Stopped'),
            lambda d: d['properties']['definition']['actions']['Req'].update(inputs='FAKE_OTHER_PARSER'),
            lambda d: d['properties']['definition']['actions']['Condition']['actions'][ack.ADD].update(runtimeConfiguration={'secureData': {'properties': ['outputs']}})]:
            value = definition(); mutation(value)
            with self.assertRaisesRegex(Blocked, 'contract_changed'): ack.validate_definition(value)

    def test_worker_narrow_routes_never_choose_write_or_arbitrary_path(self):
        for command in [{'operation': 'POST'}, {'operation': 'snapshot', 'run_id': '../other'}]:
            with self.assertRaises(Blocked): ack._worker(command)
        source = types.ModuleType('sources'); source.existing_pc_get = Mock(return_value={'id': 'FAKE'})
        with patch.dict(sys.modules, {'sources': source}):
            ack._worker({'operation': 'task', 'list_id': 'FAKE/LIST', 'task_id': 'FAKE/TASK'})
        source.existing_pc_get.assert_called_once_with('/me/todo/lists/FAKE%2FLIST/tasks/FAKE%2FTASK', timeout=12)

    def test_worker_binds_signed_contents_to_run_action_host_and_uses_GET_only(self):
        api = Mock(); module = types.ModuleType('flow_tom'); module.api = api
        path = '/powerautomate/automations/direct/workflows/'+ack.WORKFLOW+'/runs/RUN1/actions/Get_file_content/contents/ActionOutputs'
        good = 'https://'+ack.CONTENT_HOST+path+'?FAKE_SIGNATURE_28'
        def page(uri):
            return {'value': [{'name': ack.GET, 'properties': {'status': 'Succeeded', 'outputsLink': {'uri': uri}}}]}
        response = Mock(status_code=200, content=b'{}'); response.json.return_value = {'body': {'FAKE': True}}
        with patch.dict(sys.modules, {'flow_tom': module}), patch('requests.get', return_value=response) as get:
            api.call.return_value = page(good)
            result = ack._worker({'operation': 'snapshot', 'run_id': 'RUN1'})
            self.assertNotIn('FAKE_SIGNATURE_28', json.dumps(result))
            get.assert_called_once_with(good, timeout=12, allow_redirects=False)
            self.assertEqual(api.call.call_args.args[0], 'GET')
            for uri in [good.replace(ack.CONTENT_HOST, 'evil.invalid'), good.replace('/RUN1/', '/OTHER/'), good.replace('/Get_file_content/', '/OTHER/'), good.replace('https:', 'http:')]:
                get.reset_mock(); api.call.return_value = page(uri)
                with self.assertRaisesRegex(Blocked, 'not_this_run_action'): ack._worker({'operation': 'snapshot', 'run_id': 'RUN1'})
                get.assert_not_called()

    def test_worker_drops_signed_link_churn_from_progress_sources(self):
        api = Mock(); module = types.ModuleType('flow_tom'); module.api = api
        api.call.return_value = {'value': [{'name': 'RUN1', 'properties': {'startTime': NOW.isoformat(), 'status': 'Succeeded', 'trigger': {'outputsLink': {'uri': 'FAKE_SECRET_LINK_28'}}}}], 'nextLink': 'FAKE_CURSOR_28'}
        with patch.dict(sys.modules, {'flow_tom': module}):
            result = ack._worker({'operation': 'runs'})
        self.assertNotIn('FAKE_SECRET_LINK_28', json.dumps(result)); self.assertNotIn('FAKE_CURSOR_28', json.dumps(result))
        self.assertTrue(result['nextLink'])

    def test_changed_created_task_id_never_overwrites_old_verified_WAL(self):
        ticket = self.prepare(); verified = self.service.await_add(ticket, RAW)
        target = self.service.file(REQUEST); before = target.read_bytes()
        self.provider.mutate = lambda s: s['actions'][ack.ADD]['outputs']['body'].update(id='OTHER_TASK')
        with self.assertRaises(Blocked): self.complete_after_ack(verified)
        self.complete.assert_not_called(); self.assertEqual(target.read_bytes(), before)

    def test_request_same_semantics_different_bytes_or_filename_cannot_get_new_attempt(self):
        self.prepare()
        # Even if the attempted run has not appeared in Flow history, the WAL
        # denies a formatting/path change as a way to obtain another ADD permit.
        self.provider.started = False
        with self.assertRaisesRegex(Blocked, 'duplicate_request_identity'):
            self.service.preflight(json.dumps(REQUEST).encode(), PATH, since=NOW.isoformat())
        # A second path carrying these exact bytes is a source mismatch, never
        # permission to add another task with identical contents.
        with self.assertRaises(Blocked):
            self.service.preflight(RAW, PATH.replace('FAKE.json', 'OTHER.json'), since=NOW.isoformat())

    def host(self):
        return ack.HostAckProvider({PATH: RAW}, Path(self.tmp.name), provider=self.provider,
            runtime_guard=self.guard, since=NOW.isoformat(), clock=lambda: self.elapsed,
            sleep=self.sleep, now=lambda: NOW, seconds=10)

    def test_publisher_seam_preflights_and_marks_before_ADD_no_repeat_permission(self):
        host = self.host(); self.assertTrue(host.available())
        state = json.loads(host.session.file(REQUEST).read_bytes())
        self.assertEqual(state['state'], 'awaiting_ack'); self.assertFalse(self.provider.started)
        self.assertTrue(host.available())  # publisher's second check, same object
        other = self.host(); self.assertFalse(other.available())
        self.assertIn('no_reADD', other.last_error)
        self.provider.started = True
        result = host.wait_for_add(relative_path=PATH, raw_body=RAW, runtime_guard=self.guard)
        for name in ['verified', 'graphTaskMatched', 'flowAddSucceeded']: self.assertTrue(result[name])
        self.assertEqual(result['requestSHA256'], result['getContentSHA256'])
        self.assertEqual(result['createdTaskId'], result['graphTaskId'])
        self.assertTrue(Path(result['ackWAL']).exists())

    def test_publisher_seam_missing_sources_false_before_any_attempt(self):
        self.provider.fail = 'list'; host = self.host()
        self.assertFalse(host.available())
        self.assertFalse(host.session.file(REQUEST).exists())
        with self.assertRaisesRegex(Blocked, 'not_preflighted'):
            host.wait_for_add(relative_path=PATH, raw_body=RAW)

    def test_publisher_seam_payload_change_denied_after_preflight(self):
        host = self.host(); self.assertTrue(host.available())
        with self.assertRaisesRegex(Blocked, 'not_preflighted'):
            host.wait_for_add(relative_path=PATH, raw_body=RAW+b' ')

    def test_ADD_success_evidence_survives_Graph_failure_without_ACK_or_retry(self):
        ticket = self.prepare(); self.provider.fail = 'task'
        with self.assertRaisesRegex(Blocked, 'source_unavailable'): self.complete_after_ack(ticket)
        state = json.loads(self.service.file(REQUEST).read_bytes())
        self.assertEqual(state['state'], 'awaiting_ack'); self.assertNotIn('verified', state)
        self.assertEqual(state['observedAdd']['taskId'], 'FAKE_CREATED_TASK_28')
        self.assertEqual(state['observedAdd']['runId'], 'RUN1')
        self.assertFalse(state['observedAdd']['GraphTaskVerifiedByThisRead'])
        self.complete.assert_not_called()
        with self.assertRaisesRegex(Blocked, 'no_reADD'): self.service.mark_add_attempt(ticket, RAW)


if __name__ == '__main__':
    unittest.main()
