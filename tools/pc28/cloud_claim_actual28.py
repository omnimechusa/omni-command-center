"""Explicit isolated broker transport proof; never opens production journal.

Remote writes are exclusively the configured UUID test namespace and its flat
test journal. Identity injected below is a synthetic host test, NOT an
owner-created M365 request or an end-to-end Cloud qualification.
"""
import concurrent.futures,datetime as dt,hashlib,json,sys,uuid
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'runner/src'))
from cloud_claim_schema28 import TEST_PREFIX,canonical_bytes,RequestRejected
from cloud_claim_transport28 import Transport
from cloud_claim_sign28 import ReceiptSigner
from cloud_claim_broker28 import Broker
import consumer28
from urllib.parse import quote

def run(config_path,output):
    cfg=json.loads(Path(config_path).read_text('utf-8-sig'))
    if not cfg['root'].startswith(TEST_PREFIX) or cfg['journalPath']!=cfg['root']+'.json':raise ValueError('isolated_UUID_test_binding_required')
    cfg['enabled']=True # In-memory isolated harness only; installed config stays off.
    cfg['testPlan']={'date':dt.datetime.now(consumer28.PT).date().isoformat(),'jobs':[{'job':'TEST-ONLY-broker28','shift':'morning','has_work':True}]}
    t=Transport(cfg);report={'schemaVersion':1,'startedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'productionClaims':0,'productionJournalWrites':0,'ownerCreatedM365E2E':False,'testRoot':cfg['root'],'steps':{}}
    def save():Path(output).write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    save()
    try:
        t.ensure_folder(cfg['root']+'/requests');t.ensure_folder(cfg['root']+'/receipts')
        if t.item(cfg['journalPath']) is not None:raise ValueError('test_journal_already_exists_do_not_reseed')
        initial={'schemaVersion':1,'events':[],'legacyTest':{'claimToken':'TEST-ONLY-preserve-PC-token'}}
        response=t.graph('PUT','/root:/'+quote(cfg['journalPath'],safe='/')+':/content',headers={'If-None-Match':'*','Content-Type':'application/json'},data=canonical_bytes(initial))
        if response.status_code!=201:raise RuntimeError('test_journal_seed_not_created')
        report['steps']['testJournalCreated']=True;save()
        before=t.store.read_snapshot();report['steps']['authoritativeRead']=bool(before.etag);save()
        signer=ReceiptSigner();identity=str(uuid.uuid4());payload={'schemaVersion':1,'testOnly':True,'proof':'immutable-signed-receipt','requestId':identity}
        envelope={'schemaVersion':1,'payload':payload,'signature':signer.sign(canonical_bytes(payload))}
        t.create_receipt(cfg['root'],identity,envelope)
        actual=t.read_receipt(cfg['root'],identity)
        report['steps']['realKVSignatureVerified']=actual==envelope and signer.verify(canonical_bytes(actual['payload']),actual['signature']);save()
        changed={**envelope,'payload':{**payload,'proof':'must-never-replace'}}
        denied=False
        try:t.create_receipt(cfg['root'],identity,changed)
        except RequestRejected:denied=True
        report['steps']['immutableConflictDenied']=denied and t.read_receipt(cfg['root'],identity)==envelope;save()
        if not report['steps']['immutableConflictDenied']:raise RuntimeError('receipt_immutability_failed')
        principal={'aadId':next(iter(cfg['principals'])),'upn':next(iter(cfg['principals'].values()))['upn'],'actor':'claude'}
        day=dt.datetime.now(consumer28.PT).date().isoformat();base={'schemaVersion':1,'job':'TEST-ONLY-broker28','scheduledDate':day,'shift':'morning','occurrence':day+'|TEST-ONLY-broker28|morning'}
        requests=[{**base,'op':'claim','requestId':str(uuid.uuid4())} for _ in range(2)]
        def execute(request):return Transport(cfg).execute(request,principal,hashlib.sha256(canonical_bytes(request)).hexdigest(),cfg)
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(execute,requests))
        report['steps']['actualCASClaimWinners']=sum(r['claimed'] for r in results);save()
        winner=next(r for r in results if r['claimed'])
        renewal={**base,'op':'renew','requestId':str(uuid.uuid4()),'claimId':winner['claimId'],'claimToken':winner['claimToken'],'completedProgressSequence':1,'completedProgressDigest':hashlib.sha256(canonical_bytes(report['steps'])).hexdigest(),'completedWorkKind':'validated-result','immutableOverallDeadline':winner['immutableOverallDeadline']}
        renewed=execute(renewal);report['steps']['actualProgressRenewed']=renewed['renewed'];save()
        finish={**base,'op':'finish','requestId':str(uuid.uuid4()),'claimId':winner['claimId'],'claimToken':winner['claimToken'],'status':'done','reason':'isolated synthetic host transport test only'}
        execute(finish);after=t.store.read_snapshot()
        report['steps']['oneTestSTART']=sum(r['status']=='started' for r in after.document['events'])==1
        report['steps']['legacyTokenPreserved']=after.document['legacyTest']==initial['legacyTest']
        report['steps']['remoteETagChanged']=after.etag!=before.etag
        # An app-created request MUST fail owner binding; do not spoof metadata.
        identity=str(uuid.uuid4());probe={'schemaVersion':1,'op':'probe','requestId':identity}
        response=t.graph('PUT','/root:/'+quote(cfg['root']+'/requests/'+identity+'.json',safe='/')+':/content',headers={'If-None-Match':'*','Content-Type':'application/json'},data=canonical_bytes(probe))
        if response.status_code!=201:raise RuntimeError('isolated_app_probe_not_created')
        result=Broker(cfg,t,signer.sign,signer.verify).tick()
        report['steps']['appCreatedRequestDenied']=any(r.get('reason')=='Graph_creator_or_modifier_not_allowed_owner' for r in result['rejected'])
        report['status']='isolated-transport-tested-owner-M365-E2E-still-required'
    except Exception as error:
        report['status']='blocked';report['errorType']=type(error).__name__
        if isinstance(error,(RuntimeError,ValueError,RequestRejected)) and str(error).replace('_','').isalnum():report['errorCode']=str(error)
    finally:report['finishedAt']=dt.datetime.now(dt.timezone.utc).isoformat();save()
    print(json.dumps({'status':report['status'],'steps':report['steps'],'receipt':str(output)}))
    return 0 if report['status']!='blocked' else 2

def verify_app_request(config_path,output):
    cfg=json.loads(Path(config_path).read_text('utf-8-sig'))
    if not cfg['root'].startswith(TEST_PREFIX):raise ValueError('isolated_test_only')
    cfg['enabled']=True;t=Transport(cfg);signer=ReceiptSigner()
    report=json.loads(Path(output).read_text('utf-8-sig'))
    result=Broker(cfg,t,signer.sign,signer.verify).tick()
    report['steps']['appCreatedRequestDenied']=any(r.get('reason')=='Graph_creator_or_modifier_not_allowed_owner' for r in result['rejected'])
    report['appDenialRetest']={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'fix':'Enable the isolated harness in memory; prior false result was a disabled no-op, not an identity acceptance. Installed config unchanged.','processedCount':len(result['processed']),'rejectedCount':len(result['rejected'])}
    Path(output).write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report['appDenialRetest']|{'appCreatedRequestDenied':report['steps']['appCreatedRequestDenied']}))
    return 0 if report['steps']['appCreatedRequestDenied'] else 2
if __name__=='__main__':raise SystemExit(verify_app_request(sys.argv[1],sys.argv[2]) if '--verify-app-denial' in sys.argv else run(sys.argv[1],sys.argv[2]))
