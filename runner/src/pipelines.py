"""Dispatch the actual specialized collectors; no metadata-audit fallback."""
import importlib
import inspect
import json
from pathlib import Path
import time
from policy import Blocked
from sources import Sources,existing_pc_get,selected_site_get
from storage import atomic,encoded

MODULES={'reply-drafts':'reply_pipeline','ideas-judgment-r27':'ideas_pipeline','todo-done-check':'todo_pipeline',
         'field-knowledge-delta':'fk_pipeline','lucas-filing-backstop':'lucas_pipeline'}


def execute(job,root,workspace,skills,timeout=60,budget=300,chosen_model=None,reference_mode='direct',routine_provider=None):
    start=time.monotonic();module=importlib.import_module(MODULES[job]);workspace=Path(workspace)
    parameters=inspect.signature(module.execute).parameters
    sources=Sources(root,workspace,selected_get=selected_site_get,graph_get=existing_pc_get)
    if job=='todo-done-check':sources.routine_history_provider=routine_provider
    values={'skills':skills,'timeout':timeout,'budget':budget,'chosen_model':chosen_model,'reference_mode':reference_mode,
            'model':chosen_model or 'gpt-5.6-luna','graph_get':existing_pc_get}
    kwargs={k:v for k,v in values.items() if k in parameters}
    if job=='field-knowledge-delta' and 'generate' in parameters:
        counter=[0]
        def generate(item,context):
            counter[0]+=1
            if time.monotonic()-start>=budget:raise Blocked('FK_shared_job_budget_exhausted')
            return module.model_writer(item,context,workspace/'model'/str(counter[0]),model=chosen_model or 'gpt-5.6-luna')
        kwargs['generate']=generate
    first=sources if next(iter(parameters))=='sources' else root
    raw=module.execute(first,workspace,**kwargs)
    atomic(workspace/'pipeline-receipt.json',encoded(raw))
    diff=dict(raw.get('diff') or raw)
    runtime=raw.get('runtime') or raw.get('modelRuns') or []
    if not runtime:
        runtime=[json.loads(p.read_text(encoding='utf-8')) for p in sorted((workspace/'model').glob('**/runtime.json'))]
    if isinstance(runtime,dict):runtime=[runtime]
    candidate=workspace/'_test/candidate'
    if not candidate.exists() and (workspace/'candidate').exists():candidate=workspace/'candidate'
    if job=='todo-done-check':
        from todo_audit28 import annotate
        diff=annotate(diff,candidate,history_audit=getattr(sources,'routine_history_audit',None))
    paths=[p.relative_to(candidate).as_posix() for p in candidate.rglob('*') if p.is_file()] if candidate.exists() else []
    if diff.get('journalOnly'):paths=[]
    diff.setdefault('recordsMerged',raw.get('tasksReviewed',raw.get('reviewedUnits',diff.get('actualModelRecords',0))))
    diff.setdefault('coverage',{'modelReviewed':diff['recordsMerged']})
    diff.setdefault('complete',raw.get('complete',False))
    diff.setdefault('qualityAcceptance',False);diff.setdefault('substanceMatch',False)
    diff['outputPaths']=paths
    if job=='field-knowledge-delta':diff['externalPublicationRequired']=True
    hashes=raw.get('sourceHashes') or sources.receipts
    diff.setdefault('fileCAS',{rel:r['sha256'] for rel,r in hashes.items() if rel in paths and isinstance(r,dict) and 'sha256' in r})
    receipt={**raw,'job':job,'mode':'dry-run','model':raw.get('model') or chosen_model or 'gpt-5.6-luna',
        'runtime':runtime,'runtimeSeconds':round(time.monotonic()-start,3),'sourceHashes':hashes,
        'realInputsReviewed':bool(raw.get('realInputsReviewed',bool(hashes))),'candidateRoot':str(candidate),'diff':diff}
    if job=='todo-done-check':
        receipt.update(complete=diff['complete'],coreComplete=diff.get('coreComplete',diff['complete']),
            unresolvedAudits=diff.get('unresolvedAudits',[]))
    atomic(workspace/'receipt.json',encoded(receipt));atomic(workspace/'diff.json',encoded(diff))
    return receipt
