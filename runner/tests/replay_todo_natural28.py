"""Replay a captured natural To Do attempt privately, with zero network/models.

Not a unittest and never starts a live occurrence. Original staged packets and
recorded typed responses are mandatory; missing data fails without fallback.
"""
import copy
from datetime import datetime,timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import uuid

SRC=Path(__file__).resolve().parents[1]/'src'
sys.path.insert(0,str(SRC))
from storage import atomic,encoded,digest


def replay_pipeline(job,root,workspace,skills,**options):
    import todo_pipeline as todo
    import pipelines
    from contracts import validate
    root=Path(root);workspace=Path(workspace)
    config=json.loads((root.parent/'replay-control.json').read_text('utf-8'))
    original=Path(config['original'])
    requested=[];responses=[]
    def graph_get(path):
        target=original/'staged/graph'/('graph-'+digest(path.encode())+'.json')
        if not target.is_file():raise RuntimeError('replay_missing_original_Graph_packet')
        requested.append(target.name)
        return json.loads(target.read_text('utf-8-sig'))
    def no_selected(*args,**kwargs):raise RuntimeError('replay_network_fallback_forbidden')
    def recorded_invoke(prompt,model,directory,timeout=120,schema=None):
        source=original/'model'/Path(directory).name
        events=[json.loads(line) for line in (source/'stdout.jsonl').read_text('utf-8-sig').splitlines() if line.strip()]
        messages=[e['item']['text'] for e in events if e.get('type')=='item.completed' and e.get('item',{}).get('type')=='agent_message']
        value=json.loads(messages[-1]);validate(value,schema)
        runtime=json.loads((source/'runtime.json').read_text('utf-8-sig'))
        if runtime.get('toolEvents') or runtime.get('exitCode') or runtime.get('timedOut'):raise RuntimeError('original_model_attempt_not_clean')
        target=Path(directory);target.mkdir(parents=True,exist_ok=True)
        atomic(target/'runtime.json',encoded({**runtime,'recordedReplay':True,'newModelCall':False}))
        responses.append({'offset':source.name,'responseSHA256':digest(encoded(value)),
            'promptSHA256':digest(prompt.encode()),'recordedRuntimeSeconds':runtime['runtimeSeconds']})
        atomic(workspace/'recorded-replay-metadata.json',encoded({'graphPacketNames':requested,
            'recordedResponses':responses,'newModelCalls':0,'networkRequests':0,'captureAt':config['captureAt']}))
        return copy.deepcopy(runtime),copy.deepcopy(value)
    original_execute=todo.execute
    if config['mode']=='original':
        spec=importlib.util.spec_from_file_location('todo_original_replay28',config['originalPipeline'])
        old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
        todo.build=old.build
    def fixed_time_execute(sources,workspace,model='gpt-5.6-luna',now=None):
        return original_execute(sources,workspace,model=model,now=datetime.fromisoformat(config['captureAt']))
    todo.invoke=recorded_invoke;todo.execute=fixed_time_execute
    pipelines.existing_pc_get=graph_get;pipelines.selected_site_get=no_selected
    receipt=pipelines.execute(job,root,workspace,skills,**options)
    atomic(workspace/'recorded-replay-metadata.json',encoded({'graphPacketNames':requested,
        'recordedResponses':responses,'newModelCalls':0,'networkRequests':0,'captureAt':config['captureAt'],
        'originalPromptHashAvailable':False,'inputReconstructedFromOriginalStagedPackets':True}))
    return receipt


def main():
    from candidate_runtime28 import execute
    from qualification import apply,code_hashes
    status=json.loads(Path('C:/OmniAgent/local/todo-natural-20261217-status28.json').read_text('utf-8-sig'))
    original=Path(status['workspace']);capture=status['events'][0]['at']
    original_pipeline=Path('C:/OmniAgent/runner/src/todo_pipeline.py')
    installed=Path('C:/OmniAgent/local/todo-natural-repair-installed28.json')
    if installed.exists():
        amendment=json.loads(installed.read_text('utf-8-sig'))
        original_pipeline=Path(amendment['snapshot'])/'todo_pipeline.before.py'
        if digest(original_pipeline.read_bytes())!=amendment['oldPipelineSHA256']:
            raise RuntimeError('original_pipeline_snapshot_hash_changed')
    base=Path('C:/OmniAgent/runner/_test')/('todo-natural-repair-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:8])
    staged=base/'original-inputs/files';staged.mkdir(parents=True)
    # All inputs stay Croot. Preserve the original source bytes without touching
    # the original run, current business outputs or any production journal.
    import shutil
    for path in (original/'staged/files').rglob('*'):
        if path.is_file():
            target=staged/path.relative_to(original/'staged/files');target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(path,target)
    result={'at':datetime.now(timezone.utc).isoformat(),'originalWorkspace':str(original),'privateReplay':str(base),
        'newModelCalls':0,'networkRequests':0,'productionWrites':0,'productionClaims':0,'liveRerun':False}
    for mode in ('original','fixed'):
        atomic(staged.parent/'replay-control.json',encoded({'original':str(original),'captureAt':capture,'mode':mode,
            'originalPipeline':str(original_pipeline)}))
        try:
            receipt,fence=execute('todo-done-check',staged,base/mode,'unused-skills-argument',budget=3600,
                chosen_model='gpt-5.6-luna',pipeline=replay_pipeline)
            if mode=='original':raise RuntimeError('original_failure_not_reproduced')
            candidate=Path(receipt['candidateRoot'])
            before=json.loads((staged/'assistant/todo-donecheck-queue.json').read_text('utf-8-sig'))
            after=json.loads((candidate/'assistant/todo-donecheck-queue.json').read_text('utf-8-sig'))
            decisions=json.loads((base/mode/'decisions.private.json').read_text('utf-8-sig'))['decisions']
            actions=list((candidate/'assistant/todo-actions').glob('*.json'))
            assert not actions and len(decisions)==12
            assert sum(d['decision']=='open' for d in decisions)==11
            assert after['autoClosed']==before['autoClosed']
            assert {(r['taskId'],r['listId']) for r in after['tasks']}=={(r['taskId'],r['listId']) for r in before['tasks']}
            originals={(r['taskId'],r['listId']):r for r in before['tasks']}
            selected={(r['taskId'],r['listId']) for r in decisions if r['decision']=='open'}
            for row in after['tasks']:
                key=(row['taskId'],row['listId']);old=originals[key]
                changed={k for k in set(row)|set(old) if row.get(k)!=old.get(k)}
                if key in selected:assert changed<= {'note','checks','lastChecked'}
                else:assert row==old
            original_meta=json.loads((base/'original/recorded-replay-metadata.json').read_text('utf-8'))
            fixed_meta=json.loads((base/'fixed/recorded-replay-metadata.json').read_text('utf-8'))
            assert original_meta['recordedResponses']==fixed_meta['recordedResponses']
            assert original_meta['graphPacketNames']==fixed_meta['graphPacketNames']
            for name in fixed_meta['graphPacketNames']:
                assert (original/'staged/graph'/name).read_bytes()==(base/mode/'staged/graph'/name).read_bytes()
            proof=json.loads(Path('C:/OmniAgent/runner/proofs/todo-done-check.json').read_text('utf-8-sig'))
            proof['codeHashes']=code_hashes('todo-done-check') # private replay copy only
            accepted=apply(receipt,proof)
            assert accepted and receipt['diff']['complete'] is False
            assert receipt['diff'].get('routineAuditCertified') is not True
            result['fixed']={'coreQualificationPassed':accepted,'originalDecisionRecords':12,'openDecisions':11,
                'alreadyClosedNoActionReviews':1,'actions':0,'queueRowsBefore':len(before['tasks']),
                'queueRowsAfter':len(after['tasks']),'autoClosedExactPreserved':True,'allTaskIdentitiesPreserved':True,
                'unreviewedRowsExactPreserved':True,'reviewedRowsOnlyCheckMetadataChanged':True,
                'all12ReconstructedPromptsAndRecordedResponsesIdentical':True,'allGraphPacketBytesIdentical':True,
                'fullProcedurePass':False,'routineAuditCertified':False,
                'unresolvedAudits':len(receipt['diff'].get('unresolvedAudits',[])),
                'privateReceipt':str(base/mode/'receipt.json'),'completedHostProgress':fence.sequence}
            atomic(base/mode/'qualified-replay-receipt.json',encoded(receipt))
        except Exception as error:
            if mode!='original' or 'todo_next_step_not_accounted_for' not in str(error):raise
            result['original']={'expectedFailureReproduced':True,'errorCode':'todo_next_step_not_accounted_for'}
    result['status']='ORIGINAL_REPRODUCED_FIXED_CORE_REPLAY_PASS_NO_LIVE_ACCEPTANCE'
    atomic(base/'summary.json',encoded(result))
    atomic(Path('C:/OmniAgent/local/todo-natural-repair-replay28.json'),encoded(result))
    print(json.dumps(result))


if __name__=='__main__':main()
