"""Revalidate/rebuild an existing real-content run without paying to redraft it.

Only invalid rows are redrafted. The last-Claude replay obtains actual bodies
from the staged input snapshot instead of treating absent queue copies as mail.
"""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import time
import uuid

from catalog import candidates
from contracts import REPLY_BATCH, validate_reply_batch
from model import invoke
from replies import collect, merge_candidate, render_reply, QUEUE, PACKETS, META
from reply_pipeline import prompt_for, snapshot_dependencies, replay_reference, voice_metrics
from sources import Sources, bounded_bytes
from storage import atomic, encoded, digest
from policy import Blocked, inside


def refine(prior, root, skills, timeout=60, budget=360, reuse=None):
    runner = Path(__file__).resolve().parents[1]
    prior = Path(prior).resolve()
    if not prior.is_relative_to((runner/'_test').resolve()):
        raise Blocked('refinement_source_must_be_runner_private_test_run')
    reuse_paths = [Path(p) for p in reuse] if isinstance(reuse,list) else [Path(reuse)] if reuse else []
    if any(not p.resolve().is_relative_to((runner/'_test').resolve()) for p in reuse_paths):
        raise Blocked('reuse_must_be_private_runner_test_run')
    start = time.monotonic(); deadline = start+budget
    workspace = runner/'_test'/('reply-refinement-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:6])
    workspace.mkdir(parents=True)
    original = json.loads((prior/'receipt.json').read_text(encoding='utf-8'))
    frozen = prior/'staged/files'
    for relative, receipt in original['sourceHashes'].items():
        if (frozen/relative).is_file() and digest((frozen/relative).read_bytes()) != receipt['sha256']:
            raise Blocked('original_staged_source_changed')
    sources = Sources(frozen, workspace)
    collection = collect(sources)
    dependencies = snapshot_dependencies(sources, skills)
    by_id = {p['packetId']: p for p in collection['packets']}
    rows = json.loads((prior/'model_drafts/all-validated-records.json').read_text(encoding='utf-8'))
    selection = candidates(); names = [r['model'] for r in selection['trialOrder']]
    name = original['model']; assert name in names
    actual, runtime, repairs = [], [], []
    for row in rows:
        packet = by_id[row['packetId']]
        try:
            validate_reply_batch({'records':[row], 'complete':True,'blockers':[]}, [packet], set(collection['folderInventory']))
            actual.append(row)
        except Blocked as error:
            print(json.dumps({'repairingRecord': row['packetId'], 'reason':str(error)}),flush=True)
            location = workspace/'model_drafts/repairs'/row['packetId']
            old=next((p/'model_drafts/repairs'/row['packetId']/'validated.json' for p in reuse_paths if (p/'model_drafts/repairs'/row['packetId']/'validated.json').is_file()),None)
            if old and old.is_file():
                value=json.loads(old.read_text(encoding='utf-8'))
            else:
                meta,value = invoke(prompt_for([packet],dependencies),name,location,min(timeout,int(deadline-time.monotonic())),schema=REPLY_BATCH)
                runtime.append(meta)
                if meta['exitCode'] or meta['timedOut'] or meta['toolEvents']:
                    raise Blocked('targeted_repair_runtime_failure')
            validate_reply_batch(value,[packet],set(collection['folderInventory']))
            atomic(location/'validated.json',encoded(value));actual.extend(value['records'])
            repairs.append({'packetId':row['packetId'],'reason':str(error)})
    fresh_queue = json.loads(bounded_bytes(inside(root,QUEUE)).decode('utf-8-sig'))
    fresh_packets = json.loads(bounded_bytes(inside(root,PACKETS)).decode('utf-8-sig'))
    fresh_meta = json.loads(bounded_bytes(inside(root,META)).decode('utf-8-sig'))
    output,evidence,conflicts = merge_candidate(collection,actual,fresh_queue,fresh_packets,name,dependencies['signature']['html'],collection['folderInventory'],fresh_meta)
    for relative,document in output.items():
        target=inside(workspace/'_test/candidate',relative);atomic(target,encoded(document))
        assert json.loads(target.read_text(encoding='utf-8'))==document
    for record in evidence:
        value=output[QUEUE]['docs'][record['recordId']]
        if value.get('draft'):
            atomic(workspace/'previews'/(record['recordId']+'.html'),render_reply(value['draft'],dependencies['signature']['html']).encode())
    atomic(workspace/'model_drafts/all-validated-records.json',encoded(actual))
    replay,other_runtime=replay_reference(collection,sources,dependencies,workspace,[name],invoke,timeout,deadline,reuse_from=reuse)
    runtime.extend(other_runtime)
    quality=voice_metrics([output[QUEUE]['docs'][r['recordId']] for r in evidence])
    diff={'job':'reply-drafts','candidateProduced':True,'actualModelRecords':len(actual),'recordsMerged':len(evidence),
        'sourceSnapshotRun':str(prior),'reusedValidatedRecords':len(actual)-len(repairs),'targetedRepairs':repairs,
        'coverage':{'waitingSourceRecords':len(collection['waitingIds']),'eligibleNewestThreads':len(collection['packets']),
                    'modelReviewed':len(actual),'unprocessedIds':list(set(by_id)-{r['packetId'] for r in actual}),'sourceReconciled':collection['skipped']},
        'unrelatedRecordsPreserved':all(output[QUEUE]['docs'][k]==v for k,v in fresh_queue['docs'].items() if k not in {r['recordId'] for r in evidence}),
        'recordComparisons':evidence,'recordConflicts':conflicts,'sourceBlockers':collection['blockers'],
        'currentCandidateVoice':quality,'lastClaudeReplay':replay,
        'signature':{'exactSourcePreserved':True,'sha256':dependencies['signatureSha256'],'sourceContainsLogo':dependencies['signatureContainsLogo']},
        'substanceMatch':replay['substanceMatch'] and output[META]['docs']['status']['complete'],
        'qualityAcceptance':replay['substanceMatch'] and output[META]['docs']['status']['complete']}
    atomic(workspace/'diff.json',encoded(diff))
    receipt={'job':'reply-drafts','mode':'dry-run','status':'candidate_generated','model':name,
        'realInputsReviewed':True,'enabled':False,'priorRun':str(prior),'runtime':runtime,
        'runtimeSeconds':round(time.monotonic()-start,3),'sourceHashes':sources.receipts,'diff':diff,'modelSelection':selection}
    atomic(workspace/'receipt.json',encoded(receipt))
    print(json.dumps({'workspace':str(workspace),'modelReviewed':len(actual),'recordsMerged':len(evidence),'referenceReplayed':replay['replayedRecords'],'referenceTotal':replay['referenceRecords'],'qualityAcceptance':diff['qualityAcceptance']}),flush=True)
    return receipt


if __name__=='__main__':
    from run import OUTPUT,SKILLS,usage,HOME
    p=argparse.ArgumentParser();p.add_argument('--run',required=True);p.add_argument('--reuse',action='append');p.add_argument('--timeout',type=int,default=60);p.add_argument('--budget',type=int,default=360);a=p.parse_args()
    receipt=refine(a.run,OUTPUT,SKILLS,a.timeout,a.budget,a.reuse)
    tokens=sum((r.get('usage') or {}).get('input_tokens',0)+(r.get('usage') or {}).get('output_tokens',0) for r in receipt['runtime'])
    usage(HOME,'reply-drafts',receipt['model'],receipt['runtimeSeconds'],tokens,'candidate_refined_not_live',datetime.now(timezone.utc))
