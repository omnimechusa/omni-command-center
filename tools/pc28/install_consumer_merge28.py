"""Install explicit Locke consumer hooks and authorized routing-rule amendment.

No Claude task definitions/fires, runner sources, enable flags or credentials.
"""
import argparse
import ast
from datetime import datetime,timezone
import hashlib
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).parent.resolve();LIVE=Path('C:/OmniAgent/shifts')
RULES=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/gate/procedures/shift-rules.txt'
MARKER='R28 PC OCCURRENCE CLAIM V1'

def source(raw):
    nl='\r\n' if b'\r\n' in raw else '\n';text=raw.decode('utf-8-sig').replace('\r\n','\n')
    anchor='# R28 certified-slot routing + Locke shared occurrence consumer (no fake START).\n'
    if text.count(anchor)!=1:raise ValueError('Central source changed; preserve modifications and re-review')
    text=text.replace(anchor,
       '# R28 PC OCCURRENCE CLAIM V1: shared implementation with certified-slot routing.\n'
       'sys.path.insert(0,str(Path("C:/OmniAgent/runner/src")))\n'
       'from consumer28 import remaining_jobs, claim_occurrence, finish_occurrence, latest, occurrence, append_row, pending_handoffs, dispatch_state\n'
       'from storage import update as update_shared_journal\n',1)
    old=' return slot_remaining28(plan,journal,shift)\n'
    if text.count(old)!=1:raise ValueError('Remaining handler changed')
    text=text.replace(old,' return slot_remaining28(plan,journal,shift,shared_remaining=remaining_jobs)\n',1)
    ast.parse(text)
    return (b'\xef\xbb\xbf' if raw.startswith(b'\xef\xbb\xbf') else b'')+text.replace('\n',nl).encode()

def rules(raw,patch):
    nl='\r\n' if b'\r\n' in raw else '\n';text=raw.decode('utf-8-sig').replace('\r\n','\n')
    minus=[s[1:] for s in patch.splitlines() if s.startswith('-4. ')]
    plus=[s[1:] for s in patch.splitlines() if s.startswith('+4. ')]
    if MARKER in text and 'claude_has_work=false' in text and 'three clean' in text:
        return raw  # Main/peer already installed richer routing: never overwrite it.
    if len(minus)!=1 or len(plus)!=1 or text.count(minus[0])!=1:raise ValueError('Routing rule anchor changed; no overwrite')
    old_list=text[text.index('==== JOB LIST'):]
    text=text.replace(minus[0],plus[0],1)
    note=('4a. R28 SCHEDULED PC DELEGATION V1: source has_work is not a claim or a no-work decision. '
      'A dayplan/fallback gate with claude_has_work=false and dispatchState delegated-awaiting-PC waits for that certified enabled PC occurrence until pcGraceUntil. '
      'Never write started merely to reserve it. Only owner-enabled, substantively certified jobs with their actual task enabled may be delegated; disabled/uncertified jobs remain normal Claude work. '
      'After grace, missing PC start/heartbeat or failed PC work is a pc-handoff:<original-date>|<canonical-job>|<original-slot> in an EXISTING retry/shift. '
      'Do not relabel it as the next PC slot. A healthy bounded PC claim remains protected; completed PC work suppresses only its own occurrence. '
      'The shared claim consumer rechecks routing at actual START and rejects early/duplicate claims. Use its returned claimId for terminal completion; do not directly replace the shared journal. '
      'Keep the entire JOB LIST until three clean live Pacific dates and retain every unchanged job procedure.\n')
    text=text.replace(plus[0]+'\n',plus[0]+'\n'+note,1)
    if text[text.index('==== JOB LIST'):]!=old_list:raise ValueError('JOB LIST must remain byte-identical')
    return (b'\xef\xbb\xbf' if raw.startswith(b'\xef\xbb\xbf') else b'')+text.replace('\n',nl).encode()

def main():
    p=argparse.ArgumentParser();p.add_argument('--install',action='store_true');a=p.parse_args()
    old=(LIVE/'shifts.py').read_bytes();old_rules=RULES.read_bytes()
    patch=(HERE.parents[1]/'runner/integration/shift-rules-routing.patch').read_text(encoding='utf-8-sig')
    new=source(old);new_rules=rules(old_rules,patch)
    helpers={n:(HERE/n).read_bytes() for n in ['fallback_pc_slots28.py','fallback_integration28.py']}
    for data in helpers.values():ast.parse(data.decode())
    e=HERE/'evidence-fallback28';(e/'shifts.consumer-merged.py').write_bytes(new);(e/'shift-rules.consumer-merged.txt').write_bytes(new_rules)
    receipt={'mode':'installed' if a.install else 'prepared','marker':MARKER,
       'sourceBeforeSHA256':hashlib.sha256(old).hexdigest(),'sourceAfterSHA256':hashlib.sha256(new).hexdigest(),
       'rulesBeforeSHA256':hashlib.sha256(old_rules).hexdigest(),'rulesAfterSHA256':hashlib.sha256(new_rules).hexdigest(),
       'jobListBytesUnchanged':old_rules[old_rules.index(b'==== JOB LIST'):]==new_rules[new_rules.index(b'==== JOB LIST'):],
       'helperSHA256':{k:hashlib.sha256(v).hexdigest() for k,v in helpers.items()},
       'taskDefinitionsChanged':False,'jobEnabled':False,'ClaudeFired':False,'credentialsChanged':False}
    if a.install:
        sys.path.insert(0,str(LIVE));from runtime21 import lock,atomic
        with lock(LIVE):
            if (LIVE/'shifts.py').read_bytes()!=old or RULES.read_bytes()!=old_rules:raise ValueError('Concurrent source/rule modification; install refused')
            backup=Path('C:/OmniAgent/round28-backups')/('consumer-merge28-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
            payloads={'shifts.py':old,'shift-rules.txt':old_rules,**{n:(LIVE/n).read_bytes() for n in helpers}}
            receipt['backups']={}
            for n,data in payloads.items():
                (backup/n).write_bytes(data)
                if (backup/n).read_bytes()!=data:raise ValueError('Exact backup failure')
                receipt['backups'][n]={'path':str(backup/n),'sha256':hashlib.sha256(data).hexdigest()}
            # Existing same-directory atomic publication pattern; no task runs.
            for n,data in {**helpers,'shifts.py':new}.items():
                target=LIVE/n;temp=target.with_name(target.name+'.consumer28.pending');temp.write_bytes(data);temp.replace(target)
            if new_rules!=old_rules:
                temp=RULES.with_name(RULES.name+'.consumer28.pending');temp.write_bytes(new_rules);temp.replace(RULES)
            for n,data in {**helpers,'shifts.py':new}.items():
                if (LIVE/n).read_bytes()!=data:raise ValueError('Installed source readback mismatch')
            if RULES.read_bytes()!=new_rules:raise ValueError('Installed rules readback mismatch')
            receipt['readbackVerified']=True;(backup/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    (e/'consumer-merge-installation.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print(json.dumps(receipt))

if __name__=='__main__':main()
