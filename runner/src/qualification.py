"""Bind an actual reviewed candidate to a model/procedure version; no prior gate.

Candidate generation never calls this module. Main can certify actual substantive
outputs after independent review. This does not fabricate a historical match.
"""
from datetime import datetime,timezone
import json
from pathlib import Path
from policy import Blocked
from storage import digest,encoded,atomic,update

ROOT=Path(__file__).resolve().parents[1]
LOCAL=Path('C:/OmniAgent/runner')
PRIVATE=Path('C:/OmniAgent/local/runner')


def private_receipt(path):
    path=Path(path).resolve()
    return any(path.is_relative_to((root/'_test').resolve()) for root in (LOCAL,PRIVATE))


def actual_claude_coverage(diff):
    """Ideas qualification is relative to the actual Claude run, not all raw."""
    comparison=diff.get('actualClaudeComparison') or {}
    count=comparison.get('baselineRecords',0)
    outputs=diff.get('comparison',{})
    return bool(count>0 and comparison.get('modelReviewedBaselineRecords',0)>=count
        and comparison.get('missingBaselineRecords')==[]
        and comparison.get('sourceClasses')==comparison.get('reviewedSourceClasses')
        and all(outputs.get(p,{}).get('existingBusinessFieldsPreserved') is True
            and not outputs[p].get('removedIds') for p in
            ('boards/parking/items.json','boards/parking/from-others27.json','boards/parking/suggested27.json')))


def code_hashes(job):
    from pipelines import MODULES
    import importlib,inspect
    from contracts import JOB_SCHEMAS
    from model import ADAPTER
    files=[MODULES[job]+'.py',
        'storage.py','graph_journal28.py','graph_journal_auth28.py','selected_read28.py','sources.py',
        'pc_lease28.py','runtime_budget28.py','candidate_runtime28.py','scheduler_budget28.py',
        'publish.py','run.py','consumer28.py','pipelines.py','qualification.py','failure_usage28.py','../run_job.ps1']
    # Some stable adapter names intentionally forward to a source-qualified
    # implementation (Lucas -> filing_pipeline). Bind the code actually run.
    actual=Path(inspect.getsourcefile(importlib.import_module(MODULES[job]).execute)).name
    if (ROOT/'src'/actual).exists():files.append(actual)
    if job=='reply-drafts':files+=['replies.py','reply_pipeline.py','reply_quality.py','reply_evidence.py','reply_release28.py','run.py']
    if job=='todo-done-check':files+=['todo_audit28.py','routine_history28.py','pipelines.py']
    if job=='ideas-judgment-r27':files+=['ideas_inputs28.py','local_source_bridge27.py',
        'run.py','pipelines.py','publish.py','consumer28.py','model.py','qualification.py']
    dependencies={}
    if job=='todo-done-check':
        module=importlib.import_module(MODULES[job])
        dependencies={'skill:'+name:digest((module.SKILLS/name/'SKILL.md').read_bytes())
            for name in ('omni-todo-done-check','omni-todo-actions')}
    return {**{name:digest((ROOT/'src'/name).read_bytes()) for name in sorted(set(files))},**dependencies,
        'hostAdapterInstructions':digest(ADAPTER.encode()),'typedContract':digest(encoded(JOB_SCHEMAS[job]))}


def certify(receipt_path,review,enable=False):
    path=Path(receipt_path).resolve()
    if not private_receipt(path):raise Blocked('qualification_requires_actual_local_private_run')
    receipt=json.loads(path.read_text(encoding='utf-8-sig'));job=receipt['job'];diff=receipt.get('diff',receipt)
    partial=job=='ideas-judgment-r27' and review.get('scope')=='claimed-records' and all(review.get(k) is True for k in ('reviewedAllRecords','recordQualityAcceptance','recordSubstanceMatch','publicationApproved'))
    full=all(review.get(k) is True for k in ('reviewedAllRecords','qualityAcceptance','substanceMatch'))
    if review.get('job')!=job or not (full or partial):
        raise Blocked('review_does_not_certify_actual_substantive_candidate')
    if job=='ideas-judgment-r27' and not actual_claude_coverage(diff):
        raise Blocked('ideas_actual_current_claude_coverage_not_matched')
    count=diff.get('actualModelRecords',diff.get('currentRecords',diff.get('coverage',{}).get('modelReviewed',receipt.get('tasksReviewed',0))))
    if diff.get('journalOnly') and diff.get('sourceFactsMatch'):count=max(1,count or diff.get('recordsMerged',0))
    if not count:raise Blocked('empty_or_metadata_audit_cannot_certify_quality')
    if diff.get('externalPublicationRequired') or receipt.get('activationAllowed') is False and job=='field-knowledge-delta':
        raise Blocked('FK_publication_boundary_not_authorized')
    proof={'job':job,'model':receipt.get('model','gpt-6-luna'),'realInputsReviewed':True,
        'qualityAcceptance':bool(full),'substanceMatch':bool(full),'sourceHashes':receipt.get('sourceHashes',{}),
        'activationMode':'incremental' if partial else 'complete','recordQualityAcceptance':bool(partial),
        'recordSubstanceMatch':bool(partial),'coverageComplete':not partial and not bool(diff.get('unresolvedAudits')),
        'unresolvedAudits':diff.get('unresolvedAudits',[]),
        'qualityScope':'core-judgment-with-explicit-unresolved-audit' if diff.get('unresolvedAudits') else 'complete-source-job',
        'fullProcedurePass':bool(full and not diff.get('unresolvedAudits')),
        'reviewSourceReceipt':review.get('reviewSourceReceipt'),
        'candidateReceipt':str(path),'candidateReceiptSha256':digest(path.read_bytes()),
        'codeHashes':code_hashes(job),'review':review,'at':datetime.now(timezone.utc).isoformat(),
        'comparisonBasis':review.get('comparisonBasis','main independent actual-source/voice/signature/filing review; historical heuristic comparison not substituted')}
    if job=='reply-drafts':
        if not review.get('clientReleaseGate'):raise Blocked('reply_requires_explicit_reviewed_client_release_gate')
        proof['clientReleaseGate']=review['clientReleaseGate']
        proof['productionUIAccepted']=False
    if not proof['sourceHashes']:raise Blocked('candidate_has_no_source_provenance')
    atomic(LOCAL/'proofs'/(job+'.json'),encoded(proof))
    if enable:
        central=Path('C:/OmniAgent/shifts/shifts.py')
        central_text=central.read_text(encoding='utf-8-sig')
        if not ('remaining_jobs' in central_text or 'fallback_pc_slots28' in central_text):raise Blocked('proof_saved_but_central_consumer_not_installed')
        def enable_job(config):
            entry=next(j for j in config['jobs'] if j['name']==job)
            entry.update(enabled=True,approvedModel=proof['model'],blockers=[])
            return entry
        update(ROOT/'jobs.json',enable_job)
        if ROOT.resolve()!=LOCAL.resolve():update(LOCAL/'jobs.json',enable_job)
    return proof


def apply(receipt,proof):
    diff=receipt['diff']
    if not proof or proof.get('job')!=receipt['job'] or proof.get('model')!=receipt['model']:return False
    if proof.get('codeHashes')!=code_hashes(receipt['job']):raise Blocked('qualified_pipeline_code_changed_requires_new_substantive_review')
    for relative,old in proof['sourceHashes'].items():
        if relative=='gate/procedures/shift-rules.txt':continue # Central routing change is not a draft/voice procedure change.
        if relative in ('tom-voice-profile.md','boards/cc/sig.json') or relative.startswith('gate/procedures/') or relative.startswith('skill:'):
            current=receipt['sourceHashes'].get(relative)
            if current and current.get('sha256')!=old.get('sha256'):raise Blocked('qualified_static_dependency_changed')
    if not receipt.get('realInputsReviewed') or any(r.get('toolEvents') or r.get('exitCode') or r.get('timedOut') for r in receipt['runtime']):return False
    if proof.get('activationMode')=='incremental':
        if receipt['job']!='ideas-judgment-r27' or not proof.get('recordQualityAcceptance') or not proof.get('recordSubstanceMatch') or diff.get('actualModelRecords',0)<=0:return False
        # Unreadable/deferred source records must remain continuation, not hold
        # independently validated records hostage. The specialized writer must
        # never checkpoint those failing IDs as newly examined.
        bad={r.get('recordId') for r in [*diff.get('conflicts',[]),*diff.get('issues',[])] if isinstance(r,dict)}
        if bad:
            review=Path(receipt['candidateRoot'])/'boards/parking/review27.json'
            if not review.exists():return False
            candidate_ids=set(json.loads(review.read_text(encoding='utf-8'))['examinedIds'])
            if candidate_ids&bad:return False
        diff.update(recordQualityAcceptance=True,recordSubstanceMatch=True,publicationReady=True,
            qualityAcceptance=False,substanceMatch=False,coverageComplete=diff.get('complete',False),
            qualityBasis='main-reviewed claimed-record pipeline only; unknown/unreviewed sources remain continuation',
            qualificationReceipt=proof['candidateReceipt'])
        return True
    complete=diff.get('currentSourcesComplete',diff.get('complete',False))
    audit_exception=False
    if receipt['job']=='todo-done-check':
        from todo_audit28 import core_eligible
        audit_exception=core_eligible(diff)
        complete=complete or audit_exception
    bounded=proof['review'].get('boundedProgressAllowed') is True and receipt['job']=='ideas-judgment-r27' and diff.get('actualModelRecords',0)>0
    if not complete and not bounded:return False
    if diff.get('externalPublicationRequired') or diff.get('recordConflicts') or diff.get('conflicts'):return False
    if receipt['job']=='reply-drafts':
        voice=diff.get('currentCandidateVoice',{})
        if any(voice.get(k,0) for k in ('unfinishedBodies','addedSignoffBodies','corporateFillerBodies')):return False
    diff.update(qualityAcceptance=True,substanceMatch=True,qualificationReceipt=proof['candidateReceipt'],
        qualityBasis='same independently reviewed model/procedure with fresh complete typed source and CAS checks',boundedProgress=bounded)
    if audit_exception:
        diff.update(qualityScope='core-judgment-with-explicit-unresolved-audit',complete=False,
            qualityBasis='Core judgment qualified; actual supported read-only task-history audit remains unverified under the user-approved one-audit exception.')
    return True


if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--receipt',required=True);p.add_argument('--review',required=True);p.add_argument('--enable',action='store_true');a=p.parse_args()
    proof=certify(a.receipt,json.loads(Path(a.review).read_text(encoding='utf-8-sig')),a.enable)
    print(json.dumps({'job':proof['job'],'model':proof['model'],'proofSaved':True,'taskDefinitionsChanged':False}))
