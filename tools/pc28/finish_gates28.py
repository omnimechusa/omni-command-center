"""Latest authorized gate-only refresh: no Claude dispatch or source mirroring.

Each operation is single-attempt. External readback callers may retry once only.
"""
from datetime import datetime,timezone
import ast
import hashlib
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).parent.resolve();LIVE=Path('C:/OmniAgent/shifts')
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'

def source(raw):
    newline='\r\n' if b'\r\n' in raw else '\n';text=raw.decode('utf-8-sig').replace('\r\n','\n')
    start=text.index('    from project_docs26 import run as mirror_runbooks26\n')
    end=text.index('    if pc_ledger28 ',start)
    block=text[start:end]
    replacement=("    if getattr(args,'gates_only',False):\n"
      "     plan['projectDocs26']={'skipped':True,'reason':'gates_only_no_Claude_source_requests'}\n"
      "    else:\n"+''.join(' '+line+'\n' for line in block.splitlines()))
    text=text[:start]+replacement+text[end:]
    old="p.add_argument('--dry-run',action='store_true');"
    if text.count(old)!=1:raise ValueError('CLI anchor changed')
    text=text.replace(old,old+"p.add_argument('--gates-only',action='store_true');",1)
    anchor=' reference=reference.astimezone(PT)\n'
    if text.count(anchor)!=1:raise ValueError('Plan reference anchor changed')
    text=text.replace(anchor,anchor+" if getattr(args,'gates_only',False) and args.action!='plan':raise ValueError('gates_only_is_plan_only')\n",1)
    ast.parse(text)
    return (b'\xef\xbb\xbf' if raw.startswith(b'\xef\xbb\xbf') else b'')+text.replace('\n',newline).encode()

def remove_prelude(raw):
    from install_trigger_prelude28 import PRELUDE
    newline='\r\n' if b'\r\n' in raw else '\n';addition=PRELUDE.replace('\n',newline).encode()
    if raw.count(addition)!=1:raise ValueError('Prelude differs; do not remove other changes')
    result=raw.replace(addition,b'',1)
    if result[result.index(b'==== JOB LIST'):]!=raw[raw.index(b'==== JOB LIST'):]:raise ValueError('JOB LIST changed')
    return result

def main():
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--install',action='store_true');a=p.parse_args()
    old=(LIVE/'shifts.py').read_bytes();rules_path=CO/'gate/procedures/shift-rules.txt';old_rules=rules_path.read_bytes()
    new=source(old);new_rules=remove_prelude(old_rules)
    row_path=CO/'claude/MIRROR-LOG-row-R28-TRIGGER-HISTORY.md';old_row=row_path.read_bytes()
    amendment=('\nAmendment '+datetime.now().astimezone().isoformat()+': latest user direction removes the added native-trigger metadata prelude to avoid extra Claude overhead solely for the To Do audit. The routine audit may remain unresolved-needs-token. No metadata feed or native audit success is claimed. All other central rules, JOB LIST, individual procedures and Claude definitions remain unchanged.\n').encode()
    helpers={'fallback_sources28.py':(HERE/'fallback_sources28.py').read_bytes()}
    receipt={'mode':'installed' if a.install else 'prepared','sourceBeforeSHA256':hashlib.sha256(old).hexdigest(),
      'sourceAfterSHA256':hashlib.sha256(new).hexdigest(),'rulesBeforeSHA256':hashlib.sha256(old_rules).hexdigest(),
      'rulesAfterSHA256':hashlib.sha256(new_rules).hexdigest(),'preludeRemovedExactly':True,'JOBLISTUnchanged':True,
      'otherRulesUnchanged':True,'taskDefinitionsChanged':False,'ClaudeFired':False,'credentialsChanged':False,
      'auditStatus':'unresolved-needs-token','stepAttempt':1,'stopAfterFailures':2}
    e=HERE/'evidence-fallback28';(e/'shifts.gates-only-candidate.py').write_bytes(new)
    if a.install:
        sys.path.insert(0,str(LIVE));from runtime21 import lock
        with lock(LIVE):
            if (LIVE/'shifts.py').read_bytes()!=old or rules_path.read_bytes()!=old_rules or row_path.read_bytes()!=old_row:raise ValueError('Concurrent change; preserve edits and stop')
            backup=Path('C:/OmniAgent/round28-backups')/('gate-final28-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
            originals={'shifts.py':old,'shift-rules.txt':old_rules,'mirror-row.md':old_row,
                       'fallback_sources28.py':(LIVE/'fallback_sources28.py').read_bytes()}
            receipt['backups']={}
            for name,data in originals.items():
                (backup/name).write_bytes(data);assert (backup/name).read_bytes()==data
                receipt['backups'][name]={'path':str(backup/name),'sha256':hashlib.sha256(data).hexdigest()}
            for path,data in [(LIVE/'shifts.py',new),(rules_path,new_rules),(row_path,old_row+amendment),*[(LIVE/n,v) for n,v in helpers.items()]]:
                temp=path.with_name(path.name+'.gates-only28.pending');temp.write_bytes(data);temp.replace(path)
                if path.read_bytes()!=data:raise ValueError('Installed readback mismatch')
            receipt['readbackVerified']=True;receipt['helperSHA256']={n:hashlib.sha256(v).hexdigest() for n,v in helpers.items()}
            (backup/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    (e/'gate-final-installation.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(receipt))

if __name__=='__main__':main()
