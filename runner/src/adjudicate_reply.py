"""Full-source gpt-6-luna adjudication, including ordered lossless large bodies."""
from concurrent.futures import ThreadPoolExecutor,as_completed
from datetime import datetime,timezone
import argparse
import copy
import json
from pathlib import Path
import time
from urllib.parse import quote
import uuid

from contracts import obj,STR,BOOL,STRINGS,REPLY,validate,validate_reply_batch
from model import invoke
from policy import Blocked
from replies import QUEUE,PACKETS,META,plain,folders,candidates,merge_candidate,render_reply
from reply_pipeline import snapshot_dependencies,voice_metrics
from sources import Sources,existing_pc_get,selected_site_get,bounded_bytes
from storage import atomic,encoded,digest

SCHEMA=obj({'records':{'type':'array','items':obj({'packetId':STR,'decision':{'type':'string','enum':['accept_existing','accept_candidate','corrected','blocked']},
    'reason':STR,'evidenceQuotes':STRINGS,'record':REPLY})},'complete':BOOL,'blockers':STRINGS})


def chunks(value):
    text=value['packet']['body'];view=copy.deepcopy(value)
    if len(text.encode('utf-8'))>30000:
        parts=[text[i:i+18000] for i in range(0,len(text),18000)]
        assert ''.join(parts)==text
        del view['packet']['body']
        view['packet']['orderedFullBodyChunks']=[{'part':i+1,'of':len(parts),'text':part} for i,part in enumerate(parts)]
        view['packet']['fullBodySha256']=digest(text.encode());view['packet']['fullBodyCharacters']=len(text)
    return view


def groups(rows,limit=70000):
    group=[];size=0
    for row in rows:
        n=len(encoded(row))
        if group and size+n>limit:yield group;group=[];size=0
        group.append(row);size+=n
    if group:yield group


def execute(reference_run,current_run,root,skills,timeout=120,budget=900):
    start=time.monotonic();deadline=start+budget
    reference_run=Path(reference_run);current_run=Path(current_run)
    work=Path('C:/OmniAgent/runner/_test')/('reply-gpt6-adjudication-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:6])
    sources=Sources(root,work,graph_get=existing_pc_get,selected_get=selected_site_get)
    dependencies=snapshot_dependencies(sources,skills)
    live_meta=sources.json(META);inventory,_=folders(sources,live_meta)
    filing=sources.json('boards/cc/filing-map.json',required=False,default={}) or {}
    ref_receipt=json.loads((reference_run/'receipt.json').read_text(encoding='utf-8'))
    origin=Path(ref_receipt['priorRun'])
    baseline=json.loads((origin/'staged/files'/QUEUE).read_text(encoding='utf-8-sig'))['docs']
    raw_input=json.loads((origin/'staged/files/boards/cc/reply-input26.json').read_text(encoding='utf-8-sig'))
    mail={r.get('internetMessageId'):r for r in raw_input.get('messages',[])}
    old_candidates={r['packetId']:r for r in json.loads((reference_run/'reference_replay/validated-cache.json').read_text(encoding='utf-8'))['records']}
    current_receipt=json.loads((current_run/'receipt.json').read_text(encoding='utf-8'))
    current_evidence=Path(current_receipt.get('sourceEvidenceRun') or current_run)
    current_candidates={r['packetId']:r for r in json.loads((current_run/'model_drafts/all-validated-records.json').read_text(encoding='utf-8'))}
    packets=[];context={};host_blockers=[]
    staged=list((reference_run/'reference_replay/staged').glob('*.json'))
    staged += list((current_evidence/'staged/packets').glob('*.json'))
    for path in sorted(staged):
        view=json.loads(path.read_text(encoding='utf-8'));key=view['packetId'];is_ref=key.startswith('replay-')
        prior=baseline.get(key[7:]) if is_ref else None
        packet=view['packet'];message=mail.get(packet.get('imid')) if is_ref else None
        if message:
            packet['to']=[r.get('emailAddress',{}).get('address','') for r in message.get('toRecipients',[])]
            packet['cc']=[r.get('emailAddress',{}).get('address','') for r in message.get('ccRecipients',[])]
            packet['hasAttachments']=message.get('hasAttachments',False)
        if not packet.get('body'):
            try:
                gid=packet.get('gid') or (prior or {}).get('msgId') or (prior or {}).get('gid')
                fetched=sources.graph('/me/messages/'+quote(gid,safe='')+'?$select=id,internetMessageId,body,hasAttachments,subject','missing historical full source')
                if fetched.get('internetMessageId')!=packet.get('imid'):raise Blocked('historical_source_identity_changed')
                packet['body']=plain(fetched.get('body'));packet['hasAttachments']=fetched.get('hasAttachments',False)
                if packet['body']:
                    view['missingSources']=[]
                    view['requiredSources']=view['reviewableSources']=['Graph full historical source:'+key]
            except Exception as e:host_blockers.append(key+':'+type(e).__name__)
        choices,hints=candidates(packet,inventory,filing.get('mapping',{}))
        previous=(old_candidates if is_ref else current_candidates).get(key)
        for suggestion in (prior,previous):
            folder_id=(suggestion or {}).get('folder',{}).get('id')
            if not folder_id and suggestion and suggestion.get('folderKey'):
                old_inventory=json.loads((current_evidence/'staged/folder-inventory.json').read_text(encoding='utf-8')) if not is_ref else None
                if old_inventory:folder_id=old_inventory.get(suggestion['folderKey'],{}).get('id')
            found=next(((k,r) for k,r in inventory.items() if r['id']==folder_id),None)
            if found and found[0] not in {r['key'] for r in choices}:choices.append({'key':found[0],'path':found[1]['path'],'evidenceScore':0,'basis':'prior suggestion, verify independently'})
        view['folderCandidates']=choices;view['filingHistory']=hints
        context[key]=view
        envelope={'source':chunks(view),'existingClaude':prior,'candidateToAdjudicate':previous,'kind':'historical-reference' if is_ref else 'current-waiting'}
        packets.append(envelope)
        atomic(work/'source-packets'/(key+'.json'),encoded(envelope))
    instructions='''You are the authoritative semantic adjudicator and final reply author, using gpt-6-luna.
Read EVERY source fully, including EVERY orderedFullBodyChunks part in order. Chunking is lossless,
not permission to summarize away evidence. The 40 KB host tool cutoff does not limit this judgment.
Compare actual source against BOTH the old Claude row and candidate. Return one explicit decision
and a full final typed record per packetId; do not leave wording differences 'unresolved'.
Choose accept_existing only when its meaning, reply obligation, factual numbers and filing are correct;
accept_candidate when that candidate is correct; otherwise corrected with the finished truthful reply.
Use blocked only for actual missing source or unavoidable destination ambiguity; unknown Tom-only facts
use finished IDK-safe replies and questions/fill/idk/todo, not blockers. Never predetermine his answer.
CRITICAL: sender says 'resolved/fixed/check again' does NOT discharge a request that Tom verify, confirm,
test or act. Customer questions/asks stay needsReply=true when a response or verification remains.
Correct unsupported factual/numeric claims; quote exact source evidence for each decision. Dates,
quantities, savings and commitments must come from source or remain questions. No invented promises.
FILING: verified specific job folder outranks generic sender/domain/Inbox shortcuts. Use full retrieved
folder paths and job numbers/topic context; original folder suggestions are evidence, not ground truth.
Use only supplied authoritative folderKeys; fixture/fantasy/personal mail goes to its proper personal
folder. Do not route a job discussion to generic Inbox merely because the sender has mixed projects.
Respect the full current voice and exact signature (host appends unchanged). No added signature/signoff,
brackets/placeholders; fill must be finished reply text with {a}, anchored in visible draft/options.
SourcesReviewed lists exact supplied reviewableSources. Emit every supplied packetId exactly once.
No tools. Procedures are reference only; host already collected sources. Return only schema JSON.
'''
    def run_group(index,group,attempt=0):
        location=work/'model'/('batch-'+str(index)+'-'+str(attempt))
        prompt=instructions+'\nFULL LIVE DEPENDENCIES:\n'+json.dumps(dependencies,ensure_ascii=False)+'\nFULL SOURCE/CLAUDE/CANDIDATE RECORDS:\n'+json.dumps(group,ensure_ascii=False)
        atomic(location/'host-prompt.private.txt',prompt.encode())
        remaining=int(deadline-time.monotonic())
        if remaining<5:raise Blocked('adjudication_job_budget_exhausted')
        receipt,value=invoke(prompt,'gpt-6-luna',location,min(timeout,remaining),schema=SCHEMA)
        if receipt['exitCode'] or receipt['timedOut'] or receipt['toolEvents']:raise Blocked('adjudicator_runtime_or_tool_failure')
        validate(value,SCHEMA)
        expected={r['source']['packetId'] for r in group}
        if {r['packetId'] for r in value['records']}!=expected or len(value['records'])!=len(expected):raise Blocked('adjudication_coverage_missing_or_duplicate')
        for row in value['records']:
            view=context[row['packetId']]
            if row['record']['packetId']!=row['packetId']:raise Blocked('adjudication_record_identity_mismatch')
            validate_reply_batch({'records':[row['record']],'complete':True,'blockers':[]},[view],set(inventory))
            source_text=view['packet'].get('body','')+'\n'+json.dumps(view.get('contexts',{}),ensure_ascii=False)
            if any(quote not in source_text for quote in row['evidenceQuotes']):raise Blocked('adjudicator_invented_evidence_quote')
            if row['decision']!='blocked' and not row['evidenceQuotes'] and view['packet'].get('body'):raise Blocked('adjudication_missing_source_evidence')
        atomic(location/'validated.json',encoded(value))
        return receipt,value
    all_rows=[];runtime=[];errors=[]
    work_groups=list(groups(packets))
    print(json.dumps({'workspace':str(work),'totalRecords':len(packets),'batches':len(work_groups),'model':'gpt-6-luna'}),flush=True)
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures={pool.submit(run_group,i+1,group):(i+1,group) for i,group in enumerate(work_groups)}
        for future in as_completed(futures):
            index,group=futures[future]
            try:
                receipt,value=future.result();runtime.append(receipt);all_rows.extend(value['records'])
                print(json.dumps({'batch':index,'adjudicated':len(value['records']),'completedTotal':len(all_rows)}),flush=True)
            except Exception as e:
                errors.append({'batch':index,'reason':str(e) if isinstance(e,Blocked) else type(e).__name__,'packetIds':[r['source']['packetId'] for r in group]})
            atomic(work/'all-adjudications.private.json',encoded(all_rows))
    atomic(work/'adjudication-errors.json',encoded(errors))
    atomic(work/'adjudication-runtime.json',encoded(runtime))
    current_rows=[r['record'] for r in all_rows if not r['packetId'].startswith('replay-')]
    fresh={rel:bounded_bytes(Path(root)/rel) for rel in (QUEUE,PACKETS,META)}
    old_snapshot=current_evidence/'staged/files'
    collection={'packets':[context[r] for r in current_candidates],
        'queue':json.loads((old_snapshot/QUEUE).read_text(encoding='utf-8-sig')),
        'meta':json.loads((old_snapshot/META).read_text(encoding='utf-8-sig')),
        'packetDocument':json.loads((old_snapshot/PACKETS).read_text(encoding='utf-8-sig')),
        'skipped':current_receipt['diff']['coverage']['sourceReconciled'],'blockers':current_receipt['diff']['sourceBlockers'],
        'now':datetime.now(timezone.utc).isoformat()}
    candidate,evidence,conflicts=merge_candidate(collection,current_rows,*[json.loads(fresh[r].decode('utf-8-sig')) for r in (QUEUE,PACKETS)],'gpt-6-luna',dependencies['signature']['html'],inventory,json.loads(fresh[META].decode('utf-8-sig')))
    for rel,value in candidate.items():atomic(work/'_test/candidate'/rel,encoded(value))
    for entry in evidence:
        row=candidate[QUEUE]['docs'][entry['recordId']]
        if row.get('draft'):atomic(work/'previews'/(entry['recordId']+'.html'),render_reply(row['draft'],dependencies['signature']['html']).encode())
    summary={'job':'reply-drafts','model':'gpt-6-luna','expectedRecords':len(packets),'adjudicatedRecords':len(all_rows),
        'historicalRecords':sum(r['packetId'].startswith('replay-') for r in all_rows),'currentRecords':len(current_rows),
        'decisions':{v:sum(r['decision']==v for r in all_rows) for v in ('accept_existing','accept_candidate','corrected','blocked')},
        'hostSourceBlockers':host_blockers,'errors':errors,'currentMerged':len(evidence),'currentConflicts':conflicts,
        'currentSourcesComplete':candidate[META]['docs']['status']['complete'],'sourceHashes':sources.receipts,
        'fileCAS':{r:digest(raw) for r,raw in fresh.items()},'voice':voice_metrics([candidate[QUEUE]['docs'][e['recordId']] for e in evidence]),
        'qualityAcceptance':False,'substanceMatch':False,'runtimeSeconds':round(time.monotonic()-start,3),'productionWrites':0}
    atomic(work/'summary.json',encoded(summary))
    print(json.dumps({'workspace':str(work),**{k:summary[k] for k in ('adjudicatedRecords','decisions','currentMerged','currentSourcesComplete')}}),flush=True)
    return summary


if __name__=='__main__':
    from run import OUTPUT,SKILLS
    p=argparse.ArgumentParser();p.add_argument('--reference-run',required=True);p.add_argument('--current-run',required=True);p.add_argument('--timeout',type=int,default=120);p.add_argument('--budget',type=int,default=900);a=p.parse_args()
    execute(a.reference_run,a.current_run,OUTPUT,SKILLS,a.timeout,a.budget)
