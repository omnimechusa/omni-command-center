"""Read-only failure trace: filenames/lines only; no request body/token logs."""
import datetime as dt,json,sys,traceback
from pathlib import Path
sys.dont_write_bytecode=True;sys.path.insert(0,'C:/OmniAgent/runner/src')
from cloud_claim_worker28 import build
from cloud_claim_schema28 import parse_request,RequestRejected,canonical_bytes
import consumer28
def main():
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'stage':'build','productionClaims':0,'GraphWrites':0,'requestBodiesLogged':False,'traces':[]}
    try:
        config=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));b=build(config);t=b.transport
        report['stage']='authority_probe';t.probe(config);report['authorityProbePassed']=True
        report['stage']='request_LIST';items=t.list_requests(config['root'],8);report['pendingMetadataCount']=len(items)
        for row in items:
            report['stage']='read_parse_request'
            try:raw,meta=t.read_request(row);request,principal,fingerprint=parse_request(raw,meta,config['principals'])
            except RequestRejected:continue
            report['stage']='existing_receipt_GET_verify';previous=t.read_receipt(config['root'],request['requestId'])
            if previous:
                report['existingReceiptSignatureShape']={'algorithm':(previous.get('signature') or {}).get('algorithm'),'encodedCharacters':len((previous.get('signature') or {}).get('value','')),'keyIdPresent':bool((previous.get('signature') or {}).get('keyId'))}
                report['existingReceiptVerification']=b.verifier(canonical_bytes(previous['payload']),previous['signature'])
                continue
            report['stage']='server_plan_GET_only';now=dt.datetime.now(dt.timezone.utc)
            if request['op']=='claim':t._server_plan(request,now)
            report['stage']='canonical_occurrence_readonly';consumer28.occurrence(request['job'],request['scheduledDate'],shift=request['shift'],at=now) if request['op']!='probe' else None
        report['status']='read_stages_pass_no_claim_executed'
    except Exception as error:
        report.update(status='read_stage_failure',errorType=type(error).__name__,traces=[{'file':Path(f.filename).name,'line':f.lineno,'function':f.name} for f in traceback.extract_tb(error.__traceback__)])
    path=Path('C:/OmniAgent/local/broker-readonly-diagnosis28.json');path.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report))
if __name__=='__main__':main()
