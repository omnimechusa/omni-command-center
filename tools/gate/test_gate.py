import importlib.util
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
        self.cfg = {'trigger_id':'trig_fixture'}
        self.env = patch.dict(os.environ,{'OMNI_CC_TCM_ROUTINE_TOKEN':'fixture-never-transmitted'})
        self.env.start()
        self.addCleanup(self.env.stop)

    def events(self):
        return [json.loads(line) for line in (self.home/'gate.log').read_text().splitlines()]

    def invoke(self,checker,transport,observe=False):
        with redirect_stdout(io.StringIO()):
            return gate.run('systems',self.cfg,home=self.home,checker=checker,transport=transport,observe=observe)

    def test_no_work_never_fires_and_one_line_per_time(self):
        calls=[]
        for _ in range(3):
            self.assertEqual(self.invoke(lambda *_:([],{'revision':'a'}),lambda *a:calls.append(a)),0)
        self.assertEqual(calls,[])
        self.assertEqual(len(self.events()),3)
        self.assertEqual([e['status'] for e in self.events()],['baseline','no_work','no_work'])

    def test_work_fires_once_and_includes_work_list(self):
        calls=[]
        work=[gate.item('approved_systems_card','sample-1','revision-1')]
        for _ in range(2):
            self.invoke(lambda *_:(work,{}),lambda *args:calls.append(args))
        self.assertEqual(len(calls),1)
        self.assertEqual(calls[0][1],work)
        self.assertEqual(self.events()[-1]['status'],'already_fired_unchanged_work')

    def test_ambiguous_receipt_blocks_every_automatic_retry(self):
        calls=[]
        def uncertain(*args):
            calls.append(args)
            raise gate.Blocked('routine_fire_receipt_uncertain_manual_review_required')
        check=lambda *_:([gate.item('approved','sample-1','v1')],{})
        self.assertEqual(self.invoke(check,uncertain),2)
        self.assertEqual(self.invoke(check,uncertain),2)
        self.assertEqual(len(calls),1)
        self.assertIn('unresolved_fire_intent',self.events()[-1]['reason'])

    def test_observe_does_not_consume_pending_work(self):
        calls=[]
        check=lambda *_:([gate.item('approved','sample-1','v1')],{'revision':'v1'})
        self.invoke(check,lambda *a:calls.append(a),observe=True)
        self.assertEqual(calls,[])
        self.assertFalse((self.home/'systems-state.json').exists())
        self.invoke(check,lambda *a:calls.append(a))
        self.assertEqual(len(calls),1)

    def test_missing_source_blocks_and_preserves_state(self):
        path=self.home/'systems-state.json'
        original={'snapshot':{'documents':{'sample':'v1'}}}
        gate.save(path,original)
        def missing(*_):
            raise gate.Blocked('source_missing_or_invalid')
        self.assertEqual(self.invoke(missing,lambda *_:self.fail('fired')),2)
        self.assertEqual(gate.read(path),original)

    def test_missing_auth_never_attempts_fire(self):
        with patch.dict(os.environ,{'OMNI_CC_TCM_ROUTINE_TOKEN':''}):
            self.invoke(lambda *_:([gate.item('approved','sample','v1')],{}),lambda *_:self.fail('fired'))
        self.assertEqual(self.events()[-1]['reason'],'existing_routine_fire_token_missing')
        self.assertFalse((self.home/'systems-state.json').exists())

    def test_proposal_uses_content_not_timestamp(self):
        first=self.home/'instructions.txt';second=self.home/'MASTER.md'
        first.write_text('Revision 1');second.write_text('Revision A')
        cfg={'revision_files':[str(first),str(second)]}
        work,baseline=gate.proposal(cfg,{})
        self.assertEqual(work,[])
        first.touch();self.assertEqual(gate.proposal(cfg,baseline)[0],[])
        first.write_text('Revision 2')
        self.assertEqual(len(gate.proposal(cfg,baseline)[0]),1)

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

    def test_sop_requires_both_fresh_complete_sources(self):
        p=self.home/'sop.json'
        source={'updated':gate.datetime.now(gate.timezone.utc).isoformat(),'complete':True,'documents':[
            {'source':'project','name':'Sample','updated_at':'v1'},
            {'source':'setup-skills','name':'Setup','updated_at':'v1'}]}
        gate.save(p,source)
        cfg={'document_index':str(p)}
        work,baseline=gate.sop(cfg,{})
        self.assertEqual(work,[])
        source['documents'][0]['updated_at']='v2';gate.save(p,source)
        self.assertEqual(len(gate.sop(cfg,baseline)[0]),1)
        source['complete']=False;gate.save(p,source)
        with self.assertRaises(gate.Blocked):gate.sop(cfg,baseline)

    def test_fire_is_only_existing_endpoint_no_redirect_no_retry(self):
        requests=[]
        class Response:
            status=200
            def __enter__(self):return self
            def __exit__(self,*_):pass
        helper=types.SimpleNamespace(NoRedirect=gate.module(gate.AGENT/'cc-queue/cc_queue_wake.py','fixture_fire').NoRedirect)
        opener=types.SimpleNamespace(open=lambda request,timeout:(requests.append(request) or Response()))
        with patch.object(gate,'module',return_value=helper),patch.object(gate,'build_opener',return_value=opener):
            gate.fire(self.cfg,[gate.item('sample','sample-id','v1')])
        self.assertEqual(len(requests),1)
        self.assertEqual(requests[0].full_url,'https://api.anthropic.com/v1/claude_code/routines/trig_fixture/fire')
        payload=json.loads(requests[0].data)
        self.assertIn('sample-id',payload['text'])


if __name__=='__main__':
    unittest.main()
