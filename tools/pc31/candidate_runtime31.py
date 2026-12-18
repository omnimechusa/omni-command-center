"""Progress-aware isolated adapter for the existing candidate pipeline.

Not wired into live run.py yet. Host-only hooks exist only inside the candidate
process and preserve source/model/validation results. Publisher is never called.
"""
import contextlib
import threading
from pathlib import Path
import time
from policy import Blocked
from runtime_budget28 import limits_for,supervise
from storage import atomic,encoded,digest


@contextlib.contextmanager
def completed_host_work(report,cancel,deadline):
    import contracts
    import model
    import ideas_inputs28 as ideas_scope31
    from sources import Sources
    read=Sources.read;graph=Sources.graph;validate=contracts.validate;invoke=model.invoke
    validation_state=threading.local()
    original_scope_progress31=ideas_scope31.SCOPE_PROGRESS31

    def alive():
        if cancel.is_set():raise Blocked('supervisor_revoked_source_work')
        if time.monotonic()>=deadline:raise Blocked('overall_job_deadline_expired')

    def emit(kind,identity):
        alive();report(kind,digest(identity.encode('utf-8')));alive()

    def read_source(source,relative,*args,**kwargs):
        alive();cached=relative in source.cache;value=read(source,relative,*args,**kwargs);alive()
        if not cached and value is not None:
            emit('source_completed','file:'+str(source.root)+':'+relative+':'+digest(value))
        return value

    def graph_source(source,path,*args,**kwargs):
        alive();value=graph(source,path,*args,**kwargs);alive()
        emit('source_completed','graph:'+path+':'+digest(encoded(value)))
        return value

    def validated(value,schema,*args,**kwargs):
        alive();depth=getattr(validation_state,'depth',0);validation_state.depth=depth+1
        try:result=validate(value,schema,*args,**kwargs)
        finally:validation_state.depth=depth
        alive()
        if depth==0:emit('typed_result_validated',digest(encoded(schema))+':'+digest(encoded(value)))
        return result

    def invoked(prompt,name,directory,timeout=45,schema=None):
        alive();remaining=int(deadline-time.monotonic())
        if remaining<1:raise Blocked('overall_job_deadline_expired')
        receipt,value=invoke(prompt,name,directory,timeout=min(timeout,remaining),schema=schema)
        alive()
        if not receipt.get('exitCode') and not receipt.get('timedOut') and not receipt.get('toolEvents') and isinstance(value,dict) and value.get('status')!='failed':
            # A bounded, completed parsed attempt is work even if the specialized
            # validator subsequently rejects it. Neither tokens nor PID count.
            emit('unit_completed','completed-model-attempt:'+str(directory)+':'+digest(encoded(value)))
        return receipt,value

    Sources.read=read_source;Sources.graph=graph_source;contracts.validate=validated;model.invoke=invoked
    ideas_scope31.SCOPE_PROGRESS31=lambda relative,ident,decision:emit('source_completed','ideas-scope:'+relative+':'+str(ident)+':'+digest(encoded(decision)))
    try:yield alive
    finally:
        Sources.read=read;Sources.graph=graph;contracts.validate=validate;model.invoke=invoke
        ideas_scope31.SCOPE_PROGRESS31=original_scope_progress31


def _candidate(report,cancel,job,root,workspace,skills,deadline,options,pipeline):
    with completed_host_work(report,cancel,deadline) as alive:
        if pipeline is None:
            from pipelines import execute as pipeline
        alive();receipt=pipeline(job,root,Path(workspace),skills,**options);alive()
        target=Path(workspace)/'supervised-candidate-receipt.json'
        raw=encoded(receipt);atomic(target,raw);alive()
        return {'receiptPath':str(target),'receiptSha256':digest(raw)}


def execute(job,root,workspace,skills,timeout=60,budget=None,chosen_model=None,reference_mode='direct',
            claim=None,renew=None,authorize=None,pipeline=None):
    if claim and not claim.get('overallDeadline'):raise Blocked('claim_missing_immutable_overall_deadline')
    limits=limits_for(job,budget);work=Path(workspace).resolve()
    allowed=(Path('C:/OmniAgent/runner/_test').resolve(),Path('C:/OmniAgent/local/runner/_test').resolve())
    if not any(work.is_relative_to(parent) for parent in allowed):raise Blocked('candidate_supervisor_requires_private_workspace')
    deadline=time.monotonic()+limits.seconds
    options={'timeout':timeout,'budget':int(limits.seconds),'chosen_model':chosen_model,'reference_mode':reference_mode}
    result,fence=supervise(_candidate,(job,str(root),str(work),str(skills),deadline,options,pipeline),limits,
        claim=claim,renew=renew,authorize=authorize)
    fence.check();path=Path(result['receiptPath']).resolve()
    if path!=work/'supervised-candidate-receipt.json':raise Blocked('candidate_receipt_path_changed')
    from sources import bounded_bytes
    import json
    raw=bounded_bytes(path,timeout=max(.001,min(5,fence.deadline-fence.clock())))
    fence.check()
    if digest(raw)!=result['receiptSha256']:raise Blocked('candidate_receipt_changed_after_worker_exit')
    receipt=json.loads(raw.decode('utf-8-sig'))
    atomic(work/'runtime-supervision.json',encoded({'budgetSeconds':limits.seconds,
        'idleSeconds':limits.idle_seconds,'completedHostProgress':fence.sequence,'confirmedRenewals':fence.renewals,
        'modelSettingsUnchanged':True,'publisherInvoked':False,'deadlineIsImmutable':True}))
    fence.check()
    return receipt,fence
