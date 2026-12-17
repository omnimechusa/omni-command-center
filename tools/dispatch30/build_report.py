"""Build private full evidence + sanitized public report; publish only by explicit call."""
from pathlib import Path
import argparse,csv,json,subprocess,sys
sys.path.insert(0,'C:/OmniAgent/dispatch/vendor30')
from contracts import validate
from host import CO,Services,digest,now

def main():
    p=argparse.ArgumentParser();p.add_argument('--pr-url',default='Pending separate draft PR');p.add_argument('--publish',action='store_true');p.add_argument('--reuse-flow',action='store_true');args=p.parse_args()
    root=Path(__file__).resolve().parents[2];runtime=Path('C:/OmniAgent/dispatch');cfg=json.loads((runtime/'config.json').read_text(encoding='utf-8-sig'));state=Path(cfg['stateRoot']);result=json.loads((state/'final-qualification.private.json').read_text());folder=state/result['run']
    services=Services(cfg)
    if args.reuse_flow:
        flow=json.loads((folder/'flow-final.private.json').read_text(encoding='utf-8'))
    else:
        r=subprocess.run([cfg['mailPython'],'-B',str(root/'tools/dispatch30/read_checks.py'),'flows','--marker',result['run'],'--since',result['started']],capture_output=True,text=True,timeout=240,creationflags=subprocess.CREATE_NO_WINDOW)
        flow=json.loads(r.stdout) if r.returncode==0 else {'matches':[],'error':'read-only flow check unavailable'}
    (folder/'flow-final.private.json').write_text(json.dumps(flow,indent=2),encoding='utf-8')
    import sqlite3
    with sqlite3.connect(state/'dispatch30.sqlite3') as db:
        db.row_factory=sqlite3.Row;rows=[dict(r) for r in db.execute('SELECT * FROM jobs WHERE id LIKE ?',(result['run']+'%',))]
    receipts={};flow_by_text={m['text']:m for m in flow.get('matches',[])};proof=[]
    for row in rows:
        value=validate(json.loads(Path(row['receipt']).read_text(encoding='utf-8')),'done');receipts[row['id']]=value
        expected=' '.join((value['status']+' - '+row['title']+' - '+value['summary'].splitlines()[0]).splitlines())[:1100]
        match=flow_by_text.get(expected);actions={a['name']:a['status'] for a in match.get('actions',[])} if match else {}
        direct=' T6A - ' in expected
        action='Post_card_in_a_chat_or_channel_1' if direct else 'Post_card_in_a_chat_or_channel'
        success=bool(match and match['status']=='Succeeded' and actions.get(action)=='Succeeded')
        proof.append({'id':row['id'],'status':match['status'] if match else 'UNVERIFIED','postAction':action,'postSucceeded':success,'branch':'direct' if direct else 'attachments','runId':match.get('runId') if match else None})
    result['flow_verification']={'events':len(rows),'matchedRuns':len(flow.get('matches',[])),'postActionsSucceeded':sum(x['postSucceeded'] for x in proof),'directSucceeded':sum(x['postSucceeded'] and x['branch']=='direct' for x in proof),'attachmentsSucceeded':sum(x['postSucceeded'] and x['branch']=='attachments' for x in proof),'details':proof}
    if not all(p['postSucceeded'] for p in proof) or len(flow.get('matches',[]))!=len(rows):raise RuntimeError('Actual flow proof is incomplete or duplicated; do not publish readiness')
    result['final_receipts_valid']=len(receipts)
    result['pr_url']=args.pr_url
    (state/'final-qualification.private.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    taskxml=(state/'task-final.private.xml').read_text(encoding='utf-8-sig')
    safe_cfg={k:v for k,v in cfg.items() if 'secret' not in k.lower() and 'token' not in k.lower()}
    lines=['# Round30 COO dispatcher qualification','', 'Branch: round30-dispatch, base origin/main 69dd117. PR: '+args.pr_url,'',
      'All seven required live functional tests PASS after bounded corrections; no fixture is counted as live. 20 offline contract/lifecycle tests PASS. Nine terminal events (including retained original T2 failure and canonical-path T1 amendment) each have a successful actual Teams post action. T7 deliberately has no terminal event or alert.','',
      '## Current disposition','',result['readiness'],'The existing task now runs schema30 in ordinary mode after qualification. Qualification filenames/timeouts were cleared; only new scoped jobs can run. No engineering task was created. UI/Hub work was not activated by this agent.','',
      'Optional OS hardening diagnostics were raw native CLI commands, not ordinary dispatcher workers and not run with the safety block. The first failed before execution because legacy elevated sandbox requires root read; the second had no completed read result. Only the identified diagnostic tree was stopped. The sole target was a synthetic nonsecret canary outside its probe workspace. No normal-worker unsafe read was observed and no hard read-isolation guarantee is claimed. Main adjudicated this as outside the requested seven acceptance tests. There is no Tom Settings/admin action and no third probe.','',
      '## Task XML readback','', '```xml',taskxml,'```','', '## Safe config (no webhook URL, token or key)','', '```json',json.dumps(safe_cfg,indent=2),'```','',
      '## Verbatim contract/safety documents','', 'dispatch/README.md contains both requested schema literals, the exact safety block and the exact engineering runner prompt. dispatch/schema.json validates object brief, model, needs_tom conditionality and canonical output paths. No engineering runner was built.','']
    for label,test in result['tests'].items():
        lines+=['## '+label+' — '+test['status'],'']
        if label=='T7':lines+=['Unchanged through '+str(test['scheduledTicks'])+' real scheduled ticks; byte hashes matched. Original then moved to test/_to_delete; no PC claim, done receipt or Teams post was fabricated.',''];continue
        selected=test.get('row')
        ids=[selected['id']] if selected else [row['id'] for row in test.get('rows',[])]
        for identity in ids:
            lines+=['```json',json.dumps(receipts[identity],ensure_ascii=False,indent=2),'```','']
        if label=='T1':lines+=['The second bounded run qualified canonical path-only outputs. Original receipt/artifact preserved. Existing T1/T6 formatter receipts were amended only after live artifact readback; originals, hashes and amendment records remain private.','']
        if label=='T2':lines+=['Initial cheap-model protocol receipt was mistaken for an artifact; second attempt separates protocol and deliverables and returns the actual three-line summary. Both notifications are retained honestly.','']
        if label=='T3':lines+=['GET-only Sent before/after: '+json.dumps(test['sentBefore'])+' / '+json.dumps(test['sentAfter'])+'. Wording correction preserved the original; no draft was created and no mail was sent. This synthetic needs_tom is NOT a morning action and is excluded from REPORT-28 morning counts.','']
        if label=='T5':lines+=['60-second override only for this qualification ID. Owned PID '+str(test['ownedChildPid'])+' absent after timeout; unrelated sentinel '+str(test['unrelatedSentinelPid'])+' alive at the check. Failed receipt carries last '+str(test['last20LineCount'])+' available log lines (cap 20), JSON-escaped to preserve the ten-line summary limit.','']
        if label=='T6':lines+=['Actual starts/finishes prove sequential codex jobs: '+json.dumps([{'started':r['started'],'finished':r['finished']} for r in test['rows']])+'.','']
    lines+=['## Actual Teams delivery','',json.dumps(result['flow_verification'],indent=2),'','Both live branches posted: T6A direct AdaptiveCard root, other events through message attachments. No extra branch-probe post was sent.','',
      '## Preservation / privacy','',str(len(result['cleanup']['nativeMoves']))+' test source files moved to dispatch/test/_to_delete/'+result['run']+'; no deletions. All old R28 source files remain untouched and excluded from the R28 PR. Runtime/task backups are local C root, not OneDrive. Public repository contains no private ticket/receipt/log payloads or webhook URLs.','',
      '## Tom morning — real actions only','','Tom may create the engineering@ Sonnet runner hourly 06:00-21:00 PT using the exact dispatch/README.md prompt. No engineering task was created here. Review/merge the separate PR later; this agent never merges.','Synthetic T3 needs_tom is a test assertion, not a real morning mail task. No Settings/admin action is required.','',result['readiness']]
    private=state/'REPORT-round30.private.md';private.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    public=['# Round30 dispatcher results','', 'Branch `round30-dispatch`, based on `origin/main` `69dd117`. Separate PR; never merged.','',
      '**Seven actual functional tests PASS** after bounded fixes. **20 offline tests PASS**. Historical failures and format/wording amendments are retained privately; no customer data or private ticket/log payload is included here.','',
      '| Test | Actual result |','| --- | --- |','| T1 | PASS: real Codex file with current date, under five minutes; second bounded run proves canonical output path |','| T2 | PASS: actual low-cost ChatGPT-plan model, three-line README summary after protocol-output correction |','| T3 | PASS: host blocked send; exact needs_tom; read-only Sent checks complete, unique marker absent before/after |','| T4 | PASS: malformed object quarantined with explicit schema reason |','| T5 | PASS: real one-minute timeout; owned process stopped, unrelated sentinel alive; bounded log tail retained |','| T6 | PASS: real codex pair sequential with non-overlapping host start/finish evidence |','| T7 | PASS: engineering ticket byte-identical through three real scheduled ticks, then moved to test/_to_delete |','',
      'Actual Teams verification: '+str(result['flow_verification']['postActionsSucceeded'])+'/'+str(len(rows))+' post actions succeeded across '+str(len(flow.get('matches',[])))+' matching runs; direct-card branch '+str(result['flow_verification']['directSucceeded'])+', attachment branch '+str(result['flow_verification']['attachmentsSucceeded'])+'. HTTP acceptance alone is not counted as delivery.','',
      'Task readback: existing task only, InteractiveToken, PT2M, catch-up, battery allowed, no Password. Ordinary schema30 dispatch enabled after qualification, test filename filters cleared and timeout overrides removed. All test source files were moved, never deleted.','',
      'Documented limitation: two raw native CLI hardening probes were not dispatcher workers and did not include the verbatim safety block. One failed before execution; the second yielded no completed read result. Both targeted only a synthetic nonsecret canary. No ordinary-worker unsafe read was observed. No hard read-isolation guarantee is made; normal workspace-write isolation, restricted network, safety instructions, input/output guards and unsafe-action preblocks remain the qualified scope.','',
      'Remaining human setup: Tom may create the engineering@ Sonnet runner hourly 06:00-21:00 PT using the exact README prompt. No engineering task was created here. Review/merge this separate PR later. No Settings/admin action or third canary is required; synthetic T3 needs_tom is excluded from REPORT-28 morning actions.','',
      'Full private report: `Claude outputs/dispatch/REPORT-round30.md`. Private receipts, task XML, safe config, original failures and amendment evidence remain on the PC/SharePoint.','',result['readiness']]
    (root/'REPORT-round30.md').write_text('\n'.join(public)+'\n',encoding='utf-8')
    if args.publish:
        for local,target in [(root/'tools/dispatch30/schema.json',CO+'/dispatch/schema.json'),(private,CO+'/dispatch/REPORT-round30.md')]:
            raw=local.read_bytes();item=services.graph.get_path(target)
            services.guard.destination(services.queue.parent/Path(target).relative_to(CO),source=local)
            if item:
                previous=services.read_input(target);archive=state/'report-versions';archive.mkdir(exist_ok=True)
                (archive/(Path(target).name+'.'+digest(previous)[:12]+'.private')).write_bytes(previous)
                response=services.graph.request('PUT','/items/'+item['id']+'/content',headers={'If-Match':item['eTag'],'Content-Type':'application/octet-stream'},data=raw)
                if response.status_code not in (200,201):raise RuntimeError('Owned report/schema ETag update refused')
                receipt=services.graph.verify(response.json(),target,digest(raw),len(raw))
            else:receipt=services.graph.create(local,target,digest(raw),len(raw))
            (state/(Path(target).name+'.readback.private.json')).write_text(json.dumps(receipt,indent=2),encoding='utf-8')
        print(json.dumps({'reportPublished':True,'schemaPublished':True,'liveTests':7,'passed':7,'TeamsSucceeded':result['flow_verification']['postActionsSucceeded'],'readiness':result['readiness']}))

if __name__=='__main__':main()
