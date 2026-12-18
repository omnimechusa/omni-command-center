"""Host-only adoption of an independently reviewed actual To Do dry run.

Replays the typed decisions against the saved full GET responses, checks live
input bindings, and prepares a private controller receipt. No model/network
call, live publication, scheduled task change or production journal entry.
"""
from datetime import datetime,timezone
import json
from pathlib import Path
import re
import uuid
from contracts import JOB_SCHEMAS,validate
from policy import Blocked
from replies import record_hash
from sources import Sources,bounded_bytes
from storage import atomic,encoded,digest
from todo_audit28 import annotate,core_eligible
from todo_pipeline import select,confirm,build,snapshot_rows,PT,SKILLS


def adopt(original,co):
    original=Path(original).resolve();co=Path(co)
    allowed=(Path('C:/AI/round28/runner/_test'),Path('C:/OmniAgent/runner/_test'))
    if not any(original.is_relative_to(p) for p in allowed):raise Blocked('actual_runner_private_dry_run_required')
    raw=json.loads((original/'receipt.json').read_text('utf-8'))
    if raw.get('job')!='todo-done-check' or raw.get('blockers') or not raw.get('realInputsReviewed'):
        raise Blocked('actual_todo_core_not_reviewable')
    runs=raw['modelRuns']
    if not runs or any(r.get('exitCode') or r.get('toolEvents') or r.get('timedOut') for r in runs):raise Blocked('todo_runtime_not_clean')
    decisions=json.loads((original/'decisions.private.json').read_text('utf-8'))
    if len(decisions['decisions'])!=raw['tasksReviewed']:raise Blocked('todo_coverage_changed')
    # This initial certification is the approved all-OPEN actual source case;
    # nonzero action candidates need their own substantive review and receipt.
    if raw['actionsProposed'] or any(r['decision']!='open' for r in decisions['decisions']):raise Blocked('initial_accepted_todo_case_is_not_all_open')
    now=datetime.now(timezone.utc)
    work=Path('C:/OmniAgent/runner/_test')/('todo-controller-qualified-'+now.astimezone(PT).strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:6])
    files=original/'staged/files';hashes={};bindings={}
    for p in files.rglob('*'):
        if not p.is_file():continue
        rel=p.relative_to(files).as_posix();content=p.read_bytes()
        hashes[rel]={'sha256':digest(content),'bytes':len(content),'origin':'main-actual-staged-source'}
        live=bounded_bytes(co/rel)
        if rel=='assistant/todo-snapshot.json':
            old=json.loads(content.decode('utf-8-sig'));current=json.loads(live.decode('utf-8-sig'))
            if snapshot_rows(old)!=snapshot_rows(current):raise Blocked('todo_actual_task_snapshot_changed')
            age=(now-datetime.fromisoformat(current['asOf'].replace('Z','+00:00'))).total_seconds()
            if not 0<=age<=7200:raise Blocked('todo_current_snapshot_stale')
            bindings[rel]={'sameTasks':True,'currentAsOf':current['asOf']}
        elif live!=content:raise Blocked('reviewed_todo_input_changed:'+rel)
        else:bindings[rel]={'exactBytesMatch':True}
    def offline_get(path):
        p=original/'staged/graph'/('graph-'+digest(path.encode())+'.json')
        if not p.exists():raise Blocked('saved_actual_graph_response_missing')
        return json.loads(p.read_text('utf-8'))
    frozen=Sources(files,work/'offline-validation',graph_get=offline_get)
    queue=frozen.json('assistant/todo-donecheck-queue.json');snapshot=frozen.json('assistant/todo-snapshot.json')
    tasks,fallback=select(queue,snapshot,now.astimezone(PT).date())
    if fallback:raise Blocked('todo_original_queue_not_current')
    contexts=[]
    for task in tasks:
        evidence,error=confirm(frozen,task)
        if error:raise Blocked('saved_task_confirmation_not_reproducible')
        contexts.append({'taskId':task['taskId'],'listId':task['listId'],'task':task,'evidence':evidence,'confirmationError':None})
    if any(not row.get('nextStepAdded') for row in queue.get('autoClosed',[])):
        raise Blocked('unreviewed_autoClosed_remainder_requires_own_acceptance')
    replay,actions,lines=build(queue,snapshot,decisions,contexts,now)
    expected=json.loads((original/'candidate/assistant/todo-donecheck-queue.json').read_text('utf-8'))
    if replay!=expected or actions:raise Blocked('accepted_todo_candidate_not_reproduced')
    if replay.get('autoClosed')!=queue.get('autoClosed'):raise Blocked('todo_autoClosed_changed')
    selected={(r['taskId'],r['listId']) for r in decisions['decisions']}
    unchanged=[r for r in queue['tasks'] if (r.get('taskId'),r.get('listId')) not in selected]
    remaining=[r for r in replay['tasks'] if (r.get('taskId'),r.get('listId')) not in selected]
    if unchanged!=remaining:raise Blocked('todo_unrelated_rows_changed')
    for p in (original/'candidate').rglob('*'):
        if p.is_file():atomic(work/'candidate'/p.relative_to(original/'candidate'),p.read_bytes())
    diff=annotate(raw,work/'candidate')
    if not core_eligible(diff):raise Blocked('only_single_unresolved_routine_audit_is_permitted')
    for p in (original/'staged/graph').glob('*.json'):
        hashes[p.stem]={'sha256':digest(p.read_bytes()),'bytes':p.stat().st_size,'origin':'main-actual-GET-snapshot'}
    for name in ('omni-todo-done-check','omni-todo-actions'):
        p=SKILLS/name/'SKILL.md';hashes['skill:'+name]={'sha256':digest(p.read_bytes()),'origin':'current-full-skill-binding'}
    paths=[p.relative_to(work/'candidate').as_posix() for p in (work/'candidate').rglob('*') if p.is_file()]
    diff.update(recordsMerged=len(selected),coverage={'modelReviewed':len(selected)},outputPaths=paths,
        fileCAS={p:hashes[p]['sha256'] for p in paths if p in hashes},
        independentHostReplay={'exactQueueMatch':True,'autoClosedPreserved':True,'unrelatedRowsPreserved':len(unchanged),'actions':0,'actualSourceGETsRepeated':0},
        inputBindingChecks=bindings)
    receipt={**raw,'mode':'dry-run','model':'gpt-5.6-luna','sourceHashes':hashes,
        'runtime':runs,'runtimeSeconds':sum(r['runtimeSeconds'] for r in runs),
        'candidateRoot':str(work/'candidate'),'complete':False,'coreComplete':True,
        'unresolvedAudits':diff['unresolvedAudits'],'diff':diff,
        'originalReceipt':str(original/'receipt.json'),'originalReceiptSha256':digest((original/'receipt.json').read_bytes()),
        'additionalModelCalls':0,'productionWrites':0}
    atomic(work/'original-pipeline-receipt.json',encoded(raw));atomic(work/'receipt.json',encoded(receipt))
    atomic(work/'decisions.private.json',encoded(decisions));atomic(work/'diff.json',encoded(diff))
    return work,receipt


if __name__=='__main__':
    import argparse
    from run import OUTPUT
    p=argparse.ArgumentParser();p.add_argument('--run',required=True);args=p.parse_args()
    work,receipt=adopt(args.run,OUTPUT)
    print(json.dumps({'workspace':str(work),'coreComplete':receipt['coreComplete'],'complete':False,'modelsRun':0,'productionWrites':0}))
