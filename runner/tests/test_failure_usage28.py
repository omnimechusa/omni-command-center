"""Usage receipts/CSV only in isolated Croot fixtures; zero CLI model calls."""
import contextlib
import csv
from datetime import datetime,timezone
import json
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import uuid
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import run
from policy import Blocked
from storage import atomic,encoded
from failure_usage28 import summarize,failure_usage,append_correction,reconciled_rows,CORRECTION


class FailureUsage(unittest.TestCase):
    def setUp(self):
        self.home=Path('C:/OmniAgent/runner/_test')/('usage-fixture-'+uuid.uuid4().hex)
        self.work=self.home/'_test/current';self.work.mkdir(parents=True)
        self.now=datetime(2026,12,17,13,45,tzinfo=timezone.utc)
        self.args=SimpleNamespace(job='todo-done-check',model=None,_usage_workspace=str(self.work),_usage_recorded=False)

    def receipt(self,index='0',model='gpt-5.6-luna'):
        folder=self.work/'model'/index;folder.mkdir(parents=True,exist_ok=True)
        usage={'input_tokens':10,'output_tokens':4,'cached_input_tokens':2}
        atomic(folder/'runtime.json',encoded({'model':model,'exitCode':0,'timedOut':False,'toolEvents':0,
            'runtimeSeconds':1.25,'usage':usage,'paidApi':False}))
        atomic(folder/'stdout.jsonl',(json.dumps({'type':'turn.completed','usage':usage})+'\n').encode())
        return folder

    def original(self):
        run.usage(self.home,self.args.job,'not_invoked',10,None,'fixture_host_validation_failed',self.now)
        with (self.home/'usage.csv').open(encoding='utf-8',newline='') as stream:return list(csv.DictReader(stream))[0]

    def test_failure_records_observed_receipts_not_absent_cli_override(self):
        self.receipt();self.receipt('1')
        summary=failure_usage(self.home,self.args,10,'fixture_host_validation_failed',self.now,run.usage)
        rows=reconciled_rows(self.home/'usage.csv')
        self.assertEqual(rows[0]['model'],'gpt-5.6-luna');self.assertEqual(rows[0]['tokens'],'28')
        self.assertEqual(summary['completedCalls'],2)
        self.assertTrue((self.work/'failure-usage.json').exists())

    def test_actual_outer_controller_exception_uses_private_workspace_accounting(self):
        self.receipt()
        def failed(args):
            args._usage_workspace=str(self.work);args._usage_recorded=False
            raise Blocked('fixture_after_model_validation')
        with patch.object(run,'WORK',self.home),patch.object(run,'job_guard',return_value=contextlib.nullcontext()), \
             patch.object(run,'run',side_effect=failed),patch.object(sys,'argv',['run.py','--job','todo-done-check']):
            self.assertEqual(run.main(),2)
        row=reconciled_rows(self.home/'usage.csv')[0]
        self.assertEqual(row['model'],'gpt-5.6-luna');self.assertEqual(row['tokens'],'14')
        self.assertIn('fixture_after_model_validation',row['result'])

    def test_no_attempt_does_not_claim_requested_model_was_invoked(self):
        self.args.model='requested-but-unused';self.args._usage_workspace=None
        summary=failure_usage(self.home,self.args,1,'fixture_admission_refused',self.now,run.usage)
        self.assertEqual(summary['model'],'not_invoked');self.assertIsNone(summary['tokens'])

    def test_incomplete_attempt_is_unknown_not_zero_or_not_invoked(self):
        atomic(self.work/'model/0/stdout.jsonl',encoded({'type':'thread.started'}))
        summary=failure_usage(self.home,self.args,10,'fixture_timeout',self.now,run.usage)
        self.assertEqual(summary['model'],'attempted_unknown');self.assertIsNone(summary['tokens'])
        self.assertFalse(summary['completeAccounting']);self.assertEqual(summary['unknownAttempts'],1)

    def test_partial_receipt_tokens_are_explicit_known_subset(self):
        self.receipt();atomic(self.work/'model/1/runtime.json',b'{truncated')
        summary=failure_usage(self.home,self.args,10,'fixture_kill',self.now,run.usage)
        self.assertEqual(summary['tokens'],14);self.assertFalse(summary['completeAccounting'])
        self.assertIn('usage_partial_known_only',reconciled_rows(self.home/'usage.csv')[0]['result'])

    def test_wrong_invocation_workspace_refused(self):
        with self.assertRaisesRegex(ValueError,'outside_private'):summarize(self.home.parent,self.home)

    def test_correction_preserves_exact_history_and_logical_failed_run(self):
        self.receipt();original=self.original();before=(self.home/'usage.csv').read_bytes()
        result=append_correction(self.home,self.work,original,self.now)
        self.assertTrue((self.home/'usage.csv').read_bytes().startswith(before))
        with (self.home/'usage.csv').open(encoding='utf-8',newline='') as f:rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),2);self.assertEqual(rows[1]['runtime'],'0')
        self.assertTrue(rows[1]['result'].startswith(CORRECTION))
        logical=reconciled_rows(self.home/'usage.csv');self.assertEqual(len(logical),1)
        self.assertEqual(logical[0]['model'],'gpt-5.6-luna');self.assertEqual(logical[0]['tokens'],'14')
        self.assertEqual(logical[0]['runtime'],original['runtime']);self.assertEqual(logical[0]['result'],original['result'])
        self.assertTrue(result['logicalRunCountUnchanged'])

    def test_repeated_correction_never_double_counts(self):
        self.receipt();original=self.original();append_correction(self.home,self.work,original,self.now)
        before=(self.home/'usage.csv').read_bytes();again=append_correction(self.home,self.work,original,self.now)
        self.assertFalse(again['correctionAppendedThisCall']);self.assertEqual((self.home/'usage.csv').read_bytes(),before)

    def test_mismatched_cli_token_receipt_cannot_authorize_correction(self):
        folder=self.receipt();original=self.original();atomic(folder/'stdout.jsonl',(json.dumps({'type':'turn.completed','usage':{'input_tokens':999,'output_tokens':4}})+'\n').encode())
        before=(self.home/'usage.csv').read_bytes()
        with self.assertRaisesRegex(ValueError,'verified_receipts'):append_correction(self.home,self.work,original,self.now)
        self.assertEqual((self.home/'usage.csv').read_bytes(),before)

    def test_truncated_runtime_cannot_authorize_correction(self):
        self.receipt();atomic(self.work/'model/1/runtime.json',b'[');original=self.original()
        with self.assertRaisesRegex(ValueError,'verified_receipts'):append_correction(self.home,self.work,original,self.now)

    def test_invalid_stdout_event_is_unverified_not_logger_exception(self):
        folder=self.receipt();atomic(folder/'stdout.jsonl',b'[]\n')
        self.assertFalse(summarize(self.work,self.home)['verifiedCompletedReceipts'])

    def test_error_after_prior_accounting_never_bills_same_tokens_or_time_twice(self):
        self.receipt();run.usage(self.home,self.args.job,'gpt-5.6-luna',10,14,'fixture_output_committed',self.now)
        self.args._usage_recorded=True
        summary=failure_usage(self.home,self.args,12,'fixture_heartbeat_failed',self.now,run.usage)
        with (self.home/'usage.csv').open(encoding='utf-8',newline='') as f:rows=list(csv.DictReader(f))
        self.assertEqual(sum(float(r['runtime']) for r in rows),10)
        self.assertEqual(sum(int(r['tokens'] or 0) for r in rows),14)
        self.assertEqual(len(reconciled_rows(self.home/'usage.csv')),1)
        self.assertEqual(summary['extraElapsedSecondsRecorded'],0)


if __name__=='__main__':unittest.main()
