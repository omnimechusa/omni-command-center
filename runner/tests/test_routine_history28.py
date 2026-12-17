"""Synthetic provider/clock metadata only; no credentials, client or network."""
import copy
import json
from dataclasses import replace
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'src'))
from routine_history28 import (ReadOnlyProvider, ProviderPage, ReadAttestation,
    policy_from_procedure, collect_history, analyze_history, collect_and_audit,
    is_verified_audit, audit_diagnostics, HistoryError)
from todo_audit28 import annotate, HISTORY_BLOCKER, STATUS

NOW = datetime(2026, 12, 17, 8, 0, tzinfo=timezone.utc)
# Minimal synthetic procedure carrying the ACTUAL rule clauses, no private body.
PROCEDURE = ('4. BROKE CHECK: FAILED last_run in the last 24 hours is not SUCCEEDED. '
 'DEAD RUN last run in the last 24 hours took LESS THAN 15 SECONDS. '
 'If the SAME task has been under 15 seconds for 3 or more days running, '
 'write dead, not a gate skip. 5. QUIET RULE:')


def run(identity='run-1', seconds=35, at=None, status='SUCCEEDED', reason=None):
    at = at or NOW-timedelta(minutes=5)
    return {'id': identity, 'status': status, 'fired_at': at.isoformat(),
        'finished_at': (at+timedelta(seconds=seconds)).isoformat(), 'failure_reason': reason}


def task(identity='task-1', last=None, **extra):
    return {'id': identity, 'name': 'Synthetic '+identity, 'enabled': True,
        'last_run': last, **extra}


class Client:
    """Trusted host verifier SIMULATION. live=True tests do not run a live client."""
    def __init__(self, tasks=None, runs=None, live=True, page_size=1):
        self.tasks = [task(last=run())] if tasks is None else tasks
        self.runs = {'task-1': [run()]} if runs is None else runs
        self.live, self.page_size, self.calls = live, page_size, []
        self.change_page = lambda op, payload: payload
        self.change_attestation = lambda att: att

    def page(self, op, items, cursor, task_id=None):
        start = int(cursor or 0)
        end = min(start+self.page_size, len(items))
        payload = {'items': copy.deepcopy(items[start:end]), 'has_more': end<len(items),
            'next_cursor': str(end) if end<len(items) else None, 'total_count': len(items)}
        payload = self.change_page(op, payload)
        receipt = object()
        self.receipts[receipt] = (op, cursor, task_id)
        return ProviderPage(payload, receipt)

    def triggers(self, *, cursor, enabled, metadata_only):
        assert enabled is True and metadata_only is True
        self.calls.append(('list_triggers', cursor))
        return self.page('list_triggers', self.tasks, cursor)

    def history(self, *, task_id, cursor, since, until, metadata_only):
        assert metadata_only is True and since < until
        self.calls.append(('list_runs', task_id, cursor))
        return self.page('list_runs', self.runs.get(task_id, []), cursor, task_id)

    def verify(self, receipt, *, operation, cursor, task_id, payload_sha256, request_sha256):
        assert self.receipts[receipt] == (operation, cursor, task_id)
        return self.change_attestation(ReadAttestation('configured-claude-native-client',
            'synthetic-client', 'synthetic-principal', operation, cursor, task_id,
            payload_sha256, NOW.isoformat(), True, True, self.live, request_sha256))

    def provider(self):
        self.receipts = {}
        return ReadOnlyProvider(self.triggers, self.history, self.verify)


class RoutineHistoryTests(unittest.TestCase):
    def audit(self, client, **kwargs):
        return collect_and_audit(client.provider(), PROCEDURE, now=NOW, **kwargs)

    def test_exact_thresholds_come_from_procedure_and_changed_rule_is_read(self):
        policy = policy_from_procedure(PROCEDURE)
        self.assertEqual((policy.lookback_hours, policy.short_seconds, policy.consecutive_days), (24,15,3))
        self.assertEqual(policy_from_procedure(PROCEDURE.replace('15 SECONDS','12 SECONDS')).short_seconds,12)
        for text in ['', PROCEDURE.replace('LESS THAN 15 SECONDS','briefly')]:
            with self.assertRaises(HistoryError):policy_from_procedure(text)

    def test_all_pages_of_tasks_and_each_task_history_are_read(self):
        r1,r2 = run('one'),run('two')
        client=Client([task('a',r1),task('b',r2)],{'a':[r1,run('older',at=NOW-timedelta(days=1))],'b':[r2]})
        result=self.audit(client)
        self.assertTrue(result.certified);self.assertTrue(result.healthy)
        self.assertEqual(result.counts['enabledTasks'],2);self.assertEqual(result.counts['pagesRead'],5)
        self.assertEqual([c[0] for c in client.calls].count('list_runs'),3)

    def test_saved_json_self_certified_flags_never_clear_exception(self):
        fake={'complete':True,'certified':True,'sourceVerified':True,'tasks':[]}
        result=analyze_history(fake,now=NOW,policy=policy_from_procedure(PROCEDURE))
        self.assertFalse(result.certified)
        with tempfile.TemporaryDirectory() as directory:
            annotated=annotate({'routineAuditCertified':False,'blockers':[HISTORY_BLOCKER]},directory,history_audit=fake)
        self.assertFalse(annotated.get('routineAuditCertified'))
        self.assertFalse(annotated['routineHistoryAudit']['certified'])

    def test_fixture_source_can_compute_findings_but_cannot_certify_live_read(self):
        r=run(seconds=3);result=self.audit(Client([task(last=r)],{'task-1':[r]},live=False))
        self.assertFalse(result.certified);self.assertFalse(result.source_verified)
        self.assertEqual(result.counts['shortRunTasks'],1)

    def test_supported_authenticated_consistent_bound_proof_required(self):
        for field,value in [('authenticated',False),('supported',False),('source_kind','unknown'),
                ('operation','fire'),('payload_sha256','wrong'),('request_sha256','wrong'),('principal','')]:
            with self.subTest(field=field):
                client=Client();client.change_attestation=lambda a,f=field,v=value:replace(a,**{f:v})
                self.assertFalse(self.audit(client).certified)

    def test_json_receipt_cannot_attest_its_own_payload(self):
        client=Client();provider=client.provider()
        provider=ReadOnlyProvider(provider.list_triggers,provider.list_runs,lambda *a,**k:{'live':True,'verified':True})
        result=collect_and_audit(provider,PROCEDURE,now=NOW)
        self.assertFalse(result.certified);self.assertIn('provider_receipt_not_verified',result.errors)

    def test_stale_future_and_naive_read_timestamps_rejected(self):
        for stamp in [(NOW-timedelta(seconds=1801)).isoformat(),(NOW+timedelta(seconds=1)).isoformat(),'2026-12-17T08:00:00']:
            client=Client();client.change_attestation=lambda a,s=stamp:replace(a,read_at=s)
            self.assertFalse(self.audit(client).certified)
        client=Client();client.change_attestation=lambda a:replace(a,read_at=(NOW-timedelta(seconds=1800)).isoformat())
        self.assertTrue(self.audit(client).certified)

    def test_pagination_missing_repeated_inconsistent_and_truncated_refused(self):
        changes=[lambda p:{k:v for k,v in p.items() if k!='next_cursor'},
            lambda p:{**p,'has_more':True,'next_cursor':None},
            lambda p:{**p,'total_count':999},lambda p:{**p,'has_more':False,'next_cursor':'extra'}]
        for change in changes:
            client=Client();client.change_page=lambda op,p,c=change:c(p)
            self.assertFalse(self.audit(client).certified)
        client=Client([task('a',run()),task('b',run())],{})
        client.change_page=lambda op,p:{**p,'has_more':True,'next_cursor':'1'}
        result=self.audit(client)
        self.assertFalse(result.certified);self.assertIn('provider_cursor_missing_or_repeated',result.errors)

    def test_later_page_failure_never_certifies_partial_task_list(self):
        client=Client([task('a',run()),task('b',run())],{})
        original=client.triggers
        def fails(**kwargs):
            if kwargs['cursor']:raise RuntimeError('synthetic transport failure')
            return original(**kwargs)
        client.triggers=fails
        result=self.audit(client)
        self.assertFalse(result.certified);self.assertFalse(result.enumeration_complete)

    def test_duplicate_tasks_disabled_rows_and_unexpected_configuration_refused(self):
        for tasks in [[task(last=run()),task(last=run())],[task(last=run(),prompt='not metadata')],[{**task(last=run()),'enabled':False}]]:
            self.assertFalse(self.audit(Client(tasks)).certified)

    def test_failed_status_and_short_run_both_reported_and_secret_reason_redacted(self):
        r=run(seconds=2.5,status='FAILED',reason='error Bearer synthetic-secret-value')
        result=self.audit(Client([task(last=r)],{'task-1':[r]}))
        self.assertTrue(result.certified);self.assertFalse(result.healthy)
        self.assertEqual([v['kind'] for v in result.findings],['failed','dead_run'])
        self.assertIn('ran 2.5s - did nothing',result.findings[1]['line'])
        self.assertIn('(gate?)',result.findings[1]['line'])
        self.assertNotIn('synthetic-secret-value',str(result.as_dict()))

    def test_strict_fifteen_second_and_twenty_four_hour_boundaries(self):
        for duration,expected in [(14.999,1),(15,0),(30,0)]:
            r=run(seconds=duration);result=self.audit(Client([task(last=r)],{'task-1':[r]}))
            self.assertEqual(result.counts['shortRunTasks'],expected)
        for age,expected in [(timedelta(hours=24),1),(timedelta(hours=24,seconds=1),0)]:
            r=run(seconds=1,at=NOW-age,status='FAILED');result=self.audit(Client([task(last=r)],{'task-1':[r]}))
            self.assertEqual(result.counts['failedTasks'],expected)

    def test_three_actual_consecutive_pacific_days_drop_gate_marker(self):
        current=run(seconds=3,at=NOW-timedelta(hours=1))
        history=[current,run('day2',3,at=NOW-timedelta(days=1,hours=1)),run('day3',3,at=NOW-timedelta(days=2,hours=1))]
        result=self.audit(Client([task(last=current)],{'task-1':history}))
        dead=result.findings[0];self.assertEqual(dead['consecutiveShortDays'],3)
        self.assertIn('dead, not a gate skip',dead['line']);self.assertNotIn('(gate?)',dead['line'])
        self.assertEqual(len(result.journal_lines),3)
        self.assertEqual(json.loads(result.journal_lines[-1].removeprefix('ROUTINE-AUDIT28 '))['consecutiveShortDays'],3)

    def test_repeated_capture_missing_day_or_one_long_run_cannot_create_three_days(self):
        current=run(seconds=3)
        histories=[[current],[current,run('gap',3,at=NOW-timedelta(days=2))],
            [current,run('short',3,at=NOW-timedelta(days=1)),run('long',30,at=NOW-timedelta(days=1,minutes=1))]]
        for history in histories:
            result=self.audit(Client([task(last=current)],{'task-1':history}))
            self.assertNotIn('dead, not a gate skip',str(result.findings))
            again=self.audit(Client([task(last=current)],{'task-1':history}))
            self.assertEqual(result.journal_lines,again.journal_lines)

    def test_known_non_gate_has_no_gate_question_and_multiple_runs_on_day_are_not_days(self):
        current=run(seconds=3)
        history=[current,run('earlier',3,at=NOW-timedelta(minutes=10)),run('earliest',3,at=NOW-timedelta(minutes=15))]
        result=self.audit(Client([task(last=current,gate_may_skip=False)],{'task-1':history}))
        self.assertNotIn('(gate?)',result.findings[0]['line']);self.assertEqual(result.findings[0]['consecutiveShortDays'],1)

    def test_unknown_running_missing_start_and_explicit_never_run_are_distinct(self):
        for field in ['fired_at','finished_at','status']:
            r=run();r[field]=None;result=self.audit(Client([task(last=r)],{'task-1':[r]}))
            self.assertFalse(result.certified);self.assertTrue(result.unknowns)
        result=self.audit(Client([task(last=None)],{'task-1':[]}))
        self.assertFalse(result.certified);self.assertEqual(result.counts['unknownTasks'],1)
        result=self.audit(Client([task(last=None,last_run_state='never')],{'task-1':[]}))
        self.assertTrue(result.certified);self.assertEqual(result.counts['neverRunTasks'],1);self.assertIsNone(result.healthy)

    def test_future_negative_duplicate_and_last_run_inconsistency_refused(self):
        future=run(at=NOW+timedelta(seconds=1));negative={**run(),'finished_at':(NOW-timedelta(hours=1)).isoformat()}
        for value in [future,negative]:
            self.assertFalse(self.audit(Client([task(last=value)],{'task-1':[value]})).certified)
        for history in [[run(),run()],[run('different')], [run(),run('newer',at=NOW-timedelta(seconds=40))]]:
            self.assertFalse(self.audit(Client(runs={'task-1':history})).certified)

    def test_provider_identity_cannot_change_between_pages(self):
        client=Client()
        client.change_attestation=lambda att:replace(att,principal='other') if att.operation=='list_runs' else att
        result=self.audit(client)
        self.assertFalse(result.certified);self.assertIn('provider_identity_changed',result.errors)

    def test_unconfigured_provider_and_page_cap_are_not_success(self):
        result=collect_and_audit(None,PROCEDURE,now=NOW)
        self.assertFalse(result.certified);self.assertIn('supported_read_provider_unavailable',result.errors)
        client=Client([task('a',run()),task('b',run())],{})
        self.assertFalse(self.audit(client,max_pages=1).certified)

    def test_verified_host_seam_removes_only_routine_exception_and_appends_idempotently(self):
        r=run(seconds=3);audit=self.audit(Client([task(last=r)],{'task-1':[r]}))
        original={'blockers':[HISTORY_BLOCKER,'unrelated'], 'complete':False,'fullProcedurePass':False,
            'routineAuditCertified':False,'unresolvedChecks':[{'check':'enabled-trigger last-run/length audit','status':STATUS},{'check':'other'}]}
        with tempfile.TemporaryDirectory() as directory:
            log=Path(directory)/'assistant/assistant-log.md';log.parent.mkdir();log.write_text('Unrelated original\n',encoding='utf-8')
            result=annotate(original,directory,history_audit=audit)
            self.assertEqual(result['blockers'],['unrelated']);self.assertTrue(result['routineAuditCertified'])
            self.assertFalse(result['complete']);self.assertFalse(result['fullProcedurePass'])
            self.assertEqual(result['unresolvedChecks'],[{'check':'other'}]);self.assertEqual(original['blockers'],[HISTORY_BLOCKER,'unrelated'])
            before=log.read_bytes();annotate(original,directory,history_audit=audit);self.assertEqual(log.read_bytes(),before)

    def test_model_object_with_as_dict_is_not_invoked_or_trusted(self):
        class Fake:
            def as_dict(self):raise AssertionError('must not call')
        self.assertFalse(audit_diagnostics(Fake())['certified'])

    def test_collected_data_cannot_be_mutated_or_reused_after_it_becomes_stale(self):
        policy=policy_from_procedure(PROCEDURE);client=Client()
        collection=collect_history(client.provider(),now=NOW,policy=policy)
        stale=analyze_history(collection,now=NOW+timedelta(seconds=1801),policy=policy)
        self.assertFalse(stale.certified);self.assertIn('analysis_source_stale_or_future',stale.errors)
        collection.tasks[0]['name']='changed after verified read'
        changed=analyze_history(collection,now=NOW,policy=policy)
        self.assertFalse(changed.certified);self.assertIn('collected_metadata_changed',changed.errors)

    def test_live_clock_can_advance_during_read_without_false_future_time(self):
        times=iter([NOW-timedelta(seconds=1)]+[NOW]*10)
        result=collect_and_audit(Client().provider(),PROCEDURE,now=lambda:next(times))
        self.assertTrue(result.certified)

    def test_gate_streak_uses_pacific_calendar_days_not_utc_dates(self):
        current=run('current',3,at=datetime(2026,12,17,7,59,tzinfo=timezone.utc))
        history=[current,run('previous',3,at=datetime(2026,12,16,7,59,tzinfo=timezone.utc)),
            run('same-pacific-day',3,at=datetime(2026,12,15,8,1,tzinfo=timezone.utc))]
        result=self.audit(Client([task(last=current)],{'task-1':history}))
        self.assertEqual(result.findings[0]['consecutiveShortDays'],2)
        self.assertNotIn('dead, not a gate skip',result.findings[0]['line'])

    def test_serialized_diagnostics_do_not_alias_verified_host_result(self):
        value=run(seconds=3);result=self.audit(Client([task(last=value)],{'task-1':[value]}))
        diagnostics=result.as_dict();diagnostics['findings'][0]['line']='forged display'
        diagnostics['provenance'][0]['payloadSHA256']='forged digest'
        self.assertNotEqual(result.findings[0]['line'],'forged display')
        self.assertNotEqual(result.provenance[0]['payloadSHA256'],'forged digest')
        self.assertFalse(is_verified_audit(diagnostics))


if __name__=='__main__':unittest.main()
