"""Fixed-job controller. Dry runs are the default and never publish business data."""
import argparse
import csv
from datetime import datetime, timezone
import json
import os
import subprocess
from pathlib import Path
import sys
import time
import uuid
import contextlib
import importlib.util

sys.dont_write_bytecode = True
from journal import append, event, handoff, PT
from model import invoke
from policy import Blocked, inside, proposal_changes
from storage import atomic, digest, encoded, lock
from pipelines import MODULES

HOME = Path(__file__).resolve().parents[1]
WORK = Path('C:/OmniAgent/runner')
OUTPUT = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
SKILLS = Path.home() / '.claude/plugins/synced/bc6ce613-2220-4d52-849c-9bf4c672db27_f88938c8-aa0a-4eb7-8a59-945d71b42971/omni-mechanical/skills'


def job_guard(job):
    if getattr(sys,'_omni_synced_io_active_v1',False):return contextlib.nullcontext()
    path=Path('C:/OmniAgent/common/synced_io_guard.py')
    spec=importlib.util.spec_from_file_location('runner_shared_synced_io_guard',path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    return module.Guard('runner-'+job,redirect_artifacts=True).install()


def bounded_read(path, timeout=8):
    child = subprocess.run([sys.executable, '-B', '-c',
                            'import pathlib,sys;sys.stdout.buffer.write(pathlib.Path(sys.argv[1]).read_bytes())',
                            str(path)], capture_output=True, timeout=timeout)
    if child.returncode:
        raise OSError('source_read_failed')
    return child.stdout


def source_receipt(path):
    data = bounded_read(path)
    result = {'bytes': len(data), 'sha256': digest(data)}
    if path.suffix == '.json':
        value = json.loads(data.decode('utf-8-sig'))
        result['shape'] = type(value).__name__
        if isinstance(value, dict):
            result['fields'] = list(value)
            for key in ('docs', 'tasks', 'items'):
                if isinstance(value.get(key), (dict, list)):
                    result[key + 'Count'] = len(value[key])
            for key in ('updatedAt', 'asOf', 'forDate', 'at', 'complete', 'completeInboxRead', 'waiting', 'ok'):
                if key in value:
                    result[key] = value[key]
    return result


def comparable(value):
    """Ignore only runner receipt timestamps, never business fields or prose."""
    if isinstance(value, dict):
        return {k: comparable(v) for k, v in value.items() if k not in ('runnerObservedAt',)}
    if isinstance(value, list):
        return [comparable(v) for v in value]
    return value


def usage(home, job, model, runtime, tokens, result, now):
    path = home / 'usage.csv'
    with lock(home / 'usage.lock'):
        new = not path.exists()
        with path.open('a', newline='', encoding='utf-8') as stream:
            writer = csv.writer(stream)
            if new:
                writer.writerow(['date', 'job', 'model', 'runtime', 'tokens', 'result'])
            writer.writerow([now.astimezone(PT).isoformat(), job, model, round(runtime, 3),
                             '' if tokens is None else tokens, result])
            stream.flush(); os.fsync(stream.fileno())


def admission(config, job, proof):
    if not job['enabled']:
        raise Blocked('job_disabled_no_certified_substance_match')
    if job['blockers'] or not job.get('approvedModel'):
        raise Blocked('job_dependencies_or_model_unproved')
    incremental=bool(proof and job['name']=='ideas-judgment-r27' and proof.get('activationMode')=='incremental' and proof.get('recordQualityAcceptance') is True and proof.get('recordSubstanceMatch') is True)
    if not proof or (proof.get('substanceMatch') is not True and not incremental) or proof.get('job') != job['name']:
        raise Blocked('missing_job_specific_dry_run_proof')
    # A smoke test, copied baseline, or unchanged-output diff cannot authorize live.
    if not proof.get('realInputsReviewed') or (not proof.get('qualityAcceptance') and not incremental) or not proof.get('sourceHashes'):
        raise Blocked('proof_is_not_substantive')
    return True


def run(args,candidate_pipeline=None):
    args._usage_workspace=None
    args._usage_recorded=False
    from runtime_budget28 import limits_for
    args.job_budget=int(limits_for(args.job,getattr(args,'job_budget',None)).seconds)
    config = json.loads((HOME / 'jobs.json').read_text(encoding='utf-8'))
    job = next((j for j in config['jobs'] if j['name'] == args.job), None)
    if job is None:
        raise Blocked('unknown_fixed_job')
    if args.live:
        # Fail BEFORE touching the production journal: a disabled schedule must
        # never suppress a real Claude job simply by waking up.
        proof_path = WORK / 'proofs' / (job['name'] + '.json')
        proof = json.loads(proof_path.read_text(encoding='utf-8')) if proof_path.exists() else None
        admission(config, job, proof)
    if args.output_root:
        raise Blocked('custom_production_output_root_not_supported')
    started = datetime.now(timezone.utc)
    clock = time.monotonic()
    run_id = uuid.uuid4().hex
    workspace = WORK / '_test' / (started.astimezone(PT).strftime('%Y%m%d-%H%M%S') + '-' + job['name'] + '-' + run_id[:8])
    workspace.mkdir(parents=True)
    args._usage_workspace=str(workspace)
    journal = workspace / 'gate/shift-journal.json'
    production_journal = OUTPUT / 'gate/shift-journal.json'
    if args.live and job['name']=='reply-drafts':
        from reply_release28 import check_release,blocked_handoff
        gate=check_release(job.get('releaseGate'))
        if proof.get('clientReleaseGate')!=job.get('releaseGate'):
            gate.update(allowed=False,reason='reply_release_gate_does_not_match_qualification')
        atomic(workspace/'release-gate.json',encoded(gate))
        if not gate['allowed']:
            recovery=blocked_handoff(production_journal,job['journalJob'],run_id,gate,started)
            atomic(workspace/'receipt.json',encoded({'job':job['name'],'mode':'live-release-blocked',
                'executionStarted':False,'modelInvoked':False,'runtime':[],'productionWrites':0,
                'releaseGate':gate,'handoff':recovery}))
            usage(WORK,job['name'],'not_invoked',time.monotonic()-clock,None,gate['reason'],started)
            args._usage_recorded=True
            print(json.dumps({'job':job['name'],'status':'RELEASE_BLOCKED_NO_START','receipt':str(workspace/'receipt.json')}))
            return 2
    if production_journal.exists():
        # Preserve the complete existing journal, including days and other seats.
        atomic(journal, bounded_read(production_journal))
    append(journal, event(job['journalJob'], 'started', run_id, 'isolated dry-run', started))
    if job['name'] in MODULES:
        # Candidate generation is not gated by prior approval or a previous match.
        # All such release tests happen AFTER actual source collection/drafting.
        from candidate_runtime28 import execute as execute_pipeline
        claim = None
        runtime_fence=None
        if args.live:
            from consumer28 import finish_occurrence
            from pc_lease28 import claim_pc,renew_pc,authorize_pc
            from scheduler_budget28 import read_actual_limit
            from publish import publish_receipt
            central=Path('C:/OmniAgent/shifts/shifts.py')
            rules=OUTPUT/'gate/procedures/shift-rules.txt'
            central_text=central.read_text(encoding='utf-8-sig')
            if not ('remaining_jobs' in central_text or 'fallback_pc_slots28' in central_text) or 'R28 PC OCCURRENCE CLAIM V1' not in rules.read_text(encoding='utf-8-sig'):
                raise Blocked('central_consumer_routing_patch_not_applied')
            scheduler=read_actual_limit(job['name'],args.job_budget)
            atomic(workspace/'scheduler-runtime.json',encoded(scheduler))
            claim_time = datetime.now(timezone.utc)
            slot=None
            if getattr(args,'acceptance_now',False):
                if job['name']!='lucas-filing-backstop':raise Blocked('manual_acceptance_only_authorized_for_readonly_Lucas')
                slot='manual-acceptance@'+claim_time.astimezone(PT).strftime('%H:%M:%S')
            claim=claim_pc(production_journal,job['name'],job['journalJob'],claim_time.astimezone(PT).date().isoformat(),
                run_id=run_id,slot=slot,now=claim_time,budget=args.job_budget)
            if not claim['claimed']:
                raise Blocked('PC_skipped_existing_occurrence:'+claim['reason'])
        try:
            from functools import partial as bind
            receipt,runtime_fence = execute_pipeline(job['name'],OUTPUT, workspace, SKILLS, timeout=args.timeout,
                              budget=args.job_budget, chosen_model=args.model or (job.get('approvedModel') if args.live else None),reference_mode=getattr(args,'reference_mode','direct'),
                              claim=claim,renew=bind(renew_pc,production_journal) if claim else None,
                              authorize=bind(authorize_pc,production_journal) if claim else None,
                              pipeline=candidate_pipeline)
            diff = receipt['diff']
            qualified=True
            if args.live:
                from qualification import apply as apply_qualification
                qualified=apply_qualification(receipt,proof) is True
            accepted = qualified and diff['qualityAcceptance'] and diff['substanceMatch']
            partial=qualified and job['name']=='ideas-judgment-r27' and diff.get('recordQualityAcceptance') and diff.get('recordSubstanceMatch') and diff.get('publicationReady')
            if claim:
                if accepted or partial:
                    if job['name']=='reply-drafts':
                        from reply_release28 import check_release
                        gate=check_release(job.get('releaseGate'))
                        atomic(workspace/'release-gate-before-publish.json',encoded(gate))
                        if not gate['allowed']:raise Blocked(gate['reason'])
                    publish_receipt(OUTPUT,workspace,job,receipt,production_journal,claim,
                        runtime_guard=runtime_fence.authorize_publication,
                        runtime_progress=bind(runtime_fence.completed_work,'unit_completed'),
                        ack_progress=bind(runtime_fence.completed_work,'source_completed'))
                    runtime_fence.authorize_publication()
                    if partial:
                        finish_occurrence(production_journal,claim,'pc-codex','done',
                            'Qualified batch published/readback verified; archive pending='+str(diff.get('remainingCount')),
                            live_verified=True,source_audit={'completionScope':'claimed-records',
                                'batchQualityAcceptance':True,'batchSubstanceMatch':True,
                                'archiveComplete':bool(diff.get('complete')),
                                'reviewPath':'boards/parking/review27.json','reviewedThisRun':diff.get('actualModelRecords'),
                                'remainingCount':diff.get('remainingCount'),'sourceBlockers':diff.get('sourceBlockers',[]),
                                'pendingIssues':diff.get('issues',[]),'receipt':str(workspace/'receipt.json'),
                                'continuation':'Only examined IDs advance; continue all remaining IDs at the next existing occurrence.'})
                    else:
                        summary=diff.get('candidateSummary',{})
                        audit={'summary':summary,'sourceFactsMatch':diff.get('sourceFactsMatch'),
                            'sourceHashes':receipt.get('sourceHashes',{}),'receipt':str(workspace/'receipt.json'),
                            'manualAcceptance':bool(getattr(args,'acceptance_now',False))}
                        reason_done=summary.get('journalReason','candidate published and readback verified')
                        if diff.get('unresolvedAudits'):
                            reason_done+='; '+str(diff['unresolvedAudits'][0].get('status','history audit unresolved'))+'; see sourceAudit'
                            audit['unresolvedAudits']=diff['unresolvedAudits']
                        finish_occurrence(production_journal,claim,'pc-codex','done',reason_done,live_verified=True,
                            source_audit=audit,quiet_lines=summary.get('summary'))
                else:
                    finish_occurrence(production_journal,claim,'pc-codex','failed','source or substance mismatch; Claude handoff')
        except Exception as error:
            if claim:
                detail=str(error) if isinstance(error,Blocked) else type(error).__name__
                wal=workspace/'publish/transaction.json'
                state=json.loads(wal.read_text(encoding='utf-8')) if wal.exists() else {}
                recovery={'walPath':str(wal),'actionPaths':list(state.get('actionHashes',{})),
                    'committedPaths':state.get('committed',[]),'policy':'Inspect WAL and consumer receipts; never blindly recreate ADD or rerun the decision'} if state else None
                try:finish_occurrence(production_journal,claim,'pc-codex','failed','Do not blindly rerun ADD decisions. '+detail,publication_recovery=recovery)
                except ValueError:pass
            raise
        completed=bool(accepted or partial)
        reason = 'qualified_batch_published_archive_pending' if partial else 'candidate_substance_match' if accepted else 'candidate_generated_unresolved_source_or_substance_diff'
        receipt.update(mode='live' if args.live else 'dry-run',hostOutcome=reason,
            actualOccurrence=claim.get('occurrence') if claim else None,
            liveVerified=bool(args.live and completed),publicationPartial=bool(args.live and partial),
            completionScope='claimed-records' if partial else 'complete-job' if accepted else 'unqualified',
            archiveComplete=bool(diff.get('complete')))
        atomic(workspace/'receipt.json',encoded(receipt))
        atomic(workspace/'diff.json',encoded(diff))
        append(journal, event(job['journalJob'], 'done' if completed else 'failed', run_id, reason))
        if not completed:
            atomic(workspace / 'gate/pc-codex-handoff.json', encoded(handoff(journal, job['journalJob'], run_id, reason)))
        else:
            if not args.live:atomic(WORK / 'proofs' / (args.job+'.json'), encoded({'job': args.job, 'substanceMatch': True,
                   'qualityAcceptance': True, 'realInputsReviewed': True, 'sourceHashes': receipt['sourceHashes'],
                   'model': receipt['model'], 'receipt': str(workspace/'receipt.json')}))
        tokens = sum((r.get('usage') or {}).get('input_tokens', 0) + (r.get('usage') or {}).get('output_tokens', 0)
                     for r in receipt['runtime'])
        usage(WORK, args.job, receipt['model'], receipt['runtimeSeconds'], tokens or None, reason, started)
        args._usage_recorded=True
        atomic(WORK / 'heartbeats' / (run_id + '.json'), encoded({'job': args.job, 'runId': run_id,
               'status': 'live_batch_published' if args.live and partial else 'dry_candidate', 'reason': reason, 'rows': diff['recordsMerged'],
               'lastGood': datetime.now(timezone.utc).isoformat() if args.live and partial else None,
               'completionScope':'claimed-records' if partial else None,'archiveComplete':bool(diff.get('complete')),
               'runtimeBudgetSeconds':args.job_budget,'overallDeadline':claim.get('overallDeadline') if claim else None,
               'actualScheduler':scheduler if args.live else None,
               'confirmedRenewals':runtime_fence.renewals if runtime_fence else 0,
               'delivery': 'pending_hub_interface', 'hubUrl': None}))
        print(json.dumps({'job': args.job, 'status': reason, 'records': diff['recordsMerged'],
                          'modelReviewed': diff['coverage']['modelReviewed'], 'receipt': str(workspace / 'receipt.json')}))
        return 0 if completed else 2
    raise Blocked('missing_specialized_job_pipeline')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--job', required=True, choices=['reply-drafts', 'field-knowledge-delta',
                        'lucas-filing-backstop', 'todo-done-check', 'ideas-judgment-r27'])
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--acceptance-now',action='store_true',help='Explicit authorized read-only Lucas manual acceptance, not a scheduled-slot completion')
    parser.add_argument('--model')
    parser.add_argument('--timeout', type=int, default=30)
    parser.add_argument('--job-budget', type=int, default=None)
    parser.add_argument('--reference-mode',choices=['direct','historical'],default='direct')
    parser.add_argument('--output-root', help=argparse.SUPPRESS)
    args = parser.parse_args()
    wake = datetime.now(timezone.utc)
    clock = time.monotonic()
    try:
        with job_guard(args.job):
            with lock(WORK / 'locks' / (args.job + '.lock')):
                return run(args)
    except Exception as error:
        # Even a disabled scheduler wake gets local usage/heartbeat evidence,
        # without creating a suppressing entry in the production journal.
        reason = str(error) if isinstance(error, (Blocked, TimeoutError)) else 'runner_exception_' + type(error).__name__
        from failure_usage28 import failure_usage
        failure_usage(WORK,args,time.monotonic()-clock,reason,wake,usage)
        atomic(WORK / 'heartbeats' / ('disabled-' + uuid.uuid4().hex + '.json'), encoded({
            'job': args.job, 'at': wake.isoformat(), 'status': 'disabled', 'reason': reason,
            'rows': 0, 'lastGood': None, 'delivery': 'pending_hub_interface', 'hubUrl': None}))
        print(json.dumps({'status': 'BLOCKED_DISABLED', 'reason': reason}))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
