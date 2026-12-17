"""Exact guarded installation into the existing dayplan writer; no task changes.

Default prepares source in repo. --install is explicitly authorized deployment;
it backs up exact original bytes, holds the existing PC job lock, installs only
reviewed modules and the central source patch, and never invokes a PC job.
"""
import argparse
import ast
from datetime import datetime,timezone
import hashlib
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
LIVE=Path('C:/OmniAgent/shifts')
MODULES=['fallback_gates28.py','fallback_sources28.py','fallback_integration28.py']

def patch_source(original):
    s=original.decode('utf-8-sig'); newline='\r\n' if '\r\n' in s else '\n'
    s=s.replace('\r\n','\n')
    replacements=[
      (' from shift_rules26 import parse as parse_job_list26\n',
       ' from fallback_gates28 import parse_rules as parse_job_list26\n'),
      ("  plan=make_plan(config,reference,args.gate_dir or OUTPUT/'gate')\n",
       "  from fallback_integration28 import prepare as prepare_fallback28\n"
       "  journal_input28=out/'shift-journal.json'\n"
       "  journal_snapshot28=read(journal_input28) if journal_input28.exists() else {'days':{}}\n"
       "  prepared28=prepare_fallback28(config,OUTPUT,reference,journal_snapshot28) if args.action=='plan' else None\n"
       "  plan=prepared28['artifacts']['gate/dayplan.json'] if prepared28 else make_plan(config,reference,args.gate_dir or OUTPUT/'gate')\n"),
      ("    from dayplan26 import publish as publish_dayplans26\n",
       "    for relative28,payload28 in prepared28['artifacts'].items():\n"
       "     if relative28.startswith('gate/fallback28/'):\n"
       "      atomic(out/relative28.removeprefix('gate/'),payload28)\n"
       "    from dayplan26 import publish as publish_dayplans26\n"),
      ("    prior=state['jobs'].get(args.job,{})\n",
       "    prior=state['jobs'].get(args.job,{})\n"
       "    if args.phase=='started':\n"
       "     from fallback_integration28 import bind_start as bind_start28\n"
       "     prior=bind_start28(prior,args.job,args.shift,config,args.gate_dir or OUTPUT/'gate',datetime.now(PT),read)\n")]
    for old,new in replacements:
        if s.count(old)!=1:raise ValueError('Live source anchor changed; retain all real modifications and re-review')
        s=s.replace(old,new,1)
    ast.parse(s)
    # Existing guard, lock, dispatch/retry, auth paths, journal protections and
    # project-doc publication code remain present with identical text.
    return (b'\xef\xbb\xbf' if original.startswith(b'\xef\xbb\xbf') else b'')+s.replace('\n',newline).encode('utf-8')

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--install',action='store_true');a=p.parse_args()
    original=(LIVE/'shifts.py').read_bytes();candidate=patch_source(original)
    folder=HERE/'evidence-fallback28';folder.mkdir(exist_ok=True)
    (folder/'shifts.candidate.py').write_bytes(candidate)
    artifacts={name:(HERE/name).read_bytes() for name in MODULES}
    for raw in artifacts.values():ast.parse(raw.decode('utf-8'))
    receipt={'mode':'installed' if a.install else 'prepared-only','beforeSHA256':hashlib.sha256(original).hexdigest(),
      'candidateSHA256':hashlib.sha256(candidate).hexdigest(),'newModules':{k:hashlib.sha256(v).hexdigest() for k,v in artifacts.items()},
      'tasksChanged':False,'pcJobsInvoked':0,'livePublication':False}
    if a.install:
        sys.path.insert(0,str(LIVE));from runtime21 import lock
        with lock(LIVE):
            if (LIVE/'shifts.py').read_bytes()!=original:raise ValueError('PC writer changed since preparation; install refused')
            target=Path('C:/OmniAgent/round28-backups')/('fallback-gates28-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
            target.mkdir(parents=True,exist_ok=False)
            before={}
            for name in ['shifts.py',*MODULES]:
                live=LIVE/name
                if live.exists():
                    raw=live.read_bytes();backup=target/name;backup.write_bytes(raw)
                    if backup.read_bytes()!=raw:raise ValueError('Exact backup failed')
                    before[name]={'backup':str(backup),'sha256':hashlib.sha256(raw).hexdigest()}
                else:before[name]={'previouslyExisted':False}
            receipt['before']=before;receipt['backupDirectory']=str(target)
            for name,raw in artifacts.items():(LIVE/name).write_bytes(raw)
            (LIVE/'shifts.py').write_bytes(candidate)
            expected={**artifacts,'shifts.py':candidate}
            for name,raw in expected.items():
                if (LIVE/name).read_bytes()!=raw:raise ValueError('Installed readback mismatch')
            receipt['installedReadbackVerified']=True
            (target/'installation-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    (folder/'installation-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print(json.dumps(receipt))

if __name__=='__main__':main()
