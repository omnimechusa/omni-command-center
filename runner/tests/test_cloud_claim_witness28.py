import copy,hashlib,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_schema28 import completed_progress_digest,canonical_bytes,RequestRejected
from test_cloud_claim_transport28 import TransportTests
class WitnessTests(unittest.TestCase):
    def test_server_hash_and_legacy_compatibility(self):
        w={'tool':'read_resource','source':'Open Construction Projects/Claude outputs/gate/dayplan.json','resultRef':'step:completed-dayplan-read'}
        self.assertEqual(completed_progress_digest({'completedProgressWitness':w}),hashlib.sha256(canonical_bytes(w)).hexdigest())
        self.assertEqual(completed_progress_digest({'completedProgressDigest':'a'*64}),'a'*64)
        for bad in ({},{'tool':'clock'},{'tool':[]},{'source':None},{'source':'https://evil.example/x'},{'resultRef':'step:2026-12-17T05:30:00Z'},{'resultRef':'step:timer-tick'},{'resultRef':'step:pid-123'}):
            value={'completedProgressWitness':{**w,**bad}} if bad else {}
            with self.subTest(bad=bad),self.assertRaises(RequestRejected):completed_progress_digest(value)
        with self.assertRaises(RequestRejected):completed_progress_digest({'completedProgressWitness':w,'completedProgressDigest':'b'*64})
        with self.assertRaises(RequestRejected):completed_progress_digest({'completedProgressWitness':None,'completedProgressDigest':'a'*64})
    def test_duplicate_and_nonadjacent_witness_replay(self):
        fixture=TransportTests();fixture.setUp();first,_=fixture.call('claim')
        base={'claimId':first['claimId'],'claimToken':first['claimToken'],'completedWorkKind':'completed-source','immutableOverallDeadline':first['immutableOverallDeadline']}
        witness={'tool':'read_resource','source':'Open Construction Projects/Claude outputs/gate/dayplan.json','resultRef':'step:read-dayplan'}
        one,req=fixture.call('renew',**base,completedProgressSequence=1,completedProgressWitness=witness)
        self.assertTrue(one['renewed'])
        again=fixture.t.execute(req,fixture.principal,hashlib.sha256(canonical_bytes(req)).hexdigest(),fixture.t.config);self.assertEqual(one,again)
        with self.assertRaises(RequestRejected):fixture.call('renew',**base,completedProgressSequence=2,completedProgressWitness=witness)
        fixture.call('renew',**base,completedProgressSequence=2,completedProgressWitness={**witness,'resultRef':'step:read-other-completed-source'})
        with self.assertRaises(RequestRejected):fixture.call('renew',**base,completedProgressSequence=3,completedProgressWitness=witness)
if __name__=='__main__':unittest.main()
