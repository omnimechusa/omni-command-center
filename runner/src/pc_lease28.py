"""PC host lease adapter over the same authoritative consumer/CAS journal.

No task, source, model, Cloud consumer or business-output changes live here.
"""
import copy
from datetime import datetime,timedelta,timezone
import re
import types
import consumer28 as consumer
from policy import Blocked
from storage import update,read_authoritative
from runtime_budget28 import limits_for


def _consume(function,document,*args,**kwargs):
    namespace=dict(function.__globals__)
    namespace['update']=lambda path,mutate,default=None:mutate(document)
    call=types.FunctionType(function.__code__,namespace,function.__name__,function.__defaults__,function.__closure__)
    call.__kwdefaults__=function.__kwdefaults__
    return call(*args,**kwargs)


def claim_pc(path,job,journal_job,day,run_id,budget=None,slot=None,now=None):
    limits=limits_for(job,budget);now=now or datetime.now(timezone.utc)
    deadline=(now+timedelta(seconds=limits.seconds)).isoformat()
    def mutate(document):
        claim=_consume(consumer.claim_occurrence,document,None,journal_job,day,'pc-codex',slot=slot,
            now=now,run_id=run_id,lease_seconds=limits.lease_seconds)
        if not claim.get('claimed'):return claim
        row=consumer.latest(document,claim['occurrence'])
        if claim.get('idempotent'):
            if not row.get('overallDeadline'):raise Blocked('existing_claim_missing_immutable_deadline')
        else:
            row.update(overallDeadline=deadline,completedProgressSequence=0,completedProgressDigest=None)
        return {**claim,'leaseUntil':row['leaseUntil'],'overallDeadline':row['overallDeadline']}
    return update(path,mutate)


def _current(document,claim,now):
    consumer.authorize_write(document,claim,'pc-codex',now)
    row=consumer.latest(document,claim['occurrence'])
    if not row.get('overallDeadline') or row['overallDeadline']!=claim.get('overallDeadline'):
        raise Blocked('immutable_PC_deadline_changed_or_missing')
    if datetime.fromisoformat(row['overallDeadline'])<=now:raise Blocked('PC_overall_deadline_expired')
    return row


def authorize_pc(path,claim,now=None):
    _current(read_authoritative(path),claim,now or datetime.now(timezone.utc))
    return True


def renew_pc(path,claim,progress_sequence,progress_digest,completed_work_kind,lease_seconds,
             overall_deadline,progress_identity=None,timeout_seconds=None,now=None):
    # Network/auth/CAS conflict retries may take time. Production re-evaluates
    # expiry at each actual mutation, not at the earlier RPC invocation time.
    current_time=(lambda:now) if now is not None else (lambda:datetime.now(timezone.utc))
    if isinstance(progress_sequence,bool) or not isinstance(progress_sequence,int) or progress_sequence<1:
        raise Blocked('invalid_PC_progress_sequence')
    if not re.fullmatch('[0-9a-f]{64}',progress_digest or '') or completed_work_kind not in ('completed-source','validated-result','completed-unit'):
        raise Blocked('PC_renew_requires_completed_work')
    if isinstance(lease_seconds,bool) or not isinstance(lease_seconds,int) or not 1<=lease_seconds<=900:
        raise Blocked('PC_lease_out_of_bounds')
    def mutate(document):
        decision_time=current_time()
        prior=_current(document,claim,decision_time)
        # Same instant with an alternate ISO spelling cannot extend the owner.
        if datetime.fromisoformat(overall_deadline)!=datetime.fromisoformat(prior['overallDeadline']):
            raise Blocked('immutable_PC_deadline_changed')
        old=prior.get('completedProgressSequence',0)
        if progress_sequence==old and progress_digest==prior.get('completedProgressDigest'):
            return copy.deepcopy(prior)
        if progress_sequence!=old+1 or progress_digest==prior.get('completedProgressDigest'):
            raise Blocked('PC_renew_not_exact_next_distinct_progress')
        until=min(decision_time+timedelta(seconds=lease_seconds),datetime.fromisoformat(prior['overallDeadline']))
        row={**prior,'status':'claimed','at':decision_time.isoformat(),'heartbeatAt':decision_time.isoformat(),
             'leaseUntil':until.isoformat(),'completedProgressSequence':progress_sequence,
             'completedProgressDigest':progress_digest,'completedWorkKind':completed_work_kind,
             'reason':'owner_completed_progress_renewal'}
        consumer.append_row(document,row)
        return copy.deepcopy(row)
    result=update(path,mutate)
    verified=read_authoritative(path)
    _current(verified,claim,current_time())
    # Real production authority supplies its Graph ETag. Local-only storage may
    # exercise the decisions in fixtures but must not certify a live renewal.
    revision=getattr(verified,'_journal_etag',None)
    if not revision:raise Blocked('PC_renewal_requires_authoritative_Graph_ETag')
    return {'renewed':True,'claimId':claim['claimId'],'occurrence':claim['occurrence'],
        'leaseUntil':result['leaseUntil'],'progressSequence':progress_sequence,
        'committedRevision':revision,'overallDeadline':result['overallDeadline']}
