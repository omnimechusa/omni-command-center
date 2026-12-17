"""User-authorized R30 terminal bookkeeping; no native-process/RPC gate.

Only the exact existing ticket can move running -> existing failed via If-Match.
Original done stays untouched; conflicting destination bytes always stop.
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
def decide(source,destination,expected_sha,ticket_id,running_parent,failed_parent):
    def check(item,parent):
        meta,raw,body=item
        if meta.get('name')!=ticket_id+'.json' or meta.get('parentReference',{}).get('id')!=parent:raise RuntimeError('unexpected_ticket_name_or_parent_STOP')
        if body.get('id')!=ticket_id or body.get('lane')!='claude-eng' or sha(raw)!=expected_sha:raise RuntimeError('ticket_bytes_or_ID_changed_STOP')
        if not meta.get('eTag') or 'file' not in meta or meta.get('remoteItem'):raise RuntimeError('not_exact_versioned_ticket_file_STOP')
    if destination is not None:check(destination,failed_parent)
    if source is not None:check(source,running_parent)
    if source is None and destination is not None:return 'ALREADY_FAILED_IDENTICAL'
    if source is not None and destination is None:return 'MOVE_IF_MATCH'
    if source is not None:raise RuntimeError('both_source_and_destination_exist_STOP')
    raise RuntimeError('source_and_destination_missing_STOP')
def main():
    intent=json.loads((LOCAL/'broker-native-ticket28.json').read_text('utf-8-sig'));prior=json.loads((LOCAL/'broker-native-e2e-proof28.json').read_text('utf-8-sig'));corrected=json.loads((LOCAL/'broker-corrected-criterion-publication28.json').read_text('utf-8-sig'))
    cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));t=Transport(cfg);ticket_id=intent['ticketId'];expected=intent['ticketSHA256'];done_sha=prior['nativeDoneSHA256']
    source_path=CO+'/dispatch/running/'+ticket_id+'.json';dest_path=CO+'/dispatch/failed/'+ticket_id+'.json';artifact=CO+'/dispatch/test/'+ticket_id+'-terminal-failed-cleanup28.json'
    report={'schemaVersion':1,'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'kind':'broker.native-terminal-queue-recovery','status':'VALIDATING_TERMINAL_BOOKKEEPING','ticketId':ticket_id,'sourcePath':source_path,'destinationPath':dest_path,'followupPath':artifact,'originalNativeResult':'FAILED','correctedCriterionVerification':'PASS_TRANSPORT_ONLY','newProductionClaimRenewFinishCycleProven':False,'nativeOSProcessExitAsserted':False,'nativeTaskRPCRequired':False,'moveAttempts':0,'newTickets':0,'newCloudOrModelRuns':0,'journalPUTs':0,'taskOrAuthChanges':False,'rawBodiesOrOwnerIdentifiersIncluded':False}
    record=LOCAL/'broker-terminal-cleanup28.json'
    def save():record.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    def read(path):
        r=t.graph('GET','/root:/'+quote(path,safe='/'))
        if r.status_code==404:return None
        if r.status_code!=200:raise RuntimeError('evidence_metadata_GET_not_200_STOP')
        meta=r.json();raw=t.content(meta);again=t.graph('GET','/root:/'+quote(path,safe='/'))
        if again.status_code!=200 or again.json().get('eTag')!=meta.get('eTag'):raise RuntimeError('evidence_changed_during_read_STOP')
        return meta,raw,json.loads(raw.decode('utf-8-sig'))
    def folder(path):
        r=t.graph('GET','/root:/'+quote(path,safe='/'))
        if r.status_code!=200 or 'folder' not in r.json():raise RuntimeError('expected_existing_queue_folder_unavailable_STOP')
        return r.json()['id']
    def validate_done():
        value=read(intent['donePath'])
        if value is None:raise RuntimeError('terminal_done_missing_STOP')
        meta,raw,body=value
        if sha(raw)!=done_sha or body.get('id')!=ticket_id or body.get('status')!='failed':raise RuntimeError('terminal_done_changed_or_not_failed_STOP')
        sys.path.insert(0,'C:/OmniAgent/dispatch/vendor30');from jsonschema import Draft7Validator,FormatChecker
        schema=json.loads(Path('C:/OmniAgent/dispatch/schema.json').read_text('utf-8-sig'))['$defs']['done']
        Draft7Validator(schema,format_checker=FormatChecker()).validate(body)
        return meta
    save()
    try:
        running_parent=folder(CO+'/dispatch/running');failed_parent=folder(CO+'/dispatch/failed')
        validate_done();req=read(intent['requestPath']);receipt=read(intent['receiptPath'])
        if req is None or receipt is None:raise RuntimeError('positive_bound_probe_evidence_missing_STOP')
        payload=receipt[2]['payload'];expected_request={'schemaVersion':1,'requestId':intent['requestId'],'op':'probe'}
        checks={'actualRequestUnchanged':req[2]==expected_request and sha(req[1])==prior['requestRawSHA256'],'signedReceiptUnchanged':sha(receipt[1])==prior['receiptRawSHA256'],'RS256Verified':ReceiptSigner().verify(canonical_bytes(payload),receipt[2]['signature']),'requestAndOperationBound':payload.get('requestId')==intent['requestId'] and payload.get('operation')=='probe','canonicalDigestBound':payload.get('requestSHA256')==sha(canonical_bytes(req[2])),'trustedGraphOwnerBound':approved_native_owner_matches(req[0],payload),'productionProbePositive':payload.get('namespace')==cfg['root'] and payload.get('status')=='probe-ok' and payload.get('result',{}).get('GraphAuthority') is True,'noProbeJournalWrite':payload.get('result',{}).get('journalWritten') is False}
        if not all(checks.values()):raise RuntimeError('positive_bound_probe_validation_failed_STOP')
        report.update(terminalDoneSchemaValid=True,originalDoneSHA256=done_sha,originalDonePath=intent['donePath'],positiveBoundProbeChecks=checks,actualReceiptSHA256=sha(receipt[1]),correctedVerificationPath=corrected['artifactPath'],correctedVerificationSHA256=corrected['artifactSHA256'])
        source=read(source_path);destination=read(dest_path);decision=decide(source,destination,expected,ticket_id,running_parent,failed_parent);source_id=source[0]['id'] if source else None
        if decision=='MOVE_IF_MATCH':
            fresh=read(source_path);other=read(dest_path);current=decide(fresh,other,expected,ticket_id,running_parent,failed_parent)
            if current=='ALREADY_FAILED_IDENTICAL':decision=current
            else:
                if fresh[0]['eTag']!=source[0]['eTag'] or fresh[0]['id']!=source_id or fresh[1]!=source[1]:raise RuntimeError('source_not_stable_before_move_STOP')
                validate_done();report.update(moveAttempts=1,ifMatchETagSHA256=sha(fresh[0]['eTag'].encode()),beforeTicketSHA256=sha(fresh[1]),conflictBehavior='fail',status='CONDITIONAL_MOVE_IN_FLIGHT');save()
                try:
                    response=t.graph('PATCH','/items/'+quote(source_id,safe=''),params={'@microsoft.graph.conflictBehavior':'fail'},headers={'If-Match':fresh[0]['eTag']},json={'parentReference':{'id':failed_parent}})
                    report['moveHTTP']=response.status_code
                    if response.status_code not in (200,404,409,412):report['moveResponseNeedsAuthoritativeReadback']=True
                except Exception as error:report['moveTransportErrorType']=type(error).__name__
                # Never blindly retry uncertain/412/409 PATCH. Same-destination
                # concurrent finalization is accepted only from fresh evidence.
                after_source=read(source_path);after_dest=read(dest_path)
                if decide(after_source,after_dest,expected,ticket_id,running_parent,failed_parent)!='ALREADY_FAILED_IDENTICAL':raise RuntimeError('move_outcome_not_confirmed_STOP')
                if after_dest[0]['id']!=source_id:raise RuntimeError('destination_not_original_item_STOP')
                decision='MOVED_FAILED_IF_MATCH' if report.get('moveHTTP')==200 else 'IDEMPOTENT_CONCURRENT_SAME_DESTINATION'
        final_source=read(source_path);final_dest=read(dest_path)
        if decide(final_source,final_dest,expected,ticket_id,running_parent,failed_parent)!='ALREADY_FAILED_IDENTICAL':raise RuntimeError('final_queue_readback_not_confirmed_STOP')
        validate_done()
        report.update(status='CLEANUP_COMPLETE_FAILED',queueCleanupState=decision,runningAbsent=True,failedExactOriginalBytes=True,failedTicketSHA256=sha(final_dest[1]),originalDoneStillFailedAndUnchanged=True,destinationOverwritten=False,deletes=0,completionContract='Fresh valid stable R30 same-ID done.failed plus original hashes, positive bound owner probe, and conditional exact queue finalization. No native process-exit inference.')
        save();safe=dict(report);safe.pop('moveTransportErrorType',None)
        raw=canonical_bytes(safe);(LOCAL/'broker-terminal-cleanup-followup28.json').write_bytes(raw)
        existing=read(artifact)
        if existing is not None:
            old=existing[2]
            if old.get('status')!='CLEANUP_COMPLETE_FAILED' or old.get('ticketId')!=ticket_id or old.get('failedTicketSHA256')!=expected or old.get('originalDoneSHA256')!=done_sha:raise RuntimeError('different_followup_destination_exists_STOP')
            report.update(followupPublished=True,followupAlreadyExistsVerified=True,followupSHA256=sha(existing[1]));save();print(json.dumps({'status':report['status'],'queueCleanupState':decision,'followup':artifact,'originalDoneUnchanged':True}));return
        session=t.graph('POST','/root:/'+quote(artifact,safe='/')+':/createUploadSession',json={'item':{'@microsoft.graph.conflictBehavior':'fail','name':Path(artifact).name}})
        if session.status_code!=200:raise RuntimeError('followup_create_only_session_failed')
        upload=session.json()['uploadUrl'];u=urlparse(upload)
        if u.scheme!='https' or u.hostname!='omnimechusa.sharepoint.com' or u.username or u.password:raise RuntimeError('followup_upload_not_selected_site')
        response=t.session.put(upload,headers={'Content-Length':str(len(raw)),'Content-Range':f'bytes 0-{len(raw)-1}/{len(raw)}'},data=raw,timeout=30,allow_redirects=False)
        if response.status_code not in (200,201):raise RuntimeError('followup_upload_unconfirmed_no_blind_retry')
        actual=read(artifact)
        if actual is None or actual[1]!=raw:raise RuntimeError('followup_readback_mismatch')
        validate_done();report.update(followupPublished=True,followupReadbackExact=True,followupSHA256=sha(raw));save()
        print(json.dumps({'status':report['status'],'queueCleanupState':decision,'moveHTTP':report.get('moveHTTP'),'originalDoneUnchanged':True,'followup':artifact,'receipt':str(record)}))
    except Exception as error:
        report.update(status='STOP_NO_FURTHER_MUTATION',errorType=type(error).__name__)
        if isinstance(error,RuntimeError) and str(error).replace('_','').isalnum():report['reason']=str(error)
        save();print(json.dumps({'status':report['status'],'errorType':report['errorType'],'reason':report.get('reason'),'receipt':str(record)}));return 2
if __name__=='__main__':raise SystemExit(main() or 0)
