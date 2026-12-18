"""Synthetic shared-consumer/CAS fixtures. No Graph requests or live claims."""
import copy,datetime as dt,hashlib,sys,threading,unittest,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_transport28 import Transport
from cloud_claim_schema28 import RequestRejected,parse_request,canonical_bytes
from test_cloud_claim_broker28 import metadata,PRINCIPALS,OWNER,ROOT
import consumer28

class Store:
    def __init__(self):self.doc={'events':[],'legacy':{'claimToken':'FAKE-old-PC-token'}};self.lock=threading.Lock()
    def update(self,fn):
        with self.lock:
            proposed=copy.deepcopy(self.doc);result=fn(proposed);self.doc=proposed;return result

class TransportTests(unittest.TestCase):
    def setUp(self):
        self.t=Transport.__new__(Transport);self.t.root=ROOT;self.t.store=Store()
        class FixtureSigner:
            def sign(self,raw):return {'keyId':'FAKE-KV-fixture','value':hashlib.sha256(raw).hexdigest()}
        self.t.capabilitySigner=FixtureSigner()
        self.t.config={'overallBudgetSeconds':3600,'testPlan':{'jobs':[{'job':'FAKE-job','shift':'morning','has_work':True}]}}
        self.day=dt.datetime.now(consumer28.PT).date().isoformat()
        self.t.config['testPlan']['date']=self.day
        self.base={'schemaVersion':1,'job':'FAKE-job','scheduledDate':self.day,'shift':'morning','occurrence':self.day+'|FAKE-job|morning'}
        self.principal={'aadId':OWNER,'upn':'tcm@omnimechusa.com','actor':'claude'}
    def call(self,op,**kw):
        request={**self.base,'op':op,'requestId':str(uuid.uuid4()),**kw}
        result=self.t.execute(request,self.principal,hashlib.sha256(canonical_bytes(request)).hexdigest(),self.t.config)
        return result,request
    def test_actual_consumer_first_claim_dedup_and_finish(self):
        first,request=self.call('claim');second,_=self.call('claim')
        self.assertTrue(first['claimed']);self.assertFalse(second['claimed'])
        again=self.t.execute(request,self.principal,hashlib.sha256(canonical_bytes(request)).hexdigest(),self.t.config)
        self.assertEqual(first,again)
        result,_=self.call('finish',claimId=first['claimId'],claimToken=first['claimToken'],status='done')
        self.assertEqual(result['status'],'done');self.assertEqual(self.t.store.doc['legacy']['claimToken'],'FAKE-old-PC-token')
        self.assertEqual(sum(r['status']=='started' for r in self.t.store.doc['events']),1)
        self.assertNotIn(first['claimToken'],str(self.t.store.doc))
    def test_renew_progress_deadline_owner_and_no_second_start(self):
        first,_=self.call('claim');fields={'claimId':first['claimId'],'claimToken':first['claimToken'],'completedProgressSequence':1,'completedProgressDigest':'1'*64,'immutableOverallDeadline':first['immutableOverallDeadline'],'completedWorkKind':'completed-unit'}
        for bad in ({'claimToken':'wrong'},{'completedProgressSequence':3},{'completedWorkKind':'clock'},{'immutableOverallDeadline':'2099-01-01T00:00:00+00:00'}):
            before=copy.deepcopy(self.t.store.doc)
            with self.subTest(bad=bad),self.assertRaises(RequestRejected):self.call('renew',**{**fields,**bad})
            self.assertEqual(self.t.store.doc,before)
        renewed,request=self.call('renew',**fields);self.assertTrue(renewed['renewed'])
        same=self.t.execute(request,self.principal,hashlib.sha256(canonical_bytes(request)).hexdigest(),self.t.config)
        self.assertEqual(same,renewed)
        with self.assertRaises(RequestRejected):self.call('renew',**fields)
        self.assertEqual(sum(r['status']=='started' for r in self.t.store.doc['events']),1)
    def test_expired_claim_cannot_renew(self):
        first,_=self.call('claim');self.t.store.doc['events'][-1]['leaseUntil']='2000-01-01T00:00:00+00:00'
        with self.assertRaises(ValueError):self.call('renew',claimId=first['claimId'],claimToken=first['claimToken'],completedProgressSequence=1,completedProgressDigest='1'*64,immutableOverallDeadline=first['immutableOverallDeadline'],completedWorkKind='completed-source')
    def test_renewal_fence_is_signed_denial_without_aborting_broker(self):
        from test_cloud_claim_broker28 import FakeTransport,sign,verify,PRINCIPALS
        from cloud_claim_broker28 import Broker
        first,_=self.call('claim');self.t.store.doc['events'][-1]['leaseUntil']='2000-01-01T00:00:00+00:00'
        req={**self.base,'schemaVersion':1,'requestId':str(uuid.uuid4()),'op':'renew','claimId':first['claimId'],'claimToken':first['claimToken'],'completedProgressSequence':1,'completedProgressDigest':'1'*64,'immutableOverallDeadline':first['immutableOverallDeadline'],'completedWorkKind':'completed-source'}
        ingress=FakeTransport([req]);ingress.execute=lambda r,p,h,c:self.t.execute(r,p,h,self.t.config)
        broker=Broker({'root':ROOT,'journalPath':'Open Construction Projects/Claude outputs/dispatch/test/claims28/FAKE-test.json','principals':PRINCIPALS,'enabled':True},ingress,sign,verify)
        result=broker.tick();self.assertEqual(result['status'],'completed');self.assertEqual(result['processed'][0]['status'],'denied')
        self.assertEqual(ingress.receipts[req['requestId']]['payload']['result']['reason'],'claim_lost_expired_or_terminal')
        self.assertEqual(len(self.t.store.doc['events']),1)
    def test_expiry_is_checked_at_actual_CAS_mutation_not_prior_RPC_time(self):
        first,_=self.call('claim');lease=dt.datetime.fromisoformat(first['leaseUntil']);times=iter([lease-dt.timedelta(seconds=1),lease+dt.timedelta(seconds=1)]);self.t._now=lambda:next(times)
        with self.assertRaises(RequestRejected):self.call('renew',claimId=first['claimId'],claimToken=first['claimToken'],completedProgressSequence=1,completedProgressDigest='1'*64,immutableOverallDeadline=first['immutableOverallDeadline'],completedWorkKind='completed-source')
        self.assertEqual(len(self.t.store.doc['events']),1)
    def test_arbitrary_job_rejected(self):
        self.base['job']='FAKE-not-listed'
        with self.assertRaises(RequestRejected):self.call('claim')
    def test_future_day_and_no_work_cannot_claim(self):
        self.base['scheduledDate']='2099-01-01';self.base['occurrence']='2099-01-01|FAKE-job|morning'
        with self.assertRaises(RequestRejected):self.call('claim')
        self.base['scheduledDate']=self.day;self.base['occurrence']=self.day+'|FAKE-job|morning'
        self.t.config['testPlan']['jobs'][0]['has_work']=False
        with self.assertRaises(RequestRejected):self.call('claim')
    def test_real_central_routing_release_closed_does_not_reserve_future_PC(self):
        # Actual repo routing source, installed hash/AST binding is covered by
        # test_central_source28. Never requires a Croot installed source module.
        import importlib.util
        spec=importlib.util.spec_from_file_location('fixture_slots28',Path(__file__).resolve().parents[2]/'tools/pc28/fallback_pc_slots28.py')
        slots=importlib.util.module_from_spec(spec);spec.loader.exec_module(slots)
        from cloud_claim_schema28 import PRODUCTION_ROOT
        self.t.root=PRODUCTION_ROOT;now=dt.datetime(2026,12,17,5,30,tzinfo=consumer28.PT)
        self.t._now=lambda:now
        plan={'date':'2026-12-17','checked_at':now.isoformat(),'shifts':{'morning':'05:30'},'jobs':[{'job':'reply-drafts-morning','shift':'morning','has_work':True,'procedure':'FAKE-existing-procedure','claude_has_work':False}],'pcRouting28':{'jobs':{}}}
        self.t._server_plan=lambda request,now:copy.deepcopy(plan)
        policy={'reply-drafts':{'eligible':False,'certifiedEnabled':True,'releaseReadiness':{'allowed':False},'reason':'live61','slots':{'morning':'05:40'},'graceMinutes':5,'certificateSHA256':None}}
        self.t._routing_context=lambda:(slots,copy.deepcopy(policy),{'occurrences':{}})
        self.base.update(job='reply-drafts-morning',scheduledDate=plan['date'],occurrence=plan['date']+'|reply-drafts|05:40')
        first,_=self.call('claim');self.assertTrue(first['claimed'])
        self.assertEqual(len(self.t.store.doc['events']),1)
        self.t.store=Store();policy['reply-drafts'].update(eligible=True,releaseReadiness={'allowed':True},certificateSHA256='a'*64,enabledAt='2026-12-17T05:00:00-08:00')
        second,_=self.call('claim');self.assertFalse(second['claimed']);self.assertEqual(self.t.store.doc['events'],[])
        self.t.store=Store();policy['reply-drafts'].update(eligible=False,certifiedEnabled=False,releaseReadiness={'allowed':False})
        third,_=self.call('claim');self.assertTrue(third['claimed'])
    def test_uncertain_commit_recovers_only_from_authoritative_evidence(self):
        import graph_journal28 as journal
        from types import SimpleNamespace
        original=self.t.store.update
        def lost_response(fn):original(fn);raise journal.JournalCommitUncertain('FAKE response lost after commit')
        self.t.store.update=lost_response
        self.t.store.read_snapshot=lambda:SimpleNamespace(document=copy.deepcopy(self.t.store.doc),etag='FAKE-remote-revision')
        first,_=self.call('claim');self.assertTrue(first['claimed'])
        self.assertEqual(sum(r['status']=='started' for r in self.t.store.doc['events']),1)
        def no_commit(fn):raise journal.JournalCommitUncertain('FAKE PUT conflict no commit')
        self.t.store.update=no_commit
        second,_=self.call('claim');self.assertFalse(second['claimed']);self.assertTrue(second['recoveredByAuthoritativeRead'])
        self.t.store.doc={'events':[]}
        with self.assertRaises(journal.JournalCommitUncertain):self.call('claim')
    def test_schema_requires_token_and_completed_kind(self):
        first,_=self.call('claim');request={**self.base,'schemaVersion':1,'op':'renew','requestId':str(uuid.uuid4()),'claimId':first['claimId'],'claimToken':first['claimToken'],'completedProgressSequence':1,'completedProgressDigest':'a'*64,'immutableOverallDeadline':first['immutableOverallDeadline'],'completedWorkKind':'validated-result'}
        parse_request(canonical_bytes(request),metadata(request['requestId']),PRINCIPALS)
        for field in ('claimToken','completedWorkKind','completedProgressSequence','completedProgressDigest','immutableOverallDeadline'):
            missing=dict(request);del missing[field]
            with self.subTest(field=field),self.assertRaises(RequestRejected):parse_request(canonical_bytes(missing),metadata(request['requestId']),PRINCIPALS)

if __name__=='__main__':unittest.main()
