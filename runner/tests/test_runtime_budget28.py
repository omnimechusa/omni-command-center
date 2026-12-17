"""No real models, journals, auth, task actions or business outputs."""
from datetime import datetime,timedelta,timezone
from pathlib import Path
import sys
import time
import unittest
import tempfile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from policy import Blocked
from runtime_budget28 import Limits,WorkFence,limits_for,DEFAULT_SECONDS,supervise


class Clock:
    def __init__(self):self.value=0;self.epoch=datetime(2026,12,17,14,tzinfo=timezone.utc)
    def monotonic(self):return self.value
    def utc(self):return self.epoch+timedelta(seconds=self.value)
    def advance(self,n):self.value+=n


def completed_candidate(report,cancel):
    report('source_completed','fixture-source-sha')
    report('typed_result_validated','fixture-result-sha')
    return {'receipt':'private-fixture-receipt.json'}


def hung_candidate(report,cancel):
    while True:time.sleep(.05)


def missing_source_candidate(report,cancel):
    raise Blocked('fixture_source_missing:approved-fixture.json')


def after_progress_candidate(report,cancel,marker):
    report('source_completed','fixture-completed-source')
    Path(marker).write_text('next source must not start after a lost renewal')
    return {'receipt':'fixture'}


class RuntimeBudgets(unittest.TestCase):
    def setUp(self):
        self.clock=Clock();self.calls=[]
        self.claim={'claimId':'fixture-owner','occurrence':'2026-12-17|reply-drafts|05:40',
            'leaseUntil':(self.clock.utc()+timedelta(seconds=300)).isoformat()}

    def renew(self,**request):
        self.calls.append(request)
        end=min(self.clock.utc()+timedelta(seconds=request['lease_seconds']),datetime.fromisoformat(request['overall_deadline']))
        return {'renewed':True,'claimId':request['claim']['claimId'],'occurrence':request['claim']['occurrence'],
            'progressSequence':request['progress_sequence'],'committedRevision':'fixture-cloud-revision',
            'leaseUntil':end.isoformat()}

    def fence(self,renew=None,seconds=3600,idle=240):
        return WorkFence(Limits(seconds,idle),self.claim,renew or self.renew,lambda claim:True,
            self.clock.monotonic,self.clock.utc)

    def test_all_five_jobs_have_bounded_larger_operational_defaults(self):
        self.assertEqual(len(DEFAULT_SECONDS),5)
        self.assertGreater(limits_for('reply-drafts').seconds,600)
        self.assertGreater(limits_for('field-knowledge-delta').seconds,3600)
        self.assertGreater(limits_for('ideas-judgment-r27').seconds,600)
        with self.assertRaises(ValueError):limits_for('reply-drafts',86400)
    def test_fk_alone_has_600_call_margin_and_early_completed_work_renewal(self):
        fk=limits_for('field-knowledge-delta')
        self.assertEqual((fk.seconds,fk.idle_seconds,fk.lease_seconds,fk.renew_below_seconds),(21600,660,900,660))
        for job in DEFAULT_SECONDS:
            if job!='field-knowledge-delta':
                other=limits_for(job);self.assertEqual((other.idle_seconds,other.lease_seconds,other.renew_below_seconds),(240,300,180))
        with self.assertRaises(ValueError):limits_for('field-knowledge-delta',21601)
        claim={**self.claim,'leaseUntil':(self.clock.utc()+timedelta(seconds=900)).isoformat()}
        fence=WorkFence(fk,claim,self.renew,lambda claim:True,self.clock.monotonic,self.clock.utc)
        original_deadline=fence.overall_deadline
        for unit in ('first-600-second-result','second-600-second-result'):
            self.clock.advance(600);fence.check()
            previous=len(self.calls);fence.check();self.assertEqual(len(self.calls),previous)
            fence.completed_work('typed_result_validated',unit)
            self.assertEqual(len(self.calls),previous+1)
            self.assertEqual(fence.lease_until,self.clock.utc()+timedelta(seconds=900))
            self.assertEqual(fence.overall_deadline,original_deadline)
            self.assertEqual(self.calls[-1]['lease_seconds'],900)
        self.assertEqual(original_deadline,self.clock.epoch+timedelta(hours=6))
        self.clock.advance(660)
        with self.assertRaisesRegex(Blocked,'no_completed_host_progress'):fence.check()
        self.assertEqual(len(self.calls),2)

    def test_completed_distinct_host_work_renews_but_timer_checks_do_not(self):
        fence=self.fence();self.clock.advance(121)
        fence.check();fence.check();self.assertEqual(self.calls,[])
        fence.completed_work('source_completed','actual-unit-hash')
        self.assertEqual(len(self.calls),1);self.assertEqual(fence.renewals,1)
        self.assertEqual(fence.lease_until,self.clock.utc()+timedelta(seconds=300))

    def test_cached_duplicate_and_stream_tokens_cannot_fake_healthy_progress(self):
        fence=self.fence();self.clock.advance(121);fence.completed_work('source_completed','same')
        self.clock.advance(121);self.assertFalse(fence.completed_work('source_completed','same'))
        with self.assertRaises(ValueError):fence.completed_work('model_token','anything')
        self.clock.advance(120)
        with self.assertRaisesRegex(Blocked,'no_completed_host_progress'):fence.check()
        self.assertEqual(len(self.calls),1)

    def test_lost_or_uncertain_renewal_permanently_fences_source_and_publish(self):
        def unavailable(**request):raise TimeoutError()
        fence=self.fence(unavailable);self.clock.advance(121)
        with self.assertRaises(Blocked):fence.completed_work('typed_result_validated','actual-result')
        fence.complete=True
        with self.assertRaises(Blocked):fence.check()
        with self.assertRaises(Blocked):fence.authorize_publication()

    def test_renewal_cannot_change_claim_or_exceed_original_hard_deadline(self):
        for mutation in ['wrong-owner','too-long','unconfirmed']:
            def bad(**request):
                result=self.renew(**request)
                if mutation=='wrong-owner':result['claimId']='other'
                if mutation=='too-long':result['leaseUntil']=(self.clock.utc()+timedelta(days=1)).isoformat()
                if mutation=='unconfirmed':result.pop('committedRevision')
                return result
            self.clock=Clock();fence=self.fence(bad);self.clock.advance(121)
            with self.assertRaises(Blocked):fence.completed_work('unit_completed',mutation)

    def test_overall_deadline_expires_even_with_frequent_real_progress(self):
        fence=self.fence(seconds=400)
        for i in range(3):self.clock.advance(121);fence.completed_work('unit_completed',str(i))
        self.clock.advance(37)
        fence.complete=True
        with self.assertRaisesRegex(Blocked,'overall_job_deadline'):fence.authorize_publication()
        self.assertLessEqual(fence.lease_until,fence.overall_deadline)

    def test_expired_lease_cannot_be_revived_by_late_progress(self):
        fence=self.fence(idle=1000);self.clock.advance(301)
        with self.assertRaisesRegex(Blocked,'claim_lease_expired'):fence.completed_work('source_completed','late')
        self.assertFalse(self.calls)

    def test_new_supervisor_cannot_extend_earlier_claim_overall_deadline(self):
        self.claim['overallDeadline']=(self.clock.utc()+timedelta(seconds=600)).isoformat()
        fence=self.fence(seconds=3600)
        self.assertEqual(fence.overall_deadline,datetime.fromisoformat(self.claim['overallDeadline']))
        for i in range(4):self.clock.advance(121);fence.completed_work('unit_completed',str(i))
        self.clock.advance(116)
        with self.assertRaisesRegex(Blocked,'overall_job_deadline'):fence.check()

    def test_publish_checks_current_authoritative_owner_and_completion(self):
        fence=self.fence();fence.complete=True;fence.authorize=lambda claim:False
        with self.assertRaisesRegex(Blocked,'claim_lost'):fence.authorize_publication()
        self.assertIsNotNone(fence.revoked)

    def test_hung_authorization_RPC_is_bounded_and_never_allows_publish(self):
        fence=self.fence(seconds=.08);fence.complete=True
        fence.authorize=lambda claim:time.sleep(.5)
        started=time.monotonic()
        with self.assertRaises(Blocked):fence.authorize_publication()
        self.assertLess(time.monotonic()-started,.4)

    def test_actual_spawned_candidate_finishes_with_completion_receipts(self):
        value,fence=supervise(completed_candidate,(),Limits(10,5))
        self.assertEqual(value['receipt'],'private-fixture-receipt.json')
        self.assertEqual(fence.sequence,2);self.assertTrue(fence.complete)
        with self.assertRaisesRegex(Blocked,'no_live_claim'):fence.authorize_publication()

    def test_actual_hung_worker_cannot_outlive_overall_write_authority(self):
        started=time.monotonic()
        with self.assertRaisesRegex(Blocked,'overall_job_deadline'):supervise(hung_candidate,(),Limits(.3,5))
        self.assertLess(time.monotonic()-started,15)

    def test_actual_worker_with_no_completed_progress_is_stopped(self):
        with self.assertRaisesRegex(Blocked,'no_completed_host_progress'):supervise(hung_candidate,(),Limits(5,.3))

    def test_actual_worker_preserves_concrete_source_failure_for_handoff(self):
        with self.assertRaisesRegex(Blocked,'fixture_source_missing:approved-fixture.json'):
            supervise(missing_source_candidate,(),Limits(10,5))

    def test_worker_waits_for_authoritative_ack_before_next_source_step(self):
        with tempfile.TemporaryDirectory() as folder:
            marker=Path(folder)/'next-step.txt'
            claim={**self.claim,'leaseUntil':(datetime.now(timezone.utc)+timedelta(seconds=150)).isoformat()}
            def denied(**request):raise TimeoutError('fixture transport uncertain')
            with self.assertRaisesRegex(Blocked,'renewal_failed'):
                supervise(after_progress_candidate,(str(marker),),Limits(10,5),claim=claim,renew=denied)
            self.assertFalse(marker.exists())

    def test_renewal_sequence_counts_commits_not_every_source_read(self):
        fence=self.fence()
        for i in range(5):fence.completed_work('source_completed','source-'+str(i))
        self.clock.advance(121);fence.completed_work('unit_completed','actual-result')
        self.assertEqual(self.calls[0]['progress_sequence'],1)
        self.assertEqual(len(self.calls[0]['progress_digest']),64)
        self.assertEqual(self.calls[0]['completed_work_kind'],'completed-unit')
        self.clock.advance(121);fence.completed_work('unit_completed','another-result')
        self.assertEqual(self.calls[1]['progress_sequence'],2)


if __name__=='__main__':unittest.main()
