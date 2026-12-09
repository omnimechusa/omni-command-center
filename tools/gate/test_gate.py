import importlib.util
from datetime import timedelta
from contextlib import redirect_stdout
import io
import json
import os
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

    def closeout_fixture(self):
        inbox=self.home/'inbox';inbox.mkdir()
        closed=self.home/'Closed Jobs';closed.mkdir()
        cfg={'inbox_paths':[str(inbox)],'closed_jobs_root':str(closed),
             'job_ready_statuses':['Complete','Closed','Canceled','Skipped'],
             'job_open_statuses':['Open','In Progress','Overdue','Scheduled','On Hold','Unscheduled'],
             'project_status_order':['Bid','Accepted','Work in Progress','Work Complete','Closed','Void','On Hold'],
             'project_ready_overrides':['Canceled'],'project_open_overrides':['On Hold'],
             'status_audit_path':str(self.home/'audit.json')}
        jobs=[{'id':'job-1','jobNumber':'9123456','status':'Open'}]
        projects=[{'id':'project-1','number':'25002','status':'Work in Progress'}]
        requests=[]
        def get(path):
            requests.append(path)
            rows=jobs if path.startswith('/v1/jobs?') else projects
            return 200,{'items':rows,'totalCount':len(rows)}
        return cfg,inbox,closed,jobs,projects,types.SimpleNamespace(get=get),requests

    def test_closeout_first_run_baselines_entities_but_keeps_inbox_work(self):
        cfg,inbox,_,jobs,projects,helper,requests=self.closeout_fixture()
        jobs[0]['status']='Complete';projects[0]['status']='Work Complete'
        (inbox/'sample-folder').mkdir()
        with patch.object(gate,'module',return_value=helper):
            work,baseline=gate.closeout(cfg,{})
        self.assertEqual([w['kind'] for w in work],['closeout_inbox_folder'])
        self.assertEqual(baseline['jobs']['job-1'],'READY')
        self.assertEqual(baseline['projects']['project-1'],'READY')
        self.assertTrue(gate.read(self.home/'audit.json')['baseline_only'])
        self.assertTrue(all('page_size=100' in path and 'limit=' not in path for path in requests))

    def test_closeout_only_open_to_ready_not_reopened_or_ready_to_ready(self):
        cfg,_,_,jobs,projects,helper,_=self.closeout_fixture()
        with patch.object(gate,'module',return_value=helper):
            _,baseline=gate.closeout(cfg,{})
            jobs[0]['status']='Complete';projects[0]['status']='Work Complete'
            work,ready=gate.closeout(cfg,baseline)
            self.assertEqual({w['kind'] for w in work},{'job_entered_closeout','project_entered_closeout'})
            jobs[0]['status']='Closed';projects[0]['status']='Void'
            self.assertEqual(gate.closeout(cfg,ready)[0],[])
            jobs[0]['status']='Open';projects[0]['status']='Work In Progress'
            work,reopened=gate.closeout(cfg,ready)
            self.assertEqual(work,[])
            self.assertEqual(reopened['jobs']['job-1'],'OPEN')
            jobs[0]['status']='Skipped';projects[0]['status']='Canceled'
            self.assertEqual(len(gate.closeout(cfg,reopened)[0]),2)

    def test_closeout_unknown_project_values_open_and_audited(self):
        cfg,_,_,_,projects,helper,_=self.closeout_fixture()
        projects[0]['status']=''
        projects.append({'id':'project-unknown','number':'25003','status':'Unplaced value'})
        with patch.object(gate,'module',return_value=helper):
            _,baseline=gate.closeout(cfg,{})
        self.assertTrue(all(v=='OPEN' for v in baseline['projects'].values()))
        audit=gate.read(self.home/'audit.json')
        self.assertEqual(audit['unplaced_project_statuses_open'],{'':1,'Unplaced value':1})
        self.assertEqual([r['status'] for r in audit['project_statuses_in_buildops_declaration_order']],cfg['project_status_order'])

    def test_closeout_project_on_hold_is_open_despite_declaration_position(self):
        cfg,_,_,_,projects,helper,_=self.closeout_fixture()
        projects[0]['status']='On Hold'
        with patch.object(gate,'module',return_value=helper):
            work,baseline=gate.closeout(cfg,{})
            self.assertEqual(baseline['projects']['project-1'],'OPEN')
            self.assertEqual(work,[])
            audit=gate.read(self.home/'audit.json')
            self.assertEqual(next(r for r in audit['project_statuses_in_buildops_declaration_order'] if r['status']=='On Hold')['classification'],'OPEN')
            projects[0]['status']='Work Complete'
            work,ready=gate.closeout(cfg,baseline)
            self.assertEqual([w['kind'] for w in work],['project_entered_closeout'])
            projects[0]['status']='On Hold'
            work,reopened=gate.closeout(cfg,ready)
            self.assertEqual(work,[])
            self.assertEqual(reopened['projects']['project-1'],'OPEN')

    def test_closeout_reopening_clears_pending_readiness_work_file(self):
        cfg,_,_,jobs,_,helper,_=self.closeout_fixture()
        def check():
            with redirect_stdout(io.StringIO()):
                return gate.run('closeout',cfg,home=self.home,work_dir=self.work_dir)
        with patch.object(gate,'module',return_value=helper):
            self.assertEqual(check(),0)
            jobs[0]['status']='Complete'
            self.assertEqual(check(),0)
            self.assertTrue(gate.read(self.work_dir/'closeout.json')['has_work'])
            jobs[0]['status']='Open'
            self.assertEqual(check(),0)
            self.assertFalse(gate.read(self.work_dir/'closeout.json')['has_work'])
            self.assertEqual(gate.read(self.home/'closeout-state.json')['snapshot']['jobs']['job-1'],'OPEN')

    def test_closeout_new_baseline_discards_legacy_pending_backlog(self):
        cfg,_,_,jobs,_,helper,_=self.closeout_fixture()
        jobs[0]['status']='Complete'
        gate.save(self.home/'closeout-state.json',{
            'initialized':True,'snapshot':{'jobs':{'job-1':'Complete'}},
            'pending_work':[gate.item('job_entered_closeout','job-1','legacy')],
            'pending_since':gate.datetime.now(gate.timezone.utc).isoformat()})
        with patch.object(gate,'module',return_value=helper),redirect_stdout(io.StringIO()):
            self.assertEqual(gate.run('closeout',cfg,home=self.home,work_dir=self.work_dir),0)
        self.assertFalse(gate.read(self.work_dir/'closeout.json')['has_work'])
        self.assertEqual(gate.read(self.home/'closeout-state.json')['snapshot']['jobs']['job-1'],'READY')

    def test_closeout_excludes_closed_folder_numbers_and_project_children(self):
        cfg,_,closed,jobs,projects,helper,_=self.closeout_fixture()
        (closed/'25002 Sample').mkdir()
        jobs[0]['parentId']='project-1'
        with patch.object(gate,'module',return_value=helper):
            _,baseline=gate.closeout(cfg,{})
            self.assertEqual(baseline['jobs'],{})
            self.assertEqual(baseline['projects'],{})
            jobs[0]['status']='Complete';projects[0]['status']='Work Complete'
            self.assertEqual(gate.closeout(cfg,baseline)[0],[])
        self.assertEqual(gate.read(self.home/'audit.json')['excluded_closed_jobs'],{'jobs':1,'projects':1})

    def test_closeout_watches_folder_mtime_not_existing_file_content(self):
        cfg,inbox,_,_,_,helper,_=self.closeout_fixture()
        folder=inbox/'sample';folder.mkdir()
        file=folder/'sample.txt';file.write_text('fixture')
        with patch.object(gate,'module',return_value=helper):
            _,baseline=gate.closeout(cfg,{})
            stamp=folder.stat().st_mtime_ns
            file.write_text('changed fixture')
            os.utime(folder,ns=(stamp,stamp))
            self.assertEqual(gate.closeout(cfg,baseline)[0],[])
            os.utime(folder,ns=(stamp+1000000000,stamp+1000000000))
            self.assertEqual([w['kind'] for w in gate.closeout(cfg,baseline)[0]],['closeout_inbox_folder'])

    def test_closeout_pagination_requires_complete_distinct_pages(self):
        pages={0:[{'id':'one'}],1:[{'id':'two'}]}
        requests=[]
        def get(path):
            requests.append(path)
            page=int(path.split('page=')[1].split('&')[0])
            return 200,{'items':pages[page],'totalCount':2}
        helper=types.SimpleNamespace(get=get)
        self.assertEqual(len(gate.closeout_catalog(helper,'projects')),2)
        self.assertTrue(all('page_size=100' in p and 'limit=' not in p for p in requests))
        pages[1]=pages[0]
        with self.assertRaises(gate.Blocked):gate.closeout_catalog(helper,'projects')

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
