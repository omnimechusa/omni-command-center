"""Synthetic native protocol shapes; never start a client/model or read auth."""
import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from routine_native28 import (NativePage, NativeRoutineAdapter, native_body,
    pagination, last_run, task_metadata, session_metadata)
from routine_history28 import HistoryError, collect_and_audit
from test_routine_history28 import NOW, PROCEDURE


def latest():
    return {'session_id':'cse_abc','status':'ROUTINE_RUN_STATUS_SUCCEEDED',
        'failure_reason':'ROUTINE_RUN_FAILURE_REASON_UNSPECIFIED',
        'fired_at':'2026-12-17T07:59:00Z','finished_at':'2026-12-17T07:59:11Z'}


def task():
    return {'id':'trig_abc','name':'Synthetic','enabled':True,'last_run':latest(),
        'job_config':{'prompt':'PRIVATE SENTINEL'},'api_token_hint':'PRIVATE SENTINEL'}


def output(body):
    return {'status':200,'json':json.dumps(body)}


class NativeRoutineTests(unittest.TestCase):
    def test_native_success_prefix_is_not_a_failure(self):
        value=last_run(latest())
        self.assertEqual(value['status'],'SUCCEEDED')
        self.assertEqual(value['id'],'cse_abc')
        self.assertIsNone(value['failure_reason'])

    def test_explicit_unknown_status_remains_unknown(self):
        row=latest();row['status']='ROUTINE_RUN_STATUS_UNSPECIFIED'
        self.assertIsNone(last_run(row)['status'])

    def test_private_config_and_hint_do_not_escape_projection(self):
        self.assertNotIn('PRIVATE SENTINEL',json.dumps(task_metadata(task())))

    def test_null_last_run_is_unknown_not_never(self):
        row=task();row['last_run']=None
        value=task_metadata(row)
        self.assertIsNone(value['last_run']);self.assertNotIn('last_run_state',value)
        del row['last_run']
        self.assertIsNone(task_metadata(row)['last_run'])

    def test_actual_list_and_list_runs_pagination_differ(self):
        self.assertEqual(pagination({'data':[],'next_cursor':None},'list_runs'),(False,None))
        self.assertEqual(pagination({'next_cursor':'next'},'list_runs'),(True,'next'))
        with self.assertRaisesRegex(HistoryError,'inconsistent'):
            pagination({'data':[],'next_cursor':None},'list')
        with self.assertRaisesRegex(HistoryError,'missing'):
            pagination({'data':[]},'list_runs')

    def test_inconsistent_pagination_and_mutation_actions_rejected(self):
        with self.assertRaises(HistoryError):pagination({'has_more':False,'next_cursor':'x'},'list')
        with self.assertRaises(HistoryError):pagination({},'run')

    def test_session_activity_timestamps_do_not_invent_duration_or_success(self):
        row={'id':'cse_other','status':'active','created_at':'2026-12-17T01:00:00Z',
            'last_event_at':'2026-12-17T01:00:11Z','worker_status':'idle'}
        value=session_metadata(row,task_metadata(task()))
        self.assertIsNone(value['status']);self.assertIsNone(value['fired_at']);self.assertIsNone(value['finished_at'])
        self.assertEqual(session_metadata({'id':'cse_abc','status':'active'},task_metadata(task())),last_run(latest()))

    def test_account_and_surface_gates_precede_any_read(self):
        def forbidden(**kw):raise AssertionError('Must not read')
        a=NativeRoutineAdapter(forbidden,forbidden,principal='engineering',expected_principal='owner')
        result=collect_and_audit(a.provider(),PROCEDURE,now=NOW)
        self.assertFalse(result.certified);self.assertIn('native_account_scope_mismatch',result.errors)
        a=NativeRoutineAdapter(forbidden,forbidden,principal='owner',expected_principal='owner')
        result=collect_and_audit(a.provider(),PROCEDURE,now=NOW)
        self.assertFalse(result.certified);self.assertIn('native_unified_surface_scope_unverified',result.errors)

    def test_repeated_first_page_is_not_full_enumeration(self):
        calls=[]
        def read(**kw):
            calls.append(kw)
            return NativePage(output({'data':[task()],'has_more':True,'next_cursor':'next'}),object())
        a=NativeRoutineAdapter(read,lambda *a,**k:None,principal='owner',expected_principal='owner',surfaces_verified=True)
        a.triggers(cursor=None,enabled=True,metadata_only=True)
        with self.assertRaisesRegex(HistoryError,'repeated'):
            a.triggers(cursor='next',enabled=True,metadata_only=True)
        self.assertEqual(calls,[{'action':'list'},{'action':'list','cursor':'next'}])

    def test_native_json_flags_cannot_attest(self):
        def read(**kw):return {'output':output({'data':[],'has_more':False,'next_cursor':None}),'live':True}
        a=NativeRoutineAdapter(read,lambda *a,**k:None,principal='owner',expected_principal='owner',surfaces_verified=True)
        result=collect_and_audit(a.provider(),PROCEDURE,now=NOW)
        self.assertFalse(result.certified);self.assertIn('native_host_read_required',result.errors)

    def test_http_error_and_json_error_have_no_private_value_logs(self):
        for value in [{'status':403,'json':'PRIVATE SENTINEL'},{'status':200,'json':'PRIVATE SENTINEL'}]:
            with self.assertRaises(HistoryError) as error:native_body(value)
            self.assertNotIn('PRIVATE SENTINEL',str(error.exception))


if __name__=='__main__':unittest.main()
