"""Merge certified-slot routing with Locke's existing shared occurrence consumer.

No runner-owned source/task/config/credential edits or job invocation. Default
prepares exact candidate. --install backs up under the existing shifts lock.
"""
import ast
from datetime import datetime,timezone
import hashlib
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).parent.resolve();LIVE=Path('C:/OmniAgent/shifts')

def build(raw):
    newline='\r\n' if b'\r\n' in raw else '\n'
    text=raw.decode('utf-8-sig').replace('\r\n','\n')
    def replace(old,new):
        nonlocal text
        if text.count(old)!=1:raise ValueError('Central writer changed; preserve edits and re-review slot integration')
        text=text.replace(old,new,1)
    replace("CONFIG=Path(__file__).with_name('shifts-config.json')\n",
       "CONFIG=Path(__file__).with_name('shifts-config.json')\n"
       "# R28 certified-slot routing + Locke shared occurrence consumer (no fake START).\n"
       "from fallback_pc_slots28 import consumer as slot_consumer28, prepare as prepare_slots28, remaining as slot_remaining28, journal_action as slot_journal28, LEDGER as PC_LEDGER28\n")
    start=text.index('def remaining(');end=text.index('\ndef dispatch(',start)
    text=text[:start]+"def remaining(plan,journal,shift):\n return slot_remaining28(plan,journal,shift)\n\n"+text[end:]
    replace(" day=journal.setdefault('days',{}).setdefault(plan['date'],{})\n state=day.setdefault(shift,{'attempts':0,'jobs':{}})\n",
       " state=slot_consumer28().dispatch_state(journal,plan['date'],shift)\n")
    replace(" if args.at and not args.dry_run and args.action in ('dispatch','retry'):raise ValueError('dispatch_time_override_is_dry_run_only')\n",
       " if args.at and not args.dry_run:raise ValueError('time_override_is_dry_run_only')\n")
    anchor="  plan=prepared28['artifacts']['gate/dayplan.json'] if prepared28 else make_plan(config,reference,args.gate_dir or OUTPUT/'gate')\n"
    replace(anchor,anchor+"  plan,pc_ledger28=prepare_slots28(plan,OUTPUT,journal_snapshot28,reference)\n")
    replace("    for relative28,payload28 in prepared28['artifacts'].items():\n",
       "    if pc_ledger28 and pc_ledger28.get('occurrences'):atomic(PC_LEDGER28,pc_ledger28)\n"
       "    routing_rows28={(j['shift'],j['job']):j for j in plan['jobs']}\n"
       "    for payload28 in prepared28['artifacts'].values():\n"
       "     route28=routing_rows28.get((payload28.get('shift'),payload28.get('job')))\n"
       "     if route28:\n"
       "      for field28 in ['claude_has_work','dispatchState','delegatedOccurrence','pcSlot','pcGraceUntil']:\n"
       "       if field28 in route28:payload28[field28]=route28[field28]\n"
       "    for relative28,payload28 in prepared28['artifacts'].items():\n")
    start=text.index("  if args.action=='journal':");end=text.index("  if not args.shift:",start)
    text=text[:start]+"  if args.action=='journal':\n   if args.phase is None or args.shift is None:raise ValueError('journal_requires_shift_and_phase')\n   return slot_journal28(args,plan,config,journal_path,reference,read,args.gate_dir or OUTPUT/'gate',log,HOME)\n"+text[end:]
    replace("  action,pending=dispatch(plan,journal,args.shift,env(HOME),args.action=='retry',args.dry_run)\n  if args.dry_run:print(action+': '+', '.join(pending));return 0\n",
       "  if args.dry_run:\n   action,pending=dispatch(plan,journal,args.shift,env(HOME),args.action=='retry',True)\n   print(action+': '+', '.join(pending));return 0\n"
       "  import importlib as shared_import28\n  shared_update28=shared_import28.import_module('storage').update\n"
       "  def reserve28(document):return dispatch(plan,document,args.shift,env(HOME),args.action=='retry',False)\n"
       "  action,pending=shared_update28(journal_path,reserve28)\n")
    replace("   atomic(journal_path,journal)\n   fire_existing(args.shift,pending,env(HOME),plan['date'])\n   journal['days'][plan['date']][args.shift]['status']='fired';atomic(journal_path,journal)\n",
       "   fire_existing(args.shift,pending,env(HOME),plan['date'])\n"
       "   def fired28(document):\n    state=slot_consumer28().dispatch_state(document,plan['date'],args.shift)\n    if state.get('status')=='fire_intent':state['status']='fired'\n"
       "   shared_update28(journal_path,fired28)\n")
    replace("Never redo completed, failed or already-started jobs.',\n",
       "Never redo completed, failed or already-started jobs. Certified PC routing is separate from source has_work: delegated-awaiting-PC or claude_has_work=false means wait for PC slot+grace, do not write START. Only process the explicit pending jobs here. pc-handoff labels retain the original occurrence/date. Actual starts/completions must use the shared first-claim consumer and returned claim ID; never reserve at shift-fire time.',\n")
    replace("p.add_argument('--job');p.add_argument('--phase'","p.add_argument('--job');p.add_argument('--claim-id');p.add_argument('--phase'")
    ast.parse(text)
    return (b'\xef\xbb\xbf' if raw.startswith(b'\xef\xbb\xbf') else b'')+text.replace('\n',newline).encode()

def main():
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--install',action='store_true');args=p.parse_args()
    old=(LIVE/'shifts.py').read_bytes();new=build(old)
    evidence=HERE/'evidence-fallback28';(evidence/'shifts.slots-candidate.py').write_bytes(new)
    helpers={name:(HERE/name).read_bytes() for name in ['fallback_pc_slots28.py','fallback_integration28.py']}
    for data in helpers.values():ast.parse(data.decode())
    receipt={'beforeSHA256':hashlib.sha256(old).hexdigest(),'installedSHA256':hashlib.sha256(new).hexdigest(),
             'helperSHA256':{k:hashlib.sha256(v).hexdigest() for k,v in helpers.items()},
             'mode':'installed' if args.install else 'prepared','tasksChanged':False,'runnerSourcesChanged':False,'livePublication':False,'pcJobsInvoked':0}
    if args.install:
        sys.path.insert(0,str(LIVE));from runtime21 import lock
        with lock(LIVE):
            if (LIVE/'shifts.py').read_bytes()!=old:raise ValueError('Concurrent central change; install refused')
            backup=Path('C:/OmniAgent/round28-backups')/('pc-slots28-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
            receipt['before']={}
            for name in ['shifts.py',*helpers]:
                target=LIVE/name
                if target.exists():
                    data=target.read_bytes();(backup/name).write_bytes(data)
                    if (backup/name).read_bytes()!=data:raise ValueError('Exact backup failure')
                    receipt['before'][name]={'path':str(backup/name),'sha256':hashlib.sha256(data).hexdigest()}
                else:receipt['before'][name]={'previouslyExisted':False}
            for name,data in helpers.items():(LIVE/name).write_bytes(data)
            (LIVE/'shifts.py').write_bytes(new)
            for name,data in {'shifts.py':new,**helpers}.items():
                if (LIVE/name).read_bytes()!=data:raise ValueError('Installed hash mismatch')
            receipt['readbackVerified']=True
            (backup/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    (evidence/'slot-installation-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print(json.dumps(receipt))

if __name__=='__main__':main()
