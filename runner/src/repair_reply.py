"""Targeted real-source reply repair; full candidate rebuild with fresh record CAS."""
from datetime import datetime,timezone
import argparse
import json
from pathlib import Path
import time
import uuid
from contracts import REPLY_BATCH,validate_reply_batch
from model import invoke
from policy import Blocked,inside
from replies import QUEUE,PACKETS,META,merge_candidate,render_reply
from reply_pipeline import snapshot_dependencies,prompt_for,voice_metrics
from sources import Sources,bounded_bytes
from storage import atomic,digest,encoded


def execute(prior,output_root,skills,timeout=60):
    started=time.monotonic();prior=Path(prior).resolve()
    if not any(prior.is_relative_to(root) for root in (Path('C:/OmniAgent/runner/_test'),Path('C:/AI/round28/runner/_test'))):
        raise Blocked('reply_repair_requires_private_runner_evidence')
    workspace=Path('C:/OmniAgent/runner/_test')/('reply-current-review-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:6])
    source=json.loads((prior/'receipt.json').read_text(encoding='utf-8'))
    diff=source['diff'];frozen=prior/'staged/files'
    packets=[json.loads(p.read_text(encoding='utf-8')) for p in sorted((prior/'staged/packets').glob('*.json'))]
    inventory=json.loads((prior/'staged/folder-inventory.json').read_text(encoding='utf-8'))
    collection={'packets':packets,'queue':json.loads((frozen/QUEUE).read_text(encoding='utf-8-sig')),
        'meta':json.loads((frozen/META).read_text(encoding='utf-8-sig')),'packetDocument':json.loads((frozen/PACKETS).read_text(encoding='utf-8-sig')),
        'skipped':diff['coverage']['sourceReconciled'],'blockers':diff['sourceBlockers'],
        'folderInventory':inventory,'now':datetime.now(timezone.utc).isoformat()}
    sources=Sources(frozen,workspace);dependencies=snapshot_dependencies(sources,skills)
    rows=json.loads((prior/'model_drafts/all-validated-records.json').read_text(encoding='utf-8'))
    targets={r['packetId'] for r in rows if r['blockers'] and r['questions'] and r['draft']}
    group=[p for p in packets if p['packetId'] in targets]
    runtime=[]
    if group:
        meta,value=invoke(prompt_for(group,dependencies),source['model'],workspace/'model_drafts/targeted-repair',timeout,schema=REPLY_BATCH)
        runtime.append(meta)
        if meta['exitCode'] or meta['timedOut'] or meta['toolEvents']:raise Blocked('targeted_reply_repair_failed')
        validate_reply_batch(value,group,set(inventory))
        atomic(workspace/'model_drafts/targeted-repair/validated.json',encoded(value))
        changed={r['packetId']:r for r in value['records']}
        rows=[changed.get(r['packetId'],r) for r in rows]
    validate_reply_batch({'records':rows,'complete':True,'blockers':[]},packets,set(inventory))
    fresh={rel:bounded_bytes(inside(output_root,rel)) for rel in (QUEUE,PACKETS,META)}
    documents={rel:json.loads(raw.decode('utf-8-sig')) for rel,raw in fresh.items()}
    candidate,evidence,conflicts=merge_candidate(collection,rows,documents[QUEUE],documents[PACKETS],source['model'],dependencies['signature']['html'],inventory,documents[META])
    for rel,value in candidate.items():atomic(inside(workspace/'_test/candidate',rel),encoded(value))
    for row in evidence:
        record=candidate[QUEUE]['docs'][row['recordId']]
        if record.get('draft'):atomic(workspace/'previews'/(row['recordId']+'.html'),render_reply(record['draft'],dependencies['signature']['html']).encode())
    atomic(workspace/'model_drafts/all-validated-records.json',encoded(rows))
    # Evidence paths refer to the preserved original packet/body/voice snapshot.
    quality=voice_metrics([candidate[QUEUE]['docs'][r['recordId']] for r in evidence])
    result={**diff,'sourceEvidenceRun':str(prior),'targetedRepairIds':sorted(targets),'recordsMerged':len(evidence),
        'fileCAS':{rel:digest(raw) for rel,raw in fresh.items()},'recordComparisons':evidence,'recordConflicts':conflicts,
        'currentCandidateVoice':quality,'currentSourcesComplete':candidate[META]['docs']['status']['complete'],
        'unrelatedRecordsPreserved':all(candidate[QUEUE]['docs'][k]==v for k,v in documents[QUEUE]['docs'].items() if k not in {r['recordId'] for r in evidence}),
        'qualityAcceptance':False,'substanceMatch':False,'directMainReviewReady':True}
    atomic(workspace/'diff.json',encoded(result))
    receipt={**source,'runtime':runtime,'runtimeSeconds':round(time.monotonic()-started,3),'diff':result,'sourceEvidenceRun':str(prior)}
    atomic(workspace/'receipt.json',encoded(receipt))
    print(json.dumps({'workspace':str(workspace),'recordsMerged':len(evidence),'currentSourcesComplete':result['currentSourcesComplete'],'sourceEvidenceRun':str(prior)}),flush=True)
    return receipt


if __name__=='__main__':
    from run import OUTPUT,SKILLS,usage,WORK
    p=argparse.ArgumentParser();p.add_argument('--run',required=True);p.add_argument('--timeout',type=int,default=60);a=p.parse_args()
    receipt=execute(a.run,OUTPUT,SKILLS,a.timeout)
    usage(WORK,'reply-drafts',receipt['model'],receipt['runtimeSeconds'],sum((r.get('usage') or {}).get('input_tokens',0)+(r.get('usage') or {}).get('output_tokens',0) for r in receipt['runtime']),'current_source_targeted_repair',datetime.now(timezone.utc))
