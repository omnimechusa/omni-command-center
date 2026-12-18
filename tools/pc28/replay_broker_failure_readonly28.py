"""Replay the observed failing request against an in-memory journal clone only."""
import copy,datetime as dt,hashlib,json,sys,traceback
from pathlib import Path
sys.dont_write_bytecode=True;sys.path.insert(0,'C:/OmniAgent/runner/src')
from cloud_claim_transport28 import Transport
from cloud_claim_schema28 import trusted_principal,canonical_bytes
def main():
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'productionClaims':0,'journalPUTs':0,'requestBodiesLogged':False,'execution':'in-memory clone only'}
    try:
        cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));t=Transport(cfg)
        observed=json.loads(Path('C:/OmniAgent/local/broker-observed-request28.private.json').read_text('utf-8-sig'))
        r=t.graph('GET','/items/'+observed['itemId'])
        if r.status_code!=200:raise RuntimeError('observed_request_metadata_unavailable')
        meta=r.json();request=json.loads(t.content(meta).decode('utf-8-sig'));principal=trusted_principal(meta,cfg['principals']);snapshot=t.store.read_snapshot()
        report.update(operation=request.get('op'),requestCreatedAt=meta.get('createdDateTime'),actualGraphAuthorityPassed=True)
        class CloneOnly:
            def update(self,callback):return callback(copy.deepcopy(snapshot.document))
        t.store=CloneOnly()
        result=t.execute(request,principal,hashlib.sha256(canonical_bytes(request)).hexdigest(),cfg)
        report.update(status='clone_replay_returned',claimed=result.get('claimed'),renewed=result.get('renewed'))
    except Exception as error:
        expected=type(error).__name__=='RequestRejected' and str(error)=='claim_lost_expired_or_terminal'
        report.update(status='PASS_typed_denial_no_broker_fault' if expected else 'clone_replay_failure',expectedTypedDenial=expected,errorType=type(error).__name__,traces=[{'file':Path(f.filename).name,'line':f.lineno,'function':f.name} for f in traceback.extract_tb(error.__traceback__)])
    path=Path('C:/OmniAgent/local/broker-failure-replay28.json');path.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report))
if __name__=='__main__':main()
