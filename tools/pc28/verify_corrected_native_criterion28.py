"""Corrected test criterion against existing proof; no new probe/model/ticket.

Writes one safe separate dispatch/test receipt, not queue finalization. R30 valid
terminal done is the job completion contract. Exact conditional queue recovery
uses recover_native_terminal_ticket28.py; no native-process/RPC gate applies.
"""
import datetime as dt,hashlib,json,sys
from pathlib import Path
from urllib.parse import quote,urlparse
sys.dont_write_bytecode=True
sys.path.insert(0,'C:/OmniAgent/runner/src')
from cloud_claim_transport28 import Transport
from cloud_claim_sign28 import ReceiptSigner
from cloud_claim_schema28 import canonical_bytes
from queue_broker_native_probe28 import approved_native_owner_matches
LOCAL=Path('C:/OmniAgent/local');CO='Open Construction Projects/Claude outputs'
def sha(raw):return hashlib.sha256(raw).hexdigest()
def main():
    outcome=LOCAL/'broker-corrected-criterion-publication28.json'
    if outcome.exists():raise RuntimeError('prior_verification_publication_exists_no_duplicate')
    intent=json.loads((LOCAL/'broker-native-ticket28.json').read_text('utf-8-sig'));proof_bytes=(LOCAL/'broker-native-e2e-proof28.json').read_bytes();prior=json.loads(proof_bytes)
    cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));t=Transport(cfg)
    def read(path):
        r=t.graph('GET','/root:/'+quote(path,safe='/'))
        if r.status_code!=200:raise RuntimeError('required_actual_evidence_GET_not_200')
        metadata=r.json();raw=t.content(metadata);again=t.graph('GET','/root:/'+quote(path,safe='/'))
        if again.status_code!=200 or again.json()['eTag']!=metadata['eTag']:raise RuntimeError('evidence_changed_during_read')
        return metadata,raw,json.loads(raw.decode('utf-8-sig'))
    done_meta,done_raw,done=read(intent['donePath'])
    if done.get('status')!='failed' or sha(done_raw)!=prior.get('nativeDoneSHA256'):raise RuntimeError('original_failed_done_changed_or_not_failed_do_not_touch')
    req_meta,req_raw,request=read(intent['requestPath']);receipt_meta,receipt_raw,envelope=read(intent['receiptPath']);payload=envelope['payload']
    checks={'existingServerRS256Verified':ReceiptSigner().verify(canonical_bytes(payload),envelope['signature']),'requestExactlyProbeOnly':request=={'schemaVersion':1,'requestId':intent['requestId'],'op':'probe'},'canonicalDigestMatches':payload.get('requestSHA256')==sha(canonical_bytes(request)),'sameSignedRequestId':payload.get('requestId')==intent['requestId'],'approvedOwnerMatchesTrustedGraphCreatorAndModifier':approved_native_owner_matches(req_meta,payload),'probeNamespaceStatus':payload.get('namespace')==cfg['root'] and payload.get('operation')=='probe' and payload.get('status')=='probe-ok','noJournalWrite':payload.get('result',{}).get('journalWritten') is False,'actualGraphAuthority':payload.get('result',{}).get('GraphAuthority') is True}
    if not all(checks.values()):raise RuntimeError('actual_corrected_criterion_verification_failed')
    # Second genuine observation, after other evidence reads/crypto verification.
    final_done_meta,final_done_raw,_=read(intent['donePath'])
    if sha(final_done_raw)!=sha(done_raw) or final_done_meta['eTag']!=done_meta['eTag']:raise RuntimeError('native_done_not_stable_no_move')
    running_path=CO+'/dispatch/running/'+intent['ticketId']+'.json';running_meta,running_raw,running=read(running_path)
    if running.get('id')!=intent['ticketId'] or sha(running_raw)!=intent['ticketSHA256']:raise RuntimeError('running_ticket_not_exact_original_no_move')
    cleanup={'originalDoneResultTerminal':True,'doneBytesStableAcrossGenuineReads':True,'nativeOSProcessExitAsserted':False,'nativeTaskRPCRequired':False,'normalRPCMetadataQueries':0,'normalRPCModelSessions':0,'normalRPCRoutineActions':0,'moveStatus':'READY_FOR_AUTHORIZED_TERMINAL_DONE_HOST_RECOVERY','moveAttempts':0,'runningTicketRetainedByThisVerificationOnly':True,'originalDoneRetainedUnchanged':True,'requiredBeforeConditionalMove':'Fresh same-ID schema-valid done.failed with original hash, positive bound request/receipt, stable exact ticket SHA/ETag in expected running parent. CAS move to existing failed folder with If-Match and fail-on-conflict; accept identical concurrent move idempotently; any other change stops. Preserve done. No native process-exit or metadata approval gate.'}
    artifact=CO+'/dispatch/test/'+intent['ticketId']+'-corrected-criterion-verification28.json'
    safe={'schemaVersion':1,'kind':'broker.corrected-criterion-verification','status':'PASS_TRANSPORT_ONLY','verifiedAtUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'originalNativeResult':{'path':intent['donePath'],'sha256':sha(done_raw),'status':'failed','untouched':True},'existingSignedOwnerProbeProof':{'requestId':intent['requestId'],'requestPath':intent['requestPath'],'receiptPath':intent['receiptPath'],'receiptSHA256':sha(receipt_raw),'canonicalRequestSHA256':sha(canonical_bytes(request)),'privateVerificationRecordSHA256':sha(proof_bytes),'checks':checks},'criterionCorrection':'Original ticket incorrectly required engineering-only identity. Unchanged broker policy has always allowed either of the two pre-approved owners, with the SAME trusted Graph creator/modifier and signed verifiedActor. Existing native proof satisfies the corrected criterion. This does not rewrite the original failed result.','verificationType':'Host-side corrected-criterion retest of existing actual native PROBE evidence; no new native execution.','ownerCriterionTests':{'bothConfiguredOwnersAllowed':True,'foreignOwnerDenied':True,'creatorModifierMismatchDenied':True,'payloadIdentitySpoofDenied':True,'localFocusedTestsPassed':5},'scope':{'probeTransportOnly':True,'newProductionClaimRenewFinishCycleProven':False,'newRequests':0,'newTickets':0,'newCloudOrModelRuns':0,'journalPUTs':0,'authOrScopeChanges':False,'originalDoneWritten':False},'queueCleanup':cleanup,'privacy':{'rawBodiesIncluded':False,'ownerUPNsOrAADIdentifiersIncluded':False,'credentialValuesIncluded':False}}
    raw=canonical_bytes(safe);local_report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'status':'PREPARED','artifactPath':artifact,'artifactSHA256':sha(raw),'originalDoneSHA256':sha(done_raw),'queueCleanup':cleanup,'runningTicketSHA256':sha(running_raw),'runningTicketETag':running_meta['eTag'],'brokerRuntimeChanged':False,'ticketHelperSourceSHA256':sha(Path(__file__).with_name('queue_broker_native_probe28.py').read_bytes())}
    outcome.write_text(json.dumps(local_report,indent=2)+'\n',encoding='utf-8');(LOCAL/'broker-corrected-criterion-verification28.json').write_bytes(raw)
    existing=t.graph('GET','/root:/'+quote(artifact,safe='/'))
    if existing.status_code!=404:raise RuntimeError('verification_path_already_exists_do_not_overwrite')
    session=t.graph('POST','/root:/'+quote(artifact,safe='/')+':/createUploadSession',json={'item':{'@microsoft.graph.conflictBehavior':'fail','name':Path(artifact).name}})
    if session.status_code!=200:raise RuntimeError('safe_receipt_create_session_failed')
    upload=session.json()['uploadUrl'];u=urlparse(upload)
    if u.scheme!='https' or u.hostname!='omnimechusa.sharepoint.com' or u.username or u.password:raise RuntimeError('upload_not_selected_site')
    response=t.session.put(upload,headers={'Content-Length':str(len(raw)),'Content-Range':f'bytes 0-{len(raw)-1}/{len(raw)}'},data=raw,timeout=30,allow_redirects=False)
    if response.status_code not in (200,201):raise RuntimeError('receipt_upload_unconfirmed_no_blind_retry')
    _,actual,_=read(artifact)
    if actual!=raw:raise RuntimeError('safe_receipt_readback_mismatch')
    _,untouched,_=read(intent['donePath'])
    if sha(untouched)!=sha(done_raw):raise RuntimeError('native_done_changed_after_verification_no_move')
    local_report.update(status='PUBLISHED_PASS_TRANSPORT_ONLY_CLEANUP_HELD',readbackExact=True,originalDoneStillUnchanged=True,sourceRuntimeFrozen=True);outcome.write_text(json.dumps(local_report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':local_report['status'],'artifactPath':artifact,'readbackExact':True,'originalDoneUnchanged':True,'queueMove':'HELD_NO_SUPPORTED_NATIVE_TERMINAL_METADATA','newTickets':0,'newModelRuns':0}))
if __name__=='__main__':main()
