"""Certified PC slot routing, distinct from source work and journal claims.

Delegation is a dayplan/LOCAL ledger fact, never a fake START. Only the existing
consumer owns actual claims. Disabled/unproved tasks cannot acquire delegation.
"""
import copy
from datetime import datetime,timedelta
import hashlib
import importlib
import json
from pathlib import Path
import re
import subprocess
import sys
from zoneinfo import ZoneInfo
PT=ZoneInfo('America/Los_Angeles')
RUNNER=Path('C:/OmniAgent/runner')
LEDGER=Path('C:/OmniAgent/shifts/pc-delegations28.json')
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
SLOTS={'reply-drafts':{'morning':'05:40','midday':'12:55','evening':'19:05'},
 'field-knowledge-delta':{'midday':'12:55','evening':'19:05'},'lucas-filing':{'evening':'19:10'},
 'todo-done-check-judgment':{'morning':'05:45'},'ideas-judgment-r27':{'evening':'19:15'}}

def consumer():
    path=str(RUNNER/'src')
    if path not in sys.path:sys.path.insert(0,path)
    return importlib.import_module('consumer28')

def canonical(name):
    if name.startswith('reply-drafts-'):return 'reply-drafts'
    return {'todo-done-check':'todo-done-check-judgment','lucas-filing-backstop':'lucas-filing'}.get(name,name)

def healthy_pc(row,entry,now):
    if not row or row.get('owner')!='pc-codex' or row.get('status') not in ('started','claimed'):return False
    try:
        beat=datetime.fromisoformat((row.get('heartbeatAt') or row['at']).replace('Z','+00:00'))
        lease=datetime.fromisoformat(row['leaseUntil'].replace('Z','+00:00'))
        if row.get('overallDeadline'):
            deadline=datetime.fromisoformat(row['overallDeadline'].replace('Z','+00:00'))
            if not row.get('claimId'):return False
            if row['status']=='claimed':
                if type(row.get('completedProgressSequence')) is not int or row['completedProgressSequence']<1:return False
                if not re.fullmatch('[0-9a-f]{64}',row.get('completedProgressDigest') or ''):return False
                if row.get('completedWorkKind') not in ('completed-source','validated-result','completed-unit'):return False
            # PC adapter enforces exact server job/runtime and Scheduler limits.
            # Central must not revoke a valid progress-renewed 2h/4h/6h claim.
            return (beat<=now<lease<=deadline and timedelta(0)<lease-beat<=timedelta(seconds=900)
                and timedelta(0)<deadline-beat<=timedelta(seconds=21600))
        if row.get('overallDeadline'):
            deadline=datetime.fromisoformat(row['overallDeadline'].replace('Z','+00:00'))
            if not row.get('claimId'):return False
            if row['status']=='claimed':
                if type(row.get('completedProgressSequence')) is not int or row['completedProgressSequence']<1:return False
                if not re.fullmatch('[0-9a-f]{64}',row.get('completedProgressDigest') or ''):return False
                if row.get('completedWorkKind') not in ('completed-source','validated-result','completed-unit'):return False
            # PC adapter independently enforces its exact per-job runtime and
            # actual Scheduler limit before claim; renewable leases are <=900s.
            # No2min heartbeat fiction or slot-relative30min overall ceiling.
            return (beat<=now<lease<=deadline and timedelta(0)<lease-beat<=timedelta(seconds=900)
                and timedelta(0)<deadline-beat<=timedelta(seconds=21600))
        ceiling=datetime.fromisoformat(entry['slotAt'])+timedelta(minutes=30)
        return timedelta(0)<=now-beat<timedelta(minutes=2) and now<lease<=ceiling
    except (KeyError,ValueError,TypeError):return False

def load_json(path,limit=2_000_000):
    p=Path(path)
    if p.stat().st_size>limit:raise ValueError('slot_metadata_too_large')
    return json.loads(p.read_text(encoding='utf-8-sig'))

def release_readiness(job,proof,check=None):
    """Actual read-only release check, never claim/start/model/handoff writes."""
    if job['name']!='reply-drafts':return None
    try:
        if proof.get('clientReleaseGate')!=job.get('releaseGate'):
            return {'allowed':False,'reason':'release_gate_does_not_match_qualification'}
        if check is None:
            consumer()  # Install the existing runner import path only.
            check=importlib.import_module('reply_release28').check_release
        result=check(job.get('releaseGate'))
        if not isinstance(result,dict):raise ValueError('invalid_release_readiness')
        return result
    except Exception as error:
        return {'allowed':False,'reason':'release_readiness_unavailable_'+type(error).__name__}

def release_closed(name,admission):
    return name=='reply-drafts' and (admission.get('releaseReadiness') or {}).get('allowed') is not True

def snapshot(release_check=None):
    """Read normal task metadata and the runner's EXISTING admission proof."""
    script=r'''$rows=@(Get-ScheduledTask|Where-Object{$_.TaskName -like 'Omni Codex *'}|ForEach-Object{$t=$_;$jobMatch=[regex]::Match([string]$t.Actions[0].Arguments,'(?i)(?:^|\s)-Job\s+([a-z0-9-]+)(?:\s|$)');[pscustomobject]@{name=[string]$t.TaskName;enabled=[bool]$t.Settings.Enabled;times=@($t.Triggers|Where-Object{$_.Enabled}|ForEach-Object{([datetime]$_.StartBoundary).ToString('HH:mm')});actionCount=@($t.Actions).Count;runnerJob=$jobMatch.Groups[1].Value;runnerAction=@($t.Actions|Where-Object{$_.Arguments -like '*C:\OmniAgent\runner\run_job.ps1*'}).Count -gt 0}});ConvertTo-Json -InputObject $rows -Depth 3 -Compress'''
    try:
        config=load_json(RUNNER/'jobs.json')
        p=subprocess.run(['powershell','-NoProfile','-Command',script],capture_output=True,text=True,timeout=20)
        if p.returncode:raise ValueError('task_metadata_unavailable')
        tasks={t['name']:t for t in json.loads(p.stdout)}
        result={}
        for job in config['jobs']:
            name=canonical(job['journalJob']);task=tasks.get('Omni Codex '+job['name'],{})
            eligible=job.get('enabled') is True and task.get('enabled') is True and task.get('runnerAction') is True and task.get('runnerJob')==job['name'] and task.get('actionCount')==1 and not job.get('blockers') and bool(job.get('approvedModel'))
            reason='disabled_or_unapproved_PC_job';proof={}
            if eligible:
                try:proof=load_json(RUNNER/'proofs'/(job['name']+'.json'))
                except (OSError,ValueError):pass
                eligible=all(proof.get(k) is True for k in ['substanceMatch','qualityAcceptance','realInputsReviewed']) and proof.get('job')==job['name'] and proof.get('model')==job['approvedModel'] and bool(proof.get('sourceHashes')) and set(task.get('times',[]))==set(job['times'])
                reason='certified_enabled' if eligible else 'PC_substance_model_or_schedule_not_certified'
            certified=bool(eligible);readiness=release_readiness(job,proof,release_check) if eligible else None
            if readiness is not None and readiness.get('allowed') is not True:
                eligible=False;reason='PC_release_not_ready:'+readiness.get('reason','closed')
            result[name]={'eligible':bool(eligible),'certifiedEnabled':certified,'releaseReadiness':readiness,'reason':reason,'job':job['name'],
              'task':'Omni Codex '+job['name'],'slots':SLOTS.get(name,{}),
              'graceMinutes':min(30,max(1,int(job.get('fallbackGraceMinutes',10)))),
              'certificateSHA256':hashlib.sha256(json.dumps(proof,sort_keys=True).encode()).hexdigest() if eligible else None}
        return result
    except (OSError,ValueError,KeyError,TypeError,subprocess.TimeoutExpired):return {}

def routing(plan,policy,ledger,document,now,pc=None):
    """Pure overlay. has_work stays truthful; claude_has_work is separate routing."""
    pc=pc or consumer();out=copy.deepcopy(plan);next_ledger=copy.deepcopy(ledger);policy=copy.deepcopy(policy)
    for name,admission in policy.items():
        if release_closed(name,admission):
            admission.update(eligible=False,reason='PC_release_not_ready:'+str((admission.get('releaseReadiness') or {}).get('reason','readiness_not_verified')))
    entries=next_ledger.setdefault('occurrences',{});recoveries=[];deferred=[]
    for job in out['jobs']:
        name=canonical(job['job']);admission=policy.get(name,{})
        if name=='reply-drafts' and name in policy and release_closed(name,admission):
            for stale in ['delegatedOccurrence','pcSlot','pcGraceUntil']:job.pop(stale,None)
            job.update(claude_has_work=job.get('has_work',True) is not False,dispatchState='PC-release-blocked-Claude-eligible',
                       pcReleaseReadiness=admission.get('releaseReadiness'))
            continue
        if not admission.get('eligible') or job['shift'] not in admission.get('slots',{}):continue
        if name=='reply-drafts':job['pcReleaseReadiness']=admission.get('releaseReadiness')
        slot=admission['slots'][job['shift']]
        # Match the current original PT occurrence, never an invented future day.
        when=datetime.fromisoformat(out['date']+'T'+slot).replace(tzinfo=PT)
        key=out['date']+'|'+name+'|'+slot
        enabled_at=admission.get('enabledAt')
        if key not in entries and when<(datetime.fromisoformat(enabled_at.replace('Z','+00:00')) if enabled_at else now):
            continue  # Never invent a missed PC slot before real enable/observation.
        entries.setdefault(key,{'occurrence':key,'job':job['job'],'canonicalJob':name,
             'date':out['date'],'shift':job['shift'],'slot':slot,'slotAt':when.isoformat(),
             'graceUntil':(when+timedelta(minutes=admission['graceMinutes'])).isoformat(),
             'certificateSHA256':admission['certificateSHA256'],'delegatedAt':now.isoformat(),
             'procedure':job['procedure'],'recordType':'routing-only-not-a-claim'})
        entry=entries[key];row=pc.latest(document,key)
        job.update(delegatedOccurrence=key,pcSlot=slot,pcGraceUntil=entry['graceUntil'])
        if row and row.get('owner')=='claude':continue
        if row and row.get('status')=='done' and row.get('owner')=='pc-codex' and row.get('liveVerified') is True:
            job.update(claude_has_work=False,dispatchState='delegated-PC-complete');continue
        if now<datetime.fromisoformat(entry['graceUntil']):
            job.update(claude_has_work=False,dispatchState='delegated-awaiting-PC')
            deferred.append(key)
        elif healthy_pc(row,entry,now):
            job.update(claude_has_work=False,dispatchState='delegated-PC-working')
        else:
            # The ordinary alias must not steal the original recovery occurrence.
            job.update(claude_has_work=False,dispatchState='delegated-PC-recovery-handoff')
    for key,entry in entries.items():
        if datetime.fromisoformat(entry['graceUntil'])>now:continue
        row=pc.latest(document,key)
        if entry['canonicalJob'] in policy and release_closed(entry['canonicalJob'],policy[entry['canonicalJob']]) and not row:continue
        if row and row.get('owner')=='claude':continue  # started/done/failed: no replay
        if row and row.get('status')=='done' and row.get('liveVerified') is True:continue
        if healthy_pc(row,entry,now):continue
        # No heartbeat/terminal success after slot+grace is a real recovery fact.
        recoveries.append({'job':'pc-handoff:'+key,'occurrence':key,
            'procedure':entry['procedure'],'reason':'PC_failed_or_missing_verified_completion_after_grace',
            'slotAt':entry['slotAt'],'graceUntil':entry['graceUntil']})
    out['pcHandoffs']=recoveries
    out['pcDeferredOccurrences']=deferred
    shared_routing={'version':1,'jobs':{}}
    for name,admission in policy.items():
        if not admission.get('eligible') or release_closed(name,admission):continue
        known=[e for e in entries.values() if e['canonicalJob']==name]
        if not known:continue
        enabled=admission.get('enabledAt') or min(e['delegatedAt'] for e in known)
        shared_routing['jobs'][name]={'enabled':True,'certified':True,
             'proofSha256':admission['certificateSHA256'],'enabledAt':enabled,
             'graceSeconds':admission['graceMinutes']*60}
    out['pcRouting28']=shared_routing
    out['pcDelegationPolicy']={k:{f:v for f,v in value.items() if f in ['eligible','certifiedEnabled','releaseReadiness','reason','task','slots','graceMinutes','certificateSHA256']} for k,value in policy.items()}
    out['pcDelegationRouting']='has_work is source work; claude_has_work=false with delegated state waits for certified PC only; no journal claim created'
    return out,next_ledger

def prepare(plan,root,document,now,policy=None,ledger=None,pc=None):
    if policy is None:policy=snapshot() if Path(root).resolve()==CO.resolve() else {}
    policy=copy.deepcopy(policy)
    owner_path=Path(root)/'gate/pc-codex-routing.json'
    if owner_path.exists():
        try:
            owner=load_json(owner_path)
            for name,entry in owner.get('jobs',{}).items():
                if name not in policy:continue
                if not entry.get('enabled') or not entry.get('certified'):
                    policy[name]['eligible']=False;policy[name]['reason']='owner_routing_disabled_or_uncertified';continue
                if not re.fullmatch(r'[a-fA-F0-9]{64}',entry.get('proofSha256','')):
                    policy[name]['eligible']=False;continue
                stamp=datetime.fromisoformat(entry['enabledAt'].replace('Z','+00:00'))
                if stamp.tzinfo is None:raise ValueError('enabledAt_requires_timezone')
                grace=int(entry.get('graceSeconds',300))
                if not 30<=grace<=1800:raise ValueError('invalid_grace')
                policy[name].update(enabledAt=stamp.isoformat(),graceMinutes=grace/60)
        except (OSError,ValueError,TypeError,KeyError):policy={}
    if ledger is None:
        try:ledger=load_json(LEDGER)
        except FileNotFoundError:ledger={'occurrences':{}}
        except (OSError,ValueError):
            result=copy.deepcopy(plan);result['pcDelegationError']='ledger_unreadable_no_new_delegation'
            return result,None
    if not isinstance(ledger,dict) or not isinstance(ledger.get('occurrences'),dict):
        result=copy.deepcopy(plan);result['pcDelegationError']='ledger_invalid_no_new_delegation'
        return result,None
    return routing(plan,policy,ledger,document,now,pc)

def remaining(plan,document,shift,pc=None,shared_remaining=None):
    pc=pc or consumer();now=datetime.fromisoformat(plan['checked_at'])
    # Re-use Locke's occurrence/no-replay semantics; filter routing, not source.
    ordinary=copy.deepcopy(plan)
    ordinary['jobs']=[]
    for job in plan['jobs']:
        if job.get('claude_has_work') is False:continue
        key=pc.occurrence(job['job'],plan['date'],shift=job['shift'],at=now)
        row=pc.latest(document,key)
        if row and row.get('owner','claude')=='claude' and row.get('status') in ('started','claimed','done','failed','handoff_claimed'):continue
        if row and row.get('owner')=='pc-codex' and row.get('status') in ('failed','handoff'):continue
        ordinary['jobs'].append(job)
    pending=(shared_remaining or pc.remaining_jobs)(ordinary,document,shift,plan.get('pcRouting28'))
    deferred={'pc-handoff:'+k for k in plan.get('pcDeferredOccurrences',[])}
    pending=[p for p in pending if p not in deferred]
    for entry in plan.get('pcHandoffs',[]):
        row=pc.latest(document,entry['occurrence'])
        if row and row.get('owner')=='claude':continue
        if entry['job'] not in pending:pending.append(entry['job'])
    return pending

def claim_handoff_observation(path,job,plan,now,pc=None,update=None):
    """At actual Claude START only, record a missed-PC fact, never a fake START.

    The shared consumer then claims the SAME original occurrence. This invalidates
    late PC write authority through the existing latest-event protocol.
    """
    pc=pc or consumer()
    entry=next((e for e in plan.get('pcHandoffs',[]) if e['job']==job),None)
    if not entry:raise ValueError('PC_handoff_not_eligible')
    if update is None:
        module=importlib.import_module('storage');update=module.update
    def observe(document):
        row=pc.latest(document,entry['occurrence'])
        if row and row.get('owner')=='claude':return
        if healthy_pc(row,entry,now):return
        if row and (row.get('status') in ('handoff','failed') or row.get('status')=='done' and row.get('liveVerified') is True):return
        pc.append_row(document,{'date':now.astimezone(PT).date().isoformat(),
             'scheduledDate':entry['occurrence'].split('|')[0],
             'job':entry['occurrence'].split('|')[1],'occurrence':entry['occurrence'],
             'owner':'pc-codex','shift':'pc-codex','status':'handoff','at':now.isoformat(),
             'reason':entry['reason'],'observationOnly':True})
    update(path,observe)

def journal_action(args,plan,config,journal_path,reference,read,gate_dir,log,home):
    """Locke's shared first-claim handler plus truthful fingerprint binding."""
    pc=consumer();storage=importlib.import_module('storage')
    document=read(journal_path) if Path(journal_path).exists() else {}
    expected={j['job'] for j in plan['jobs'] if j['shift']==args.shift}
    expected.update(e['job'] for e in plan.get('pcHandoffs',[]))
    completion=bool(args.job and args.job.startswith('pc-handoff:') and args.phase in ('done','failed'))
    if args.phase!='end' and args.job not in expected and not completion:raise ValueError('job_not_due_in_this_shift')
    if args.dry_run:
        print('WOULD use shared first-claim journal; no claim or handoff created');return 0
    if args.phase=='end':
        def ended(doc):
            pc.dispatch_state(doc,plan['date'],args.shift).update(status='ended',ended_at=reference.isoformat())
            pc.append_row(doc,{'shift':args.shift,'status':'ended','date':plan['date'],
                              'at':reference.isoformat(),'unstarted':remaining(plan,doc,args.shift,pc)})
        storage.update(journal_path,ended);return 0
    if args.phase=='started':
        if args.job.startswith('pc-handoff:'):
            claim_handoff_observation(journal_path,args.job,plan,reference,pc,storage.update)
        else:
            row=next(j for j in plan['jobs'] if j['job']==args.job and j['shift']==args.shift)
            if row.get('claude_has_work') is False:
                print(json.dumps({'claimed':False,'reason':row['dispatchState'],
                                  'occurrence':row.get('delegatedOccurrence')}));return 3
            key=pc.occurrence(args.job,plan['date'],shift=args.shift,at=reference)
            previous=pc.latest(document,key)
            if previous and previous.get('owner','claude')=='claude' and previous.get('status') in ('done','failed'):
                print(json.dumps({'claimed':False,'reason':'completed_or_failed_Claude_job_no_replay','occurrence':key}));return 3
        bound={}
        if not args.job.startswith('pc-handoff:'):
            from fallback_integration28 import bind_start
            bound=bind_start({},args.job,args.shift,config,gate_dir,reference,read)
        claim=pc.claim_occurrence(journal_path,args.job,plan['date'],'claude',shift=args.shift,
                                 now=reference,lease_seconds=900,routing=plan.get('pcRouting28'),gate_context=bound)
        print(json.dumps(claim));return 0 if claim['claimed'] else 3
    key=pc.occurrence(args.job,plan['date'],shift=args.shift,at=reference)
    prior=pc.latest(document,key);claim_id=getattr(args,'claim_id',None)
    if not claim_id or not prior or prior.get('claimId')!=claim_id:raise ValueError('job_requires_returned_claim_id_before_completion')
    reason=re.sub(r'(?i)(Bearer\s+\S+|sessionKey=\S+|sk-ant-\S+)','[redacted]',args.reason or '')
    pc.finish_occurrence(journal_path,{'occurrence':key,'claimId':claim_id},'claude',args.phase,reason,reference)
    return 0
