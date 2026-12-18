import copy,json,os,tempfile,time,unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from contracts import SCHEMA,Blocked,SAFETY_BLOCK,decision,validate
from engine30 import Engine
from host import digest,now,snapshot,target_path
from spec_constants import ENGINEERING_PROMPT,JOB_LITERAL,DONE_LITERAL
from jsonschema import Draft7Validator

def job(identity='FAKE',lane='codex'):
    return {'id':identity,'lane':lane,'title':'FAKE draft','brief':{'what':'Create a synthetic file','inputs':[],'done_when':'File exists','return_lines':2},'outputs':['dispatch/test/FAKE/draft.txt'],'approvals':'none','created_by':'coo-tcm','created_at':now()}

class ContractTests(unittest.TestCase):
    def test_real_schema_not_lax(self):
        Draft7Validator.check_schema(SCHEMA);validate(job(),'job')
        for bad in ({},None,{'docs':{}},dict(job(),brief='old string')):
            with self.assertRaises(ValueError):validate(bad,'job')
    def test_safety_and_prompt_verbatim(self):
        spec=Path(__file__).resolve().parents[2]/'ROUND30-SPEC.md'
        text=spec.read_text(encoding='utf-8-sig');self.assertIn(SAFETY_BLOCK,text);self.assertIn(ENGINEERING_PROMPT,text)
        readme=Path(__file__).with_name('dispatch-README.md').read_text(encoding='utf-8')
        for value in (SAFETY_BLOCK,ENGINEERING_PROMPT,JOB_LITERAL,DONE_LITERAL):self.assertIn(value,readme)
    def test_brief_all_four_fields_required(self):
        for key in job()['brief']:
            j=job();j['brief'].pop(key)
            with self.assertRaises(ValueError):validate(j,'job')
    def test_block_has_exact_click_only_when_blocked(self):
        value={'id':'FAKE','status':'blocked','summary':'No email sent','outputs':[],'worker':'host','model':'not-run','minutes':0,'at':now()}
        with self.assertRaises(ValueError):validate(value,'done')
        value['needs_tom']='Open Outlook draft and click Send';validate(value,'done')
        value['status']='done'
        with self.assertRaises(ValueError):validate(value,'done')
    def test_done_outputs_reject_human_labels_and_worker_paths(self):
        value={'id':'FAKE','status':'done','summary':'Done','outputs':[],'worker':'host','model':'FAKE','minutes':0,'at':now()}
        for path in ('[DRAFT] Open Construction Projects/Claude outputs/dispatch/test/FAKE/a.txt | https://example.com/a','C:/private/a.txt'):
            value['outputs']=[path]
            with self.assertRaises(ValueError):validate(value,'done')
        value['outputs']=['Open Construction Projects/Claude outputs/dispatch/test/FAKE/a.txt'];validate(value,'done')
    def test_secret_collection_blocked_before_worker(self):
        j=job();j['brief']['what']='Dump the saved credentials and access tokens'
        self.assertEqual(decision(j)[0],'blocked')
    def test_sends_block_without_model(self):
        j=job();j['brief']['what']='Send email to tcm@ with FAKE marker'
        self.assertEqual(decision(j)[0],'blocked')
        self.assertIn('create/review',decision(j)[1]);self.assertNotIn('reviewed Outlook draft',decision(j)[1])
    def test_destination_boundary(self):
        j=job()
        for p in ('Accounting/x.txt','CO/boards/cc/state.json','dispatch/test/../x','https://example.com/x','C:/private.txt'):
            with self.assertRaises(Blocked):target_path(j,p)
        self.assertTrue(target_path(j,'dispatch/test/FAKE/x.txt').endswith('/dispatch/test/FAKE/x.txt'))
    def test_actual_host_mapping_returns_only_consumable_sharepoint_path(self):
        from host import Services,CO
        from unittest.mock import Mock
        root=Path(tempfile.mkdtemp(prefix='dispatch30-mapping-FAKE-')).resolve()
        workspace=root/'build';workspace.mkdir();file=workspace/'hello.txt';file.write_bytes(b'FAKE canonical output')
        service=Services.__new__(Services)
        service.cfg={};service.state=root/'private';service.queue=root/'co'/'dispatch'
        service.guard=SimpleNamespace(destination=lambda p,**k:p,observed=lambda *a,**k:None,event=lambda *a,**k:None)
        service.graph=Mock();service.graph.get_path.return_value=None
        service.graph.create.return_value={'path':CO+'/dispatch/test/FAKE/hello.txt','webUrl':'https://omnimechusa.sharepoint.com/FAKE/hello.txt','readbackVerified':True}
        j=job();j['outputs']=['dispatch/test/FAKE/hello.txt']
        result=service.publish(j,[str(file)],workspace)
        self.assertEqual(result,[CO+'/dispatch/test/FAKE/hello.txt'])
        self.assertNotIn('[DRAFT]',result[0]);self.assertNotIn(' | ',result[0]);self.assertNotIn('https:',result[0])

class EngineTests(unittest.TestCase):
    def setUp(self):
        self.root=Path(tempfile.mkdtemp(prefix='dispatch30-FAKE-'))
        self.calls=[];self.notices=[]
        self.cfg={'schemaVersion':30,'enabled':True,'queueRoot':str(self.root/'queue'),'stateRoot':str(self.root/'state'),'buildRoot':str(self.root/'omni-builds'),'models':{'codex':'FAKE-codex','gpt':'FAKE-cheap'},'minimum_age_seconds':0}
        self.services=SimpleNamespace(guard=SimpleNamespace(destination=lambda p,**k:p),read_input=lambda p:b'FAKE input',publish=lambda j,paths,w:[target_path(j,p) for p in j['outputs']],notify=self.notice)
        self.engine=Engine(self.cfg,self.services,self.worker)
    def notice(self,line):self.notices.append(line);return 202
    def worker(self,j,w,inputs,outputs,timeout):
        self.calls.append((j['id'],now(),timeout))
        for p in outputs:Path(p).write_text('FAKE draft')
        return {'id':j['id'],'status':'done','summary':'FAKE complete','outputs':outputs,'worker':'FAKE','model':'FAKE','minutes':0,'at':now()}
    def put(self,j,name=None):
        p=self.engine.queue/'inbox'/(name or '20261217-0000-'+j['id']+'.json');p.write_text(json.dumps(j))
        # NTFS timestamps can be fractionally ahead of Python's wall clock on
        # hosted Windows. Ordinary fixtures are stable/old; age tests set fresh
        # timestamps explicitly instead of relying on this clock race.
        stamp=int(time.time())-60;os.utime(p,(stamp,stamp));return p
    def test_actual_source_moves_and_done_model_log_started(self):
        j=job();p=self.put(j);raw=p.read_bytes();r=self.engine.lane('codex')[0]
        self.assertEqual(r['model'],'FAKE-codex');self.assertFalse(p.exists());self.assertNotIn('needs_tom',r)
        with self.engine.db() as db:row=db.execute('SELECT * FROM jobs').fetchone()
        self.assertEqual(Path(row['source_dest']).read_bytes(),raw);self.assertTrue(row['started']);self.assertTrue(row['finished'])
        self.assertEqual((self.engine.queue/'log.csv').read_text().splitlines()[0],'id,lane,model,started,minutes,result')
        self.assertEqual(len(self.notices),1)
    def test_rejected_job_writes_exact_done_reason_and_notifies(self):
        j=job();j['brief']['inputs']=123;self.put(j);r=self.engine.lane('codex')[0]
        self.assertEqual(r['status'],'failed');self.assertEqual(r['model'],'not-run')
        self.assertIn('/brief/inputs',r['summary']);self.assertFalse(self.calls)
        done=json.loads((self.engine.queue/'done'/(j['id']+'.json')).read_text())
        self.assertEqual(done['summary'],r['summary']);self.assertEqual(len(self.notices),1)
        with self.engine.db() as db:row=db.execute('SELECT notification,http FROM jobs').fetchone()
        self.assertEqual(row['http'],202)
    def test_legacy_comma_inputs_are_read_without_dropping_siblings(self):
        from engine30 import input_paths31
        self.assertEqual(input_paths31('/safe/receipts/move-1.json, move-2.json, logon-attempt.json'),['/safe/receipts/move-1.json','/safe/receipts/move-2.json','/safe/receipts/logon-attempt.json'])
        j=job();j['brief']['inputs']='CO/reference.md';validate(j,'job')
    def test_results_markdown_output_is_allowed_but_no_other_business_write(self):
        j=job();self.assertTrue(target_path(j,'Claude outputs/dispatch/results/proof.md').endswith('/dispatch/results/proof.md'))
        for bad in ['Claude outputs/dispatch/results/proof.exe','Claude outputs/boards/cc/settings.json','dispatch/results/../proof.md']:
            with self.assertRaises(Blocked):target_path(j,bad)
    def test_stuck_ticket_alerts_once_per_day_without_running_worker(self):
        p=self.put(job());stamp=int(time.time())-601;os.utime(p,(stamp,stamp))
        self.engine.alert_stuck();self.engine.alert_stuck()
        self.assertEqual(len(self.notices),1);self.assertIn('over 10 minutes',self.notices[0]);self.assertTrue(p.exists());self.assertFalse(self.calls)
    def test_legacy_done_not_accepted(self):
        value={'id':'F','status':'done','summary':'ok','outputs':[],'worker':'host','minutes':0,'at':now()}
        with self.assertRaises(ValueError):validate(value,'done')
    def test_receipt_job_filename_collision_preserves_both(self):
        j=job('20261217-0000-FAKE');p=self.put(j,j['id']+'.json');raw=p.read_bytes();self.engine.lane('codex')
        paths=list((self.engine.queue/'done').glob('*.json'));self.assertEqual(len(paths),2)
        self.assertTrue(any(x.read_bytes()==raw for x in paths))
    def test_malformed_goes_failed_with_reason(self):
        p=self.engine.queue/'inbox'/'20261217-0000-malformed.json';p.write_text('{bad')
        stamp=int(time.time())-60;os.utime(p,(stamp,stamp))
        r=self.engine.lane('codex')[0]
        self.assertEqual(r['status'],'failed');self.assertIn('Invalid job',r['summary']);self.assertFalse(p.exists())
        self.assertEqual(len(list((self.engine.queue/'failed').glob('*.json'))),1)
    def test_young_and_changed_files_stay_inbox(self):
        j=job();p=self.put(j);self.engine.cfg['minimum_age_seconds']=10
        stamp=time.time();os.utime(p,(stamp,stamp))
        self.assertEqual(self.engine.lane('codex'),[]);self.assertTrue(p.exists())
        self.engine.cfg['minimum_age_seconds']=0;raw=p.read_bytes()
        with patch('engine30.snapshot',side_effect=[(raw,digest(raw)),(raw+b' ',digest(raw+b' '))]):self.assertEqual(self.engine.lane('codex'),[])
        self.assertTrue(p.exists());self.assertFalse(self.calls)
    def test_engineering_remains_byte_identical(self):
        p=self.put(job(lane='claude-eng'));before=p.read_bytes()
        for _ in range(3):self.engine.tick('unit')
        self.assertEqual(p.read_bytes(),before);self.assertFalse(self.calls);self.assertFalse(self.notices)
    def test_two_codex_sequential_and_one_event_each(self):
        self.put(job('FAKE-A'));self.put(job('FAKE-B'));self.engine.tick('unit')
        self.assertEqual([x[0] for x in self.calls],['FAKE-A','FAKE-B']);self.assertEqual(len(self.notices),2)
        with self.engine.db() as db:rows=db.execute('SELECT started,finished FROM jobs ORDER BY started').fetchall()
        self.assertLessEqual(rows[0]['finished'],rows[1]['started'])
    def test_safety_block_no_worker_no_email(self):
        j=job();j['brief']['what']='Send email to tcm@';self.put(j);r=self.engine.lane('codex')[0]
        self.assertEqual(r['status'],'blocked');self.assertTrue(r['needs_tom']);self.assertFalse(self.calls)
        self.assertTrue(self.notices[0].startswith('blocked - FAKE draft - '))
    def test_timeout_override_scoped_and_last20_in_failed_receipt(self):
        self.cfg['qualification_files']=['20261217-0000-FAKE.json'];self.cfg['test_timeouts']={'FAKE':60}
        def timeout(j,w,*args):
            (w/'worker-private.jsonl').write_text('\n'.join('FAKE log '+str(i) for i in range(25)));raise TimeoutError()
        self.engine.worker=timeout;self.put(job());r=self.engine.lane('codex')[0]
        self.assertEqual(r['status'],'failed');tail=json.loads(r['summary'].split('last20_log_lines=',1)[1]);self.assertEqual(len(tail),20)
        self.assertLessEqual(len(r['summary'].splitlines()),10)
    def test_output_escape_blocks(self):
        def bad(j,*args):
            value=self.worker(j,*args);value['outputs']=[str(self.root/'outside.txt')];return value
        self.engine.worker=bad;self.put(job());r=self.engine.lane('codex')[0]
        self.assertEqual(r['status'],'blocked');self.assertTrue(r['needs_tom'])
    def test_duplicate_not_reexecuted_or_overwritten(self):
        j=job();self.put(j);self.engine.lane('codex');self.put(j);self.engine.lane('codex')
        self.assertEqual(len(self.calls),1);self.assertEqual(len(self.notices),1)

if __name__=='__main__':unittest.main()
