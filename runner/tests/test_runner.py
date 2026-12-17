import json
import multiprocessing
import os
import subprocess
import sys
import unittest
import uuid
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
import journal
import model
import policy
import run
import storage


def append_worker(path, prefix):
    for i in range(12):
        journal.append(Path(path), journal.event('job', 'started', prefix + str(i)))


class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.temp = Path('C:/OmniAgent/runner/_test') / ('unit-' + uuid.uuid4().hex)
        self.temp.mkdir(parents=True)

    def test_append_preserves_days_and_unrelated_fields(self):
        path = self.temp / 'journal.json'
        original = {'days': {'2026-12-16': {'Morning': {'jobs': {'other': 'done'}}}}, 'extra': [1, 2]}
        storage.atomic(path, storage.encoded(original))
        row = journal.event('one', 'started', 'r')
        journal.append(path, row)
        value = json.loads(path.read_text())
        self.assertEqual(value['days'], original['days'])
        self.assertEqual(value['extra'], [1, 2])
        self.assertEqual(value['events'], [row])

    def test_concurrent_append_preserves_all_48_entries(self):
        path = self.temp / 'journal.json'
        storage.atomic(path, storage.encoded({'days': {'keep': {'value': 7}}}))
        context = multiprocessing.get_context('spawn')
        workers = [context.Process(target=append_worker, args=(str(path), str(i))) for i in range(4)]
        for worker in workers:
            worker.start()
        for worker in workers:
            worker.join(15)
            self.assertEqual(worker.exitcode, 0)
        result = json.loads(path.read_text())
        self.assertEqual(result['days'], {'keep': {'value': 7}})
        self.assertEqual(len(result['events']), 48)
        self.assertEqual(len({x['runId'] for x in result['events']}), 48)

    def test_pt_date_before_utc_midnight_rollover(self):
        row = journal.event('j', 'started', 'r', now=datetime(2026, 12, 17, 3, tzinfo=timezone.utc))
        self.assertEqual(row['date'], '2026-12-16')

    def test_pt_date_summer_dst(self):
        row = journal.event('j', 'started', 'r', now=datetime(2026, 7, 2, 6, 30, tzinfo=timezone.utc))
        self.assertEqual(row['date'], '2026-07-01')

    def test_naive_timestamp_rejected(self):
        with self.assertRaises(ValueError):
            journal.event('j', 'started', 'r', now=datetime(2026, 1, 1))

    def test_failed_then_explicit_handoff_is_claimed_only_once(self):
        path = self.temp / 'journal.json'
        now = datetime(2026, 12, 17, 3, tzinfo=timezone.utc)
        for status in ('started', 'failed'):
            journal.append(path, journal.event('j', status, 'run-1', now=now))
        rows = json.loads(path.read_text())['events']
        self.assertEqual(journal.eligibility(rows, 'j', '2026-12-16'), 'suppressed_no_replay')
        journal.handoff(path, 'j', 'run-1', 'missing tool', now)
        rows = json.loads(path.read_text())['events']
        self.assertEqual(journal.eligibility(rows, 'j', '2026-12-16'), 'claude_handoff_pending')
        journal.claim_handoff(path, 'j', '2026-12-16', 'run-1', 'existing-shift', now)
        with self.assertRaises(ValueError):
            journal.claim_handoff(path, 'j', '2026-12-16', 'run-1', 'other-shift', now)
        rows = json.loads(path.read_text())['events']
        self.assertEqual([r['status'] for r in rows], ['started', 'failed', 'handoff', 'handoff_claimed'])

    def test_abandoned_start_is_not_automatically_replayed(self):
        rows = [journal.event('j', 'started', 'run')]
        self.assertEqual(journal.eligibility(rows, 'j', rows[0]['date']), 'suppressed_no_replay')

    def test_separate_same_day_slots_need_separate_claims(self):
        rows = [journal.event('delta', 'done', 'morning', slot='12:55')]
        day = rows[0]['date']
        self.assertEqual(journal.eligibility(rows, 'delta', day, '12:55'), 'suppressed_no_replay')
        self.assertEqual(journal.eligibility(rows, 'delta', day, '19:05'), 'unclaimed')

    def test_safe_path_and_traversal(self):
        self.assertEqual(policy.inside(self.temp, 'boards/a.json'), self.temp / 'boards/a.json')
        for bad in ('../other', '/absolute', 'C:/elsewhere', 'a\\..\\b', 'a//b', 'a/./b'):
            with self.subTest(bad=bad), self.assertRaises(policy.Blocked):
                policy.inside(self.temp, bad)

    def test_graph_read_only_before_provider(self):
        calls = []
        graph = policy.PCGraph(lambda method, path: calls.append((method, path)))
        graph.get('/me/messages?$top=10')
        self.assertEqual(len(calls), 1)
        for method, path in [('POST', '/me/sendMail'), ('DELETE', '/me/messages/1'),
                             ('PATCH', '/me/todo/lists/1/tasks/2'), ('GET', 'https://evil.test/me/messages'),
                             ('GET', '/me/messages/1/send'), ('GET', '/me/drive/root'),
                             ('GET', '/users/stranger@example.test/messages')]:
            with self.subTest(path=path), self.assertRaises(policy.Blocked):
                policy.graph_get_allowed(method, path)
        self.assertEqual(len(calls), 1)

    def test_missing_graph_broker_is_explicit(self):
        with self.assertRaisesRegex(policy.Blocked, 'not_wired'):
            policy.PCGraph().get('/me/mailFolders')

    def test_merge_retains_other_docs_and_tom_edits(self):
        original = {'docs': {'selected': {'title': 'keep', 'tomEdit': 'gold'}, 'other': {'a': 1}}, 'meta': 7}
        proposal = {'status': 'done', 'complete': True, 'changes': [{'path': 'a.json', 'recordId': 'selected',
                    'expectedSha256': storage.digest(storage.encoded(original)), 'patch': {'draft': 'Answer!'}}]}
        result = policy.proposal_changes({'outputs': ['a.json']}, proposal, {'a.json': original})['a.json']
        self.assertEqual(result['docs']['other'], original['docs']['other'])
        self.assertEqual(result['docs']['selected']['tomEdit'], 'gold')
        self.assertEqual(result['meta'], 7)
        self.assertNotIn('draft', original['docs']['selected'])

    def test_changed_baseline_and_unowned_output_are_blocked(self):
        proposal = {'status': 'done', 'complete': True, 'changes': [{'path': 'a.json', 'recordId': 'x',
                    'expectedSha256': 'bad', 'patch': {}}]}
        for job, documents in [({'outputs': []}, {}), ({'outputs': ['a.json']}, {'a.json': {'docs': {}}})]:
            with self.assertRaises(policy.Blocked):
                policy.proposal_changes(job, proposal, documents)

    def test_incomplete_job_cannot_publish_partial_claim(self):
        with self.assertRaises(policy.Blocked):
            policy.proposal_changes({'outputs': []}, {'status': 'failed', 'complete': False, 'changes': [{}]}, {})

    def test_substance_diff_keeps_business_dates_and_text(self):
        self.assertNotEqual(run.comparable({'sourceDate': '2026-12-15'}), run.comparable({'sourceDate': '2026-12-16'}))
        self.assertNotEqual(run.comparable({'draft': 'Yes!'}), run.comparable({'draft': 'No!'}))

    def test_disabled_admission_precedes_journal_write(self):
        with self.assertRaisesRegex(policy.Blocked, 'job_disabled'):
            run.admission({}, {'enabled': False}, None)

    def test_no_smoke_or_unapproved_proof_can_enable_live(self):
        config = {'journalConsumerReady': True, 'sharedWriterProtocolReady': True}
        job = {'enabled': True, 'blockers': [], 'approvedModel': 'candidate', 'name': 'j'}
        with self.assertRaisesRegex(policy.Blocked, 'not_substantive'):
            run.admission(config, job, {'job': 'j', 'substanceMatch': True})

    def test_exact_schedules_and_only_qualified_jobs_enabled(self):
        config = json.loads((ROOT / 'jobs.json').read_text())
        expected = {'reply-drafts': ['05:40', '12:55', '19:05'], 'field-knowledge-delta': ['12:55', '19:05'],
                    'lucas-filing-backstop': ['19:10'], 'todo-done-check': ['05:45'], 'ideas-judgment-r27': ['19:15']}
        self.assertEqual({j['name']: j['times'] for j in config['jobs']}, expected)
        public=json.loads((ROOT/'dry-run-summary.json').read_text(encoding='utf-8'))
        states={j['job']:j for j in public['jobs']}
        for job in config['jobs']:
            if not job['enabled']:continue
            self.assertTrue(states[job['name']]['enabled'])
            self.assertEqual(states[job['name']]['approvedModel'],job['approvedModel'])
        # Runtime admission has dedicated forged/false-proof fixtures. Unit
        # tests and Git bundles must not require private company proof files.
        self.assertFalse(public['todo']['fullProcedurePass'])
        self.assertFalse(public['todo']['routineAuditCertified'])
        self.assertIsNone(config['heartbeatHubUrl'])
        self.assertTrue(all(not j['enabled'] for j in config['postJobs']))

    def test_actual_cli_timeout_budget_validation(self):
        for budget in (0, 121):
            with self.assertRaises(ValueError):
                model.invoke('unused', 'unused', self.temp, budget)

    def test_cli_flags_remove_action_tools_and_api_environment(self):
        events = [
            {'type': 'item.completed', 'item': {'type': 'agent_message', 'text': '{"status":"failed","complete":false,"reason":"blocked","changes":[]}'}},
            {'type': 'turn.completed', 'usage': {'input_tokens': 5, 'output_tokens': 3}}]
        class Process:
            returncode = 0
            pid = 12345
            def communicate(self, *args, **kwargs):
                return ('\n'.join(json.dumps(e) for e in events).encode(), b'')
        with patch.object(model.shutil, 'which', return_value='/fake/codex.exe'), \
                patch.object(model.subprocess, 'Popen', return_value=Process()) as spawn, \
                patch.dict(os.environ, {'OPENAI_API_KEY': 'synthetic-not-a-key'}):
            receipt, result = model.invoke('metadata audit', 'candidate', self.temp, 5)
        args = spawn.call_args.args[0]
        self.assertIn('--ignore-user-config', args)
        self.assertIn('read-only', args)
        self.assertIn('shell_tool', args)
        self.assertIn('browser_use', args)
        self.assertNotIn('OPENAI_API_KEY', spawn.call_args.kwargs['env'])
        self.assertEqual(receipt['toolEvents'], 0)
        self.assertEqual(result['reason'], 'blocked')

    def test_timeout_kills_only_spawned_process_and_returns_failure(self):
        class Process:
            returncode = -1
            pid = 12345
            calls = 0
            def communicate(self, *args, **kwargs):
                self.calls += 1
                if self.calls == 1:
                    raise subprocess.TimeoutExpired('fixed-test-process', 1)
                return b'', b''
            def kill(self):
                pass
        with patch.object(model.shutil, 'which', return_value='/fake/codex.exe'), \
                patch.object(model.subprocess, 'Popen', return_value=Process()), \
                patch.object(model.subprocess, 'run') as kill:
            receipt, result = model.invoke('audit', 'candidate', self.temp, 1)
        self.assertTrue(receipt['timedOut'])
        self.assertEqual(result['reason'], 'codex_runtime_budget_exceeded')
        if os.name == 'nt':
            self.assertEqual(kill.call_args.args[0], ['taskkill', '/PID', '12345', '/T', '/F'])

    def test_model_tool_attempt_is_not_accepted_as_success(self):
        events = [{'type': 'item.started', 'item': {'type': 'command_execution'}},
                  {'type': 'item.completed', 'item': {'type': 'agent_message', 'text': '{"status":"done","complete":true,"changes":[]}'}}]
        class Process:
            returncode = 0
            pid = 12345
            def communicate(self, *args, **kwargs):
                return '\n'.join(json.dumps(e) for e in events).encode(), b''
        with patch.object(model.shutil, 'which', return_value='/fake/codex.exe'), \
                patch.object(model.subprocess, 'Popen', return_value=Process()):
            receipt, result = model.invoke('audit', 'candidate', self.temp, 5)
        self.assertEqual(receipt['toolEvents'], 1)
        self.assertEqual(result['status'], 'failed')

    def test_unknown_job_cannot_escape_before_admission(self):
        before = set((ROOT / 'locks').glob('*')) if (ROOT / 'locks').exists() else set()
        result = subprocess.run([sys.executable, '-B', str(ROOT / 'src/run.py'), '--job', '../../not-owned'],
                                capture_output=True, timeout=5)
        self.assertNotEqual(result.returncode, 0)
        after = set((ROOT / 'locks').glob('*')) if (ROOT / 'locks').exists() else set()
        self.assertEqual(before, after)

    def test_usage_is_append_only_and_pt(self):
        now = datetime(2026, 12, 17, 3, tzinfo=timezone.utc)
        for result in ('failed', 'failed_again'):
            run.usage(self.temp, 'j', 'candidate', 1.2, None, result, now)
        rows = (self.temp / 'usage.csv').read_text().splitlines()
        self.assertEqual(len(rows), 3)
        self.assertIn('2026-12-16T19:00:00-08:00', rows[1])
        self.assertIn('failed_again', rows[2])


if __name__ == '__main__':
    unittest.main()
