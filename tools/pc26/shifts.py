"""One dayplan from the existing gates, durable job journal, one remainder-only retry."""
import sys
sys.dont_write_bytecode=True
import argparse,importlib.util,json,re
from datetime import datetime,timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
from runtime21 import AGENT,OUTPUT,AuthExpired,atomic,env,fail,lock,log,read,stamp

HOME=AGENT/'shifts'
PT=ZoneInfo('America/Los_Angeles')
CONFIG=Path(__file__).with_name('shifts-config.json')

def gate_status(path,reference):
 try:g=read(path)
 except (OSError,ValueError):return {'has_work':True,'items':[],'reason':'missing_or_unreadable','blocked':True}
 if not isinstance(g,dict):return {'has_work':True,'items':[],'reason':'invalid_gate','blocked':True}
 items=g.get('items',[])
 if not isinstance(items,list):items=[]
 try:
  checked=datetime.fromisoformat(g['checked_at'].replace('Z','+00:00'))
  fresh=checked.tzinfo is not None and timedelta(0)<=reference-checked<timedelta(hours=2)
 except (KeyError,ValueError,TypeError,AttributeError):fresh=False
 empty=fresh and g.get('complete') is True and g.get('blocked') is not True and g.get('has_work') is False
 return {'has_work':not empty,'items':items,'reason':'fresh_complete_empty' if empty else 'work_or_fail_open',
         'blocked':not fresh or g.get('blocked') is True or g.get('complete') is not True,
         'source_checked_at':g.get('checked_at'),'item_count':g.get('item_count',len(items)),'truncated':g.get('truncated',False)}

def make_plan(config,reference,gate_dir):
 jobs=[]
 for job in config['jobs']:
  from shift_rules26 import applicable
  if not applicable(job,reference):continue
  if job.get('gate'):value=gate_status(gate_dir/(job['gate']+'.json'),reference)
  elif job.get('scheduled_work') is True:value={'has_work':True,'items':[],'reason':'scheduled_work_due','blocked':False}
  else:raise ValueError('job_requires_existing_gate_or_explicit_scheduled_work')
  jobs.append({**job,**value,'anchor_time':job.get('anchor_time')})
 jobs.sort(key=lambda j:([*config['shifts']].index(j['shift']),j.get('order',j.get('anchor_rank',2)),j.get('suborder',0),j.get('deadline','99:99'),j['job']))
 return {'date':reference.date().isoformat(),'checked_at':reference.isoformat(),'timezone':config['timezone'],'shifts':config['shifts'],'jobs':jobs,'jobListSource':config.get('jobListSource'),'jobListSHA256':config.get('jobListSHA256')}

def remaining(plan,journal,shift):
 events=journal.get('days',{}).get(plan['date'],{}).get(shift,{})
 return [job['job'] for job in plan['jobs'] if job['shift']==shift and job['has_work'] and not events.get('jobs',{}).get(job['job'])]

def dispatch(plan,journal,shift,settings,retry=False,dry=False):
 day=journal.setdefault('days',{}).setdefault(plan['date'],{})
 state=day.setdefault(shift,{'attempts':0,'jobs':{}})
 pending=remaining(plan,journal,shift)
 if not pending:return 'skipped_empty',[]
 reference=datetime.fromisoformat(plan['checked_at']).astimezone(PT)
 hour,minute=map(int,plan['shifts'][shift].split(':'))
 if (reference.hour,reference.minute)<(hour,minute):return 'not_due_before_shift_anchor',pending
 attempts=state.get('attempts',0)
 if retry:
  if state.get('status')!='ended':return 'not_ended_no_refire',pending
  if attempts!=1:return 'retry_already_used_or_no_initial_run',pending
 elif attempts:return 'already_attempted',pending
 if dry:return 'WOULD fire '+('one remainder retry' if retry else 'initial shift'),pending
 trigger=settings.get(shift.upper()+'_TRIGGER_ID')
 if not trigger or not settings.get('OMNI_CC_TCM_ROUTINE_TOKEN'):raise AuthExpired()
 if not re.fullmatch(r'trig_[A-Za-z0-9]+',trigger):raise ValueError('invalid_shift_trigger')
 state.update(attempts=attempts+1,status='fire_intent',pending=pending,attempted_at=stamp())
 return 'fire_intent',pending

def fire_existing(shift,pending,settings,date):
 # Reuse Round 20's transport; do not run its jobs or modify its configuration.
 directory=AGENT/'gatedispatch';sys.path.insert(0,str(directory))
 spec=importlib.util.spec_from_file_location('round20_fire_transport',directory/'dispatch.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
 module.fire(settings[shift.upper()+'_TRIGGER_ID'],
  f'{shift} shift {date}: process only these jobs in order: '+', '.join(pending)+'. Read gate/dayplan.json and shift-journal.json. Record each job independently; continue after a failure. Finish with an ended journal entry. Never redo completed, failed or already-started jobs.',
  settings,date+':'+shift)

def run(args):
 reference=datetime.fromisoformat(args.at) if args.at else datetime.now(PT)
 if reference.tzinfo is None:raise ValueError('reference_time_requires_timezone')
 reference=reference.astimezone(PT)
 if args.at and not args.dry_run and args.action in ('dispatch','retry'):raise ValueError('dispatch_time_override_is_dry_run_only')
 from shift_rules26 import parse as parse_job_list26
 rules=OUTPUT/'gate/procedures/shift-rules.txt'
 config=parse_job_list26(rules.read_text(encoding='utf-8-sig'),read(CONFIG))
 out=args.output_dir or OUTPUT/'gate'
 with lock(HOME,args.dry_run):
  plan=make_plan(config,reference,args.gate_dir or OUTPUT/'gate')
  if args.action=='plan':
   if args.dry_run:print('WOULD write '+str(out/'dayplan.json')+'\n'+json.dumps(plan,indent=2))
   else:
    from project_docs26 import run as mirror_runbooks26
    try:
     receipt=mirror_runbooks26(OUTPUT)
     plan['projectDocs26']={'ok':receipt['ok'],'skipped':receipt.get('skipped'),'manifest':'gate/project-docs/manifest26.json'}
    except Exception as error:
     plan['projectDocs26']={'ok':False,'error':type(error).__name__,'manifest':'gate/project-docs/manifest26.json'}
    from dayplan26 import publish as publish_dayplans26
    plan,future=publish_dayplans26(plan,config,reference,args.gate_dir or OUTPUT/'gate',out,make_plan,atomic)
    log(HOME,f'dayplan {plan["date"]}; {len(plan["jobs"])} jobs; next-day rules {future["date"]} staged provisionally; existing gates reused')
   return 0
  journal_path=out/'shift-journal.json'
  journal=read(journal_path) if journal_path.exists() else {'days':{}}
  if args.action=='journal':
   if args.phase is None or args.shift is None:raise ValueError('journal_requires_shift_and_phase')
   expected={j['job'] for j in plan['jobs'] if j['shift']==args.shift}
   if args.phase!='end' and args.job not in expected:raise ValueError('job_not_due_in_this_shift')
   state=journal.setdefault('days',{}).setdefault(plan['date'],{}).setdefault(args.shift,{'attempts':0,'jobs':{}})
   if args.phase=='end':state.update(status='ended',ended_at=stamp())
   else:
    prior=state['jobs'].get(args.job,{})
    if prior.get('status') in ('done','failed'):raise ValueError('completed_or_failed_job_is_immutable')
    if args.phase in ('done','failed') and prior.get('status')!='started':raise ValueError('job_must_be_started_before_completion')
    reason=re.sub(r'(?i)(Bearer\s+\S+|sessionKey=\S+|sk-ant-\S+)','[redacted]',args.reason or '')
    state['jobs'][args.job]={**prior,'status':args.phase, 'at':stamp(),'reason':reason}
   state['unstarted']=remaining(plan,journal,args.shift)
   if args.dry_run:print('WOULD append journal '+json.dumps(state,indent=2))
   else:atomic(journal_path,journal);log(HOME,f'journal {args.shift} {args.job or "shift"} {args.phase}; {len(state["unstarted"])} unstarted')
   return 0
  if not args.shift:raise ValueError('dispatch_requires_shift')
  action,pending=dispatch(plan,journal,args.shift,env(HOME),args.action=='retry',args.dry_run)
  if args.dry_run:print(action+': '+', '.join(pending));return 0
  atomic(out/'dayplan.json',plan)
  if action=='fire_intent':
   atomic(journal_path,journal)
   fire_existing(args.shift,pending,env(HOME),plan['date'])
   journal['days'][plan['date']][args.shift]['status']='fired';atomic(journal_path,journal)
  log(HOME,args.shift+' '+action+'; '+str(len(pending))+' unstarted jobs')
  if args.action=='retry' and pending and action=='not_ended_no_refire':return 1
  return 0

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('action',choices=['plan','dispatch','retry','journal']);p.add_argument('--dry-run',action='store_true');p.add_argument('--shift',choices=['morning','midday','evening']);p.add_argument('--job');p.add_argument('--phase',choices=['started','done','failed','end']);p.add_argument('--reason');p.add_argument('--at');p.add_argument('--gate-dir',type=Path);p.add_argument('--output-dir',type=Path);a=p.parse_args()
 try:sys.exit(run(a))
 except Exception as error:sys.exit(fail(HOME,error,a.dry_run))
