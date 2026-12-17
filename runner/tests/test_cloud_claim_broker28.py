"""Synthetic isolated transport fixtures, never production claims or Graph writes."""
import copy,datetime as dt,hashlib,json,sys,threading,unittest,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_schema28 import parse_request,canonical_bytes,RequestRejected,closed_root
from cloud_claim_broker28 import Broker
OWNER='11111111-1111-4111-8111-111111111111';OTHER='22222222-2222-4222-8222-222222222222'
PRINCIPALS={OWNER:{'upn':'tcm@omnimechusa.com','actor':'claude'}}
ROOT='Open Construction Projects/Claude outputs/dispatch/test/claims28/33333333-3333-4333-8333-333333333333'
def metadata(identity,owner=OWNER):return {'id':identity,'name':identity+'.json','eTag':'FAKE-'+identity,'createdBy':{'user':{'id':owner}},'lastModifiedBy':{'user':{'id':owner}},'createdDateTime':dt.datetime.now(dt.timezone.utc).isoformat()}
def request(op='claim'):
    result={'schemaVersion':1,'requestId':str(uuid.uuid4()),'op':op}
    if op!='probe':result.update(job='FAKE-job',scheduledDate='2026-12-17',shift='morning',occurrence='2026-12-17|FAKE-job|morning')
    return result
def sign(raw):return {'algorithm':'RS256','keyId':'FAKE-test-only','value':hashlib.sha256(raw).hexdigest()}
def verify(raw,sig):return sig==sign(raw)
class FakeTransport:
    def __init__(self,requests):self.requests=requests;self.receipts={};self.executeCount=0;self.winner=None;self.lock=threading.Lock();self.legacy={'pcClaimToken':'FAKE-preserve-verbatim'}
    def list_requests(self,root,limit):return [metadata(r['requestId']) for r in self.requests][:limit]
    def read_request(self,meta):return canonical_bytes(next(r for r in self.requests if r['requestId']==meta['id'])),copy.deepcopy(meta)
    def read_receipt(self,root,key):return copy.deepcopy(self.receipts.get(key))
    def probe(self,config):return {'journalWritten':False,'transport':'FAKE-local-fixture'}
    def execute(self,req,principal,fingerprint,config):
        with self.lock:
            self.executeCount+=1
            if self.winner:return {'claimed':False,'reason':'already-claimed'}
            self.winner=req['requestId'];return {'claimed':True,'claimId':req['requestId'],'claimToken':'FAKE-returned-unchanged'}
    def create_receipt(self,root,key,value):
        with self.lock:
            if key in self.receipts and self.receipts[key]!=value:raise RequestRejected('immutable_receipt_conflict')
            self.receipts.setdefault(key,copy.deepcopy(value))
class CloudClaimTests(unittest.TestCase):
    def config(self):return {'root':ROOT,'journalPath':'Open Construction Projects/Claude outputs/dispatch/test/claims28/FAKE-test.json','principals':PRINCIPALS,'enabled':True}
    def broker(self,transport):return Broker(self.config(),transport,sign,verify)
    def test_identity_is_metadata_only_and_payload_spoofing_rejected(self):
        req=request();raw=canonical_bytes(req)
        with self.assertRaises(RequestRejected):parse_request(raw,metadata(req['requestId'],OTHER),PRINCIPALS)
        req['actor']='claude'
        with self.assertRaises(RequestRejected):parse_request(canonical_bytes(req),metadata(req['requestId']),PRINCIPALS)
    def test_modifier_cannot_replace_owner(self):
        req=request();meta=metadata(req['requestId']);meta['lastModifiedBy']['user']['id']=OTHER
        with self.assertRaises(RequestRejected):parse_request(canonical_bytes(req),meta,PRINCIPALS)
    def test_probe_produces_signed_receipt_without_any_claim(self):
        transport=FakeTransport([request('probe')]);result=self.broker(transport).tick()
        self.assertEqual(transport.executeCount,0);self.assertEqual(result['processed'][0]['status'],'probe-ok')
        receipt=next(iter(transport.receipts.values()));self.assertTrue(verify(canonical_bytes(receipt['payload']),receipt['signature']));self.assertEqual(receipt['payload']['verifiedActor']['upn'],'tcm@omnimechusa.com')
    def test_duplicate_request_returns_receipt_without_reexecution_or_token_stripping(self):
        req=request();transport=FakeTransport([req]);broker=self.broker(transport);broker.tick();broker.tick()
        self.assertEqual(transport.executeCount,1);self.assertEqual(transport.receipts[req['requestId']]['payload']['result']['claimToken'],'FAKE-returned-unchanged');self.assertEqual(transport.legacy['pcClaimToken'],'FAKE-preserve-verbatim')
    def test_same_ID_different_body_cannot_overwrite_receipt(self):
        req=request();transport=FakeTransport([req]);broker=self.broker(transport);broker.tick();before=copy.deepcopy(transport.receipts);req['job']='FAKE-other';result=broker.tick()
        self.assertEqual(transport.executeCount,1);self.assertEqual(transport.receipts,before);self.assertEqual(len(result['rejected']),1)
    def test_lease_and_occurrence_bounds_and_operation_fields(self):
        for patch in [{'leaseSeconds':901},{'scheduledDate':'2026-12-18'},{'claimId':'FAKE-on-claim'},{'op':'delete'}]:
            req=request();req.update(patch)
            with self.subTest(patch=patch),self.assertRaises(RequestRejected):parse_request(canonical_bytes(req),metadata(req['requestId']),PRINCIPALS)
    def test_request_expiry_comes_from_graph_not_payload(self):
        req=request();meta=metadata(req['requestId']);meta['createdDateTime']='2026-01-01T00:00:00Z'
        with self.assertRaises(RequestRejected):parse_request(canonical_bytes(req),meta,PRINCIPALS)
    def test_closed_paths(self):
        for root in ['../gate','Open Construction Projects/Claude outputs/dispatch/inbox',ROOT+'/../receipts']:
            with self.assertRaises(RequestRejected):closed_root(root)
    def test_competing_request_fixtures_have_one_winner(self):
        transport=FakeTransport([request(),request()]);self.broker(transport).tick();results=[v['payload']['result']['claimed'] for v in transport.receipts.values()]
        self.assertEqual(sorted(results),[False,True]);self.assertEqual(transport.legacy,{'pcClaimToken':'FAKE-preserve-verbatim'})
    def test_receipt_readback_tamper_blocks(self):
        transport=FakeTransport([request('probe')]);old=transport.create_receipt
        def corrupt(root,key,value):old(root,key,value);transport.receipts[key]['payload']['status']='FAKE-tampered'
        transport.create_receipt=corrupt;result=self.broker(transport).tick();self.assertEqual(len(result['rejected']),1)
if __name__=='__main__':unittest.main()
