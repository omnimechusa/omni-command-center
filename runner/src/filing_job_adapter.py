"""Fixed-job dry adapter for controller dispatch. No task/mail/publication authority."""
from datetime import datetime,timezone
from pathlib import Path
import uuid
from filing_pipeline import execute
from policy import Blocked
from storage import atomic,encoded

def run_job(job,output_root,workspace,**kwargs):
    if job!='lucas-filing-backstop':raise Blocked('filing_adapter_fixed_job_only')
    receipt=execute(output_root,workspace,**kwargs)
    value=receipt['diff']['candidateSummary']
    atomic(Path(workspace)/'candidate-journal-event.json',encoded({'job':'lucas-filing','shift':'pc-codex','seat':'pc-codex','status':'done' if receipt['diff']['qualityAcceptance'] else 'failed','at':datetime.now(timezone.utc).isoformat(),'reason':value['journalReason'],'dryRun':True,'publishedToLiveJournal':False,'sourceHashes':receipt['sourceHashes']}))
    return receipt

def main():
    # No arbitrary job, output root, mailbox, credential, live or action arguments.
    import sys,json
    if len(sys.argv)!=1:raise Blocked('filing_dry_cli_accepts_no_path_or_live_overrides')
    root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    workspace=Path(__file__).resolve().parents[1]/'_test'/('lucas-filing-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'-'+uuid.uuid4().hex[:8])
    receipt=run_job('lucas-filing-backstop',root,workspace)
    print(json.dumps({'receipt':str(workspace/'receipt.json'),'complete':receipt['diff']['complete'],'substanceMatch':receipt['diff']['substanceMatch'],'qualityAcceptance':receipt['diff']['qualityAcceptance'],'lastClaudeComparable':receipt['diff']['comparison']['comparable'],'taskEnabled':False,'businessWrites':0}))
    return 0 if receipt['diff']['qualityAcceptance'] else 2

if __name__=='__main__':raise SystemExit(main())
