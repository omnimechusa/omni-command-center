"""Repo-only PC gate candidate. No task launch, auth, network or live publisher.

Every JOB LIST entry receives a gate. Missing coverage remains fail-open. Changes
are compared to a DONE receipt, never consumed by polling. RAW27 is not read.
"""
from __future__ import annotations
import argparse
import copy
from datetime import datetime, timedelta
import hashlib
import json
from pathlib import Path
import re
import sys
from zoneinfo import ZoneInfo

sys.dont_write_bytecode = True
PT = ZoneInfo('America/Los_Angeles')
DAY = dict(zip(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], range(7)))
REPO = Path(__file__).resolve().parents[2]
SOURCE_ROOT = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
LEGACY = {'bidboard-builder':'bidboard', 'closeout-weekly':'closeout',
          'closeout-builder':'closeout', 'content-nightly':'content',
          'folder-manual-watch':'folder-sync', 'systems-review':'systems', 'pricer':'pricer'}
MANDATORY = {'permit-check','quarterly-financing','wrapup-mon-wed','wrapup-thu','wrapup-fri'}
# Fixed, bounded hints. They do not assert complete coverage of portals/mail/etc.
HINTS = {
 'field-knowledge-sync':['gate/fk-push-status.json'],
 'field-knowledge-delta':['gate/fk-push-status.json'],
 'todo-done-check-judgment':['assistant/todo-snapshot.json'],
 'reply-drafts-morning':['boards/cc/replyq-packets.json','boards/cc/reply-input26.json'],
 'reply-drafts-midday':['boards/cc/replyq-packets.json','boards/cc/reply-input26.json'],
 'reply-drafts-evening':['boards/cc/replyq-packets.json','boards/cc/reply-input26.json'],
 'permit-check':['permits/desk-data.json'],
 'sop-sync':['gate/project-docs/manifest26.json'],
 'pe-drift':['gate/project-docs/manifest26.json'],
 'bid-refresh':['boards/proposal/scan_plan.json'],
 'bid-refresh-evening':['boards/proposal/scan_plan.json'],
 'city-pages':['gate/project-docs/manifest26.json'],
 'lucas-filing':['gate/lucas-filing-status.json'],
 'site-check-chrome':['gate/project-docs/manifest26.json'],
 'tool-purchase':['gate/project-docs/manifest26.json'],
 'content-weekly':['gate/project-docs/manifest26.json'],
 # Deliberately no raw27/index, raw27 batches, phone database or recursive walks.
 'ideas-judgment-r27':['boards/parking/review27.json'],
}

def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False,
                                    separators=(',',':')).encode()).hexdigest()

def day_rule(rule):
    if rule == 'Jan/Apr/Jul/Oct 5th':
        return {'days':list(range(7)), 'months':[1,4,7,10], 'month_day':5}
    if '-' in rule:
        first,last=map(DAY.__getitem__, rule.split('-'))
        return {'days':[(first+n)%7 for n in range((last-first)%7+1)]}
    return {'days':[DAY[name] for name in rule.split('/')]}

def parse_rules(text, prior=None):
    markers=list(re.finditer(r'^=+\s*JOB LIST\b.*$',text,re.M))
    if not markers: raise ValueError('JOB LIST missing; retain last-good live plan')
    section=text[markers[-1].end():].split('NOT SCHEDULED',1)[0]
    previous={r['job']:r for r in (prior or {}).get('jobs',[])}
    aliases={'pe-drift':'proposal-drift-check','pricer':'pricer-judgment',
             'closeout-weekly':'closeout-check-builder','closeout-builder':'closeout-check-builder'}
    jobs=[]; shifts={}; shift=None; entry_count=0
    def add(name,rule,procedure,order,letter,suborder,original):
        old=previous.get(name) or previous.get(aliases.get(name,'')) or {}
        row={k:v for k,v in old.items() if k not in
             ['job','shift','days','months','month_day','procedure','anchor_rank','deadline','anchor_time']}
        row.update(job=name,shift=shift,procedure='gate/procedures/'+procedure,
                   order=order,suborder=(ord(letter)-ord('a')+1)*10+suborder if letter else suborder,
                   dayRule=rule,**day_rule(rule))
        # Lettered entries belong after their numbered parent, before next number.
        row['rosterLetter']=letter; row['rosterInstruction']=original
        row['gate']='fallback28/'+shift+'--'+name
        row['scheduled_work']=True  # Existing rules retained; gates are supplemental.
        jobs.append(row)
    for line in section.splitlines():
        heading=re.match(r'^(MORNING|MIDDAY|EVENING)\s*\((\d{1,2}):(\d{2})\s*(AM|PM)',line)
        if heading:
            shift=heading[1].lower();shifts[shift]=f'{int(heading[2])%12+(12 if heading[4]=="PM" else 0):02}:{int(heading[3]):02}'
            continue
        entry=re.match(r'^\s*(\d+)([a-z]?)\.\s+(.+)',line)
        if not entry: continue
        if not shift: raise ValueError('Entry before shift heading')
        entry_count+=1; order=int(entry[1]);letter=entry[2];body=entry[3]
        special=list(re.finditer(r'(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+FIRST\s+([a-z][a-z0-9-]+)\s*\(([a-z0-9-]+\.txt)',body))
        if special:
            for n,m in enumerate(special):add(m[2],m[1],m[3],order,letter,n,body)
            continue
        parts=re.split(r'\.{2,}',body,maxsplit=1)
        if len(parts)!=2:raise ValueError('Unrecognized numbered JOB LIST entry')
        header,tail=parts
        m=re.match(r'^(Jan/Apr/Jul/Oct\s+5th|(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:[-/](?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))*)\s+(?:FIRST\s+)?([a-z][a-z0-9-]+)(.*)$',header.strip())
        if not m:raise ValueError('Unrecognized JOB LIST day rule')
        rule=re.sub(r'\s+',' ',m[1]);names=[m[2]]
        following=re.search(r'\bthen\s+([a-z][a-z0-9-]+)',m[3])
        if following:names.append(following[1])
        procedures=list(dict.fromkeys(re.findall(r'([a-z][a-z0-9-]*\.txt)',tail)))
        if len(procedures)<len(names):raise ValueError('Procedure missing')
        for n,name in enumerate(names):add(name,rule,procedures[n],order,letter,n,body)
    if set(shifts)!={'morning','midday','evening'} or not jobs:raise ValueError('Incomplete JOB LIST')
    if len({(j['shift'],j['job']) for j in jobs})!=len(jobs):raise ValueError('Duplicate shift/job')
    return {**copy.deepcopy(prior or {}),'timezone':'America/Los_Angeles','shifts':shifts,
            'jobs':jobs,'jobListSource':'gate/procedures/shift-rules.txt#JOB-LIST',
            'jobListSHA256':hashlib.sha256(section.encode()).hexdigest(),
            'rulesSHA256':hashlib.sha256(text.encode()).hexdigest(),'numberedEntryCount':entry_count}

def applicable(job,at):
    return at.weekday() in job['days'] and (not job.get('months') or at.month in job['months']) and (not job.get('month_day') or at.day==job['month_day'])

def fresh(value,at):
    try:
        checked=datetime.fromisoformat(value.replace('Z','+00:00'))
        return checked.tzinfo is not None and timedelta(0)<=at-checked<timedelta(hours=2)
    except (ValueError,TypeError,AttributeError):return False

def key(job):return job['shift']+'--'+job['job']

def evaluate(job, observations, receipt, at, rules_hash, provisional=False):
    """Pure decision; polling does not advance or expire pending work.

    observation = {id, contentSHA256, checked_at, complete, coverageVerified,
                   has_work?}. Completeness cannot come from mtime/hash alone.
    Receipt must describe a DONE run's same-date exact input fingerprint.
    """
    base={'checked_at':at.isoformat(),'has_work':True,'items':[],
          'complete':False,'blocked':True,'job':job['job'],'shift':job['shift']}
    if provisional:return {**base,'reason':'next_day_gate_not_yet_checked'}
    if not observations or len({s.get('id') for s in observations})!=len(observations):
        return {**base,'reason':'sources_missing_or_duplicate'}
    good=all(s.get('id') and isinstance(s.get('contentSHA256'),str)
             and re.fullmatch(r'[a-f0-9]{64}',s['contentSHA256'])
             and s.get('complete') is True and s.get('coverageVerified') is True
             and fresh(s.get('checked_at'),at) for s in observations)
    fingerprint=digest({'job':key(job),'rules':rules_hash,
                        'sources':sorted((s['id'],s.get('contentSHA256')) for s in observations)})
    base.update(inputFingerprint=fingerprint,sourceCount=len(observations))
    if not good:return {**base,'reason':'source_missing_stale_incomplete_or_unproven'}
    base.update(complete=True,blocked=False)
    if job['job'] in MANDATORY:return {**base,'reason':'mandatory_calendar_work'}
    if any(s.get('has_work') is True for s in observations):
        return {**base,'reason':'source_reports_pending_work'}
    acknowledged=bool(receipt and receipt.get('status')=='done'
       and receipt.get('date')==at.astimezone(PT).date().isoformat()
       and receipt.get('jobKey')==key(job) and receipt.get('inputFingerprint')==fingerprint)
    return {**base,'has_work':not acknowledged,
            'reason':'inputs_unchanged_since_done' if acknowledged else 'inputs_changed_or_unacknowledged',
            'items':[] if acknowledged else [{'kind':'inputs_changed_or_unacknowledged','id':key(job),'version':fingerprint}]}

def bounded_file(root, relative, at, gate=False):
    """Only fixed small files; no recursion, phone DB, RAW27, imports or auth."""
    if 'raw27' in relative.lower() or '..' in Path(relative).parts or Path(relative).is_absolute():
        raise ValueError('unsafe_source_path')
    p=root/relative
    result={'id':relative,'checked_at':at.isoformat(),'complete':False,'coverageVerified':False}
    try:
        before=p.stat()
        if before.st_size>2_000_000:return {**result,'reason':'bounded_input_too_large'}
        # Offline/recall-on-open files are not hydrated by this candidate.
        if getattr(before,'st_file_attributes',0)&(0x1000|0x40000|0x400000):
            return {**result,'reason':'source_not_resident'}
        raw=p.read_bytes();after=p.stat()
        if (before.st_mtime_ns,before.st_size)!=(after.st_mtime_ns,after.st_size):
            return {**result,'reason':'source_changed_during_read'}
        result['contentSHA256']=hashlib.sha256(raw).hexdigest()
        if relative.startswith('gate/procedures/'):
            return {**result,'complete':True,'coverageVerified':True}
        data=json.loads(raw.decode('utf-8-sig'))
        if gate and isinstance(data,dict):
            # Separate source check time from exact work payload; do not ignore
            # arbitrary business timestamps or fingerprint only an item cap.
            result.update(checked_at=data.get('checked_at'),
                          complete=data.get('complete') is True and data.get('blocked') is not True,
                          coverageVerified=isinstance(data.get('has_work'),bool),has_work=data.get('has_work'))
            result['contentSHA256']=digest({k:v for k,v in data.items() if k!='checked_at'})
        else:result['reason']='hint_is_not_complete_authoritative_coverage'
        return result
    except (OSError,ValueError,UnicodeError):return {**result,'reason':'source_missing_or_unreadable'}

def collect(job,root,at):
    rows=[bounded_file(root,job['procedure'],at)]
    if job['job'] in LEGACY:
        rows.append(bounded_file(root,'gate/'+LEGACY[job['job']]+'.json',at,gate=True))
    else:
        rows.extend(bounded_file(root,p,at) for p in HINTS.get(job['job'],[]))
        rows.append({'id':'unverified-full-coverage/'+key(job),'complete':False,
                     'coverageVerified':False,'reason':'external_or_judgment_inputs_not_fully_proven'})
    return rows

def plan(config,at,gates):
    at=at.astimezone(PT);jobs=[]
    for job in config['jobs']:
        if not applicable(job,at):continue
        g=gates.get(key(job),{})
        valid=fresh(g.get('checked_at'),at) and g.get('complete') is True and g.get('blocked') is not True
        items=g.get('items',[]) if isinstance(g.get('items'),list) else []
        value={'has_work':not(valid and g.get('has_work') is False),
               'blocked':not valid,'items':items,
               'reason':'fresh_complete_empty' if valid and g.get('has_work') is False else 'work_or_fail_open',
               'source_checked_at':g.get('checked_at'),'item_count':g.get('item_count',len(items)),
               'truncated':g.get('truncated',False)}
        jobs.append({**job,**value,'job':job['job'],'shift':job['shift'],'anchor_time':job.get('anchor_time')})
    jobs.sort(key=lambda j:([*config['shifts']].index(j['shift']),j['order'],j['rosterLetter'],j['suborder'],j['job']))
    return {'date':at.date().isoformat(),'checked_at':at.isoformat(),'timezone':config['timezone'],
            'shifts':config['shifts'],'jobs':jobs,'jobListSource':config['jobListSource'],'jobListSHA256':config['jobListSHA256']}

def candidate(config,root,checked_at,dates,receipts=None):
    from fallback_sources28 import decision
    receipts=receipts or {};gates={};coverage=[]
    for job in config['jobs']:
        receipt=receipts.get(key(job))
        if receipt and (receipt.get('status')!='done' or receipt.get('date')!=checked_at.astimezone(PT).date().isoformat() or receipt.get('jobKey')!=key(job)):
            receipt=None
        gate=decision(job,root,checked_at,receipt)
        gate['rulesSHA256']=config['rulesSHA256']
        gate['inputFingerprint']=digest([gate['inputFingerprint'],config['rulesSHA256']])
        if receipt and receipt.get('rulesSHA256')!=config['rulesSHA256']:
            gate.update(has_work=True,reason='rules_changed_since_done')
        elif receipt and gate['has_work'] is False and receipt.get('inputFingerprint')!=gate['inputFingerprint']:
            gate.update(has_work=True,reason='inputs_or_procedure_changed_since_done')
        gates[key(job)]=gate
        coverage.append({'jobKey':key(job),'procedure':job['procedure'],'dayRule':job['dayRule'],
                         'sources':gate['sourceChecks'],'adapter':gate['adapter'],
                         'decision':gate['reason']})
    plans={}
    for date in dates:
        reference=datetime.combine(datetime.fromisoformat(date).date(),checked_at.astimezone(PT).timetz())
        # A future calendar preview must not attest future source freshness.
        preview=reference.date()!=checked_at.astimezone(PT).date()
        dated={key(j):evaluate(j,[],None,checked_at,config['rulesSHA256'],provisional=True) for j in config['jobs']} if preview else gates
        value=plan(config,reference,dated)
        value['checked_at']=checked_at.isoformat();value['provisional']=preview
        plans[date]=value
    return {'mode':'repo-code-only','checked_at':checked_at.isoformat(),'rulesSHA256':config['rulesSHA256'],
            'rosterCount':len(config['jobs']),'numberedEntryCount':config['numberedEntryCount'],
            'coverage':coverage,'gates':gates,'dayplans':plans,
            'livePublication':False,'tasksChanged':False,'claudeTriggered':False}

def prepare_publication(config,root,checked_at,receipts=None):
    """Build bounded legacy-path artifacts for the EXISTING task's future writer.

    Pure preparation/read only: no directory creation, state advancement,
    journal update, atomic write, API or Claude/task launch occurs here.
    Main can review this returned map before wiring its existing atomic writer.
    """
    today=checked_at.astimezone(PT).date()
    dates=[today.isoformat(),(today+timedelta(days=1)).isoformat()]
    prepared=candidate(config,root,checked_at,dates,receipts)
    current=copy.deepcopy(prepared['dayplans'][dates[0]])
    future=copy.deepcopy(prepared['dayplans'][dates[1]])
    future['generatedAt']=checked_at.isoformat()
    encoded=json.dumps(future,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
    current.update(generatedAt=checked_at.isoformat(),nextDayPlan={
        'date':dates[1],'path':'gate/dayplans/'+dates[1]+'.json',
        'generatedAt':checked_at.isoformat(),'provisional':True,
        'contentSHA256':hashlib.sha256(encoded).hexdigest()})
    artifacts={'gate/fallback28/'+k+'.json':v for k,v in prepared['gates'].items()}
    artifacts.update({'gate/dayplans/'+dates[0]+'.json':current,
                      'gate/dayplans/'+dates[1]+'.json':future,'gate/dayplan.json':current})
    return {'artifacts':artifacts,'coverage':prepared['coverage'],
            'livePublication':False,'receiptsModified':False}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    target=args.output.resolve();allowed=(Path(__file__).parent/'evidence-fallback28').resolve()
    if not target.is_relative_to(allowed):raise ValueError('Output must stay under repo tools/pc28/evidence-fallback28')
    # No selectable live source root or task/job invocation arguments.
    text=(SOURCE_ROOT/'gate/procedures/shift-rules.txt').read_text(encoding='utf-8-sig')
    config=parse_rules(text,json.loads(Path('C:/OmniAgent/shifts/shifts-config.json').read_text()))
    at=datetime.now(PT)
    result=candidate(config,SOURCE_ROOT,at,['2026-12-16','2026-12-17','2026-12-23'])
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'path':str(target),'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),
                      'rosterCount':len(config['jobs']),'livePublication':False}))

if __name__=='__main__':main()
