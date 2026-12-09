import importlib.util
from datetime import timedelta
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import tempfile
import types
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('gate',Path(__file__).with_name('gate.py'))
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class GateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.cfg = {'mode':'work-file'}
        self.work_dir = self.home / 'published'

    def events(self):
        return [json.loads(line) for line in (self.home/'gate.log').read_text().splitlines()]

    def invoke(self,checker,observe=False):
        with redirect_stdout(io.StringIO()):
            return gate.run('systems',self.cfg,home=self.home,checker=checker,observe=observe,work_dir=self.work_dir)

    def published(self):
        return gate.read(self.work_dir/'systems.json')

    def test_no_work_writes_fresh_false_and_one_log_per_check(self):
        for _ in range(3):
            self.assertEqual(self.invoke(lambda *_:([],{'revision':'a'})),0)
        self.assertEqual(len(self.events()),3)
        self.assertFalse(self.published()['has_work'])
        self.assertEqual(self.published()['items'],[])
        age=gate.datetime.now(gate.timezone.utc)-gate.datetime.fromisoformat(self.published()['checked_at'])
        self.assertLess(age.total_seconds(),5)
        self.assertEqual([e['status'] for e in self.events()],['baseline','no_work','no_work'])

    def test_work_file_caps_items_and_does_not_start_claude(self):
        work=[gate.item('approved',str(i),'v1') for i in range(45)]
        self.assertEqual(self.invoke(lambda *_:(work,{})),0)
        self.assertTrue(self.published()['has_work'])
        self.assertEqual(len(self.published()['items']),30)
        self.assertEqual(self.published()['item_count'],45)
        self.assertTrue(self.published()['truncated'])

    def test_recheck_does_not_erase_events_before_task_reads(self):
        self.invoke(lambda *_:([gate.item('new_file','sample','v1')],{'revision':'v1'}))
        self.invoke(lambda *_:([],{'revision':'v1'}))
        self.assertTrue(self.published()['has_work'])
        path=self.home/'systems-state.json'
        state=gate.read(path)
        state['pending_since']=(gate.datetime.now(gate.timezone.utc)-timedelta(hours=3)).isoformat()
        gate.save(path,state)
        self.invoke(lambda *_:([],{'revision':'v1'}))
        self.assertFalse(self.published()['has_work'])

    def test_observe_does_not_publish_or_consume_pending_work(self):
        self.invoke(lambda *_:([gate.item('approved','sample','v1')],{}),observe=True)
        self.assertFalse(self.work_dir.exists())
        self.assertFalse((self.home/'systems-state.json').exists())

    def test_missing_source_replaces_false_with_fail_open_file(self):
        self.invoke(lambda *_:([],{'revision':'a'}))
        path=self.home/'systems-state.json'
        original=gate.read(path)
        def missing(*_):raise gate.Blocked('source_missing_or_invalid')
        self.assertEqual(self.invoke(missing),2)
        self.assertTrue(self.published()['has_work'])
        self.assertFalse(self.published()['complete'])
        self.assertTrue(self.published()['blocked'])
        self.assertEqual(gate.read(path),original)

    def test_publish_failure_preserves_baseline(self):
        self.work_dir.write_text('not a directory')
        self.assertEqual(self.invoke(lambda *_:([],{'revision':'new'})),2)
        self.assertFalse((self.home/'systems-state.json').exists())
        self.assertIn('work_file_error',self.events()[-1])

    def test_legacy_uncertain_receipt_stays_blocked(self):
        gate.save(self.home/'systems-state.json',{'fire_intent':{'sample':'uncertain'}})
        self.assertEqual(self.invoke(lambda *_:([],{})),2)
        self.assertTrue(self.published()['has_work'])
        self.assertEqual(self.events()[-1]['reason'],'legacy_fire_intent_needs_receipt_review')

    def test_no_fire_transport_or_retired_checks_remain(self):
        self.assertEqual(set(gate.CHECKS),{'bidboard','closeout','folder-sync','systems','pricer','content'})
        self.assertFalse(hasattr(gate,'fire'))
        source=Path(gate.__file__).read_text()
        self.assertNotIn('api.anthropic.com',source)
        self.assertNotIn('build_opener',source)
        self.cfg['mode']='fire'
        self.assertEqual(self.invoke(lambda *_:([],{})),2)
        self.assertTrue(self.published()['has_work'])

    def test_closeout_only_new_transitions_and_files(self):
        inbox=self.home/'inbox';inbox.mkdir()
        cfg={'inbox_paths':[str(inbox)],'status_field':'status','status_values':['Work Complete','startup']}
        rows=[{'id':'sample-job','status':'Open'}]
        helper=types.SimpleNamespace(pageall=lambda _:(200,rows))
        with patch.object(gate,'module',return_value=helper):
            work,baseline=gate.closeout(cfg,{})
            self.assertEqual(work,[])
            rows[0]['status']='Work Complete'
            (inbox/'sample.txt').write_text('sample')
            work,next_snapshot=gate.closeout(cfg,baseline)
            self.assertEqual({w['kind'] for w in work},{'job_entered_closeout','closeout_file'})
            self.assertEqual(gate.closeout(cfg,next_snapshot)[0],[])

    def test_folder_diff_bidirectional_and_api_failure_blocks(self):
        job=self.home/'9123456 Sample';job.mkdir()
        (job/'local.pdf').write_text('fixture')
        response={'out':{'9123456':[{'name':'remote.pdf','size':5}]},'errs':{}}
        helper=types.SimpleNamespace(JOBS_ROOT=self.home,JOBNUM=gate.re.compile(r'^(9\d{6})(?!\d)'),
            fetch_attachments=lambda _:response,local_files=lambda _:[('local.pdf','local.pdf',7,0)],kpi_dupes=lambda _:[])
        with patch.object(gate,'module',return_value=helper):
            work,_=gate.folder_sync({},{})
            self.assertEqual({w['kind'] for w in work},{'attachment_missing','attachment_remote_only'})
            response['errs']['9123456']='signed out'
            with self.assertRaises(gate.Blocked):gate.folder_sync({},{})


if __name__=='__main__':
    unittest.main()
