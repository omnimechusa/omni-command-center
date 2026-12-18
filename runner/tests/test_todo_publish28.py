import json
from pathlib import Path
import sys
import unittest
import uuid
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'src'))
from consumer28 import claim_occurrence
from policy import Blocked
import publish
from storage import atomic,digest,encoded
from ack_fixture28 import SyntheticAck

QUEUE='assistant/todo-donecheck-queue.json';LOG='assistant/assistant-log.md'


class TodoPublishTests(unittest.TestCase):
    def setUp(self):
        # These tests isolate ordering/idempotency/WAL. Separate contract tests
        # exercise the actual sealed runtime and typed final-buffer rejection.
        contracts=patch('publish.ContractBatch');self.addCleanup(contracts.stop)
        contracts.start().return_value.ensure.side_effect=lambda d:{k:bytes(v) for k,v in d.items()}
        self.base=Path('C:/OmniAgent/runner/_test')/('todo-publish-'+uuid.uuid4().hex)
        # Redirect only the fixed transaction-index directory for these FAKE
        # business roots; never add fixture records to the installed index.
        paths=patch('publish.Path',side_effect=lambda p:self.base/'transactions' if str(p).replace('\\','/')=='C:/OmniAgent/runner/transactions' else Path(p))
        self.addCleanup(paths.stop);paths.start()
        self.co=self.base/'co';self.work=self.base/'run1';self.candidate=self.work/'_test/candidate'
        self.journal=self.co/'gate/shift-journal.json';atomic(self.journal,encoded({'events':[]}))
        self.claim=claim_occurrence(self.journal,'todo-done-check','2026-12-16','pc-codex',slot='05:45')
        self.original=encoded({'tasks':[{'taskId':'fixture-task','listId':'fixture-list'}],'autoClosed':[]})
        atomic(self.co/QUEUE,self.original);atomic(self.co/LOG,b'original log\n')
        # Deliberately create COMPLETE and queue before ADD.
        self.actions={'assistant/todo-actions/random-complete.json':{'action':'complete','listId':'fixture-list','taskId':'fixture-task','due':'2026-12-17T17:00:00'},
            'assistant/todo-actions/random-add.json':{'action':'add','listId':'fixture-list','title':'Fixture next concrete action','due':'2026-12-18T17:00:00'}}
        for p,v in self.actions.items():atomic(self.candidate/p,encoded(v))
        atomic(self.candidate/QUEUE,encoded({'tasks':[],'autoClosed':[]}));atomic(self.candidate/LOG,b'original log\ncomplete fixture\n')
        self.receipt={'candidateRoot':str(self.candidate),'sourceHashes':{},'diff':{'qualityAcceptance':True,'substanceMatch':True,
            'outputPaths':[QUEUE,*self.actions,LOG],'fileCAS':{QUEUE:digest(self.original),LOG:digest(b'original log\n')}}}
        self.job={'name':'todo-done-check','outputs':[QUEUE]}

    def run_publish(self):return publish.publish_receipt(self.co,self.work,self.job,self.receipt,self.journal,self.claim,host_ack_provider=SyntheticAck())

    def test_add_complete_log_queue_order_and_deterministic_paths(self):
        state=self.run_publish();paths=state['committed']
        self.assertIn('-00-add-',paths[0]);self.assertIn('-10-complete-',paths[1])
        self.assertEqual(paths[-1],QUEUE);self.assertEqual(paths[-2],LOG)
        again=self.run_publish()
        self.assertEqual(again['status'],'already_committed_this_occurrence_no_republish')
        self.assertEqual(len(list((self.co/'assistant/todo-actions').glob('*.json'))),2)

    def test_uncertain_complete_blocks_new_ADD_and_preserves_original_queue_log(self):
        native=publish.atomic
        def inject(path,data):
            if Path(path).is_relative_to(self.co) and '-10-complete-' in Path(path).name:raise OSError('fixture write failure')
            native(path,data)
        with patch.object(publish,'atomic',side_effect=inject):
            with self.assertRaises(Blocked):self.run_publish()
        self.assertEqual((self.co/QUEUE).read_bytes(),self.original)
        self.assertEqual((self.co/LOG).read_bytes(),b'original log\n')
        self.work=self.base/'different-run'
        with self.assertRaisesRegex(Blocked,'inspect_WAL'):self.run_publish()
        paths=list((self.co/'assistant/todo-actions').glob('*.json'))
        self.assertEqual(len(paths),1);self.assertIn('-00-add-',paths[0].name)
        state=json.loads((self.base/'run1/publish/transaction.json').read_text())
        self.assertIn('NEVER',state['recovery']);self.assertEqual(len(state['actionHashes']),2)

    def test_lost_runtime_fence_after_confirmed_ADD_stops_COMPLETE_and_queue(self):
        progress=[]
        def completed(identity):progress.append(identity)
        def guard():
            if progress:raise Blocked('fixture_lost_runtime_lease')
        with self.assertRaisesRegex(Blocked,'publication_uncertain'):
            publish.publish_receipt(self.co,self.work,self.job,self.receipt,self.journal,self.claim,
                runtime_guard=guard,runtime_progress=completed,host_ack_provider=SyntheticAck())
        paths=list((self.co/'assistant/todo-actions').glob('*.json'))
        self.assertEqual(len(paths),1);self.assertIn('-00-add-',paths[0].name)
        self.assertEqual((self.co/QUEUE).read_bytes(),self.original)
        self.assertEqual((self.co/LOG).read_bytes(),b'original log\n')
        state=json.loads((self.work/'publish/transaction.json').read_text())
        self.assertEqual(len(state['committed']),1)
        self.assertEqual(len(progress[0]),64)


if __name__=='__main__':unittest.main()
