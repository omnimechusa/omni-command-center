"""Existing TCM CLI Graph grant only: one isolated delegated probe and receipt.

No --scope, login, consent, static secret, new account or production claim.
CLI token is captured in process RAM; only safe claim metadata reaches output.
"""
import base64,datetime as dt,hashlib,json,shutil,subprocess,sys,time,uuid
from pathlib import Path
from urllib.parse import quote,urlparse
sys.dont_write_bytecode=True
sys.path.insert(0,'C:/OmniAgent/runner/src')
from graph_journal28 import DRIVE
from cloud_claim_schema28 import canonical_bytes,TEST_PREFIX
from cloud_claim_sign28 import ReceiptSigner
import requests
REPORT=Path('C:/OmniAgent/local/cloud-claim-cli-probe28.json')
TCM='3a25348c-cf47-46fe-ba1a-dd457e6b2c97';TENANT='f84cdcfc-23df-4903-8720-565585fa7f8e'
def main():
    cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));root=cfg['root']
    if not root.startswith(TEST_PREFIX) or cfg.get('allowedOps')!=['probe']:raise ValueError('isolated_probe_only_binding_required')
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'requestWritten':False,'ownerDelegatedGraphE2E':False,'nativeCloudConnectorE2E':False,'productionClaims':0,'newScopeRequest':False,'newLogin':False}
    def save():REPORT.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    save()
    try:
        result=subprocess.run([shutil.which('az') or 'az','account','get-access-token','--subscription',TENANT,'--resource','https://graph.microsoft.com/','--output','json'],capture_output=True,timeout=90)
        if result.returncode:raise RuntimeError('existing_TCM_CLI_Graph_token_unavailable_no_login_attempt')
        token=json.loads(result.stdout.decode('utf-8-sig'))['accessToken']
        claims=json.loads(base64.urlsafe_b64decode(token.split('.')[1]+'==='));scopes=set(claims.get('scp','').split())
        report['existingTokenScopes']=sorted(scopes)
        upn=(claims.get('upn') or claims.get('preferred_username') or claims.get('unique_name') or '').lower()
        report['verifiedTCMClaims']=claims.get('tid')==TENANT and claims.get('oid')==TCM and upn=='tcm@omnimechusa.com' and claims.get('aud') in ('https://graph.microsoft.com','https://graph.microsoft.com/','00000003-0000-0000-c000-000000000000')
        if not report['verifiedTCMClaims']:raise RuntimeError('existing_CLI_identity_not_verified_TCM_Graph')
        if not scopes&{'Files.ReadWrite','Files.ReadWrite.All','Sites.ReadWrite.All'}:
            report.update(status='blocked-existing-CLI-Graph-token-no-file-write-grant',missingGrant='Files.ReadWrite or Files.ReadWrite.All or Sites.ReadWrite.All; no request made');save();return
        session=requests.Session();session.headers['Authorization']='Bearer '+token
        base='https://graph.microsoft.com/v1.0/drives/'+DRIVE
        def graph(method,path,**kw):return session.request(method,base+path,timeout=20,allow_redirects=False,**kw)
        identity=str(uuid.uuid4());body={'schemaVersion':1,'requestId':identity,'op':'probe'};path=root+'/requests/'+identity+'.json'
        response=graph('PUT','/root:/'+quote(path,safe='/')+':/content',data=canonical_bytes(body),headers={'Content-Type':'application/json','If-None-Match':'*'})
        if response.status_code!=201:raise RuntimeError('isolated_delegated_probe_create_HTTP_'+str(response.status_code))
        item=response.json();creator=item.get('createdBy',{}).get('user',{}).get('id');modifier=item.get('lastModifiedBy',{}).get('user',{}).get('id')
        report.update(requestWritten=True,requestId=identity,requestPath=path,receiptPath=root+'/receipts/'+identity+'.json',creatorVerified=creator==TCM,modifierVerified=modifier==TCM,status='waiting-existing-queue-task-natural-tick');save()
        if creator!=TCM or modifier!=TCM:raise RuntimeError('delegated_Graph_createdBy_or_modifier_not_TCM')
        stop=time.monotonic()+240
        while time.monotonic()<stop:
            response=graph('GET','/root:/'+quote(report['receiptPath'],safe='/'))
            if response.status_code==404:time.sleep(5);continue
            if response.status_code!=200:raise RuntimeError('receipt_metadata_HTTP_'+str(response.status_code))
            metadata=response.json();response=graph('GET','/items/'+quote(metadata['id'],safe='')+'/content')
            if response.status_code==302:
                url=response.headers.get('Location','');parsed=urlparse(url)
                if parsed.scheme!='https' or parsed.hostname!='omnimechusa.sharepoint.com' or parsed.username or parsed.password:raise RuntimeError('receipt_download_redirect_not_selected_site')
                response=requests.get(url,timeout=20,allow_redirects=False)
            if response.status_code!=200:raise RuntimeError('receipt_content_HTTP_'+str(response.status_code))
            envelope=response.json();payload=envelope['payload'];sig=envelope['signature'];signer=ReceiptSigner()
            verified=signer.verify(canonical_bytes(payload),sig)
            expected=hashlib.sha256(canonical_bytes(body)).hexdigest()
            valid=verified and payload['requestId']==identity and payload['requestSHA256']==expected and payload['namespace']==root and payload['operation']=='probe' and payload['status']=='probe-ok' and payload['verifiedActor']['aadId']==TCM and payload['result']['journalWritten'] is False
            report.update(ownerDelegatedGraphE2E=bool(valid),receiptKVSignatureVerified=bool(verified),receiptRequestBindingVerified=payload['requestSHA256']==expected,receiptSHA256=hashlib.sha256(response.content).hexdigest(),receiptETag=metadata['eTag'],status='owner-delegated-Graph-E2E-PASS-native-connector-not-tested' if valid else 'blocked-receipt-validation-failed',finishedAtUTC=dt.datetime.now(dt.timezone.utc).isoformat());save();return
        raise RuntimeError('natural_queue_tick_receipt_timeout_no_task_fired')
    except Exception as error:
        report.update(status='blocked',errorType=type(error).__name__)
        if isinstance(error,RuntimeError) and str(error).replace('_','').isalnum():report['errorCode']=str(error)
        save()
    finally:print(json.dumps({k:v for k,v in report.items() if k not in {'requestPath','receiptPath','receiptETag'}}))
if __name__=='__main__':main()
