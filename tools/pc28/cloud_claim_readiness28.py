"""Actual read-only broker plan/admission readiness; no claim or Graph write."""
import datetime as dt,hashlib,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'runner/src'))
from cloud_claim_transport28 import Transport
from cloud_claim_schema28 import CO,PRODUCTION_ROOT
import consumer28
def main():
    cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));cfg.update(root=PRODUCTION_ROOT,journalPath=CO+'/gate/shift-journal.json',folderSetupOnly=True)
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'scope':'actual-read-only-plan-admission','productionClaims':0,'journalWrites':0,'taskChanges':False,'modelCalls':0}
    try:
        t=Transport(cfg);now=dt.datetime.now(dt.timezone.utc);plan=t._server_plan({},now)
        slots,policy,ledger=t._routing_context();meta=t.item(cfg['journalPath']);raw=t.content(meta);after=t.item(cfg['journalPath'])
        if meta['eTag']!=after['eTag']:raise RuntimeError('journal_changed_during_readiness_snapshot')
        document=json.loads(raw.decode('utf-8-sig'));routed,_=slots.routing(plan,policy,ledger,document,now,pc=consumer28)
        local=Path.home()/'Omni Mechanical Inc/OmniMech - Documents'/cfg['journalPath']
        local_sha=hashlib.sha256(local.read_bytes()).hexdigest() if local.is_file() else None
        # This is source/admission proof only; no occurrence is claimed.
        parser=sys.modules.get('cloud_gate_parser28')
        import importlib.util
        spec=importlib.util.spec_from_file_location('claim_roster_proof28','C:/OmniAgent/shifts/fallback_gates28.py');gates=importlib.util.module_from_spec(spec);spec.loader.exec_module(gates)
        rules_meta=t.graph('GET','/root:/'+__import__('urllib.parse',fromlist=['quote']).quote(CO+'/gate/procedures/shift-rules.txt',safe='/'))
        config=gates.parse_rules(t.content(rules_meta.json()).decode('utf-8-sig'))
        report.update(status='PASS-read-only-not-claim-E2E',actualJOBLISTEntries=len(config['jobs']),actualDueDate=plan['date'],actualScheduledToday=len(plan['jobs']),sourcePlanCheckedAt=plan['sourcePlanCheckedAt'],sourcePlanFresh=plan['sourcePlanFresh'],sourcePlanBound=plan['sourcePlanBoundToCurrentJOBLIST'],serverPlanGeneratedAt=plan['serverPlanGeneratedAt'],currentJOBLISTSHA256=plan['jobListSHA256'],remainingByShift={shift:len(slots.remaining(routed,document,shift,pc=consumer28)) for shift in plan['shifts']},currentPCAdmission={name:{k:value.get(k) for k in ('eligible','certifiedEnabled','reason','releaseReadiness')} for name,value in policy.items()},remoteJournalSHA256=hashlib.sha256(raw).hexdigest(),localJournalSHA256=local_sha,localCloudJournalByteMatch=local_sha==hashlib.sha256(raw).hexdigest(),journalETag=meta['eTag'],ownerConnectorE2E='PENDING natural scheduled request')
    except Exception as error:report.update(status='BLOCKED',errorType=type(error).__name__)
    path=Path('C:/OmniAgent/local/cloud-claim-readiness28.json');path.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:report.get(k) for k in ('status','actualJOBLISTEntries','actualScheduledToday','sourcePlanFresh','localCloudJournalByteMatch','productionClaims','journalWrites')}))
if __name__=='__main__':main()
