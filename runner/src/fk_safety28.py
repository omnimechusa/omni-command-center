"""File availability and approval are independent; never invent approval."""
from pathlib import Path
def safety_evidence(jobs):
    rows=[]
    for job in jobs:
        files=[s for s in job.get('sources',[]) if any(p.casefold() in {'safety','sssp & fpp'} for p in Path(s.get('relative',s.get('graphPath',''))).parts)]
        rows.append({'job':job['job'],'provided':bool(files),'approvalStatus':'not_established','approvalRequiredByThisPresenceCheck':False,
          'providedSources':[{'path':s.get('graphPath',s.get('relative')),'bytes':s.get('bytes'),'ETag':s.get('cloudETag'),'modifiedAtEpoch':s.get('mtime')} for s in files],
          'decisionRequired':None if files else 'Establish whether field work is starting; the canonical index requires a filed SSSP before work starts.',
          'requestReuploadOfExistingSource':False})
    return rows
