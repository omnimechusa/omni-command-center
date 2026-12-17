"""Actual spawned adapter and source hooks; fixtures only, zero model calls."""
from pathlib import Path
import sys
import threading
import time
import unittest
from unittest.mock import patch
import uuid

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import contracts
from candidate_runtime28 import completed_host_work,execute
from policy import Blocked
from sources import Sources
from storage import atomic,encoded


def fixture_pipeline(job,root,work,skills,**options):
    source=Sources(root,work)
    value=source.json('fixture.json')
    contracts.validate(value,{'type':'object','required':['body'],'properties':{'body':{'type':'string'}}})
    return {'job':job,'observedFullBody':value['body'],'optionsUnchanged':options,
        'runtime':[],'diff':{'qualityAcceptance':False,'substanceMatch':False,'complete':False}}


class CandidateRuntime(unittest.TestCase):
    def setUp(self):
        self.root=Path('C:/OmniAgent/runner/_test')/('candidate-runtime-fixture-'+uuid.uuid4().hex)
        self.source=self.root/'source';self.work=self.root/'private-work'
        self.body='complete fixture source '*5000
        atomic(self.source/'fixture.json',encoded({'body':self.body}))

    def test_actual_source_reads_and_validated_results_report_only_distinct_host_work(self):
        events=[];cancel=threading.Event();source=Sources(self.source,self.work)
        native_read=Sources.read;native_validate=contracts.validate
        with completed_host_work(lambda *event:events.append(event),cancel,time.monotonic()+30):
            one=source.json('fixture.json');two=source.json('fixture.json')
            self.assertEqual(one,two)
            self.assertEqual(sum(k=='source_completed' for k,_ in events),1)
            before=len(events)
            with self.assertRaises(Blocked):contracts.validate({'first':'valid','body':123},contracts.obj({'first':contracts.STR,'body':contracts.STR}))
            self.assertEqual(len(events),before)
            contracts.validate(one,contracts.obj({'body':contracts.STR}))
            self.assertEqual(events[-1][0],'typed_result_validated')
            self.assertTrue(all(len(identity)==64 for _,identity in events))
        self.assertIs(Sources.read,native_read);self.assertIs(contracts.validate,native_validate)

    def test_cancellation_fences_source_before_any_read_or_progress(self):
        events=[];cancel=threading.Event();cancel.set();source=Sources(self.source,self.work)
        with completed_host_work(lambda *e:events.append(e),cancel,time.monotonic()+30):
            with self.assertRaisesRegex(Blocked,'revoked_source_work'):source.read('fixture.json')
        self.assertEqual(events,[]);self.assertFalse(source.receipts)
    def test_fk_forwards_real_call_bound_but_raw_attempt_cannot_renew_progress(self):
        import model
        events=[];runtime={'exitCode':0,'timedOut':False,'toolEvents':0}
        with patch.object(model,'invoke',return_value=(runtime,{'complete':True})) as native:
            with completed_host_work(lambda *e:events.append(e),threading.Event(),time.monotonic()+700,job='field-knowledge-delta'):
                receipt,value=model.invoke('fixture','fixture',self.work,timeout=600,caller_timeout_limit=600)
            self.assertEqual(native.call_args.kwargs['timeout'],600);self.assertEqual(native.call_args.kwargs['caller_timeout_limit'],600)
        self.assertTrue(value['complete']);self.assertEqual(events,[])

    def test_actual_spawn_preserves_full_long_source_quality_and_model_options(self):
        before=(self.source/'fixture.json').read_bytes()
        receipt,fence=execute('reply-drafts',self.source,self.work,'fixture-skills',
            timeout=60,budget=30,chosen_model='fixture-no-real-model',reference_mode='direct',pipeline=fixture_pipeline)
        self.assertEqual(receipt['observedFullBody'],self.body)
        self.assertFalse(receipt['diff']['qualityAcceptance']);self.assertFalse(receipt['diff']['complete'])
        self.assertEqual(receipt['optionsUnchanged']['chosen_model'],'fixture-no-real-model')
        self.assertEqual(receipt['optionsUnchanged']['timeout'],60)
        self.assertGreaterEqual(fence.sequence,2)
        self.assertEqual((self.source/'fixture.json').read_bytes(),before)
        with self.assertRaisesRegex(Blocked,'no_live_claim'):fence.authorize_publication()


if __name__=='__main__':unittest.main()
