"""Coordinated PC control-plane cutover, called ONLY after Locke's journal flag.

No task fires/definitions, Hub flags, production claims or journal PUTs here.
Prepare is local only; activate publishes CO protocol/rules by Graph CAS and
enables the existing queue hook. Caller owns quiescence/all journal seams.
"""
import argparse,datetime as dt,hashlib,json,sys
from pathlib import Path
from urllib.parse import quote
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'runner/src'))
import graph_journal28 as journal
from cloud_claim_schema28 import CO,PRODUCTION_ROOT,canonical_bytes
from cloud_claim_transport28 import Transport
from cloud_claim_sign28 import ReceiptSigner
from storage import lock
CONFIG=Path('C:/OmniAgent/runner/cloud-claims28.json')
STATE=Path('C:/OmniAgent/local/cloud-claim-current28.json')
PREPARED=Path('C:/OmniAgent/local/cloud-claim-production-ready28.json')
MARKER='R28 CLOUD FILE CLAIM V1'
PRELUDE='''R28 CLOUD FILE CLAIM V1 (PC control plane only; Hub flags remain OFF).
Before EACH actual due JOB LIST job or original PC recovery occurrence, read gate/cloud-claims28.json through the EXISTING Microsoft 365 connector on the mapped drive above. When enabled=true, use this file broker instead of any Windows CLI or direct shift-journal replacement. All existing jobs/procedures/schedules remain; source has_work rules and certified PC release admission are unchanged. Missing/disabled/unreadable broker authority is a control-plane blocker: never invent START, bypass a claim, replace history or request a PC folder grant.
CENTRAL 3c OVERRIDE OF LEGACY JOURNAL STEPS: Any step saying append/write/upload gate/shift-journal.json uses claim/renew/finish receipt protocol instead. Never write the journal directly or upload a whole copy. This overrides the journal instructions in ALL individual procedures without changing any other individual rule or editing the five procedure files. For journal coordination Cloud writes ONLY its fixed requests/<UUID>.json and polls receipts; it never writes receipts or the journal.
EXACT FILE OPERATIONS: use the native connector's advertised upload/create-file tool (existing sharepoint_upload_file), site https://omnimechusa.sharepoint.com/sites/OmniMech, Shared Documents/Open Construction Projects/Claude outputs/dispatch/claims28/requests/<new-lowercase-UUID>.json, UTF-8 JSON, create once/no overwrite. The SharePoint connector equivalent is CreateFile(dataset=site,folderPath=/Shared Documents/Open Construction Projects/Claude outputs/dispatch/claims28/requests,name=<UUID>.json,body=<JSON>). Read/poll the SAME UUID receipt with existing read_resource at file:///b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/Open Construction Projects/Claude outputs/dispatch/claims28/receipts/<UUID>.json (equivalent GetFileContentByPath). A 404 is pending, never permission. Bounded poll up to four minutes within this existing run; no new Claude task/run. Uncertain retry uses the SAME UUID and identical body.
CLAIM JSON fields ONLY: schemaVersion:1, requestId:<UUID>, op:"claim", job:<exact actual dayplan/JOB LIST job or pc-handoff:original-occurrence>, scheduledDate:<original scheduled PT YYYY-MM-DD>, shift:<morning|midday|evening>, occurrence:<canonical original occurrence>, leaseSeconds:900. Ordinary occurrence is date|canonical-job|shift. The five PC jobs use original slots: reply-drafts 05:40/12:55/19:05; field-knowledge-delta 12:55/19:05; lucas-filing 19:10; todo-done-check-judgment 05:45; ideas-judgment-r27 19:15. Reply per-shift aliases canonicalize to reply-drafts; lucas-filing-backstop to lucas-filing; todo-done-check to todo-done-check-judgment. Recovery retains pc-handoff:<original-date>|<canonical-job>|<original-slot>, never relabel tomorrow/today. Server verifies its own fresh actual dayplan, live read-only PC release/task/proof admission and authoritative shared journal. Payload actor/identity/paths are forbidden; Graph creator AND modifier must be the same approved TCM/engineering owner.
Do no job work until the signed immutable receipt matches requestId, namespace, operation, verified owner and the returned canonical request digest PRESENT as server audit evidence (do NOT compute or independently compare SHA256), status=processed and result.claimed=true. Broker verifies the existing new-KV RS256 signature and exact Graph receipt readback before acknowledgement. Native client cryptographic verification is not claimed; malformed/mismatched/denied/uncertain receipts never authorize work. Preserve returned claimId/claimToken privately within this run, leaseUntil and immutableOverallDeadline; never log capabilities. Lease must remain unexpired before every continuation/publication. Request op:"probe" with ONLY schemaVersion/requestId/op performs no journal mutation.
RENEW uses a NEW UUID, same occurrence/claimId/claimToken, op:"renew", leaseSeconds<=900, EXACT original immutableOverallDeadline, completedProgressSequence=prior+1, completedProgressWitness={"tool":"read_resource","source":"<actual drive-relative source path>","resultRef":"step:<actual-completed-step-identifier>"} (NO client hash calculation; broker canonicalizes this exact structured witness and computes SHA256 internally; legacy completedProgressDigest remains accepted for existing PC/code clients), completedWorkKind=<completed-source|validated-result|completed-unit>. All base claim occurrence fields remain required. Never renew from time, cached unchanged work, PID, logs or token streaming. Require confirmed renewed=true plus new unexpired lease; no extension past immutable deadline. On lost/expired/rejected/uncertain renewal STOP source continuation and ALL publication before expiry; never revive a claim or silently switch identity.
PUBLICATION ORDER: Before EACH business-output write allowed by the unchanged procedure, confirm your latest successful claim/renew receipt is still owned, unexpired and before its immutable overall deadline; if authority is lost/uncertain or insufficient time remains, STOP before that write. Renew only using genuine completed progress, never a clock-only extension. Complete permitted writes under that live claim, then FINISH AFTER confirmed publication (or failed with the truthful partial-result reason). Finishing revokes continuation authority: never finish first and then publish. The broker does not make multiple Cloud output writes atomic and cannot server-fence an independent connector upload; no distributed exactly-once/atomic-multioutput guarantee is claimed. On partial output or uncertain finish, report what is confirmed, preserve results and stop; do not blindly repeat uploads or invent success.
FINISH uses a NEW UUID, same base occurrence/claimId/claimToken, op:"finish", status:"done" or "failed", bounded nonsecret reason. Await its verified receipt. No direct journal writes or stripped PC claim fields. A normal actionable FLAG may be valid output; do not label policy-blocked external FK publication LIVE. Preserve every prior event and unchanged JOB LIST until three clean live Pacific days. If a native connector operation is unavailable, state its exact unavailable operation and stop; no new login/grant/task. First natural owner-created connector claim E2E remains PENDING until an actual receipt proves it.
'''
def sha(raw):return hashlib.sha256(raw).hexdigest()
def patch_rules(raw):
    text=raw.decode('utf-8-sig');newline='\r\n' if b'\r\n' in raw else '\n';text=text.replace('\r\n','\n')
    if MARKER in text:raise ValueError('central_broker_marker_already_present_review_required')
    if text.count('==== JOB LIST')!=1:raise ValueError('exact_JOB_LIST_boundary_required')
    old_list=text[text.index('==== JOB LIST'):];lines=text.splitlines(keepends=True)
    index=next(i for i,line in enumerate(lines) if line.startswith('PROCEDURES:'))+1
    lines.insert(index,PRELUDE+'\n');new=''.join(lines)
    if new[new.index('==== JOB LIST'):]!=old_list:raise ValueError('JOB_LIST_changed')
    return (b'\xef\xbb\xbf' if raw.startswith(b'\xef\xbb\xbf') else b'')+new.replace('\n',newline).encode('utf-8')
def prepare():
    proof=json.loads(Path('C:/OmniAgent/local/cloud-claim-final-proof28.json').read_text('utf-8-sig'))
    if proof.get('status')!='isolated-transport-tested-owner-M365-E2E-still-required' or not all(v is True or k=='actualCASClaimWinners' and v==1 for k,v in proof['steps'].items()):raise ValueError('actual_isolated_proof_not_green')
    cfg=json.loads(CONFIG.read_text('utf-8-sig'));cfg.update(enabled=True,root=PRODUCTION_ROOT,journalPath=CO+'/gate/shift-journal.json',allowedOps=['probe','claim','finish','renew'],maxRequests=8)
    prepared={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'config':cfg,'sourceSHA256':{p.name:sha(p.read_bytes()) for p in (REPO/'runner/src').glob('cloud_claim_*28.py')},'instructionsSHA256':sha(PRELUDE.encode()),'actualProof':'C:/OmniAgent/local/cloud-claim-final-proof28.json','ownerM365E2E':'PENDING natural scheduled connector receipt; not an extra approval gate','activationCallerOwns':['all PC journal seams/proof bindings','fresh exact local/cloud baseline','no old loaded writers','coordinated journal productionEnabled flag'],'activationCreatesSTART':False,'HubFlagsTouched':False}
    PREPARED.write_text(json.dumps(prepared,indent=2)+'\n',encoding='utf-8');return prepared
def activate():
    prepared=json.loads(PREPARED.read_text('utf-8-sig'))
    if journal.server_config().get('productionEnabled') is not True:raise ValueError('Locke_coordinated_journal_activation_required_first')
    for name,expected in prepared['sourceSHA256'].items():
        if sha((REPO/'runner/src'/name).read_bytes())!=expected:raise ValueError('prepared_broker_source_changed_reprepare_required')
    stamp=dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ');backup=Path('C:/OmniAgent/round28-backups')/('cloud-claim-production-'+stamp);backup.mkdir(parents=True,exist_ok=False)
    original=CONFIG.read_bytes();(backup/'cloud-claims28.json.before').write_bytes(original)
    disabled=json.loads(original.decode('utf-8-sig'));disabled['enabled']=False;CONFIG.write_bytes(canonical_bytes(disabled))
    result={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'backup':str(backup),'files':[],'productionClaimsCreated':0,'productionJournalWrites':0,'taskChanges':False,'tasksFired':False,'HubFlagsTouched':False,'ownerM365E2E':'PENDING','nativeConnectorE2E':'PENDING'}
    def save():
        (backup/'receipt.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
        Path('C:/OmniAgent/local/cloud-claim-production-activation28.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    save()
    try:
        with lock(Path('C:/OmniAgent/runner/locks/cloud-claim-broker28.lock'),timeout=45):
            store=journal.store_for(journal.PRODUCTION);before=store.read_snapshot()
            result['journalBefore']={'sha256':before.content_sha256,'etag':before.etag};save()
            # Refuse an unrecognized installed broker version; never overwrite
            # another owner's runtime edit merely because our source differs.
            known=json.loads(Path('C:/OmniAgent/local/cloud-claim-install28.json').read_text('utf-8-sig'))
            hashes={r['path']:r['afterSHA256'] for r in known['files']}
            amendment=json.loads(Path('C:/OmniAgent/local/cloud-claim-probe-install28.json').read_text('utf-8-sig'))
            hashes.update({r['path']:r['afterSHA256'] for r in amendment['files']})
            changes=[]
            for name,expected in prepared['sourceSHA256'].items():
                target=Path('C:/OmniAgent/runner/src')/name;old=target.read_bytes() if target.exists() else None;new=(REPO/'runner/src'/name).read_bytes()
                if old is not None and sha(old) not in (hashes.get(str(target)),expected):raise ValueError('unexpected_installed_broker_edit')
                if old==new:continue
                path=backup/(name+'.before') if old is not None else None
                if path:path.write_bytes(old)
                changes.append((target,new))
                result['files'].append({'path':str(target),'backup':str(path) if path else None,'beforeSHA256':sha(old) if old is not None else None,'afterSHA256':expected,'backupType':'exact-before-edit' if path else 'new-file-no-prior-version'})
            save()
            for target,new in changes:target.write_bytes(new)
            cfg=prepared['config'];transport=Transport(cfg);transport.ensure_folder(PRODUCTION_ROOT+'/requests');transport.ensure_folder(PRODUCTION_ROOT+'/receipts')
            signer=ReceiptSigner();signer._ready()
            contract={'schemaVersion':1,'kind':'R28-cloud-file-claim-control','enabled':True,'namespace':PRODUCTION_ROOT,'requestPath':PRODUCTION_ROOT+'/requests/<UUID>.json','receiptPath':PRODUCTION_ROOT+'/receipts/<UUID>.json','operations':['probe','claim','renew','finish'],'maxLeaseSeconds':900,'signingKeyId':signer.key_id,'firstOwnerConnectorE2E':'PENDING','HubFlagsEnabled':False}
            def publish(path,raw,expected_old=None):
                # Every existing control file gets an exact original backup
                # and If-Match; every new one uses fail-on-conflict sessions.
                meta=transport.graph('GET','/root:/'+quote(path,safe='/'))
                if meta.status_code==200:
                    item=meta.json();old=transport.content(item)
                    if expected_old is not None and old!=expected_old:raise RuntimeError('control_original_changed_do_not_overwrite')
                    local=backup/(sha(path.encode())+'.original');local.write_bytes(old)
                    result['files'].append({'graphPath':path,'backup':str(local),'beforeSHA256':sha(old),'afterSHA256':sha(raw)});save()
                    response=transport.graph('PUT','/items/'+quote(item['id'],safe='')+'/content',headers={'If-Match':item['eTag'],'Content-Type':'application/json' if path.endswith('.json') else 'text/plain; charset=utf-8'},data=raw)
                    if response.status_code!=200:raise RuntimeError('control_file_CAS_not_confirmed')
                elif meta.status_code==404:
                    response=transport.graph('PUT','/root:/'+quote(path,safe='/')+':/content',headers={'If-None-Match':'*','Content-Type':'application/json' if path.endswith('.json') else 'text/plain; charset=utf-8'},data=raw)
                    if response.status_code!=201:raise RuntimeError('new_control_file_not_created')
                    result['files'].append({'graphPath':path,'backup':None,'beforeSHA256':None,'afterSHA256':sha(raw),'newFile':True});save()
                else:raise RuntimeError('control_metadata_unavailable')
                current=transport.graph('GET','/root:/'+quote(path,safe='/'))
                if current.status_code!=200 or transport.content(current.json())!=raw:raise RuntimeError('control_file_readback_mismatch')
            rules_path=CO+'/gate/procedures/shift-rules.txt';row=transport.graph('GET','/root:/'+quote(rules_path,safe='/'))
            if row.status_code!=200:raise RuntimeError('central_rules_unavailable')
            old_rules=transport.content(row.json());new_rules=patch_rules(old_rules)
            publish(CO+'/gate/cloud-claims28.json',canonical_bytes(contract))
            publish(CO+'/gate/cloud-claim-instructions28.txt',PRELUDE.encode())
            # Recheck the original read, preserving other agents' central edits.
            latest=transport.graph('GET','/root:/'+quote(rules_path,safe='/'))
            if latest.status_code!=200 or latest.json()['eTag']!=row.json()['eTag']:raise RuntimeError('central_rules_changed_reprepare_without_overwrite')
            publish(rules_path,new_rules,expected_old=old_rules)
            publish(CO+'/claude/MIRROR-LOG-row-R28-CLOUD-CLAIM.md',('R28 central rule only: concrete M365 file claim/renew/finish broker. JOB LIST and individual procedures unchanged. Existing queue task unchanged. Production activation creates no START. First native owner connector receipt PENDING.\n').encode())
            CONFIG.write_bytes(canonical_bytes(cfg));result['brokerConfigSHA256']=sha(CONFIG.read_bytes())
            after=store.read_snapshot();result['journalAfter']={'sha256':after.content_sha256,'etag':after.etag};result['journalUnchangedDuringActivation']=before.content_sha256==after.content_sha256
            result.update(status='PRODUCTION_CONTROL_PLANE_ENABLED_OWNER_E2E_PENDING',allSourceHashesReadbackMatch=all(sha((Path('C:/OmniAgent/runner/src')/n).read_bytes())==h for n,h in prepared['sourceSHA256'].items()),jobListUnchanged=old_rules[old_rules.index(b'==== JOB LIST'):]==new_rules[new_rules.index(b'==== JOB LIST'):]);save()
    except Exception as error:
        result.update(status='BLOCKED_CONFIG_DISABLED',errorType=type(error).__name__)
        current=json.loads(CONFIG.read_text('utf-8-sig'));current['enabled']=False;CONFIG.write_bytes(canonical_bytes(current));save();raise
    state=json.loads(STATE.read_text('utf-8-sig'));state.update(availability=result['status'],productionReady=True,productionActivationReceipt='C:/OmniAgent/local/cloud-claim-production-activation28.json',ownerE2EBlocksAuthorizedCutover=False,ownerCreatedM365E2E=False,nativeConnectorE2E=False,sourceFixNeeded=False,exactCloudCallableInterfaceOrNull={'scope':'production control plane','connector':'existing native scheduled M365','dataset':'https://omnimechusa.sharepoint.com/sites/OmniMech','createOperation':'CreateFile / existing sharepoint_upload_file','folderPath':'/Shared Documents/'+PRODUCTION_ROOT+'/requests','name':'<UUID>.json','pollOperation':'GetFileContentByPath / existing read_resource','pollPath':'/Shared Documents/'+PRODUCTION_ROOT+'/receipts/<same UUID>.json','instructions':CO+'/gate/cloud-claim-instructions28.txt','contract':CO+'/gate/cloud-claims28.json'});STATE.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8')
    return result
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--activate',action='store_true');args=parser.parse_args()
    if args.activate:result=activate();print(json.dumps({'status':result['status'],'receipt':'C:/OmniAgent/local/cloud-claim-production-activation28.json'}))
    else:prepare();print(json.dumps({'status':'PREPARED_ONLY_NO_PRODUCTION_MUTATION','callback':'python cloud_claim_production28.py --activate AFTER Locke atomic journal cutover','manifest':str(PREPARED)}))
