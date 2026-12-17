"""Host lifecycle tests use only a fake CO root, no scheduled task or network."""
from datetime import datetime,timezone
from pathlib import Path
from types import SimpleNamespace
import json
import sys
import unittest
import uuid
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import run
from storage import atomic,encoded
from qualification import apply
from todo_audit28 import annotate,HISTORY_BLOCKER


def spawned_fixture_pipeline(job,root,workspace,skills,**kwargs):
    from sources import Sources
    return Sources(root,workspace).json('fixture-receipt.json')


class LiveAdmissionTests(unittest.TestCase):
    def setUp(self):
        self.root=Path('C:/OmniAgent/runner/_test')/('host-lifecycle-fixture-'+uuid.uuid4().hex)
        self.co=self.root/'fake-co';self.work=self.root/'fake-runner'
        self.job={'name':'lucas-filing-backstop','journalJob':'lucas-filing','enabled':True,'approvedModel':'fixture-model','blockers':[]}
        atomic(self.work/'jobs.json',encoded({'jobs':[self.job]}))
        atomic(self.work/'proofs/lucas-filing-backstop.json',encoded({'job':'lucas-filing-backstop'}))
        atomic(self.co/'gate/procedures/shift-rules.txt',b'R28 PC OCCURRENCE CLAIM V1')
        self.receipt={'job':'lucas-filing-backstop','model':'fixture-model','runtime':[],
            'runtimeSeconds':0.01,'sourceHashes':{'fixture':{'sha256':'abc'}},'realInputsReviewed':True,
            'diff':{'qualityAcceptance':True,'substanceMatch':True,'recordsMerged':1,'coverage':{'modelReviewed':1}}}
        self.args=SimpleNamespace(job=self.job['name'],live=True,model=None,output_root=None,
            acceptance_now=True,job_budget=60,timeout=30,reference_mode='direct')
        atomic(self.co/'fixture-receipt.json',encoded(self.receipt))

    def test_false_qualification_rejects_even_candidate_claims_pass(self):
        original_path=run.Path
        central=Path(__file__).resolve().parents[1]/'integration/shifts_central28.py'
        native_read=Path.read_text
        def no_installed_central(path,*args,**kwargs):
            if str(path).replace('\\','/')=='C:/OmniAgent/shifts/shifts.py':
                raise FileNotFoundError('CI has no installed central source')
            return native_read(path,*args,**kwargs)
        with patch.object(run,'HOME',self.work),patch.object(run,'WORK',self.work),patch.object(run,'OUTPUT',self.co), \
            patch.object(run,'Path',side_effect=lambda value:central if str(value)=='C:/OmniAgent/shifts/shifts.py' else original_path(value)), \
            patch.object(Path,'read_text',new=no_installed_central), \
            patch.object(run,'admission',return_value=True),patch('scheduler_budget28.read_actual_limit',return_value={'actualExecutionTimeLimit':'PT240S','actualSchedulerSeconds':240}), \
            patch('qualification.apply',return_value=False),patch('publish.publish_receipt') as publish:
            code=run.run(self.args,candidate_pipeline=spawned_fixture_pipeline)
        self.assertEqual(code,2);publish.assert_not_called()
        journal=json.loads((self.co/'gate/shift-journal.json').read_text('utf-8'))
        self.assertTrue(any(r['status']=='failed' for r in journal['events']))
        self.assertFalse(any(r['status']=='done' for r in journal['events']))
        receipt=next((self.work/'_test').glob('*/receipt.json'))
        saved=json.loads(receipt.read_text('utf-8'))
        self.assertEqual(saved['mode'],'live');self.assertFalse(saved['liveVerified'])

    def test_actual_central_guard_still_refuses_source_without_consumer(self):
        source=Path(__file__).resolve().parents[1]/'integration/shifts_central28.py'
        invalid=self.root/'central-without-consumer.py'
        invalid.write_text(source.read_text('utf-8-sig').replace('remaining_jobs','disabled_consumer').replace('fallback_pc_slots28','disabled_slots'),encoding='utf-8')
        original_path=run.Path
        with patch.object(run,'HOME',self.work),patch.object(run,'WORK',self.work),patch.object(run,'OUTPUT',self.co), \
            patch.object(run,'Path',side_effect=lambda value:invalid if str(value)=='C:/OmniAgent/shifts/shifts.py' else original_path(value)), \
            patch.object(run,'admission',return_value=True),patch('pc_lease28.claim_pc') as claim, \
            patch('candidate_runtime28.execute') as candidate:
            from policy import Blocked
            with self.assertRaisesRegex(Blocked,'central_consumer_routing_patch_not_applied'):run.run(self.args)
        claim.assert_not_called();candidate.assert_not_called()
        self.assertFalse((self.co/'gate/shift-journal.json').exists())

    def test_only_named_unresolved_audit_can_qualify_todo_core(self):
        diff=annotate({'complete':False,'blockers':[HISTORY_BLOCKER]},self.root/'candidate')
        receipt={'job':'todo-done-check','model':'fixture','realInputsReviewed':True,'sourceHashes':{},'runtime':[],'diff':diff}
        proof={'job':'todo-done-check','model':'fixture','codeHashes':{},'sourceHashes':{},'review':{},'candidateReceipt':'fixture-only'}
        with patch('qualification.code_hashes',return_value={}):
            self.assertTrue(apply(receipt,proof))
        self.assertFalse(diff['complete']);self.assertTrue(diff['qualityAcceptance'])
        self.assertEqual(diff['qualityScope'],'core-judgment-with-explicit-unresolved-audit')
        diff['blockers']=['Other real evidence missing']
        with patch('qualification.code_hashes',return_value={}):
            self.assertFalse(apply(receipt,proof))


if __name__=='__main__':unittest.main()
