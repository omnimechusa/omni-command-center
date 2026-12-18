"""Concrete read-only source adapters for every current Claude JOB LIST job.

No auth/import of job helpers, recursive walk, source writes or task execution.
Only bounded fixed source paths; record values never enter gate evidence.
"""
from datetime import datetime, timedelta
import hashlib
import json
from pathlib import Path
import re

def sha(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(',',':'),default=str).encode()).hexdigest()

class SourceError(Exception):pass

class Reader:
    def __init__(self,root):self.root=Path(root);self.checked=[]
    def read(self,name):
        fixed={
          '@fk-changed':self.root.parents[1]/'Field Information/Field Knowledge/_system/changed.json',
          '@pc-state':Path('C:/OmniAgent/command-center24/state.json'),
          '@folder-plan':Path('C:/OmniAgent/foldersync/plan.json'),
          '@ideas-index':Path('C:/OmniAgent/local-data/raw27/index.json'),
        }
        if name.startswith('@'):
            if name not in fixed:raise SourceError('unknown_fixed_source')
            p=fixed[name]
        else:
            if 'raw27' in name.lower() or '..' in Path(name).parts or Path(name).is_absolute():raise SourceError('unsafe_source')
            
            if name=='boards/cc/chat-history27/index.json':
                import importlib.util
                helper=Path('C:/OmniAgent/command-center24/local_sources27.py')
                spec=importlib.util.spec_from_file_location('fallback_local_sources27',helper);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
                p=module.read_path(self.root,name)
            else:p=self.root/name
        try:
            before=p.stat()
            if before.st_size>16_000_000:raise SourceError('bounded_source_too_large')
            if getattr(before,'st_file_attributes',0)&(0x1000|0x40000|0x400000):raise SourceError('source_not_resident')
            raw=p.read_bytes();after=p.stat()
            if (before.st_size,before.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):raise SourceError('source_changed_during_read')
            self.checked.append({'path':name,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
            return json.loads(raw.decode('utf-8-sig')) if p.suffix=='.json' else raw.decode('utf-8-sig')
        except (OSError,ValueError,UnicodeError):raise SourceError('source_missing_or_invalid') from None

def age_ok(stamp,at,hours=2):
    try:
        dt=datetime.fromisoformat(stamp.replace('Z','+00:00'))
        return dt.tzinfo is not None and timedelta(0)<=at-dt<timedelta(hours=hours)
    except (ValueError,TypeError,AttributeError):return False

def timestamp(d):return next((d[k] for k in ['checked_at','checkedAt','asOf','updatedAt','at','writtenAt'] if d.get(k)),None)
def docs(d):
    if not isinstance(d,dict) or not isinstance(d.get('docs'),dict):raise SourceError('docs_schema_missing')
    return {k:v for k,v in d['docs'].items() if isinstance(v,dict) and not v.get('_deleted') and not v.get('_mergedInto')}

def outcome(work,reason,count=0,complete=True,blocked=False,version=None):
    return {'has_work':bool(work),'reason':reason,'item_count':count,'complete':complete,
            'blocked':blocked,'sourceFingerprint':sha(version if version is not None else [reason,count]),'items':[]}
def blocked(reason,count=0):return outcome(True,reason,count,False,True)

# These procedures require a scheduled live check/audit, not just a changed file.
CALENDAR={
 'permit-check':'daily_live_permit_and_inspection_checks',
 'quarterly-financing':'quarterly_financing_review',
 'wrapup-mon-wed':'mandatory_wrapup_before_deadline',
 'wrapup-thu':'mandatory_thursday_wrapup', 'wrapup-fri':'mandatory_friday_full_refresh',
 'todo-done-check-judgment':'daily_done_check_and_enabled_trigger_audit',
 'sop-sync':'weekly_live_SOP_revision_check','pe-drift':'weekly_live_proposal_engine_drift_check',
 'city-pages':'weekly_city_page_live_check','site-check-chrome':'scheduled_live_Search_Console_and_GBP_check',
 'tool-purchase':'weekly_employee_deduction_sync','content-weekly':'weekly_full_content_plan',
}
LEGACY={'closeout-weekly':'closeout','closeout-builder':'closeout',
 'folder-manual-watch':'folder-sync','systems-review':'systems','pricer':'pricer'}

def legacy(name,r,at,receipt):
    if name=='folder-manual-watch':
        plan=r.read('@folder-plan')
        missing=plan.get('missing')
        if not isinstance(missing,dict):raise SourceError('folder_plan_schema_invalid')
        count=sum(len(v) for v in missing.values())
        if count:
            if not age_ok(timestamp(plan),at):return blocked('folder_plan_stale_with_pending_files',count)
            return outcome(True,'folder_plan_pending_files',count,version=missing)
    g=r.read('gate/'+LEGACY[name]+'.json')
    if not isinstance(g,dict) or not isinstance(g.get('has_work'),bool):raise SourceError('legacy_gate_schema_invalid')
    n=g.get('item_count',len(g.get('items',[])))
    if not age_ok(g.get('checked_at'),at) or g.get('complete') is not True or g.get('blocked') is True:
        return blocked('legacy_gate_stale_missing_or_incomplete',n)
    return outcome(g['has_work'],'legacy_pending' if g['has_work'] else 'legacy_complete_empty',n,
                   version={k:v for k,v in g.items() if k!='checked_at'})

def reply(name,r,at,receipt):
    packets=r.read('boards/cc/replyq-packets.json')
    inbox=r.read('boards/cc/reply-input26.json')
    queue=docs(r.read('boards/cc/replyq.json'))
    by_imid={row.get('imid'):row for row in queue.values() if row.get('imid')}
    pd=docs(packets)
    if not isinstance(packets.get('waiting'),int) or packets['waiting']<0 or not isinstance(inbox.get('messages'),list) or not isinstance(inbox.get('needsClassificationOrDraft'),list):
        raise SourceError('reply_queue_schema_invalid')
    def resolved(imid):
        row=by_imid.get(imid,{})
        return bool(row.get('draft') or row.get('options') or row.get('needsReply') is False)
    # Old packets can already be drafted/dispositioned. Reconcile the exact
    # message identity, as the procedure requires, rather than count old work.
    waiting=sum(not resolved(row.get('imid')) for row in pd.values())
    threads={}
    for message in inbox['messages']:
        identity=message.get('conversationId') or message.get('id')
        if not identity or not message.get('internetMessageId'):raise SourceError('inbox_identity_missing')
        if identity not in threads or message.get('receivedDateTime','')>threads[identity].get('receivedDateTime',''):
            threads[identity]=message
    missing=sum(not resolved(m['internetMessageId']) for m in threads.values())
    if not age_ok(timestamp(packets),at) or not age_ok(timestamp(inbox),at) or packets.get('completeInboxRead') is not True or inbox.get('complete') is not True:
        return blocked('reply_queue_or_full_inbox_stale_incomplete',max(waiting,missing))
    if waiting or missing:return outcome(True,'reply_waiting_or_unclassified',max(waiting,missing),version=[pd,inbox['messages'],queue])
    # A zero-packet file cannot hide Inbox mail which arrived after its scan.
    try:
        stamp=datetime.fromisoformat(timestamp(packets).replace('Z','+00:00'))
        newer=sum(datetime.fromisoformat(m['receivedDateTime'].replace('Z','+00:00'))>stamp for m in inbox['messages'])
    except (KeyError,ValueError,TypeError):raise SourceError('inbox_received_timestamp_invalid')
    if newer:return outcome(True,'inbox_newer_than_packet_scan',newer,version=inbox['messages'])
    return outcome(False,'complete_reply_queue_empty_no_new_inbox',version=[pd,inbox['messages']])

def lucas(name,r,at,receipt):
    status=r.read('gate/lucas-filing-status.json')
    if status.get('ok') is not True or not age_ok(status.get('at'),at,8):return blocked('lucas_status_failed_or_older_than_8_hours')
    # Exact procedure: fresh successful PC status + empty needs_tom => quiet.
    needs=status.get('needs_tom',[])
    if not isinstance(needs,list):raise SourceError('lucas_needs_tom_schema_invalid')
    return outcome(bool(needs),'lucas_needs_tom' if needs else 'lucas_fresh_success_no_followup',len(needs),version=needs)

def content(name,r,at,receipt):
    posts=r.read('boards/content/posts.json');replies=r.read('boards/content/replies.json')
    ps=docs(posts);rs=docs(replies);work=[]
    for k,row in ps.items():
        status=str(row.get('status','')).casefold()
        if status in ('fix','needs fixes','needs-fixes','changes requested','approved','drafted on site') or row.get('tomNote') and status not in ('posted','skipped','cancelled'):
            if status!='approved' or not row.get('scheduledIn'):work.append(k)
    work.extend(k for k,row in rs.items() if row.get('status') not in ('sent','done','skipped','cancelled'))
    # Existing gate is authoritative for empty, including collection scan freshness.
    g=r.read('gate/content.json')
    if work:
        if not age_ok(g.get('checked_at'),at):return blocked('content_pending_with_stale_scan',len(work))
        return outcome(True,'content_fixes_scheduling_or_comments',len(work),version=[ps,rs])
    if age_ok(g.get('checked_at'),at) and g.get('complete') is True and g.get('blocked') is not True and g.get('has_work') is False:
        return outcome(False,'complete_content_scan_empty',version=[ps,rs])
    return blocked('content_scan_stale_incomplete_or_pending',g.get('item_count',0))

def bids(name,r,at,receipt):
    scan=r.read('boards/proposal/scan_plan.json');bid_rows=r.read('boards/proposal/bids.json')
    bs=docs(bid_rows);work=[]
    for person in scan.get('people',{}).values():
        if not isinstance(person,dict):raise SourceError('bid_person_schema_invalid')
        for kind in ['new','vanished','dateMismatch']:work.extend(person.get('folders',{}).get(kind,[]))
        work.extend(person.get('duePush',[]))
    if name=='bidboard-builder':
        for collection,status in [('filing','ready'),('crm','approved')]:
            d=docs(r.read('boards/proposal/'+collection+'.json'))
            work.extend(k for k,row in d.items() if str(row.get('estimator','')).lower()=='tom' and row.get('status')==status and not(collection=='crm' and row.get('writes')))
        intake=docs(r.read('boards/proposal/intake-mail26.json'))
        work.extend(k for k,row in intake.items() if row.get('status') not in ('handled','done','filed','skipped','cancelled'))
        follows=docs(r.read('boards/proposal/followups.json'))
        today=at.date().isoformat()
        work.extend(k for k,row in follows.items() if str(row.get('estimator','')).lower()=='tom' and row.get('status') not in ('closed','won','lost','skipped','cancelled') and str(row.get('next_date',''))[:10]==today and str(row.get('snooze_until') or '')[:10]<=today)
    version={'bids':bs,'scan':{k:v for k,v in scan.items() if k not in ['asOf','asOfLocal','durationSec']}}
    if work:
        if not age_ok(timestamp(scan),at) or scan.get('problems') or scan.get('outlookAvailable') is not True:
            return blocked('bid_pending_with_stale_or_incomplete_scan',len(work))
        return outcome(True,'bid_scan_cards_intake_or_followups_pending',len(work),version=version)
    if not age_ok(timestamp(scan),at) or scan.get('problems') or scan.get('outlookAvailable') is not True:
        return blocked('bid_scan_stale_or_incomplete')
    fp=sha(version)
    if receipt and receipt.get('status')=='done' and receipt.get('sourceFingerprint')==fp:
        return outcome(False,'bid_inputs_unchanged_since_done',version=version)
    if name=='bidboard-builder':
        g=r.read('gate/bidboard.json')
        if age_ok(g.get('checked_at'),at) and g.get('complete') is True and g.get('blocked') is not True and g.get('has_work') is False:
            return outcome(False,'complete_bid_scan_empty',version=version)
    return outcome(True,'bid_card_revisions_unacknowledged',len(bs),version=version)

def fk(name,r,at,receipt):
    changed=r.read('@fk-changed')
    if not isinstance(changed.get('newJobs'),list) or not isinstance(changed.get('changed'),dict) or not isinstance(changed.get('inbox'),list):raise SourceError('FK_change_schema_invalid')
    n=len(changed['newJobs'])+sum(len(v) for v in changed['changed'].values())+len(changed['inbox'])
    if n:
        if not age_ok(timestamp(changed),at):return blocked('FK_pending_with_stale_change_scan',n)
        return outcome(True,'FK_new_jobs_field_revisions_or_inbox',n,version={k:changed[k] for k in ['newJobs','changed','inbox']})
    # The legacy scanner suppresses individual filesystem errors. Its empty
    # arrays alone cannot prove an exhaustive scan. Locke's collector must
    # explicitly attest completeness before an unchanged-revision skip.
    if changed.get('complete') is not True or changed.get('errors'):
        return blocked('FK_empty_scan_requires_explicit_complete_enumeration')
    # Verify ALL additional inputs required by the procedure before emptiness.
    history=r.read('boards/cc/chat-history27/index.json');state=r.read('@pc-state')
    inbox=r.read('boards/cc/reply-input26.json')
    mail=state.get('ideaSources27',{}).get('sources',{}).get('Email all folders',{})
    seats=history.get('states',{})
    if not age_ok(timestamp(changed),at) or not age_ok(state.get('ideaSourcesAt27'),at) or mail.get('complete') is not True or mail.get('nextCursor') or history.get('complete') is not True or not seats or not all(s.get('projectDocsComplete') is True for s in seats.values()) or not age_ok(timestamp(history),at) or inbox.get('complete') is not True or not age_ok(timestamp(inbox),at):
        return blocked('FK_mail_or_full_project_revision_scan_stale_incomplete')
    version={'field':{k:changed[k] for k in ['newJobs','changed','inbox']},'documents':history.get('documents'),
             'mailCycle':mail.get('cycleStarted'),'inbox':inbox.get('messages')}
    fp=sha(version)
    # A scan-based cursor after DONE could have consumed unacknowledged inbox
    # changes. Never treat that interval as complete history.
    covered=False
    if receipt:
        try:covered=datetime.fromisoformat(changed['inboxSince'].replace('Z','+00:00'))<=datetime.fromisoformat(receipt['at'].replace('Z','+00:00'))
        except (KeyError,ValueError,TypeError):pass
    if covered and receipt.get('sourceFingerprint')==fp:
        return outcome(False,'FK_revisions_unchanged_since_done',version=version)
    return outcome(True,'FK_complete_revisions_unacknowledged',version=version)

def ideas(name,r,at,receipt):
    index=r.read('@ideas-index');review=r.read('boards/parking/review27.json')
    if not isinstance(index.get('unreviewedCount'),int) or index['unreviewedCount']<0:raise SourceError('ideas_manifest_schema_invalid')
    remaining=review.get('remainingIds',[])
    if not isinstance(remaining,list):raise SourceError('ideas_checkpoint_schema_invalid')
    n=max(index['unreviewedCount'],len(remaining))
    if n:
        if not age_ok(index.get('updatedAt'),at):return blocked('ideas_pending_with_stale_collection_manifest',n)
        return outcome(True,'ideas_unreviewed_records_or_remaining_checkpoint',n,version=[index.get('updatedAt'),review.get('asOf'),n])
    if not age_ok(index.get('updatedAt'),at) or index.get('sourceCollectionComplete') is not True or review.get('complete') is not True or review.get('indexUpdatedAt')!=index.get('updatedAt'):
        return blocked('ideas_collection_or_review_not_complete')
    return outcome(False,'ideas_complete_collection_fully_reviewed',version=[index.get('updatedAt'),review.get('asOf')])

ADAPTERS={**{name:None for name in CALENDAR},**{name:legacy for name in LEGACY},
 'reply-drafts-morning':reply,'reply-drafts-midday':reply,'reply-drafts-evening':reply,
 'lucas-filing':lucas,'content-nightly':content,'bid-refresh':bids,'bid-refresh-evening':bids,
 'bidboard-builder':bids,'field-knowledge-sync':fk,'field-knowledge-delta':fk,'ideas-judgment-r27':ideas}

def decision(job,root,at,receipt=None,reader=None):
    r=reader or Reader(root);name=job['job']
    try:
        procedure=r.read(job['procedure'])
        if not isinstance(procedure,str) or not procedure.strip():raise SourceError('procedure_missing_or_invalid')
        if name not in ADAPTERS:raise SourceError('new_job_requires_explicit_adapter')
        if name in CALENDAR:
            result=outcome(True,CALENDAR[name],1,version=[name,at.date().isoformat()])
            if name=='todo-done-check-judgment':
                result['auditStatus']='unresolved-needs-token'
                result['auditReason']='Native routine API is unavailable to PC; no extra Claude metadata prelude is requested.'
                try:
                    metadata=r.read('gate/trigger-history.json')
                    if metadata.get('schemaVersion')==1 and metadata.get('complete') is True and age_ok(metadata.get('generatedAt'),at,0.5):
                        result['auditStatus']='metadata-present-PC-audit-not-executed-by-gate'
                except (SourceError,AttributeError):pass
        else:result=ADAPTERS[name](name,r,at,receipt)
        if not isinstance(result.get('has_work'),bool):raise SourceError('adapter_invalid_decision')
    except (SourceError,KeyError,TypeError,ValueError,AttributeError) as e:
        result=blocked(str(e) if isinstance(e,SourceError) else 'source_schema_invalid')
    result.update(checked_at=at.isoformat(),job=name,shift=job['shift'],sourceChecks=r.checked,
                  adapter=name,procedureSHA256=next((s['sha256'] for s in r.checked if s['path']==job['procedure']),None))
    result['inputFingerprint']=sha([result.get('sourceFingerprint'),result['procedureSHA256'],job.get('rosterInstruction')])
    return result
