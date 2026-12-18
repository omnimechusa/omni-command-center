"""Revalidate full gpt-6 evidence; repair only unsupported quotes/missing sources."""
from concurrent.futures import ThreadPoolExecutor,as_completed
from datetime import datetime,timezone
import argparse
import copy
import html
import json
from pathlib import Path
import re
import time
import unicodedata
from urllib.parse import quote
import uuid
from adjudicate_reply import SCHEMA,chunks,groups
from contracts import validate,validate_reply_batch
from model import invoke
from policy import Blocked
from replies import QUEUE,PACKETS,META,folders,merge_candidate,plain,render_reply
from reply_pipeline import snapshot_dependencies,voice_metrics
from sources import Sources,existing_pc_get,bounded_bytes
from storage import atomic,encoded,digest


def strings(value):
    if isinstance(value,str):return [value]
    if isinstance(value,dict):return [s for v in value.values() for s in strings(v)]
    if isinstance(value,list):return [s for v in value for s in strings(v)]
    return []


def normalized(text):return ' '.join(unicodedata.normalize('NFC',html.unescape(text)).split())


def validate_row(row,envelope,inventory):
    view=envelope['source'];key=view['packetId']
    if row['packetId']!=key or row['record']['packetId']!=key:raise Blocked('adjudication_identity_changed')
    validate_reply_batch({'records':[row['record']],'complete':True,'blockers':[]},[view],set(inventory))
    # Headers, subject, full body, prior turns, contexts AND supplied filing
    # history are all real evidence, not just the newest body substring.
    trusted=normalized('\n'.join(strings(view))+'\n'+json.dumps(view,ensure_ascii=False))
    if any(normalized(q) not in trusted for q in row['evidenceQuotes']):raise Blocked('unsupported_exact_source_quote')
    if not row['evidenceQuotes'] and view['packet'].get('body') and row['decision']!='blocked':raise Blocked('missing_source_quote')


def run(prior,current_run,root,skills,timeout=120,budget=600):
    start=time.monotonic();prior=Path(prior);current_run=Path(current_run)
    work=Path('C:/OmniAgent/runner/_test')/('reply-gpt6-final-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:6])
    sources=Sources(root,work,graph_get=existing_pc_get)
    deps=snapshot_dependencies(sources,skills)
    inventory_root=prior/'staged/files'
    if not (inventory_root/META).exists():inventory_root=prior/'inventory-source/staged/files'
    staged=Sources(inventory_root,work/'inventory-source')
    inventory,_=folders(staged,staged.json(META))
    envelopes={};rows={}
    for p in (prior/'source-packets').glob('*.json'):
        value=json.loads(p.read_text(encoding='utf-8'));view=value['source']
        body=view['packet'].get('orderedFullBodyChunks')
        if body:
            view['packet']['body']=''.join(part['text'] for part in body)
            del view['packet']['orderedFullBodyChunks']
        envelopes[view['packetId']]=value
    cached=prior/'all-adjudications.private.json'
    if cached.exists():rows.update({r['packetId']:r for r in json.loads(cached.read_text(encoding='utf-8'))})
    for p in sorted((prior/'model').glob('*/stdout.jsonl')):
        events=[json.loads(line) for line in p.read_text(encoding='utf-8').splitlines()]
        messages=[e['item']['text'] for e in events if e.get('type')=='item.completed' and e.get('item',{}).get('type')=='agent_message']
        if messages:
            value=json.loads(messages[-1]);validate(value,SCHEMA)
            rows.update({r['packetId']:r for r in value['records']})
    refresh=[]
    for key,value in envelopes.items():
        view=value['source']
        if view.get('missingSources') or not view['packet'].get('body'):
            packet=view['packet'];gid=packet.get('gid') or (value.get('existingClaude') or {}).get('msgId')
            try:
                try:message=sources.graph('/me/messages/'+quote(gid,safe='')+'?$select=id,internetMessageId,body,hasAttachments,subject','historical full source after UTF8 worker fix')
                except Blocked:
                    query="internetMessageId eq '"+packet['imid'].replace("'","''")+"'"
                    matches=list(sources.graph_pages('/me/messages?$filter='+quote(query,safe='')+'&$select=id,internetMessageId,body,hasAttachments,subject&$top=20','exact historical internetMessageId lookup after moved-folder ID failure'))
                    if len(matches)!=1:raise Blocked('exact_historical_message_not_unique_or_unavailable')
                    message=matches[0]
                if message.get('internetMessageId')!=packet.get('imid'):raise Blocked('wrong_historical_source_identity')
                packet['body']=plain(message.get('body'))
                if packet['body']:
                    view['missingSources']=[];view['requiredSources']=view['reviewableSources']=['Graph current full source:'+key]
                    refresh.append(key)
            except (Blocked,ValueError,TypeError):pass
    good={};repair=[]
    for key,envelope in envelopes.items():
        try:
            if key in refresh:raise Blocked('fresh_full_source_now_available')
            validate_row(rows[key],envelope,inventory);good[key]=rows[key]
        except (Blocked,KeyError):repair.append(envelope)
    atomic(work/'reused-adjudications.private.json',encoded(list(good.values())))
    print(json.dumps({'workspace':str(work),'total':len(envelopes),'reusedSourceValidated':len(good),'targetedRepairs':len(repair),'freshMissingBodiesRecovered':len(refresh)}),flush=True)
    runtime=[];errors=[]
    def fix(index,group):
        prompt='''AUTHORITATIVE SEMANTIC REVIEW / FINAL REPAIR. No tools. Read every source and every
ordered full-body chunk. Give one explicit accept_existing / accept_candidate / corrected / blocked
decision and full final typed record per supplied ID. Earlier adjudications are proposals, not truth.
This pass has recovered previously missing full source where possible. Fix unsupported invoice numbers,
obligation mistakes and filing. A sender saying 'resolved; please check again' still requests Tom's
verification/response. Job-specific folders beat generic history. Ignore cold spam/marketing questions
that do not require a real business response. Do not manufacture promises or capacity/savings facts.
Use IDK-safe finished drafts/questions/fills for Tom-only unknowns; those are not source blockers.
CRITICAL QUOTES: evidenceQuotes must copy LITERAL contiguous substrings from the supplied source
packet fields (including subject, body, prior/context, folder paths or filingHistory). No paraphrase,
ellipsis/splicing, invented capitalization, JSON key/value pseudo-quotes, or old Claude numeric claims.
Whitespace differences alone are accepted. Cite at least one literal actual source phrase per decision.
Emit finished voice-correct replies, at most three alternatives, exact source review aliases and only
authoritative supplied folderKeys. Include every ID once. Return only schema JSON.
'''
        views=[{**value,'source':chunks(value['source']),'priorAdjudication':rows.get(value['source']['packetId'])} for value in group]
        prompt+='\nFULL LIVE VOICE/SIGNATURE/REFERENCE PROCEDURE:\n'+json.dumps(deps,ensure_ascii=False)+'\nACTUAL SOURCE RECORDS:\n'+json.dumps(views,ensure_ascii=False)
        location=work/'model'/('repair-'+str(index));atomic(location/'host-prompt.private.txt',prompt.encode())
        remaining=int(budget-(time.monotonic()-start))
        if remaining<5:raise Blocked('repair_budget_exhausted')
        meta,value=invoke(prompt,'gpt-6-luna',location,min(timeout,remaining),schema=SCHEMA)
        if meta['exitCode'] or meta['timedOut'] or meta['toolEvents']:raise Blocked('repair_runtime_or_tool_attempt')
        validate(value,SCHEMA)
        expected={e['source']['packetId']:e for e in group}
        if len(value['records'])!=len(expected) or {r['packetId'] for r in value['records']}!=set(expected):raise Blocked('repair_coverage_wrong')
        valid=[];invalid=[]
        for row in value['records']:
            try:validate_row(row,expected[row['packetId']],inventory);valid.append(row)
            except Blocked as e:invalid.append({'packetId':row['packetId'],'reason':str(e)})
        atomic(location/'validated.json',encoded(valid))
        return meta,valid,invalid
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures={pool.submit(fix,i+1,group):group for i,group in enumerate(groups(repair,limit=55000))}
        for future in as_completed(futures):
            try:
                meta,valid,invalid=future.result();runtime.append(meta);good.update({r['packetId']:r for r in valid});errors.extend(invalid)
                print(json.dumps({'sourceValidated':len(good),'remaining':len(envelopes)-len(good)}),flush=True)
            except Exception as e:errors.extend({'packetId':v['source']['packetId'],'reason':str(e) if isinstance(e,Blocked) else type(e).__name__} for v in futures[future])
            atomic(work/'all-adjudications.private.json',encoded(list(good.values())))
    atomic(work/'remaining-adjudication-errors.json',encoded(errors))
    for key,value in envelopes.items():atomic(work/'source-packets'/(key+'.json'),encoded(value))
    current_receipt=json.loads((current_run/'receipt.json').read_text(encoding='utf-8'));evidence_run=Path(current_receipt.get('sourceEvidenceRun') or current_run)
    current_rows=[r['record'] for k,r in good.items() if not k.startswith('replay-')]
    fresh={p:bounded_bytes(Path(root)/p) for p in (QUEUE,PACKETS,META)}
    frozen=evidence_run/'staged/files'
    collection={'packets':[v['source'] for k,v in envelopes.items() if not k.startswith('replay-')],
        'queue':json.loads((frozen/QUEUE).read_text(encoding='utf-8-sig')),'meta':json.loads((frozen/META).read_text(encoding='utf-8-sig')),
        'packetDocument':json.loads((frozen/PACKETS).read_text(encoding='utf-8-sig')),'now':datetime.now(timezone.utc).isoformat(),
        'skipped':current_receipt['diff']['coverage']['sourceReconciled'],'blockers':current_receipt['diff']['sourceBlockers']}
    candidate,evidence,conflicts=merge_candidate(collection,current_rows,json.loads(fresh[QUEUE].decode('utf-8-sig')),json.loads(fresh[PACKETS].decode('utf-8-sig')),'gpt-6-luna',deps['signature']['html'],inventory,json.loads(fresh[META].decode('utf-8-sig')))
    for rel,value in candidate.items():atomic(work/'_test/candidate'/rel,encoded(value))
    for item in evidence:
        row=candidate[QUEUE]['docs'][item['recordId']]
        if row.get('draft'):atomic(work/'previews'/(item['recordId']+'.html'),render_reply(row['draft'],deps['signature']['html']).encode())
    summary={'job':'reply-drafts','model':'gpt-6-luna','expectedRecords':len(envelopes),'adjudicatedRecords':len(good),
        'historicalRecords':sum(k.startswith('replay-') for k in good),'currentRecords':len(current_rows),'currentMerged':len(evidence),
        'currentSourcesComplete':candidate[META]['docs']['status']['complete'],'currentConflicts':conflicts,
        'decisions':{d:sum(r['decision']==d for r in good.values()) for d in ('accept_existing','accept_candidate','corrected','blocked')},
        'unprocessedIds':sorted(set(envelopes)-set(good)),'errors':errors,'sourceHashes':sources.receipts,'sourceEvidenceRun':str(prior),
        'signature':{'exactSourcePreserved':True,'sha256':deps['signatureSha256'],'sourceContainsLogo':deps['signatureContainsLogo']},
        'fileCAS':{p:digest(b) for p,b in fresh.items()},'recordComparisons':evidence,
        'voice':voice_metrics([candidate[QUEUE]['docs'][r['recordId']] for r in evidence]),
        'qualityAcceptance':False,'substanceMatch':False,'runtime':runtime,'runtimeSeconds':round(time.monotonic()-start,3),'productionWrites':0}
    atomic(work/'summary.json',encoded(summary));atomic(work/'receipt.json',encoded({**summary,'diff':summary,'realInputsReviewed':True}))
    print(json.dumps({'workspace':str(work),'adjudicated':len(good),'expected':len(envelopes),'decisions':summary['decisions'],'currentMerged':len(evidence)}),flush=True)
    return summary


if __name__=='__main__':
    from run import OUTPUT,SKILLS
    p=argparse.ArgumentParser();p.add_argument('--run',required=True);p.add_argument('--current-run',required=True);p.add_argument('--timeout',type=int,default=120);p.add_argument('--budget',type=int,default=600);a=p.parse_args()
    run(a.run,a.current_run,OUTPUT,SKILLS,a.timeout,a.budget)
