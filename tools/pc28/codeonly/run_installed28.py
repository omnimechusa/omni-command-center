"""Run only installed plan --gates-only once; record metadata/hash readback."""
import datetime as dt
import hashlib
import json
from pathlib import Path
import subprocess
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None
def main():
    target=HERE/'evidence/installed-publication.json'
    if target.exists():raise SystemExit('STOP: actual installed writer run already recorded')
    protected=[CO/'wrapup/wrapup.html',CO/'boards/proposal/bids.json',CO.parent.parent/'Accounting/AP/Employee Tool Purchase Assistance Program/Tool_Account_Master.xlsx']
    before={str(p):digest(p) for p in protected};start=dt.datetime.now(dt.timezone.utc).isoformat()
    result=subprocess.run([sys.executable,'-B','C:/OmniAgent/shifts/shifts.py','plan','--gates-only'],capture_output=True,timeout=120)
    (HERE/'private/installed-writer.stdout.txt').write_bytes(result.stdout)
    (HERE/'private/installed-writer.stderr.txt').write_bytes(result.stderr)
    evidence={'startedAt':start,'finishedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'exitCode':result.returncode,
       'action':'installed shifts.py plan --gates-only','ClaudeFired':False,'taskChanges':False,'wholeJobMatchedPublications':0,
       'protectedOutputs':[{'path':str(p),'beforeSHA256':before[str(p)],'afterSHA256':digest(p),'unchanged':before[str(p)]==digest(p)} for p in protected]}
    if result.returncode==0:
        index=json.loads((CO/'gate/code-data28/index.json').read_text(encoding='utf-8-sig'))
        plan=json.loads((CO/'gate/dayplan.json').read_text(encoding='utf-8-sig'))
        evidence.update({'artifacts':[{'path':str(p.relative_to(CO)).replace('\\','/'),'sha256':digest(p),'bytes':p.stat().st_size}
                 for p in sorted((CO/'gate/code-data28').rglob('*.json'))],
            'components':{k:{field:v.get(field) for field in ['ready','blocked','records','files','folders','HTMLBytes','HTMLSHA256','sourceFresh2h','reason']} for k,v in index['components'].items()},
            'dayplanCodeData28':plan.get('codeData28'),'date':plan.get('date'),'dayplanAsOf':plan.get('checked_at'),
            'all14Readiness':index['jobs']})
    target.write_text(json.dumps(evidence,indent=2),encoding='utf-8')
    print(json.dumps({'exitCode':result.returncode,'artifacts':len(evidence.get('artifacts',[])),'dayplanLinked':bool(evidence.get('dayplanCodeData28')),
       'protectedOutputsUnchanged':all(p['unchanged'] for p in evidence['protectedOutputs']),'wholeJobMatches':0}))
    raise SystemExit(result.returncode)

if __name__=='__main__':main()
