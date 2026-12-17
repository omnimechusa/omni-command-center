"""One dayplan from the existing gates, durable job journal, one remainder-only retry."""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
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
# R28 PC OCCURRENCE CLAIM V1: shared implementation with certified-slot routing.
sys.path.insert(0,str(Path("C:/OmniAgent/runner/src")))
from consumer28 import remaining_jobs, claim_occurrence, finish_occurrence, latest, occurrence, append_row, pending_handoffs, dispatch_state
from storage import update as update_shared_journal
from fallback_pc_slots28 import consumer as slot_consumer28, prepare as prepare_slots28, remaining as slot_remaining28, journal_action as slot_journal28, LEDGER as PC_LEDGER28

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
 return slot_remaining28(plan,journal,shift,shared_remaining=remaining_jobs)


def dispatch(plan,journal,shift,settings,retry=False,dry=False):
 state=slot_consumer28().dispatch_state(journal,plan['date'],shift)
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
  f'{shift} shift {date}: process only these jobs in order: '+', '.join(pending)+'. Read gate/dayplan.json and shift-journal.json. Record each job independently; continue after a failure. Finish with an ended journal entry. Never redo completed, failed or already-started jobs. Certified PC routing is separate from source has_work: delegated-awaiting-PC or claude_has_work=false means wait for PC slot+grace, do not write START. Only process the explicit pending jobs here. pc-handoff labels retain the original occurrence/date. Actual starts/completions must use the shared first-claim consumer and returned claim ID; never reserve at shift-fire time.',
  settings,date+':'+shift)

def run(args):
 reference=datetime.fromisoformat(args.at) if args.at else datetime.now(PT)
 if reference.tzinfo is None:raise ValueError('reference_time_requires_timezone')
 reference=reference.astimezone(PT)
 if getattr(args,'gates_only',False) and args.action!='plan':raise ValueError('gates_only_is_plan_only')
 if args.at and not args.dry_run:raise ValueError('time_override_is_dry_run_only')
 from fallback_gates28 import parse_rules as parse_job_list26
 rules=OUTPUT/'gate/procedures/shift-rules.txt'
 config=parse_job_list26(rules.read_text(encoding='utf-8-sig'),read(CONFIG))
 out=args.output_dir or OUTPUT/'gate'
 with lock(HOME,args.dry_run):
  from fallback_integration28 import prepare as prepare_fallback28
  journal_input28=out/'shift-journal.json'
  journal_snapshot28=read(journal_input28) if journal_input28.exists() else {'days':{}}
  prepared28=prepare_fallback28(config,OUTPUT,reference,journal_snapshot28) if args.action=='plan' else None
  plan=prepared28['artifacts']['gate/dayplan.json'] if prepared28 else make_plan(config,reference,args.gate_dir or OUTPUT/'gate')
  plan,pc_ledger28=prepare_slots28(plan,OUTPUT,journal_snapshot28,reference)
  if args.action=='plan':
   if args.dry_run:print('WOULD write '+str(out/'dayplan.json')+'\n'+json.dumps(plan,indent=2))
   else:
    if getattr(args,'gates_only',False):
     plan['projectDocs26']={'skipped':True,'reason':'gates_only_no_Claude_source_requests'}
    else:
     from project_docs26 import run as mirror_runbooks26
     try:
      receipt=mirror_runbooks26(OUTPUT)
      plan['projectDocs26']={'ok':receipt['ok'],'skipped':receipt.get('skipped'),'manifest':'gate/project-docs/manifest26.json'}
     except Exception as error:
      plan['projectDocs26']={'ok':False,'error':type(error).__name__,'manifest':'gate/project-docs/manifest26.json'}
    # R28 SHIFT DATA COMPONENTS V1: data only; existing full jobs remain.
    try:
     from shift_data28 import publish as publish_shift_data28
     plan['codeData28']=publish_shift_data28(OUTPUT,reference,atomic)
    except Exception as data_error28:
     plan['codeData28']={'index':'gate/code-data28/index.json','blocked':True,'reason':type(data_error28).__name__,'wholeJobPublishedMatches':0,'retireJobs':False}
    if pc_ledger28 and pc_ledger28.get('occurrences'):atomic(PC_LEDGER28,pc_ledger28)
    routing_rows28={(j['shift'],j['job']):j for j in plan['jobs']}
    for payload28 in prepared28['artifacts'].values():
     route28=routing_rows28.get((payload28.get('shift'),payload28.get('job')))
     if route28:
      for field28 in ['claude_has_work','dispatchState','delegatedOccurrence','pcSlot','pcGraceUntil']:
       if field28 in route28:payload28[field28]=route28[field28]
    for relative28,payload28 in prepared28['artifacts'].items():
     if relative28.startswith('gate/fallback28/'):
      atomic(out/relative28.removeprefix('gate/'),payload28)
    from dayplan26 import publish as publish_dayplans26
    plan,future=publish_dayplans26(plan,config,reference,args.gate_dir or OUTPUT/'gate',out,make_plan,atomic)
    log(HOME,f'dayplan {plan["date"]}; {len(plan["jobs"])} jobs; next-day rules {future["date"]} staged provisionally; existing gates reused')
   return 0
  journal_path=out/'shift-journal.json'
  journal=read(journal_path) if journal_path.exists() else {'days':{}}
  if args.action=='journal':
   if args.phase is None or args.shift is None:raise ValueError('journal_requires_shift_and_phase')
   return slot_journal28(args,plan,config,journal_path,reference,read,args.gate_dir or OUTPUT/'gate',log,HOME)
  if not args.shift:raise ValueError('dispatch_requires_shift')
  if args.dry_run:
   action,pending=dispatch(plan,journal,args.shift,env(HOME),args.action=='retry',True)
   print(action+': '+', '.join(pending));return 0
  import importlib as shared_import28
  shared_update28=shared_import28.import_module('storage').update
  def reserve28(document):return dispatch(plan,document,args.shift,env(HOME),args.action=='retry',False)
  action,pending=shared_update28(journal_path,reserve28)
  atomic(out/'dayplan.json',plan)
  if action=='fire_intent':
   fire_existing(args.shift,pending,env(HOME),plan['date'])
   def fired28(document):
    state=slot_consumer28().dispatch_state(document,plan['date'],args.shift)
    if state.get('status')=='fire_intent':state['status']='fired'
   shared_update28(journal_path,fired28)
  log(HOME,args.shift+' '+action+'; '+str(len(pending))+' unstarted jobs')
  if args.action=='retry' and pending and action=='not_ended_no_refire':return 1
  return 0

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('action',choices=['plan','dispatch','retry','journal']);p.add_argument('--dry-run',action='store_true');p.add_argument('--gates-only',action='store_true');p.add_argument('--shift',choices=['morning','midday','evening']);p.add_argument('--job');p.add_argument('--claim-id');p.add_argument('--phase',choices=['started','done','failed','end']);p.add_argument('--reason');p.add_argument('--at');p.add_argument('--gate-dir',type=Path);p.add_argument('--output-dir',type=Path);a=p.parse_args()
 try:sys.exit(run(a))
 except Exception as error:sys.exit(fail(HOME,error,a.dry_run))
