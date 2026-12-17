from datetime import datetime, timedelta, timezone
import json
import multiprocessing
from pathlib import Path
import sys
import unittest
import uuid

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from consumer28 import occurrence, disposition, latest, claim_occurrence, finish_occurrence, authorize_write, remaining_jobs, pending_handoffs, dispatch_state
from storage import atomic, encoded


def competing_claim(path, actor):
    claim_occurrence(Path(path), 'reply-drafts-evening', '2026-12-16', actor, shift='evening',
                     run_id=actor, now=datetime(2026, 12, 17, 3, 5, tzinfo=timezone.utc))


class ConsumerTests(unittest.TestCase):
    def setUp(self):
        self.root = Path('C:/OmniAgent/runner/_test') / ('consumer-' + uuid.uuid4().hex)
        self.root.mkdir(parents=True)
        self.path = self.root / 'journal.json'
        self.now = datetime(2026, 12, 17, 3, 5, tzinfo=timezone.utc)
        self.key = occurrence('reply-drafts-evening', '2026-12-16', shift='evening')
        atomic(self.path, encoded({'days': {'2026-12-16': []}, 'other': {'preserved': True}}))

    def read(self): return json.loads(self.path.read_text())

    def test_occurrence_aliases_and_different_slots(self):
        self.assertEqual(self.key, occurrence('reply-drafts', '2026-12-16', slot='19:05'))
        self.assertNotEqual(self.key, occurrence('reply-drafts', '2026-12-16', slot='12:55'))

    def test_historical_morning_done_does_not_suppress_evening(self):
        value = self.read()
        value['days']['2026-12-16'].append({'job': 'reply-drafts-morning', 'shift': 'morning', 'status': 'done', 'at': '2026-12-16T05:50:00-08:00'})
        self.assertEqual(disposition(value, self.key, 'pc-codex', self.now), 'claimable')

    def test_existing_Claude_started_blocks_PC_without_journal_write(self):
        value = self.read()
        value['days']['2026-12-16'].append({'job': 'reply-drafts-evening', 'shift': 'evening', 'status': 'started', 'at': '2026-12-16T19:02:00-08:00', 'seat': 'primary'})
        atomic(self.path, encoded(value)); before = self.path.read_bytes()
        result = claim_occurrence(self.path, 'reply-drafts', '2026-12-16', 'pc-codex', slot='19:05', now=self.now)
        self.assertFalse(result['claimed']); self.assertEqual(result['reason'], 'working_claude')
        self.assertEqual(self.path.read_bytes(), before)

    def test_PC_failure_hands_to_Claude_once_and_keeps_all_history(self):
        pc = claim_occurrence(self.path, 'reply-drafts', '2026-12-16', 'pc-codex', slot='19:05', now=self.now)
        finish_occurrence(self.path, pc, 'pc-codex', 'failed', 'missing source', self.now+timedelta(seconds=2))
        self.assertEqual(disposition(self.read(), self.key, 'claude', self.now+timedelta(seconds=3)), 'claimable_failed_handoff')
        claude = claim_occurrence(self.path, 'reply-drafts-evening', '2026-12-16', 'claude', shift='evening', now=self.now+timedelta(seconds=3))
        self.assertTrue(claude['claimed'])
        duplicate = claim_occurrence(self.path, 'reply-drafts-evening', '2026-12-16', 'claude', shift='evening', now=self.now+timedelta(seconds=4))
        self.assertFalse(duplicate['claimed'])
        rows = self.read()['days']['2026-12-16']
        self.assertEqual([r['status'] for r in rows], ['started', 'failed', 'handoff', 'started'])
        self.assertTrue(self.read()['other']['preserved'])

    def test_failed_without_extra_marker_is_eligible_later_rule_wins(self):
        value = self.read(); value['days']['2026-12-16'].append({'job': 'reply-drafts-evening', 'shift': 'evening', 'status': 'failed', 'at': '2026-12-16T19:03:00-08:00'})
        self.assertEqual(disposition(value, self.key, 'claude', self.now), 'claimable_failed_handoff')

    def test_revoked_or_expired_claim_cannot_publish(self):
        pc = claim_occurrence(self.path, 'reply-drafts', '2026-12-16', 'pc-codex', slot='19:05', now=self.now, lease_seconds=5)
        with self.assertRaises(ValueError): authorize_write(self.read(), pc, 'pc-codex', self.now+timedelta(seconds=6))
        claude = claim_occurrence(self.path, 'reply-drafts-evening', '2026-12-16', 'claude', shift='evening', now=self.now+timedelta(seconds=6))
        self.assertTrue(claude['claimed'])
        with self.assertRaises(ValueError): authorize_write(self.read(), pc, 'pc-codex', self.now+timedelta(seconds=7))

    def test_first_competing_claim_only_one_winner(self):
        context = multiprocessing.get_context('spawn')
        workers = [context.Process(target=competing_claim, args=(str(self.path), actor)) for actor in ['pc-codex', 'claude']]
        for process in workers: process.start()
        for process in workers: process.join(15); self.assertEqual(process.exitcode, 0)
        self.assertEqual(len(self.read()['days']['2026-12-16']), 1)

    def test_actual_remaining_consumer_accepts_list_days_and_failed_handoff(self):
        value = self.read(); value['days']['2026-12-16'].append({'job': 'reply-drafts-evening', 'shift': 'evening', 'status': 'failed', 'at': '2026-12-16T19:03:00-08:00'})
        plan = {'date': '2026-12-16', 'checked_at': self.now.isoformat(), 'jobs': [{'job': 'reply-drafts-evening', 'shift': 'evening', 'has_work': True}]}
        self.assertEqual(remaining_jobs(plan, value, 'evening'), ['reply-drafts-evening'])

    def test_failed_PC_occurrence_carried_to_next_existing_shift_once(self):
        pc = claim_occurrence(self.path, 'reply-drafts', '2026-12-16', 'pc-codex', slot='19:05', now=self.now)
        finish_occurrence(self.path, pc, 'pc-codex', 'failed', 'incomplete', self.now+timedelta(seconds=1))
        tomorrow=self.now+timedelta(hours=12)
        labels=pending_handoffs(self.read(),tomorrow)
        self.assertEqual(labels,['pc-handoff:'+self.key])
        plan={'date':'2026-12-17','checked_at':tomorrow.isoformat(),'jobs':[]}
        self.assertEqual(remaining_jobs(plan,self.read(),'morning'),labels)
        recovery=claim_occurrence(self.path,labels[0],'2026-12-17','claude',shift='morning',now=tomorrow)
        self.assertTrue(recovery['claimed']);self.assertEqual(recovery['occurrence'],self.key)
        self.assertEqual(pending_handoffs(self.read(),tomorrow),[])

    def test_legacy_shift_end_cannot_be_refired_as_new_dispatch(self):
        value=self.read();value['days']['2026-12-16']=[{'shift':'morning','status':'ended','at':'2026-12-16T06:00:00-08:00'}]
        before=list(value['days']['2026-12-16'])
        state=dispatch_state(value,'2026-12-16','morning')
        self.assertEqual(state['attempts'],1);self.assertEqual(state['status'],'ended')
        self.assertEqual(value['days']['2026-12-16'],before)

    def test_unknown_legacy_working_shift_does_not_allow_PC_to_race(self):
        value=self.read();value['days']['2026-12-16'].append({'job':'reply-drafts','status':'started','at':'2026-12-16T19:02:00-08:00','shift':'primary'})
        atomic(self.path,encoded(value));before=self.path.read_bytes()
        result=claim_occurrence(self.path,'reply-drafts','2026-12-16','pc-codex',slot='19:05',now=self.now)
        self.assertFalse(result['claimed']);self.assertEqual(result['reason'],'working_unknown_legacy_occurrence')
        self.assertEqual(self.path.read_bytes(),before)

    def test_resolved_unknown_legacy_start_is_not_permanently_suppressing(self):
        value=self.read();base={'job':'reply-drafts','shift':'primary'}
        value['days']['2026-12-16']=[{**base,'status':'started','at':'2026-12-16T18:00:00-08:00'},
            {**base,'status':'done','at':'2026-12-16T18:10:00-08:00'}]
        atomic(self.path,encoded(value))
        result=claim_occurrence(self.path,'reply-drafts','2026-12-16','pc-codex',slot='19:05',now=self.now)
        self.assertTrue(result['claimed'])

    def test_failed_Claude_recovery_is_reported_without_another_automatic_claim(self):
        pc=claim_occurrence(self.path,'reply-drafts','2026-12-16','pc-codex',slot='19:05',now=self.now)
        finish_occurrence(self.path,pc,'pc-codex','failed','source blocked',self.now+timedelta(seconds=1))
        recovery=claim_occurrence(self.path,'reply-drafts-evening','2026-12-16','claude',shift='evening',now=self.now+timedelta(seconds=2))
        finish_occurrence(self.path,recovery,'claude','failed','still blocked',self.now+timedelta(seconds=3))
        duplicate=claim_occurrence(self.path,'reply-drafts-evening','2026-12-16','claude',shift='evening',now=self.now+timedelta(seconds=4))
        self.assertFalse(duplicate['claimed']);self.assertEqual(pending_handoffs(self.read(),self.now+timedelta(seconds=4)),[])
        self.assertEqual(self.read()['days']['2026-12-16'][-1]['status'],'failed')


if __name__ == '__main__': unittest.main()
