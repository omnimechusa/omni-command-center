"""No network, files, credentials or chat writes."""
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from chat_export24 import collect, reconcile, SEATS
from pc24 import chat_due

OLD = (datetime.now(timezone.utc) - timedelta(days=90)).isoformat()
NEW = datetime.now(timezone.utc).isoformat()


def sample(key, **kwargs):
    return dict({'uuid': key, 'name': 'Example', 'updated_at': OLD}, **kwargs)


def pull(pages, previous=(), details=None, seeds=None):
    calls, removed, stats = [], [], {}

    def get(path):
        calls.append(path)
        if path == '/projects':
            return []
        if path.startswith('/chat_conversations?'):
            index = calls.count(path)
            assert index == 1
            index = int(path.split('offset=')[1]) // 50
            assert path == '/chat_conversations?is_archived=false&limit=50&offset=' + str(50 * index)
            return pages[index]
        key = path.split('?')[0].split('/')[-1]
        answer = (details or {}).get(key, {'messages': [{'sender': 'assistant', 'text': 'Example'}]})
        if isinstance(answer, Exception):
            raise answer
        return answer

    rows, _ = collect('TCM', get, previous, stats, seeds or {}, removed)
    return rows, stats, removed, calls


class Inventory(unittest.TestCase):
    def test_full_paging_and_reuse(self):
        pages = [[sample('a', is_archived=True)], [sample('b'), sample('b')],
                 [sample('c', archived_at=OLD)], [sample('d')], []]
        rows, stats, _, calls = pull(pages)
        self.assertEqual([r[0] for r in rows], ['b', 'd'])
        self.assertEqual(stats['detailReads'], 2)
        self.assertTrue(any('offset=200' in c for c in calls))
        same, stats, _, _ = pull(pages, rows)
        self.assertEqual(same, rows)
        self.assertEqual(stats['detailReads'], 0)
        changed = [[sample('b', updated_at=NEW), sample('d'), sample('e')], []]
        after, stats, _, _ = pull(changed, rows, {'b': TimeoutError()})
        self.assertEqual(stats['detailReads'], 2)
        self.assertEqual(stats['detailFailures'], 1)
        self.assertEqual(after[0][7]['assistant'], rows[0][7]['assistant'])
        self.assertEqual(after[-1][0], 'e')
        self.assertEqual(pull(changed, after)[1]['detailReads'], 0)

    def test_missing_needs_confirmation(self):
        before = pull([[sample(c) for c in 'abcd'], []])[0]
        rows, stats, removed, calls = pull([[]], before, {
            'a': TimeoutError(), 'b': FileNotFoundError(), 'c': {'is_archived': True}})
        self.assertEqual(stats['missingChecks'], 4)
        self.assertEqual([r[0] for r in rows], ['a', 'd'])
        self.assertTrue(all(r[7]['notSeen'] for r in rows))
        self.assertEqual([(r[0], why) for r, why in removed], [('b', '404'), ('c', 'archived')])
        self.assertIn('/chat_conversations/a', calls)
        returned, _, removed, _ = pull([[sample('a'), sample('d', is_archived=True)], []], rows)
        self.assertNotIn('notSeen', returned[0][7])
        self.assertEqual(len(returned), 1)
        self.assertEqual(removed[0][1], 'archived')

    def test_failed_seat_and_tasks(self):
        before = pull([[sample('a')], []], seeds={'cse_Ab': 'Example'})[0]
        self.assertEqual(before[1][7]['taskStatus'], 'Task - not refreshed')
        states = {SEATS['TCM']: dict(ok=False), SEATS['ENG']: dict(ok=True, at=NEW)}
        rows, _, meta = reconcile(before, [], {'updated': OLD}, [], [], states)
        self.assertEqual(rows, before)
        stats = meta['seatStatus'][SEATS['TCM']]
        self.assertEqual([stats[k] for k in ('chats','tasks','open','keptButNotSeen')], [1,1,2,0])
        self.assertEqual(stats['sourceAsOf'], OLD)
        self.assertEqual(pull([[sample('cse_X')], []])[1]['detailReads'], 0)

    def test_hours(self):
        for month, offset in [(1, -8), (7, -7)]:
            for hour in range(24):
                local = datetime(2026, month, 1, hour, tzinfo=timezone(timedelta(hours=offset)))
                at = local.astimezone(timezone.utc)
                self.assertEqual(chat_due(at, (at-timedelta(minutes=5)).isoformat()), 5 <= hour <= 22)
                self.assertFalse(chat_due(at+timedelta(minutes=55), at.isoformat()))


if __name__ == '__main__':
    unittest.main()
