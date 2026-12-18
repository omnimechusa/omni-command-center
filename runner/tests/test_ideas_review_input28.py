"""Data transport only: no collector, model, cloud or published business writes."""
import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'src'))
import ideas_inputs28 as inputs
import ideas_review_input28 as adapter
from policy import Blocked
import test_ideas_pipeline as fixture_module


class ReviewInputTests(unittest.TestCase):
    def setUp(self):
        parent = Path('C:/OmniAgent/local/runner/_test/unit-review-input28')
        parent.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=parent)
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.business, raw, gz, resolver = fixture_module.IdeasTests.fixture(self, count=4)
        self.raw = inputs.LocalRaw(self.business, resolver)
        self.profile = {'ownHandles': [], 'ownerEmails': []}
        self.scope = inputs.scan_input_scope(self.raw, self.profile)

    def build(self, **kwargs):
        return adapter.build(self.business, raw=self.raw, profile=self.profile,
                             scope=self.scope, **kwargs)

    def test_fixture_collector_cannot_write_actual_shared_scope_cache(self):
        with self.assertRaisesRegex(Blocked, 'published_owner_root'):
            adapter.collector_feed(self.business)

    def test_full_context_hash_and_no_source_or_review_writes(self):
        before = {p: p.read_bytes() for p in self.root.rglob('*') if p.is_file()}
        feed = self.build()
        self.assertEqual(len(feed['records']), 4)
        self.assertEqual(feed['AIExaminedAdded'], 0)
        self.assertFalse(feed['judgmentComplete'])
        for row in feed['records']:
            self.assertEqual(row['transportHash'], inputs.sha(row['content']))
            self.assertIn('We should build', row['content']['record']['text'])
        self.assertTrue(all(p.read_bytes() == data for p, data in before.items()))

    def test_unchanged_unacknowledged_batch_is_stable(self):
        first = self.build(max_records=2)
        self.assertEqual(self.build(previous=first, max_records=2), first)
        acknowledged = {'examinedIds': [first['records'][0]['recordId']]}
        after = self.build(previous=first, review=acknowledged, max_records=2)
        self.assertEqual(after['records'][0]['recordId'], first['records'][1]['recordId'])
        self.assertEqual(after['remainingEligible'], 3)
        self.assertNotEqual(first['batchId'], after['batchId'])

    def test_deferred_review_is_not_acknowledged(self):
        feed = self.build(review={'examinedIds': ['0'], 'deferredIds': ['0']})
        self.assertIn('0', [r['recordId'] for r in feed['records']])

    def test_large_context_is_deferred_never_truncated(self):
        row = self.raw.record('0'); original = self.raw.record
        row['content']['record']['text'] = 'x' * 100000
        self.raw.record = lambda i: row if i == '0' else original(i)
        feed = self.build()
        self.assertNotIn('0', [r['recordId'] for r in feed['records']])
        self.assertEqual(feed['remainingEligible'], 4)
        self.assertEqual(feed['remainingOutsideBatch'], 1)
        self.assertLess(len(inputs.encoded(feed)), adapter.MAX_BYTES)
        self.assertTrue(feed['deferred'])

    def test_real_note_date_provenance_not_backup_activity(self):
        row = self.raw.record('0'); original = self.raw.record
        dates = inputs.source_dates({'source': 'Apple Notes'},
            {'updatedAt': '2018-01-02T00:00:00Z', 'backupAsOf': '2026-12-05T00:00:00Z'})
        row.update(dates)
        self.raw.record = lambda i: row if i == '0' else original(i)
        feed = self.build()
        result = next(r for r in feed['records'] if r['recordId'] == '0')
        self.assertTrue(result['sourceDate'].startswith('2018'))
        self.assertEqual(result['sourceDateKind'], 'note_modified')

    def test_changed_unacknowledged_source_changes_batch(self):
        first = self.build()
        original = self.raw.record
        def changed(i):
            row = original(i)
            row['content']['record']['text'] += ' changed'
            row['sourceHash'] = inputs.sha(row['content'])
            return row
        self.raw.record = changed
        self.assertNotEqual(first['batchId'], self.build(previous=first)['batchId'])

    def test_scope_excluded_not_labeled_examined(self):
        self.scope['records']['0'] = {'state': 'excluded', 'reason': 'outside_input_scope'}
        feed = self.build()
        self.assertEqual(feed['remainingEligible'], 3)
        self.assertEqual(feed['AIExaminedAdded'], 0)
        self.assertNotIn('0', [r['recordId'] for r in feed['records']])

    def test_validator_rejects_judgment_claim_and_tampered_body(self):
        feed = self.build(); feed['AIExaminedAdded'] = 1
        with self.assertRaises(Blocked): adapter.validate_feed(feed)
        feed['AIExaminedAdded'] = 0
        feed['records'][0]['content']['record']['text'] = 'tampered'
        with self.assertRaises(Blocked): adapter.validate_feed(feed)

    def test_full_referenced_chat_payload_is_inline_with_its_last_message(self):
        cache = self.root/'chat'; cache.mkdir()
        payload = {'messages': [{'text': 'History context '+str(i)} for i in range(120)]}
        payload['messages'][-1]['text'] = 'We should build this final parked idea'
        (cache/'tree.json').write_text(json.dumps(payload), encoding='utf-8')
        batch_path = self.raw.raw/'batch.json'
        batch = json.loads(batch_path.read_text(encoding='utf-8'))
        batch['records']['0']['path'] = inputs.CHAT_PREFIX+'tree.json'
        batch_path.write_text(json.dumps(batch), encoding='utf-8')
        self.raw.canonical['0']['source'] = 'Full chat history'
        self.raw.path_map = {inputs.CHAT_PREFIX: cache}
        feed = self.build()
        row = next(r for r in feed['records'] if r['recordId'] == '0')
        self.assertEqual(row['content']['fullPayload'], payload)
        self.assertEqual(len(row['content']['fullPayload']['messages']), 120)

    def test_missing_full_payload_is_pending_not_excerpt_or_examined(self):
        self.raw.canonical['0']['source'] = 'Full chat history'
        feed = self.build()
        self.assertNotIn('0', [r['recordId'] for r in feed['records']])
        self.assertEqual(feed['deferredCounts']['full_context_unavailable'], 1)
        self.assertEqual(feed['remainingOutsideBatch'], 1)
        self.assertEqual(feed['AIExaminedAdded'], 0)


if __name__ == '__main__':
    unittest.main()
