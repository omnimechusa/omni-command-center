"""ONE user-authorized R30 claude-eng ticket. App writes TICKET only, no probe."""
import datetime as dt,hashlib,json,sys,uuid
from pathlib import Path
from urllib.parse import quote,urlparse
sys.dont_write_bytecode=True
sys.path.insert(0,'C:/OmniAgent/runner/src')
from cloud_claim_transport28 import Transport
from graph_journal28 import DRIVE
from cloud_claim_schema28 import canonical_bytes,trusted_principal,RequestRejected
OUT=Path('C:/OmniAgent/local/broker-native-ticket28.json');CO='Open Construction Projects/Claude outputs'
KNOWN_NATIVE_OWNERS={
    '3a25348c-cf47-46fe-ba1a-dd457e6b2c97':{'upn':'tcm@omnimechusa.com','actor':'claude'},
    '70a2761a-6400-4df1-93bf-5ef5196b5e5c':{'upn':'engineering@omnimechusa.com','actor':'claude'}}

def approved_native_owner_matches(metadata,payload):
    """Both originally approved owners; payload cannot supply its identity."""
    try:actual=trusted_principal(metadata,KNOWN_NATIVE_OWNERS)
    except RequestRejected:return False
    return payload.get('verifiedActor')==actual
def main():
    if OUT.exists():raise RuntimeError('one_ticket_intent_already_exists_do_not_duplicate')
    fixed=json.loads(Path('C:/OmniAgent/local/broker-failure-replay28.json').read_text('utf-8-sig'))
    if fixed.get('status')!='PASS_typed_denial_no_broker_fault':raise RuntimeError('genuine_broker_root_fix_required')
    cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));t=Transport(cfg)
    parents={}
    for label,path in [('request',CO+'/dispatch/claims28/requests'),('done',CO+'/dispatch/done')]:
        response=t.graph('GET','/root:/'+quote(path,safe='/'))
        if response.status_code!=200 or 'folder' not in response.json():raise RuntimeError('existing_native_parent_folder_not_verified')
        parents[label]=response.json()['id']
    request_id=str(uuid.uuid4());ticket_id='broker-owner-probe28-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%d')+'-'+uuid.uuid4().hex[:8]
    request_path=CO+'/dispatch/claims28/requests/'+request_id+'.json';receipt_path=CO+'/dispatch/claims28/receipts/'+request_id+'.json';done_path=CO+'/dispatch/done/'+ticket_id+'.json';ticket_path=CO+'/dispatch/inbox/'+ticket_id+'.json'
    body={'schemaVersion':1,'requestId':request_id,'op':'probe'}
    what=('Tom explicitly authorized ONE genuine native owner M365 broker probe, within this EXISTING engineering hourly run. Keep the current unchanged native model (currently Opus), task and normal queue bookkeeping; no extra run, model switch, login or consent. No PC/Chrome/code/crypto calculator. App certificate creates only the ticket; YOU create the request using the EXISTING delegated Microsoft365 connector. Its owner may be either of the two originally approved identities; the engineering runner does NOT imply the connector uses the engineering mailbox. Never reconnect or switch accounts for this proof.\n'
      'Proof budget <=8 tool calls beyond existing runner bookkeeping: discover native create/read tools if needed (1), read existing broker instructions (1), create request (1), read receipt at most4 times (4), write standard done (1). Use only advertised native schemas; never invent tool names or waits.\n'
      'Create exactly once '+request_path+' with EXACT UTF-8 JSON '+json.dumps(body,separators=(',',':'))+'. Native sharepoint_upload_file parentItemId='+parents['request']+', filename='+request_id+'.json; mapped driveId='+DRIVE+'. No payload actor, claims, finish, renew, job or journal fields. Never copy an app-created request or spoof author metadata.\n'
      'Read/poll file:///'+DRIVE+'/'+receipt_path+' using native read_resource, at most4 reads within four minutes using an already available native wait/retry only if supported. 404 means pending. Do not invent success, spin, add tasks or invoke another model if receipt cannot be obtained within the budget.\n'
      'Success requires SIGNED payload.requestId='+request_id+', payload.operation=probe, payload.namespace='+CO+'/dispatch/claims28, payload.status=probe-ok, payload.result.journalWritten=false and payload.result.GraphAuthority=true. payload.verifiedActor must match the SAME trusted Graph creator AND modifier: EITHER aadId=3a25348c-cf47-46fe-ba1a-dd457e6b2c97 with upn=tcm@omnimechusa.com OR aadId=70a2761a-6400-4df1-93bf-5ef5196b5e5c with upn=engineering@omnimechusa.com. No other identity or mismatched creator/modifier is accepted; payload identity alone is not authority. Use server-attested Graph owner binding and any actual upload-return metadata, without extra authentication. Require payload.requestSHA256 and envelope.signature RS256 fields PRESENT as server audit evidence ONLY. Do NOT compute/compare SHA256 or RSA verification. Broker performs signing/verification/readback. This is PASS_TRANSPORT_ONLY, never a claim/renew/finish-cycle proof.\n'
      'Only substantive writes allowed are this exact request and '+done_path+' (native parentItemId='+parents['done']+'). Do not write receipts, journal, source instructions, business outputs, messages, flags or task definitions. Probe takes NO CLAIM and mutates NO journal.\n'
      'Write normal R30 done JSON with EXACT fields id,status,summary,outputs,worker,model,minutes,at; needs_tom ONLY for status blocked. id='+ticket_id+'. outputs=[] because no draft/test artifact is created and strict R30 done.outputs cannot contain the broker request path. Summary <=10 lines, include requestId, exact receipt path, actual verified echoed fields or exact blocker/pending result. worker and model must name the ACTUAL unchanged native engineering worker/model; do not claim Sonnet or fabricate a model version. Receipt unavailable is failed/pending evidence, not E2E success. Follow existing queue source move/collision rules; no additional ticket. No sends, deletes, BO/QBO/Teams writes.')
    ticket={'id':ticket_id,'lane':'claude-eng','title':'One native owner-created broker probe and receipt (no claim)','brief':{'what':what,'inputs':[CO+'/gate/cloud-claim-instructions28.txt'],'done_when':'The existing native connector, using EITHER originally approved owner matching trusted Graph creator AND modifier, created the exact probe and read the genuine matching signed payload. Otherwise write truthful failed/blocked done. Never infer a claim/renew/finish cycle.','return_lines':3},'outputs':[request_path,done_path],'approvals':'none','created_by':'Tom explicitly authorized; Dewey queued control-plane proof','created_at':dt.datetime.now(dt.timezone.utc).isoformat()}
    # Validate against installed exact R30, not a guessed alternate envelope.
    schema=json.loads(Path('C:/OmniAgent/dispatch/schema.json').read_text('utf-8-sig'))
    sys.path.insert(0,'C:/OmniAgent/dispatch/vendor30');from jsonschema import Draft7Validator,FormatChecker
    Draft7Validator(schema['$defs']['job'],format_checker=FormatChecker()).validate(ticket)
    raw=canonical_bytes(ticket);report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'status':'ONE_TICKET_INTENT','ticketId':ticket_id,'ticketPath':ticket_path,'requestId':request_id,'requestPath':request_path,'receiptPath':receipt_path,'donePath':done_path,'schema':'installed R30 job exact validated','ticketSHA256':hashlib.sha256(raw).hexdigest(),'nativeResult':'PENDING next EXISTING hourly engineering task','nativeOwnerE2E':False,'modelChanged':False,'taskFired':False,'taskDefinitionChanged':False,'requestCreatedByThisTool':False,'journalMutatedByThisTool':False,'certificateWriteScope':'ticket only'}
    OUT.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    response=t.graph('POST','/root:/'+quote(ticket_path,safe='/')+':/createUploadSession',json={'item':{'@microsoft.graph.conflictBehavior':'fail','name':ticket_id+'.json'}})
    if response.status_code!=200:raise RuntimeError('ticket_create_only_session_failed_no_duplicate_retry')
    upload=response.json()['uploadUrl'];parsed=urlparse(upload)
    if parsed.scheme!='https' or parsed.hostname!='omnimechusa.sharepoint.com' or parsed.username or parsed.password:raise RuntimeError('ticket_upload_target_not_selected_site')
    response=t.session.put(upload,headers={'Content-Length':str(len(raw)),'Content-Range':f'bytes 0-{len(raw)-1}/{len(raw)}'},data=raw,timeout=30,allow_redirects=False)
    if response.status_code not in (200,201):raise RuntimeError('ticket_upload_outcome_unconfirmed_no_blind_retry')
    metadata=t.graph('GET','/root:/'+quote(ticket_path,safe='/'))
    if metadata.status_code!=200 or t.content(metadata.json())!=raw:raise RuntimeError('ticket_exact_readback_failed')
    report.update(status='QUEUED_ONE_NATIVE_PROBE_PENDING_EXISTING_RUN',ticketReadbackExact=True,ticketETag=metadata.json()['eTag']);OUT.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'receipt':str(OUT),'ticketId':ticket_id,'requestCreatedByThisTool':False,'taskFired':False}))
if __name__=='__main__':main()
