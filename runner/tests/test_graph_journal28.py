"""Real HTTP concurrency fixture, not Graph production; no real auth/token calls."""
import copy
from concurrent.futures import ThreadPoolExecutor
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
import json
from pathlib import Path
import sys
import threading
import unittest
import uuid
from datetime import datetime,timezone,timedelta
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import graph_journal28 as g
import storage
import consumer28
from publish import publish_receipt
from runtime21_seam28 import patch_runtime21


class Remote:
    def __init__(self):
        self.lock=threading.Lock();self.version=1
        self.value={'events':[],'days':{'2026-12-16':[{'job':'other','status':'done'}]},'unrelated':{'keep':True}}
        self.puts=0;self.conflicts=0;self.denied=False;self.barrier=None;self.first_puts=0
    def append(self,event):
        with self.lock:self.value['events'].append(event);self.version+=1


class GraphJournal(unittest.TestCase):
    def setUp(self):
        self.remote=Remote();state=self.remote
        class Handler(BaseHTTPRequestHandler):
            def log_message(self,*args):pass
            def reply(self,status,value):
                body=json.dumps(value).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
            def do_GET(self):
                if state.denied:return self.reply(403,{'error':'fixture'})
                with state.lock:value=copy.deepcopy(state.value) if self.path.endswith('/content') else {'id':'fixture-fixed-item','eTag':'"'+str(state.version)+'"'}
                return self.reply(200,value)
            def do_PUT(self):
                raw=self.rfile.read(int(self.headers['Content-Length']))
                with state.lock:state.first_puts+=1;number=state.first_puts
                if state.barrier and number<=2:state.barrier.wait(timeout=5)
                with state.lock:
                    if self.headers.get('If-Match')!='"'+str(state.version)+'"':state.conflicts+=1;return self.reply(412,{'error':'precondition'})
                    if not self.path.endswith('/items/fixture-fixed-item/content'):return self.reply(400,{'error':'wrong-target'})
                    state.value=json.loads(raw);state.version+=1;state.puts+=1
                    return self.reply(200,{'eTag':'"'+str(state.version)+'"'})
        self.server=ThreadingHTTPServer(('127.0.0.1',0),Handler);self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
        self.origin='http://127.0.0.1:'+str(self.server.server_port)
        self.base=Path('C:/OmniAgent/runner/_test')/('graph-CAS-fixture-'+uuid.uuid4().hex)
        import requests
        origin=self.origin
        class Session:
            def request(self,method,url,**kwargs):
                from urllib.parse import urlsplit
                parts=urlsplit(url)
                if parts.netloc!='graph.microsoft.com':raise AssertionError('unexpected-host')
                return requests.request(method,origin+parts.path,**kwargs)
        self.session=Session()
        self.binding={'name':'test','relative':g.PREFIX+'dispatch/test/claims28/unit-fixture.json','enabled':True}

    def tearDown(self):self.server.shutdown();self.server.server_close();self.thread.join(timeout=2)
    def store(self,token=None):return g.GraphStore(self.binding,token_provider=token or (lambda:'synthetic-not-a-token'),session=self.session,cache_root=self.base/'cache')

    def test_actual_two_client_ETag_race_preserves_both_appenders_and_other_history(self):
        self.remote.barrier=threading.Barrier(2)
        def append(owner):
            def mutate(value):value['events'].append({'owner':owner,'runId':owner});return owner
            return self.store().update(mutate)
        with ThreadPoolExecutor(max_workers=2) as pool:result=list(pool.map(append,['pc','cloud']))
        self.assertEqual(set(result),{'pc','cloud'});self.assertEqual({r['owner'] for r in self.remote.value['events']},{'pc','cloud'})
        self.assertGreaterEqual(self.remote.conflicts,1)
        self.assertEqual(self.remote.value['days'],{'2026-12-16':[{'job':'other','status':'done'}]})
        self.assertEqual(self.remote.value['unrelated'],{'keep':True})

    def test_external_append_between_read_and_PUT_forces_fresh_mutation(self):
        calls=[]
        def mutate(value):
            calls.append(1)
            if len(calls)==1:self.remote.append({'owner':'external'})
            value['events'].append({'owner':'pc'});return 'ok'
        self.assertEqual(self.store().update(mutate),'ok')
        self.assertEqual(len(calls),2);self.assertEqual(self.remote.value['events'],[{'owner':'external'},{'owner':'pc'}])

    def test_actual_two_actor_first_claim_has_one_winner_no_duplicate_START(self):
        self.remote.barrier=threading.Barrier(2)
        def transaction(path,mutate):return self.store().update(mutate)
        now=datetime(2026,12,17,14,tzinfo=timezone.utc)
        def claim(actor):return consumer28.claim_occurrence(g.TEST_LOGICAL,'reply-drafts','2026-12-17',actor,slot='05:40',run_id='fixture-'+actor,now=now)
        with patch.object(consumer28,'update',side_effect=transaction):
            with ThreadPoolExecutor(max_workers=2) as pool:result=list(pool.map(claim,['pc-codex','claude']))
        self.assertEqual(sum(r['claimed'] for r in result),1)
        self.assertEqual(sum(r.get('status')=='started' for r in self.remote.value['events']),1)

    def test_remote_store_supports_29_cloud_job_occurrences_not_only_five_PC_jobs(self):
        def transaction(path,mutate):return self.store().update(mutate)
        now=datetime(2026,12,17,14,tzinfo=timezone.utc)
        with patch.object(consumer28,'update',side_effect=transaction):
            for number in range(29):
                result=consumer28.claim_occurrence(g.TEST_LOGICAL,'fixture-cloud-job-'+str(number),'2026-12-17','claude',shift='morning',run_id='fixture-run-'+str(number),now=now)
                self.assertTrue(result['claimed'])
        self.assertEqual(len(self.remote.value['events']),29)
        self.assertEqual(len({r['occurrence'] for r in self.remote.value['events']}),29)

    def test_PC_deadline_claim_and_progress_renewal_same_remote_CAS_history(self):
        import pc_lease28 as pc
        now=datetime.now(timezone.utc)
        with patch.object(g,'store_for',side_effect=lambda path:self.store()):
            claim=pc.claim_pc(g.TEST_LOGICAL,'reply-drafts','reply-drafts',now.astimezone(consumer28.PT).date().isoformat(),
                'fixture-PC-runtime',slot='05:40',now=now)
            self.assertEqual(datetime.fromisoformat(claim['overallDeadline']),now+timedelta(seconds=7200))
            start=copy.deepcopy(self.remote.value['events'][0])
            self.remote.append({'job':'fixture-external','status':'done','at':now.isoformat()})
            request=dict(claim=claim,progress_sequence=1,progress_digest='a'*64,completed_work_kind='completed-source',
                lease_seconds=300,overall_deadline=claim['overallDeadline'],now=now+timedelta(seconds=121))
            result=pc.renew_pc(g.TEST_LOGICAL,**request)
            self.assertTrue(result['renewed']);self.assertTrue(result['committedRevision'])
            self.assertEqual(self.remote.value['events'][0],start)
            count=self.remote.puts
            self.assertEqual(pc.renew_pc(g.TEST_LOGICAL,**request)['leaseUntil'],result['leaseUntil'])
            self.assertEqual(self.remote.puts,count) # duplicate cannot extend lease
            self.assertTrue(any(r.get('job')=='fixture-external' for r in self.remote.value['events']))
            with self.assertRaises(Exception):pc.renew_pc(g.TEST_LOGICAL,**{**request,'progress_sequence':3})
            with self.assertRaises(Exception):pc.renew_pc(g.TEST_LOGICAL,**{**request,'progress_sequence':2,'overall_deadline':(now+timedelta(days=1)).isoformat()})
            with self.assertRaises(Exception):pc.renew_pc(g.TEST_LOGICAL,**{**request,'progress_sequence':2,'now':now+timedelta(seconds=422)})

    def test_PC_runtime_cannot_steal_Claude_claim_or_revive_terminal(self):
        import pc_lease28 as pc
        now=datetime.now(timezone.utc);day=now.astimezone(consumer28.PT).date().isoformat()
        with patch.object(g,'store_for',side_effect=lambda path:self.store()):
            claude=consumer28.claim_occurrence(g.TEST_LOGICAL,'reply-drafts',day,'claude',slot='05:40',run_id='fixture-Claude',now=now)
            self.assertTrue(claude['claimed'])
            denied=pc.claim_pc(g.TEST_LOGICAL,'reply-drafts','reply-drafts',day,'fixture-PC',slot='05:40',now=now)
            self.assertFalse(denied['claimed'])
            self.assertEqual(len(self.remote.value['events']),1)

    def test_delayed_auth_or_CAS_cannot_renew_using_old_invocation_time(self):
        import pc_lease28 as pc
        now=datetime.now(timezone.utc);day=now.astimezone(consumer28.PT).date().isoformat()
        with patch.object(g,'store_for',side_effect=lambda path:self.store()):
            claim=pc.claim_pc(g.TEST_LOGICAL,'reply-drafts','reply-drafts',day,'fixture-slow-network',slot='05:40',now=now)
            puts=self.remote.puts
            with patch.object(pc,'datetime',wraps=datetime) as clock:
                clock.now.return_value=now+timedelta(seconds=301)
                with self.assertRaises(ValueError):
                    pc.renew_pc(g.TEST_LOGICAL,claim,1,'b'*64,'completed-source',300,claim['overallDeadline'])
            self.assertEqual(self.remote.puts,puts)

    def test_publisher_authorizes_REMOTE_not_stale_local_journal(self):
        now=datetime(2026,12,17,14,tzinfo=timezone.utc)
        def transaction(path,mutate):return self.store().update(mutate)
        with patch.object(consumer28,'update',side_effect=transaction):
            claim=consumer28.claim_occurrence(g.TEST_LOGICAL,'reply-drafts','2026-12-17','pc-codex',slot='05:40',now=now)
            consumer28.finish_occurrence(g.TEST_LOGICAL,claim,'pc-codex','failed','fixture-revoke',now=now)
        with patch.object(g,'store_for',return_value=self.store()):
            with self.assertRaises(ValueError):publish_receipt(self.base,self.base/'candidate',{'name':'lucas-filing-backstop'},
                {'diff':{'qualityAcceptance':True,'substanceMatch':True,'journalOnly':True}},g.TEST_LOGICAL,claim)

    def test_auth_failure_never_invokes_mutator_or_creates_START(self):
        def token():raise g.JournalUnavailable('fixture-auth-failed')
        called=[]
        with self.assertRaises(g.JournalUnavailable):self.store(token).update(lambda value:called.append(True))
        self.assertEqual(called,[]);self.assertFalse(self.remote.value['events']);self.assertEqual(self.remote.puts,0)

    def test_remote_forbidden_does_not_fall_back_to_local_document(self):
        self.remote.denied=True
        with self.assertRaisesRegex(g.JournalUnavailable,'HTTP_403'):self.store().update(lambda value:value['events'].append({'status':'started'}))
        self.assertFalse(self.remote.value['events']);self.assertEqual(self.remote.puts,0)

    def test_cached_content_never_overwrites_local_synced_journal(self):
        path=self.base/'local-cloud-mirror.json';path.parent.mkdir(parents=True);path.write_bytes(b'LEAVE THIS LOCAL FILE ALONE')
        with patch.object(g,'PRODUCTION',path):self.store().update(lambda value:value['events'].append({'fixture':'event'}))
        self.assertEqual(path.read_bytes(),b'LEAVE THIS LOCAL FILE ALONE')
        self.assertTrue((self.base/'cache').exists()) # Only the C-root cache is written.

    def test_nonjournal_storage_update_remains_local_without_auth(self):
        path=self.base/'ordinary.json'
        with patch.object(g,'TokenProvider',side_effect=AssertionError('auth must not be touched')):
            storage.update(path,lambda value:value.update({'ordinary':True}),default={})
        self.assertEqual(json.loads(path.read_text()),{'ordinary':True})

    def test_storage_journal_update_and_read_route_remote_never_atomic_local(self):
        path=g.TEST_LOGICAL;before=path.read_bytes() if path.exists() else None
        with patch.object(g,'store_for',return_value=self.store()):
            storage.update(path,lambda value:value['events'].append({'owner':'through-storage'}))
            self.assertEqual(storage.read_authoritative(path)['events'],[{'owner':'through-storage'}])
            with self.assertRaises(g.UnsafeJournalReplace):storage.atomic(path,b'{"events":[]}')
        self.assertEqual(path.read_bytes() if path.exists() else None,before)

    def test_no_plain_whole_journal_overwrite_or_history_deletion(self):
        with self.assertRaises(g.UnsafeJournalReplace):g.commit_read_delta(g.PRODUCTION,{'events':[]})
        self.remote.append({'owner':'preserve'})
        with self.assertRaises(g.UnsafeJournalReplace):self.store().update(lambda value:value['events'].clear())
        self.assertEqual(self.remote.value['events'],[{'owner':'preserve'}])

    def test_tracked_legacy_delta_preserves_append_after_read(self):
        store=self.store();value=store.read_snapshot().document
        value['events'].append({'owner':'legacy-atomic'})
        self.remote.append({'owner':'external'})
        with patch.object(g,'store_for',return_value=store):self.assertTrue(g.commit_read_delta(g.TEST_LOGICAL,value))
        self.assertEqual(self.remote.value['events'],[{'owner':'external'},{'owner':'legacy-atomic'}])

    def test_tracked_delta_conflict_never_overwrites_somebody_elses_field(self):
        store=self.store();value=store.read_snapshot().document;value['unrelated']['keep']='mine'
        with self.remote.lock:self.remote.value['unrelated']['keep']='external';self.remote.version+=1
        with patch.object(g,'store_for',return_value=store):
            with self.assertRaises(g.JournalConflict):g.commit_read_delta(g.TEST_LOGICAL,value)
        self.assertEqual(self.remote.value['unrelated']['keep'],'external')

    def test_noop_mutation_performs_no_PUT(self):
        self.assertEqual(self.store().update(lambda value:'no-change'),'no-change');self.assertEqual(self.remote.puts,0)

    def test_runtime21_read_and_legacy_atomic_use_remote_delta_other_JSON_unchanged(self):
        source='''import sys,json,os
from pathlib import Path
AGENT=Path('C:/OmniAgent')
OUTPUT=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
def read(path):return json.loads(Path(path).read_text(encoding='utf-8-sig'))
def atomic(path,value):
 path=Path(path);content=(json.dumps(value,ensure_ascii=False,indent=2)+'\\n').encode()
 if path.exists() and path.read_bytes()==content:return False
 path.parent.mkdir(parents=True,exist_ok=True)
 pending=path.with_name(path.name+'.pending')
 with pending.open('wb') as stream:stream.write(content);stream.flush();os.fsync(stream.fileno())
 os.replace(pending,path);return True
'''
        raw=source.replace('\n','\r\n').encode();patched=patch_runtime21(raw)
        self.assertEqual(patched.count(b'\n'),patched.count(b'\r\n'))
        with self.assertRaises(ValueError):patch_runtime21(patched)
        ns={};exec(compile(patched,'fixture-runtime21','exec'),ns)
        store=self.store()
        with patch.object(g,'store_for',return_value=store):
            value=ns['read'](g.TEST_LOGICAL);value['events'].append({'owner':'runtime21'})
            self.remote.append({'owner':'external'})
            self.assertTrue(ns['atomic'](g.TEST_LOGICAL,value))
            with self.assertRaises(g.UnsafeJournalReplace):ns['atomic'](g.TEST_LOGICAL,{'events':[]})
        self.assertEqual(self.remote.value['events'],[{'owner':'external'},{'owner':'runtime21'}])
        ordinary=self.base/'normal-feed.json';payload={'docs':{'keep':{'title':'Fixture feed','status':'open'}}}
        self.assertTrue(ns['atomic'](ordinary,payload));self.assertEqual(ns['read'](ordinary),payload)
        self.assertFalse(ns['atomic'](ordinary,payload))

    def test_scope_is_exact_and_production_disabled_fails_closed(self):
        self.assertTrue(g.is_journal(g.PRODUCTION));self.assertTrue(g.is_journal(g.TEST_LOGICAL))
        self.assertFalse(g.is_journal(self.base/'gate/shift-journal.json'))
        with patch.object(g,'server_config',return_value={}):
            with self.assertRaisesRegex(g.JournalUnavailable,'not_activated'):g.update_authoritative(g.PRODUCTION,lambda value:None)
        for path in ['dispatch/test/claims28/../other.json','dispatch/test/claims28/a/b.json','gate/other.json']:
            with self.assertRaises(g.JournalUnavailable):g.GraphStore({'name':'test','relative':g.PREFIX+path,'enabled':True},session=self.session)


if __name__=='__main__':unittest.main()
