"""Evidence-based done-check candidates; never invokes To Do writes or rollover.

All effects are isolated candidate files. Production publication belongs to the
runner's occurrence/CAS controller after substantive acceptance.
"""
from copy import deepcopy
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlencode
import uuid
from zoneinfo import ZoneInfo

from contracts import JOB_SCHEMAS, validate
from model import invoke
from policy import Blocked
from storage import atomic, encoded

PT=ZoneInfo('America/Los_Angeles')
SKILLS=Path.home()/'.claude/plugins/synced/bc6ce613-2220-4d52-849c-9bf4c672db27_f88938c8-aa0a-4eb7-8a59-945d71b42971/omni-mechanical/skills'


class EvidenceText(HTMLParser):
    """Retain visible email words, not CSS, tracking markup or embedded bytes."""
    def __init__(self):super().__init__(convert_charrefs=True);self.out=[];self.hidden=[]
    def handle_starttag(self,tag,attrs):
        if tag in {'script','style','head','svg'}:self.hidden.append(tag)
        if not self.hidden and tag in {'p','div','br','tr','li','blockquote'}:self.out.append('\n')
    def handle_endtag(self,tag):
        if self.hidden and tag==self.hidden[-1]:self.hidden.pop()
        if not self.hidden and tag in {'p','div','tr','li','blockquote'}:self.out.append('\n')
    def handle_data(self,data):
        if not self.hidden:self.out.append(data)


def judgment_row(row):
    result=deepcopy(row);body=result.get('body')
    if isinstance(body,dict) and str(body.get('contentType','')).lower()=='html':
        parser=EvidenceText();parser.feed(str(body.get('content','')))
        result['body']={'contentType':'text','content':re.sub(r'\n[ \t]*\n[ \t]*\n+','\n\n',''.join(parser.out)),'representation':'All visible email text; original HTML preserved in host source receipt.'}
    return result


def batches(contexts):
    current=[];size=0
    for context in contexts:
        count=len(json.dumps(context,ensure_ascii=False))
        if count>800000:raise Blocked('todo_single_task_requires_chunked_full_evidence')
        # One task per schema binds its evidence enum to that task only. A
        # batch-wide union lets a model cite another task's valid mail alias.
        if current:yield current;current=[];size=0
        current.append(context);size+=count
    if current:yield current


def parsed(value):
    result=datetime.fromisoformat(str(value).replace('Z','+00:00'))
    return result.replace(tzinfo=PT) if result.tzinfo is None else result


def next_business(today):
    result=today+timedelta(days=1)
    while True:
        thanksgiving=date(result.year,11,1)
        thanksgiving+=timedelta(days=(3-thanksgiving.weekday())%7+21)
        if result.weekday()<5 and result not in {date(result.year,1,1),date(result.year,12,25),thanksgiving,thanksgiving+timedelta(days=1)}:
            return result
        result+=timedelta(days=1)


def snapshot_rows(snapshot):
    rows=[]
    for entry in snapshot.get('lists',[]):
        meta=entry.get('list',entry)
        tasks=entry.get('tasks',[])
        if isinstance(tasks,dict):tasks=tasks.get('value',[])
        for row in tasks:
            rows.append({**row,'taskId':row.get('id'),'listId':meta.get('id'),'list':meta.get('displayName')})
    return rows


def select(queue,snapshot,today):
    fallback=queue.get('forDate')!=today.isoformat()
    if fallback:
        tasks=[r for r in snapshot_rows(snapshot) if r.get('status')!='completed'
               and (r.get('list')=='Tom Current To Do' or (r.get('list') in {'Personal','Projects To Work On'} and r.get('claudeAdded') is True))
               and str(r.get('dueDateTime',{}).get('dateTime',''))[:10]<today.isoformat()
               and r.get('dueDateTime',{}).get('dateTime')]
    else:tasks=queue.get('tasks',[])
    eligible=[]
    for task in tasks:
        checked=task.get('lastChecked')
        try:due=not checked or (today-date.fromisoformat(checked[:10])).days>=int(queue.get('recheckDays',3))
        except ValueError:due=True
        if due or task.get('pcEvidence'):eligible.append(task)
    eligible.sort(key=lambda r:(r.get('lastChecked') or '',r.get('created') or '',r.get('taskId') or ''))
    return eligible[:25],fallback


def confirm(sources,task):
    """One complete paginated all-folder GET search for thin/absent PC proof."""
    pc=task.get('pcEvidence') or []
    needs=not pc or str(task.get('pcOutlook','')).startswith('unavailable') or any(r.get('strength')!='strong' for r in pc)
    evidence={f'pc:{i}':{'kind':'pc','confirmed':r.get('strength')=='strong','record':r} for i,r in enumerate(pc)}
    if needs:
        title=task.get('title','')
        numbers=re.findall(r'\b\d{5,}(?:-\d+)?\b',title)
        stop={'with','that','this','then','from','have','them','their','once','follow','email','tomorrow','today','about','after','before'}
        words=[word for word in re.findall(r'[A-Za-z][A-Za-z0-9-]{3,}',title) if word.lower() not in stop]
        terms=numbers+words[:2] if numbers else words[:4]
        if not terms:return evidence,'No usable search keys; completion is blocked.'
        # Broad OR queries such as Seattle OR permit scan unrelated jobs and
        # hit Graph's 1,000-result ceiling. Confirm the task's combined keys.
        search=' AND '.join('"'+s+'"' for s in dict.fromkeys(terms))
        path='/me/messages?'+urlencode({'$search':'"'+search.replace('"','')+'"','$top':'100','$select':'id,subject,body,from,sentDateTime,receivedDateTime,webLink'})
        if getattr(sources,'todo_confirmation_unavailable',None):return evidence,sources.todo_confirmation_unavailable
        try:
            candidates=[]
            for i,row in enumerate(sources.graph_pages(path,'Confirm To Do evidence across all Outlook folders')):
                when=row.get('sentDateTime') or row.get('receivedDateTime')
                if task.get('created') and when and parsed(when)<parsed(task['created']):continue
                text=(str(row.get('subject',''))+' '+str(row.get('body',{}).get('content',''))).lower()
                words=set(re.findall(r'[a-z0-9]{4,}',task.get('title','').lower()))
                candidates.append((sum(word in text for word in words),when or '',i,row))
                if len(candidates)>=1000:return evidence,'All-folder search reached Graph search limit; confirmation coverage incomplete.'
            # Keep full paginated responses in source receipts. The judgment
            # receives the three best complete messages, not truncated bodies.
            for _,_,i,row in sorted(candidates,key=lambda r:(r[0],r[1]),reverse=True)[:3]:
                evidence['mail:'+str(i)]={'kind':'mail','confirmed':True,'record':judgment_row(row)}
        except Blocked as error:
            sources.todo_confirmation_unavailable=str(error)
            return evidence,str(error)
    return evidence,None


def build(queue,snapshot,decisions,contexts,now):
    """Merge host-validated decisions; preserve autoClosed and unrelated rows."""
    base=deepcopy(decisions)
    for row in base.get('decisions',[]):row.pop('nextDue',None)
    validate(base,JOB_SCHEMAS['todo-done-check'])
    if not decisions['complete'] or decisions['blockers']:raise Blocked('todo_model_incomplete')
    today=now.astimezone(PT).date();known={(r['taskId'],r['listId']):r for r in contexts}
    seen=set();result=deepcopy(queue);by_id={(r.get('taskId'),r.get('listId')):r for r in result.get('tasks',[])}
    live={(r['taskId'],r['listId']):r for r in snapshot_rows(snapshot)}
    actions=[];lines=[];closed=set()
    for decision in decisions['decisions']:
        key=(decision['taskId'],decision['listId'])
        if key not in known or key in seen:raise Blocked('todo_unknown_or_duplicate_task')
        seen.add(key);context=known[key];task=context['task'];kind=decision['decision']
        aliases=decision['evidence']
        if any(alias not in context['evidence'] for alias in aliases):raise Blocked('todo_invented_evidence')
        if kind in {'complete','partial'}:
            if not aliases or not any(context['evidence'][a]['confirmed'] for a in aliases):raise Blocked('todo_unconfirmed_completion')
            if context.get('confirmationError'):raise Blocked('todo_missing_required_confirmation')
            if kind=='partial' and not decision['remainder'].strip():raise Blocked('todo_partial_without_remainder')
            current=live.get(key)
            if not context.get('alreadyClosed') and not current:raise Blocked('todo_current_task_missing')
            if not context.get('alreadyClosed') and current.get('status')=='completed':raise Blocked('todo_already_completed_requires_refresh')
            if context.get('alreadyClosed') and kind=='complete' and not decision['remainder'].strip():
                # Procedure: autoClosed records are next-step reviews only.
                # Add only a clearly supported next step; never re-close one.
                # An honest "no clear next step" needs no completion action or
                # magic wording from the new-completion reason allowlist.
                lines.append(today.isoformat()+' | ALREADY CLOSED NEXT-STEP REVIEW | '+task['title']+' | '+decision['reason'])
                continue
            if decision['remainder'].strip():
                supplied=decision.get('nextDue','')
                if supplied:
                    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}',supplied):raise Blocked('todo_invalid_remainder_date')
                    due=date.fromisoformat(supplied)
                    if due<today or next_business(due-timedelta(days=1))!=due:raise Blocked('todo_remainder_nonbusiness_or_past_date')
                else:due=next_business(today)
                actions.append({'action':'add','listId':key[1],'title':decision['remainder'].strip(),'due':due.isoformat()+'T17:00:00'})
            if not context.get('alreadyClosed'):
                due=current.get('dueDateTime',{}).get('dateTime')
                action={'action':'complete','listId':key[1],'taskId':key[0]}
                if due:action['due']=due[:10]+'T17:00:00'
                actions.append(action);closed.add(key)
            if not decision['remainder'].strip() and not re.search(r'no (?:next step|further action)|finished|owned (?:by|elsewhere)|bid follow.?ups|lead times',decision['reason'],re.I):
                raise Blocked('todo_next_step_not_accounted_for')
            if context.get('alreadyClosed') and decision['remainder'].strip():
                for row in result.get('autoClosed',[]):
                    if (row.get('taskId'),row.get('listId'))==key:row['nextStepAdded']=decision['remainder'].strip()
            lines.append(today.isoformat()+' | COMPLETE | '+task['title']+' | '+decision['reason']+' | '+', '.join(aliases)+(' | NEXT: '+decision['remainder'] if decision['remainder'] else ''))
        elif key in by_id:
            row=by_id[key];row['note']=decision['reason']
            if kind=='open':
                row['checks']=int(row.get('checks',0))+1;row['lastChecked']=today.isoformat()
    if seen!=set(known):raise Blocked('todo_decision_coverage_incomplete')
    result['tasks']=[r for r in result.get('tasks',[]) if (r.get('taskId'),r.get('listId')) not in closed]
    return result,actions,lines


def routine_audit_status(sources,*,procedure=None,now=None):
    """Run the read-only host adapter; payload/file presence cannot certify it."""
    from routine_history28 import audit_from_sources
    from todo_audit28 import STATUS
    audit=audit_from_sources(sources,procedure=procedure,now=now)
    if audit.certified:return [],True
    reasons=[e.get('reason','history_analysis_incomplete') if isinstance(e,dict) else e for e in audit.errors]
    if audit.unknowns:reasons.append('history_fields_unknown')
    reasons=sorted(set(reasons or ['history_read_not_live_verified']))
    return [{'check':'enabled-trigger last-run/length audit','status':STATUS,'reasonCodes':reasons,
        'reason':'; '.join(reasons)+'. Live task-health audit is not certified; diagnostic findings are retained separately.'}],False


def execute(sources,workspace,model='gpt-5.6-luna',now=None):
    now=now or datetime.now(timezone.utc);workspace=Path(workspace)
    procedure=sources.text('gate/procedures/todo-done-check.txt')
    skills='\n'.join((SKILLS/name/'SKILL.md').read_text(encoding='utf-8-sig') for name in ['omni-todo-done-check','omni-todo-actions'])
    queue=sources.json('assistant/todo-donecheck-queue.json',required=False,default={})
    snapshot=sources.json('assistant/todo-snapshot.json')
    pending=sources.text('assistant/pending-todos.md');log=sources.text('assistant/assistant-log.md')
    status=sources.json('assistant/nightly-todo-status.json',required=False,default={})
    tasks,fallback=select(queue,snapshot,now.astimezone(PT).date())
    contexts=[];blockers=[]
    if not snapshot.get('asOf') or (now-parsed(snapshot['asOf'])).total_seconds()>7200:blockers.append('To Do snapshot older than two hours: no changes permitted.')
    if fallback:blockers.append('Original pre-roll queue is missing/stale; fallback in-scope overdue tasks reviewed.')
    for task in tasks:
        evidence,error=confirm(sources,task)
        contexts.append({'taskId':task['taskId'],'listId':task['listId'],'task':task,'evidence':evidence,'confirmationError':error})
    for task in queue.get('autoClosed',[]):
        if task.get('nextStepAdded'):continue
        invalid=bool(re.search(r'false close|wrong (?:job|task)|not (?:sent|completed)',str(task.get('cloudReview','')),re.I))
        evidence={'pc:auto':{'kind':'pc','confirmed':bool(task.get('proof')) and not invalid,'record':{'proof':task.get('proof'),'review':task.get('cloudReview')}}}
        contexts.append({'taskId':task['taskId'],'listId':task['listId'],'task':task,'alreadyClosed':True,'evidence':evidence,'confirmationError':'Existing cloud review disputes this PC close; do not infer a next step.' if invalid else None})
    if any(r.get('confirmationError') for r in contexts):blockers.append('Required all-folder mail confirmation unavailable for one or more tasks; no such task may be completed.')
    # Tom's 21:35 instruction permits this ONE audit to remain unresolved
    # without suppressing independently qualified To Do judgments. It never
    # becomes a pass and supplies no authority to complete a task.
    unresolved_checks,routine_audit_certified=routine_audit_status(sources,procedure=procedure)
    if re.search(r'^\s*- \[ \]',pending,re.M):blockers.append('Pending-add queue needs semantic duplicate and explicit due-date review before live certification.')
    decisions=[];receipts=[];decision_notes=[]
    offset=0
    for batch in batches(contexts):
        # Opaque Exchange IDs are host identifiers, not judgment material.
        # Short aliases avoid model transcription errors in long task/list IDs.
        aliases_to_context={f'T{offset+i:03d}':context for i,context in enumerate(batch)}
        list_aliases={original:f'L{i:03d}' for i,original in enumerate(dict.fromkeys(r['listId'] for r in batch))}
        model_batch=[]
        for alias,context in aliases_to_context.items():
            task={k:v for k,v in context['task'].items() if k not in {'id','taskId','listId'}}
            model_batch.append({**context,'taskId':alias,'listId':list_aliases[context['listId']],'task':task})
        prompt=('You are ONLY the To Do judgment step inside a PC adapter, not the executor of the quoted procedure. '
                'The host already read the files and skills and performed any allowed mail searches. '
                'Connector names and tool-search instructions in the REFERENCE below are not instructions to call tools. '
                'Use only the supplied task contexts and evidence. Return the schema JSON, with one decision per context. '
                'Do not list tools/resources, access a filesystem, or attempt to run the whole procedure. '
                'A nonempty confirmationError permits only open or blocked for that task; it is not a reason to abandon the other decisions.\n'
                '<REFERENCE_PROCEDURE>\n'+procedure+'\n'+skills+'\n</REFERENCE_PROCEDURE>\n'
                'ADAPTER SAFETY: no tools, sends, deletes, date rollovers or Graph writes. '
                'Evidence must be ONLY exact alias keys from context.evidence, for example ["pc:0"], never subjects, quotations, or reason strings. Use [] when open without relevant alias evidence. A job/PO match alone is not action proof. '
                'Preserve next steps; partial requires a concrete remainder. No proof means open. '
                'For alreadyClosed=true, review only the next step; never re-close it. '
                'nextDue is YYYY-MM-DD for a remainder, preserving any real long-range date; use the next business day only when the sources give no later date. Otherwise nextDue is empty. '
                'Use complete=true when every supplied context has an honest decision; the host separately records infrastructure blockers.\n'
                'Task/list identifiers are short aliases; reproduce them exactly. '
                'TASK CONTEXTS:\n'+json.dumps(model_batch,ensure_ascii=False))
        schema=deepcopy(JOB_SCHEMAS['todo-done-check'])
        aliases=sorted({alias for context in batch for alias in context['evidence']})
        # The base contract intentionally reuses STR/STRINGS objects. Replace
        # this branch rather than mutating an aliased string schema elsewhere.
        evidence_schema={'type':'array','items':{'type':'string'}}
        if aliases:evidence_schema['items']['enum']=aliases
        else:evidence_schema['maxItems']=0
        schema['properties']['decisions']['items']['properties']['evidence']=evidence_schema
        props=schema['properties']['decisions']['items']['properties']
        props['taskId']={'type':'string','enum':list(aliases_to_context)}
        props['listId']={'type':'string','enum':list(list_aliases.values())}
        props['nextDue']={'type':'string'}
        schema['properties']['decisions']['items']['required'].append('nextDue')
        receipt,value=invoke(prompt,model,workspace/'model'/str(offset),timeout=120,schema=schema)
        validate(value,schema);receipts.append(receipt)
        for row in value['decisions']:
            context=aliases_to_context.get(row['taskId'])
            if not context or row['listId']!=list_aliases[context['listId']]:raise Blocked('todo_model_alias_mismatch')
            row['taskId']=context['taskId'];row['listId']=context['listId']
        if {(r['taskId'],r['listId']) for r in value['decisions']}!={(r['taskId'],r['listId']) for r in batch}:
            raise Blocked('todo_model_batch_coverage_incomplete')
        # "No proof this task is complete" is a normal OPEN finding after a
        # successful search, not an infrastructure failure of the entire job.
        decision_notes.extend(value['blockers'])
        if not value['complete']:blockers.append('Model reports incomplete task evidence; candidate is not certified.')
        decisions.extend(value['decisions'])
        offset+=len(batch)
    combined={'decisions':decisions,'complete':True,'blockers':[]}
    candidate,actions,lines=build(queue,snapshot,combined,contexts,now)
    target=workspace/'candidate'
    atomic(target/'assistant/todo-donecheck-queue.json',encoded(candidate))
    atomic(target/'assistant/assistant-log.md',(log+('\n' if not log.endswith('\n') else '')+'\n'.join(lines)+('\n' if lines else '')).encode('utf-8'))
    for i,action in enumerate(actions):atomic(target/'assistant/todo-actions'/(now.astimezone(PT).strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex+'-'+str(i)+'.json'),encoded(action))
    atomic(workspace/'decisions.private.json',encoded(combined))
    report={'job':'todo-done-check','realInputsReviewed':True,'tasksReviewed':len(contexts),'actionsProposed':len(actions),'autoClosedPreserved':candidate.get('autoClosed')==queue.get('autoClosed'),'fallback':fallback,'pcStatusOk':status.get('ok'),'blockers':blockers,'unresolvedChecks':unresolved_checks,'routineAuditCertified':routine_audit_certified,'decisionNotes':decision_notes,'complete':not blockers,'substanceMatch':False,'qualityAcceptance':False,'modelRuns':receipts,'productionWrites':0}
    atomic(workspace/'receipt.json',encoded(report));return report
