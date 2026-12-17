"""Only isolated fixture files; never opens company journals or queues."""
import json
from pathlib import Path
import sys
import unittest
import uuid
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from consumer28 import claim_occurrence, finish_occurrence
from policy import Blocked
from publish import publish_reply,publish_receipt
from replies import QUEUE,PACKETS,META
from storage import atomic,digest,encoded


class PublishTests(unittest.TestCase):
    def setUp(self):
        # CAS/WAL unit fixtures are intentionally not business-schema fixtures.
        # The sealed-runtime boundary is exercised without a mock in
        # test_feed_contract_publish28.py; no production bypass is installed.
        contracts=patch('publish.ContractBatch');self.addCleanup(contracts.stop)
        contracts.start().return_value.ensure.side_effect=lambda d:{k:bytes(v) for k,v in d.items()}
        self.base=Path('C:/OmniAgent/runner/_test')/('publish-'+uuid.uuid4().hex)
        self.root=self.base/'co';self.work=self.base/'work'
        self.journal=self.root/'gate/shift-journal.json'
        atomic(self.journal,encoded({'events':[],'unrelated':{'keep':True}}))
        self.claim=claim_occurrence(self.journal,'reply-drafts','2026-12-16','pc-codex',slot='19:05')
        self.before={rel:encoded({'docs':{'keep':{'draft':'Tom edit','receipt':'gold'}}}) for rel in (QUEUE,PACKETS,META)}
        for rel,data in self.before.items():atomic(self.root/rel,data)
        self.hashes={rel:digest(raw) for rel,raw in self.before.items()}
        self.docs={rel:{'docs':{'keep':{'draft':'Tom edit','receipt':'gold'},'candidate':{'safe':True}}} for rel in self.before}
        self.proof={'qualityAcceptance':True,'substanceMatch':True}

    def publish(self):
        return publish_reply(self.root,self.work,self.docs,self.hashes,self.proof,self.journal,self.claim)

    def test_complete_safe_fixture_commit_readback_and_WAL(self):
        result=self.publish()
        self.assertEqual(result['status'],'committed_readback_verified')
        self.assertEqual(set(result['committed']),set(self.docs))
        for rel,doc in self.docs.items():self.assertEqual(json.loads((self.root/rel).read_text()),doc)
        for rel,raw in self.before.items():self.assertEqual((self.work/'publish/before'/rel).read_bytes(),raw)

    def test_substance_failure_never_writes_business_paths(self):
        self.proof['substanceMatch']=False
        with self.assertRaises(Blocked):self.publish()
        for rel,raw in self.before.items():self.assertEqual((self.root/rel).read_bytes(),raw)

    def test_Tom_edit_after_candidate_rejects_whole_commit(self):
        atomic(self.root/QUEUE,encoded({'docs':{'keep':{'draft':'New Tom edit'}}}))
        with self.assertRaises(Blocked):self.publish()
        self.assertEqual(json.loads((self.root/QUEUE).read_text())['docs']['keep']['draft'],'New Tom edit')
        self.assertEqual((self.root/PACKETS).read_bytes(),self.before[PACKETS])

    def test_actual_controller_publisher_preserves_new_mail_after_candidate(self):
        candidate=self.work/'candidate'
        for rel,doc in self.docs.items():atomic(candidate/rel,encoded(doc))
        latest={'docs':{'keep':{'draft':'Tom edit','receipt':'gold'},'new-mail':{'body':'Arrived after drafting'}}}
        atomic(self.root/QUEUE,encoded(latest))
        receipt={'candidateRoot':str(candidate),'diff':{**self.proof,'fileCAS':self.hashes,
            'outputPaths':list(self.docs)},'sourceHashes':{}}
        with self.assertRaisesRegex(Blocked,'specialized_output_CAS_changed'):
            publish_receipt(self.root,self.work,{'name':'reply-drafts','outputs':list(self.docs)},receipt,self.journal,self.claim)
        self.assertEqual(json.loads((self.root/QUEUE).read_text()),latest)
        self.assertEqual((self.root/PACKETS).read_bytes(),self.before[PACKETS])
        self.assertFalse((self.work/'publish/transaction.json').exists())

    def test_lost_occurrence_revokes_business_write(self):
        finish_occurrence(self.journal,self.claim,'pc-codex','failed','handoff')
        claim_occurrence(self.journal,'reply-drafts','2026-12-16','claude',slot='19:05')
        with self.assertRaises(ValueError):self.publish()
        for rel,raw in self.before.items():self.assertEqual((self.root/rel).read_bytes(),raw)

    def test_changed_full_detail_or_signature_rejects_publication(self):
        relative='boards/cc/details/thread.json'
        atomic(self.root/relative,b'old full context')
        self.proof['sourceCAS']={relative:digest(b'old full context')}
        atomic(self.root/relative,b'new full context')
        with self.assertRaises(Blocked):self.publish()
        for rel,raw in self.before.items():self.assertEqual((self.root/rel).read_bytes(),raw)

    def test_second_file_concurrent_edit_reports_partial_WAL_without_rollback(self):
        import publish
        native=publish.atomic
        def intercept(path,data):
            native(path,data)
            if Path(path)==self.root/QUEUE:
                native(self.root/PACKETS,encoded({'docs':{'foreign':'preserve'}}))
        with patch.object(publish,'atomic',side_effect=intercept):
            with self.assertRaises(Blocked):self.publish()
        wal=json.loads((self.work/'publish/transaction.json').read_text())
        self.assertEqual(wal['committed'],[QUEUE])
        self.assertIn('failed',wal['status'])
        self.assertEqual(json.loads((self.root/PACKETS).read_text()),{'docs':{'foreign':'preserve'}})


if __name__=='__main__':unittest.main()
