"""Bounded candidate-worker supervision. No auth, journal transport or deployment.

Renewal/authorization callbacks must be supplied by the coordinated journal owner.
Timer ticks never renew a claim. Only distinct completed host work can do so.
"""
from dataclasses import dataclass
from datetime import datetime,timedelta,timezone
import multiprocessing
import hashlib
import os
import queue
import subprocess
import threading
import time
from policy import Blocked


DEFAULT_SECONDS={'reply-drafts':7200,'field-knowledge-delta':21600,
    'ideas-judgment-r27':14400,'todo-done-check':3600,'lucas-filing-backstop':900}
MAX_SECONDS={'reply-drafts':21600,'field-knowledge-delta':21600,
    'ideas-judgment-r27':21600,'todo-done-check':7200,'lucas-filing-backstop':1800}
WORK_KINDS=frozenset(('source_completed','typed_result_validated','unit_completed'))


def _bounded_call(function,timeout,**kwargs):
    """A stuck transport cannot keep the supervisor/write fence healthy."""
    result=queue.Queue(maxsize=1)
    def call():
        try:result.put((True,function(**kwargs)))
        except BaseException as error:result.put((False,error))
    threading.Thread(target=call,daemon=True).start()
    ok,value=result.get(timeout=max(.001,timeout))
    if not ok:raise value
    return value


@dataclass(frozen=True)
class Limits:
    seconds:float
    idle_seconds:float=240
    lease_seconds:int=300
    renew_below_seconds:int=180

    def __post_init__(self):
        if self.seconds<=0 or self.idle_seconds<=0 or not 1<=self.lease_seconds<=900:
            raise ValueError('invalid_runtime_limits')
        if not 0<self.renew_below_seconds<self.lease_seconds:raise ValueError('invalid_renewal_threshold')


def limits_for(job,requested=None):
    if job not in DEFAULT_SECONDS:raise ValueError('unknown_fixed_job')
    seconds=DEFAULT_SECONDS[job] if requested is None else requested
    if isinstance(seconds,bool) or not isinstance(seconds,int) or not 30<=seconds<=MAX_SECONDS[job]:
        raise ValueError('per_job_budget_out_of_range')
    if job=='field-knowledge-delta':
        return Limits(seconds,idle_seconds=660,lease_seconds=900,renew_below_seconds=660)
    return Limits(seconds)


class WorkFence:
    def __init__(self,limits,claim=None,renew=None,authorize=None,clock=time.monotonic,utcnow=None):
        self.limits=limits;self.claim=claim;self.renew=renew;self.authorize=authorize
        self.clock=clock;self.utcnow=utcnow or (lambda:datetime.now(timezone.utc))
        self.started=clock();self.deadline=self.started+limits.seconds;self.last_progress=self.started
        self.overall_deadline=self.utcnow()+timedelta(seconds=limits.seconds)
        if claim and claim.get('overallDeadline'):
            self.overall_deadline=min(self.overall_deadline,self._date(claim['overallDeadline']))
            self.deadline=min(self.deadline,self.started+(self.overall_deadline-self.utcnow()).total_seconds())
        self.revoked=None;self.seen=set();self.sequence=0;self.renewals=0;self.complete=False
        self.lease_until=self._date(claim['leaseUntil']) if claim else None

    @staticmethod
    def _date(value):
        result=datetime.fromisoformat(value.replace('Z','+00:00'))
        if result.tzinfo is None:raise ValueError('lease_requires_timezone')
        return result

    def revoke(self,reason):
        self.revoked=self.revoked or reason
        raise Blocked(self.revoked)

    def check(self):
        if self.revoked:raise Blocked(self.revoked)
        if self.clock()>=self.deadline:self.revoke('overall_job_deadline_expired')
        if self.clock()-self.last_progress>=self.limits.idle_seconds:self.revoke('no_completed_host_progress_timeout')
        if self.claim and self.utcnow()>=self.lease_until:self.revoke('claim_lease_expired')

    def completed_work(self,kind,identity):
        self.check()
        if kind not in WORK_KINDS or not isinstance(identity,str) or not identity or len(identity)>512:
            raise ValueError('only_identified_completed_host_work_is_progress')
        key=(kind,identity)
        if key in self.seen:return False
        self.seen.add(key);self.sequence+=1;self.last_progress=self.clock()
        if self.claim and (self.lease_until-self.utcnow()).total_seconds()<=self.limits.renew_below_seconds:
            if self.renew is None:self.revoke('authoritative_renewal_unavailable')
            # Callback MUST be the coordinated bounded authoritative transaction.
            # No timer, stream token, PID or log-growth observation reaches here.
            try:
                timeout=max(.001,min(10,(self.lease_until-self.utcnow()).total_seconds(),self.deadline-self.clock(),self.limits.idle_seconds))
                renewal_sequence=self.renewals+1
                result=_bounded_call(self.renew,timeout,claim=dict(self.claim),progress_sequence=renewal_sequence,
                    progress_digest=hashlib.sha256((kind+'\0'+identity).encode('utf-8')).hexdigest(),
                    completed_work_kind={'source_completed':'completed-source','typed_result_validated':'validated-result','unit_completed':'completed-unit'}[kind],
                    progress_identity=identity,lease_seconds=self.limits.lease_seconds,
                    overall_deadline=self.overall_deadline.isoformat(),
                    timeout_seconds=timeout)
                self.check()
                end=self._date(result['leaseUntil'])
                valid=(result.get('renewed') is True and result.get('claimId')==self.claim['claimId']
                    and result.get('occurrence')==self.claim['occurrence']
                    and result.get('progressSequence')==renewal_sequence and bool(result.get('committedRevision'))
                    and self.utcnow()<end<=self.overall_deadline
                    and end<=self.utcnow()+timedelta(seconds=self.limits.lease_seconds))
                if not valid:self.revoke('authoritative_renewal_not_confirmed')
            except Exception as error:
                self.revoked=self.revoked or ('authoritative_renewal_failed_'+type(error).__name__)
                raise Blocked(self.revoked) from None
            self.lease_until=end;self.renewals+=1
        return True

    def authorize_publication(self):
        self.check()
        if not self.complete:self.revoke('candidate_not_complete_for_publication')
        if not self.claim:self.revoke('no_live_claim_for_publication')
        if self.claim:
            if self.authorize is None:self.revoke('authoritative_publication_check_unavailable')
            try:valid=_bounded_call(lambda:self.authorize(dict(self.claim)),min(10,self.deadline-self.clock(),(self.lease_until-self.utcnow()).total_seconds())) is True
            except Exception:valid=False
            self.check()
            if not valid:self.revoke('authoritative_claim_lost_before_publication')
        return True


def _worker(target,args,events,cancel,acknowledgments):
    sequence=0
    def report(kind,identity):
        nonlocal sequence
        if cancel.is_set():raise Blocked('supervisor_revoked_source_work')
        if kind not in WORK_KINDS:raise ValueError('unsupported_host_progress_kind')
        sequence+=1
        events.put(('progress',kind,identity,sequence))
        # No next source/model step starts until the supervisor has checked the
        # hard deadline and, where due, confirmed the authoritative renewal.
        while not acknowledgments.poll(.1):
            if cancel.is_set():raise Blocked('supervisor_revoked_source_work')
        if acknowledgments.recv()!=sequence or cancel.is_set():
            raise Blocked('supervisor_progress_not_acknowledged')
    try:
        value=target(report,cancel,*args)
        if cancel.is_set():raise Blocked('supervisor_revoked_candidate')
        import json
        if len(json.dumps(value).encode('utf-8'))>16384:
            raise ValueError('return_private_receipt_path_not_large_IPC_payload')
        events.put(('result',value))
    except BaseException as error:
        # Metadata only; no source body or exception payload is sent as progress.
        events.put(('error',type(error).__name__,str(error) if isinstance(error,Blocked) else ''))


def _stop_owned_worker(process):
    if process.is_alive():
        if os.name=='nt':
            try:subprocess.run(['taskkill','/PID',str(process.pid),'/T','/F'],capture_output=True,timeout=10)
            except (OSError,subprocess.TimeoutExpired):pass
        if process.is_alive():process.terminate()
    process.join(timeout=2)
    if process.is_alive():process.kill();process.join(timeout=2)


def supervise(target,args,limits,claim=None,renew=None,authorize=None,poll_seconds=.1):
    """Run only candidate generation; the publisher remains with the caller.

    target(report_completed_work, cancellation_event, *args) is trusted host code.
    Sources must consult cancellation before/after bounded I/O. Renew RPCs must
    honor timeout_seconds; an unbounded transport is not an admissible callback.
    """
    fence=WorkFence(limits,claim,renew,authorize)
    context=multiprocessing.get_context('spawn');events=context.Queue();cancel=context.Event()
    ack_read,ack_write=context.Pipe(duplex=False)
    process=context.Process(target=_worker,args=(target,args,events,cancel,ack_read))
    process.start()
    try:
        while True:
            fence.check()
            try:message=events.get(timeout=min(poll_seconds,max(.001,fence.deadline-fence.clock())))
            except queue.Empty:
                if not process.is_alive():fence.revoke('candidate_worker_exited_without_receipt')
                continue
            fence.check()
            if message[0]=='progress':
                fence.completed_work(message[1],message[2]);fence.check()
                ack_write.send(message[3])
            elif message[0]=='error':fence.revoke('candidate_worker_failed_'+message[1]+(':'+message[2] if message[2] else ''))
            elif message[0]=='result':
                fence.complete=True;fence.check()
                process.join(timeout=2)
                if process.is_alive():fence.revoke('candidate_worker_failed_to_exit')
                fence.check()
                return message[1],fence
    finally:
        cancel.set();_stop_owned_worker(process);events.close();ack_read.close();ack_write.close()
