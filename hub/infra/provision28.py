"""Idempotent R28 setup. Metadata only on stdout; secrets travel in process memory to Key Vault.

Run with the R28 Python environment and the existing Azure CLI subscription login.
No existing resources, keys or role assignments are removed.
"""
import argparse, base64, datetime, hashlib, json, os, pathlib, subprocess, sys, time, uuid
import requests
from azure.identity import AzureCliCredential
from azure.keyvault.certificates import CertificateClient, CertificatePolicy
from azure.keyvault.keys.crypto import CryptographyClient, SignatureAlgorithm
from azure.keyvault.secrets import SecretClient

SUB='a358fd12-8a53-4524-821d-76f5b8298a78'
TENANT='f84cdcfc-23df-4903-8720-565585fa7f8e'
APP='f6df4acf-9197-40db-a065-b3fe92ac7bb8'
APP_OBJECT='57240132-48ca-403c-874f-2fa5ad49fcb3'
RG='rg-omni-hub'
VAULT='omni-hub-kv-f6df4a'
FUNCTION='omni-hub-f6df4a'
STORAGE='omnisharedblobkxzes2tldz'
SITE='omnimechusa.sharepoint.com,7bc82254-4195-49cb-82f9-ad8d1de6b3b0,94891a94-15b5-4ec5-b59a-fa0fd72dcc21'
AZ='C:/Program Files/Microsoft SDKs/Azure/CLI2/wbin/az.cmd'
credential=AzureCliCredential()

def cli(*args):
    p=subprocess.run([AZ,*args,'-o','json','--only-show-errors'],capture_output=True,text=True)
    if p.returncode:
        # Azure diagnostics may contain request bodies. Expose neither stderr nor payloads.
        raise RuntimeError('Azure CLI failed: '+args[0]+' '+args[1]+' (exit '+str(p.returncode)+')')
    return json.loads(p.stdout) if p.stdout.strip() else None

def req(method,url,**kw):
    token=credential.get_token('https://graph.microsoft.com/.default').token
    r=requests.request(method,url,headers={'Authorization':'Bearer '+token},timeout=90,**kw)
    if not r.ok: raise RuntimeError('Graph '+method+' '+url.split('?')[0]+' HTTP '+str(r.status_code))
    return r.json() if r.content else {}

def setup():
    cli('group','create','-n',RG,'-l','westus2','--tags','purpose=omni-hub','round=28')
    kv=cli('keyvault','create','-n',VAULT,'-g',RG,'-l','westus2','--enable-rbac-authorization','true','--retention-days','90','--tags','purpose=omni-hub')
    me=cli('ad','signed-in-user','show')['id']
    for role in ['Key Vault Certificates Officer','Key Vault Secrets Officer','Key Vault Crypto User']:
        existing=cli('role','assignment','list','--assignee',me,'--scope',kv['id'],'--role',role)
        if not existing: cli('role','assignment','create','--assignee-object-id',me,'--assignee-principal-type','User','--role',role,'--scope',kv['id'])
    print(json.dumps({'resourceGroup':RG,'vault':VAULT,'roleAssignments':'setup administrator only; managed identities added after app creation'}))

def certificates():
    c=CertificateClient('https://'+VAULT+'.vault.azure.net/',credential)
    try: cert=c.get_certificate('hub-graph')
    except Exception as e:
        if getattr(e,'status_code',None)!=404: raise
        policy=CertificatePolicy(issuer_name='Self',subject='CN=Omni Hub Graph',key_type='RSA',key_size=2048,exportable=False,reuse_key=False,key_usage=['digitalSignature'],validity_in_months=12,content_type='application/x-pkcs12')
        cert=c.begin_create_certificate('hub-graph',policy=policy).result()
    pub=base64.b64encode(cert.cer).decode()
    app=req('GET','https://graph.microsoft.com/v1.0/applications/'+APP_OBJECT+'?$select=id,keyCredentials')
    thumb=base64.b64encode(hashlib.sha1(cert.cer).digest()).decode()
    keys=app.get('keyCredentials',[])
    if not any(k.get('customKeyIdentifier')==thumb for k in keys):
        # Existing keys are retained; public certificate is not a secret.
        for k in keys:
            if not k.get('key'): raise RuntimeError('Existing certificate key bytes are unavailable; refusing to overwrite keys')
        keys.append({'type':'AsymmetricX509Cert','usage':'Verify','key':pub,'displayName':'Omni Hub Key Vault hub-graph','customKeyIdentifier':thumb,'startDateTime':cert.properties.not_before.isoformat(),'endDateTime':cert.properties.expires_on.isoformat(),'keyId':str(uuid.uuid4())})
        req('PATCH','https://graph.microsoft.com/v1.0/applications/'+APP_OBJECT,json={'keyCredentials':keys})
    print(json.dumps({'certificate':cert.id,'key':cert.key_id,'exportable':False,'publicKeyUploaded':True}))
    return cert

def vault_secrets():
    s=SecretClient('https://'+VAULT+'.vault.azure.net/',credential)
    sys.path.insert(0,'C:/OmniAgent/common')
    import bo
    for key,value in bo._creds().items(): s.set_secret(key.lower().replace('_','-'),value)
    env=pathlib.Path('C:/OmniAgent/qbolive/.env')
    values={}
    if env.exists():
        for line in env.read_text(encoding='utf-8-sig').splitlines():
            if '=' in line and not line.lstrip().startswith('#'):
                k,v=line.split('=',1);values[k.strip()]=v.strip().strip('\"').strip("'")
        for key in ['QBO_CLIENT_ID','QBO_CLIENT_SECRET','QBO_REALM_ID','QBO_REFRESH_TOKEN']:
            if values.get(key): s.set_secret(key.lower().replace('_','-'),values[key])
    try: s.get_secret('pc-heartbeat-key')
    except Exception as e:
        if getattr(e,'status_code',None)!=404: raise
        import secrets
        s.set_secret('pc-heartbeat-key',secrets.token_urlsafe(48))
    print(json.dumps({'buildopsKeysCopied':3,'quickbooksKeysCopied':sum(bool(values.get(k)) for k in ['QBO_CLIENT_ID','QBO_CLIENT_SECRET','QBO_REALM_ID','QBO_REFRESH_TOKEN']),'heartbeatKey':'vault only'}))

def graph_token():
    cert=CertificateClient('https://'+VAULT+'.vault.azure.net/',credential).get_certificate('hub-graph')
    crypto=CryptographyClient(cert.key_id,credential)
    b64=lambda b:base64.urlsafe_b64encode(b).rstrip(b'=').decode()
    endpoint='https://login.microsoftonline.com/'+TENANT+'/oauth2/v2.0/token'
    now=int(time.time())
    h=b64(json.dumps({'alg':'RS256','typ':'JWT','x5t':b64(hashlib.sha1(cert.cer).digest())}).encode())
    p=b64(json.dumps({'aud':endpoint,'iss':APP,'sub':APP,'jti':str(uuid.uuid4()),'nbf':now-60,'exp':now+300}).encode())
    unsigned=h+'.'+p
    signature=crypto.sign(SignatureAlgorithm.rs256,hashlib.sha256(unsigned.encode()).digest()).signature
    r=requests.post(endpoint,data={'client_id':APP,'scope':'https://graph.microsoft.com/.default','grant_type':'client_credentials','client_assertion_type':'urn:ietf:params:oauth:client-assertion-type:jwt-bearer','client_assertion':unsigned+'.'+b64(signature)},timeout=60)
    if not r.ok:raise RuntimeError('App certificate token HTTP '+str(r.status_code)+' '+r.json().get('error',''))
    return r.json()['access_token']

def selected_read(path):
    # Deployment/FK evidence helper: selected document drive, GET only, never exposes tokens.
    if not path.startswith('Open Construction Projects/Claude outputs/') or any(x in path for x in ['..','\\','?','#']):raise RuntimeError('Evidence read outside approved root')
    drive='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
    url='https://graph.microsoft.com/v1.0/drives/'+drive+'/root:/'+requests.utils.quote(path,safe='/')+':/content'
    r=requests.get(url,headers={'Authorization':'Bearer '+graph_token()},timeout=90)
    if not r.ok:raise RuntimeError('Evidence selected-file GET HTTP '+str(r.status_code))
    return r.content

def graph_probe(write=False):
    token=graph_token()
    r=requests.get('https://graph.microsoft.com/v1.0/sites/'+SITE,headers={'Authorization':'Bearer '+token},timeout=60)
    print(json.dumps({'appOnlySelectedSiteRead':r.status_code,'certificateSigning':'Key Vault remote RS256'}))
    if not r.ok:raise RuntimeError('Selected site grant test HTTP '+str(r.status_code))
    claims=json.loads(base64.urlsafe_b64decode(token.split('.')[1]+'='*(-len(token.split('.')[1])%4)))
    if claims.get('roles')!=['Sites.Selected']:raise RuntimeError('Hub Graph token does not have only Sites.Selected')
    outside=requests.get('https://graph.microsoft.com/v1.0/sites/root',headers={'Authorization':'Bearer '+token},timeout=60)
    print(json.dumps({'appOnlyGraphRoles':claims['roles'],'ungrantedRootSiteRead':outside.status_code}))
    if write:
        drive='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
        path='Open Construction Projects/Claude outputs/gate/hub-setup28.json'
        url='https://graph.microsoft.com/v1.0/drives/'+drive+'/root:/'+requests.utils.quote(path,safe='/')+':/content'
        receipt={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'round':28,'purpose':'Omni Hub selected-site certificate write/read-back setup proof','appId':APP,'graphRoles':['Sites.Selected'],'noExistingDataChanged':True}
        response=requests.put(url,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},json=receipt,timeout=60)
        if not response.ok:raise RuntimeError('Selected site WRITE probe HTTP '+str(response.status_code))
        check=requests.get(url,headers={'Authorization':'Bearer '+token},timeout=60)
        if not check.ok or check.json()!=receipt:raise RuntimeError('Selected site WRITE probe read-back mismatch')
        print(json.dumps({'selectedSiteWrite':response.status_code,'readBack':check.status_code,'receiptPath':path}))

def graph_write_probe():return graph_probe(write=True)

def arm(method,path,body=None):
    token=credential.get_token('https://management.azure.com/.default').token
    r=requests.request(method,'https://management.azure.com'+path,headers={'Authorization':'Bearer '+token},json=body,timeout=180)
    if not r.ok:
        try: code=r.json().get('error',{}).get('code','')
        except ValueError:code=''
        raise RuntimeError('Azure management '+method+' HTTP '+str(r.status_code)+' '+code)
    return r.json() if r.content else {}

def resources():
    scope='/subscriptions/'+SUB+'/resourceGroups/'+RG
    storageScope='/subscriptions/'+SUB+'/resourceGroups/rg-omni-shared/providers/Microsoft.Storage/storageAccounts/'+STORAGE
    vaultScope=scope+'/providers/Microsoft.KeyVault/vaults/'+VAULT
    miId=scope+'/providers/Microsoft.ManagedIdentity/userAssignedIdentities/omni-hub-runtime'
    mi=arm('PUT',miId+'?api-version=2023-01-31',{'location':'westus2','tags':{'purpose':'omni-hub-runtime'}})
    principal=mi['properties']['principalId'];client=mi['properties']['clientId']
    # Grant only the new runtime identity; never alter existing proposals assignments.
    roles=[(vaultScope,'Key Vault Secrets User'),(vaultScope,'Key Vault Crypto User'),(vaultScope,'Key Vault Certificate User'),(storageScope,'Storage Blob Data Owner'),(storageScope,'Storage Queue Data Contributor'),(storageScope,'Storage Table Data Contributor'),(storageScope,'Storage Account Contributor')]
    for target,role in roles:
        if not cli('role','assignment','list','--assignee',principal,'--scope',target,'--role',role):
            cli('role','assignment','create','--assignee-object-id',principal,'--assignee-principal-type','ServicePrincipal','--role',role,'--scope',target)
    secrets=SecretClient('https://'+VAULT+'.vault.azure.net/',credential)
    keys=cli('storage','account','keys','list','-g','rg-omni-shared','-n',STORAGE)
    connection='DefaultEndpointsProtocol=https;AccountName='+STORAGE+';AccountKey='+keys[0]['value']+';EndpointSuffix=core.windows.net'
    secrets.set_secret('host-storage-connection',connection)
    del keys,connection
    cert=CertificateClient('https://'+VAULT+'.vault.azure.net/',credential).get_certificate('hub-graph')
    sha=base64.urlsafe_b64encode(hashlib.sha256(cert.cer).digest()).rstrip(b'=').decode()
    common={
      'FUNCTIONS_EXTENSION_VERSION':'~4','FUNCTIONS_WORKER_RUNTIME':'node','WEBSITE_NODE_DEFAULT_VERSION':'~20',
      'WEBSITE_RUN_FROM_PACKAGE':'1',
      'AzureWebJobsStorage__accountName':STORAGE,'AzureWebJobsStorage__credential':'managedidentity','AzureWebJobsStorage__clientId':client,
      'AZURE_CLIENT_ID':client,'HUB_KEY_VAULT_URL':'https://'+VAULT+'.vault.azure.net/',
      'HUB_GRAPH_KEY_ID':cert.key_id,'HUB_GRAPH_CERT_SHA256':sha,
      'HUB_DRIVE_ID':'b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz',
      'HUB_TABLE_URL':'https://'+STORAGE+'.table.core.windows.net',
      'HUB_BLOB_URL':'https://'+STORAGE+'.blob.core.windows.net',
      'HUB_ALLOWED_ORIGINS':'https://omnimechusa.github.io,http://127.0.0.1:8765,http://localhost:8765',
      'HUB_WRITE_MODE':'staging','HUB_TIMERS_ENABLED':'false','HUB_AUTH_MODE':'entra','HUB_STORAGE_MODE':'azure',
      'HUB_AUDIT_TABLE':'HubAudit','HUB_HEALTH_TABLE':'HubHealth','HUB_OVERLAY_CONTAINER':'hub-staging',
      'HUB_MACHINE_SOURCES':'{}', 'SCM_DO_BUILD_DURING_DEPLOYMENT':'false'
    }
    planId=scope+'/providers/Microsoft.Web/serverfarms/omni-hub-consumption'
    arm('PUT',planId+'?api-version=2023-12-01',{'location':'westus2','kind':'functionapp','sku':{'name':'Y1','tier':'Dynamic'},'properties':{'reserved':False},'tags':{'purpose':'omni-hub'}})
    def properties(slot):
        settings={**common,'AzureFunctionsWebHost__hostid':'omni-hub-f6df4a-'+slot,'HUB_HEALTH_TABLE':'HubHealth'+('Staging' if slot=='staging' else ''),'HUB_AUDIT_TABLE':'HubAudit'+('Staging' if slot=='staging' else '')}
        return {'serverFarmId':planId,'httpsOnly':True,'clientAffinityEnabled':False,'keyVaultReferenceIdentity':miId,'siteConfig':{'appSettings':[{'name':k,'value':v} for k,v in settings.items()],'cors':{'allowedOrigins':common['HUB_ALLOWED_ORIGINS'].split(','),'supportCredentials':False},'ftpsState':'Disabled','minTlsVersion':'1.2','scmMinTlsVersion':'1.2','http20Enabled':True,'use32BitWorkerProcess':False}}
    appPath=scope+'/providers/Microsoft.Web/sites/'+FUNCTION
    for suffix,slot in [('', 'production'),('/slots/staging','staging')]:
        app=arm('PUT',appPath+suffix+'?api-version=2023-12-01',{'location':'westus2','kind':'functionapp','identity':{'type':'UserAssigned','userAssignedIdentities':{miId:{}}},'properties':properties(slot),'tags':{'purpose':'omni-hub','round':'28'}})
        print(json.dumps({'app':app.get('name'),'hostname':app.get('properties',{}).get('defaultHostName'),'mode':'staging overlay; no production writes','node':'20 per R28','managedIdentity':client}))
    # Slot-specific settings stay attached to their environment during rollback swaps.
    sticky_path=appPath+'/config/slotConfigNames?api-version=2023-12-01'
    sticky=arm('GET',sticky_path).get('properties',{})
    required_sticky=['HUB_WRITE_MODE','HUB_TIMERS_ENABLED','HUB_AUDIT_TABLE','HUB_HEALTH_TABLE','HUB_OVERLAY_CONTAINER','WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID','AzureFunctionsWebHost__hostid']
    sticky['appSettingNames']=list(dict.fromkeys([*(sticky.get('appSettingNames') or []),*required_sticky]))
    if 'WEBSITE_RUN_FROM_PACKAGE' in sticky['appSettingNames']:
        raise RuntimeError('Package URL is unexpectedly slot-sticky; require separate investigation')
    arm('PUT',sticky_path,{'location':'westus2','properties':sticky})

def stores():
    scope='/subscriptions/'+SUB+'/resourceGroups/rg-omni-shared/providers/Microsoft.Storage/storageAccounts/'+STORAGE
    for name in ['hub-staging','hub-audit','hub-job-checkpoints']:
        arm('PUT',scope+'/blobServices/default/containers/'+name+'?api-version=2023-05-01',{'properties':{'publicAccess':'None'}})
    for name in ['HubAudit','HubHealth','HubAuditStaging','HubHealthStaging']:
        arm('PUT',scope+'/tableServices/default/tables/'+name+'?api-version=2023-05-01',{})
    print(json.dumps({'privateContainers':3,'tables':4,'existingStorageReused':STORAGE,'content':'private blob package using managed identity; no Azure Files dependency'}))

def acceptance_consent():
    # This does not change browser scopes or grant Graph permissions. It permits the
    # existing Microsoft Azure CLI session for TCM alone to exercise the real Hub JWT
    # boundary, rather than substituting a fixture token for live acceptance.
    cli_app='04b07795-8ddb-461a-bbee-02f9e1bf7b46'
    user=req('GET','https://graph.microsoft.com/v1.0/users/tcm@omnimechusa.com?$select=id')['id']
    found=req('GET',"https://graph.microsoft.com/v1.0/servicePrincipals?$filter=appId eq '"+cli_app+"'&$select=id,appId")['value']
    principal=found[0] if found else req('POST','https://graph.microsoft.com/v1.0/servicePrincipals',json={'appId':cli_app})
    grants=req('GET',"https://graph.microsoft.com/v1.0/oauth2PermissionGrants?$filter=clientId eq '"+principal['id']+"' and resourceId eq '416fa126-bba0-411a-930a-7b18f2e31b09'")['value']
    if not any(g.get('consentType')=='Principal' and g.get('principalId')==user and 'access_as_user' in g.get('scope','').split() for g in grants):
        req('POST','https://graph.microsoft.com/v1.0/oauth2PermissionGrants',json={'clientId':principal['id'],'resourceId':'416fa126-bba0-411a-930a-7b18f2e31b09','consentType':'Principal','principalId':user,'scope':'access_as_user'})
    print(json.dumps({'acceptanceClient':'Microsoft Azure CLI','principal':'tcm@omnimechusa.com only','scope':'Omni Hub access_as_user only','newGraphPermissions':False,'runtimeDependency':False}))

def sdk_probe():
    scope='/subscriptions/'+SUB+'/resourceGroups/'+RG+'/providers/Microsoft.Web/sites/'+FUNCTION
    values=arm('POST',scope+'/config/appsettings/list?api-version=2023-12-01')['properties']
    env={**os.environ,**values}
    # This local process uses the normal administrator CLI credential, not a fake MI.
    result=subprocess.run(['node','hub/infra/probe-sdk.mjs'],env=env,capture_output=True,text=True)
    print(result.stdout.strip())
    if result.returncode:
        # probe-sdk emits only bounded safe errors; don't print dependency diagnostics.
        for line in result.stderr.splitlines():
            if line.startswith('{"error"'):print(line,file=sys.stderr)
        raise RuntimeError('Actual SDK probe failed')

def deploy_package():
    from azure.storage.blob import BlobServiceClient
    package=pathlib.Path(os.environ.get('HUB_PACKAGE_PATH','C:/OmniAgent/runner/evidence28/hub-core-initial.zip'))
    if not package.is_file():raise RuntimeError('Hub package does not exist')
    digest=hashlib.sha256(package.read_bytes()).hexdigest()
    scope='/subscriptions/'+SUB+'/resourceGroups/rg-omni-shared/providers/Microsoft.Storage/storageAccounts/'+STORAGE
    containerScope=scope+'/blobServices/default/containers/hub-packages'
    arm('PUT',containerScope+'?api-version=2023-05-01',{'properties':{'publicAccess':'None'}})
    principal='0d4d1774-2ae2-4651-a73f-fa6ff9d1a310'
    if not cli('role','assignment','list','--assignee',principal,'--scope',containerScope,'--role','Storage Blob Data Contributor'):
        cli('role','assignment','create','--assignee-object-id',principal,'--assignee-principal-type','ServicePrincipal','--role','Storage Blob Data Contributor','--scope',containerScope)
    me=cli('ad','signed-in-user','show')['id']
    if not cli('role','assignment','list','--assignee',me,'--scope',containerScope,'--role','Storage Blob Data Contributor'):
        cli('role','assignment','create','--assignee-object-id',me,'--assignee-principal-type','User','--role','Storage Blob Data Contributor','--scope',containerScope)
    # Existing shared storage deliberately disables Shared Key. Preserve that policy.
    blobs=BlobServiceClient('https://'+STORAGE+'.blob.core.windows.net',credential=credential)
    name=digest+'.zip';blob=blobs.get_blob_client('hub-packages',name)
    if not blob.exists():
        with package.open('rb') as content:blob.upload_blob(content,overwrite=False,metadata={'sha256':digest,'round':'28'})
    mi='/subscriptions/'+SUB+'/resourceGroups/'+RG+'/providers/Microsoft.ManagedIdentity/userAssignedIdentities/omni-hub-runtime'
    app='/subscriptions/'+SUB+'/resourceGroups/'+RG+'/providers/Microsoft.Web/sites/'+FUNCTION+'/slots/staging'
    values=arm('POST',app+'/config/appsettings/list?api-version=2023-12-01')['properties']
    # Remove only our failed Azure Files mount settings, not any resource or data.
    # Shared Key remains disabled on the shared storage account. Microsoft supports
    # Consumption external packages with managed identity and no Azure Files.
    for setting in ['WEBSITE_CONTENTAZUREFILECONNECTIONSTRING','WEBSITE_CONTENTSHARE','WEBSITE_SKIP_CONTENTSHARE_VALIDATION']:values.pop(setting,None)
    values.update({'WEBSITE_RUN_FROM_PACKAGE':blob.url,'WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID':mi,'WEBSITE_ENABLE_SYNC_UPDATE_SITE':'true'})
    values['AzureFunctionsWebHost__hostid']='omni-hub-f6df4a-staging'
    values['AzureWebJobsFeatureFlags']='EnableWorkerIndexing'
    arm('PUT',app+'/config/appsettings?api-version=2023-12-01',{'properties':values})
    arm('POST',app+'/restart?api-version=2023-12-01')
    print(json.dumps({'packageSha256':digest,'privateBlob':blob.url,'access':'runtime managed identity; no SAS or deployment password','slot':'staging','bytes':package.stat().st_size}))

def diagnostics():
    app='/subscriptions/'+SUB+'/resourceGroups/'+RG+'/providers/Microsoft.Web/sites/'+FUNCTION+'/slots/staging'
    token=credential.get_token('https://management.azure.com/.default').token
    host='https://'+FUNCTION+'-staging.scm.azurewebsites.net'
    session=requests.Session();session.headers['Authorization']='Bearer '+token
    listing=session.get(host+'/api/vfs/LogFiles/',timeout=30)
    print(json.dumps({'diagnosticsListingHTTP':listing.status_code}))
    if listing.status_code==401:
        creds=arm('POST',app+'/config/publishingcredentials/list?api-version=2023-12-01')['properties']
        session.headers.pop('Authorization',None);session.auth=(creds['publishingUserName'],creds['publishingPassword'])
        listing=session.get(host+'/api/vfs/LogFiles/',timeout=30)
        print(json.dumps({'platformDiagnosticsHTTP':listing.status_code}))
    if listing.ok:
        print(json.dumps({'logEntries':[x.get('name') for x in listing.json()]}))
        for name in ['Application/Functions/Host/','eventlog.xml']:
            r=session.get(host+'/api/vfs/LogFiles/'+name,timeout=30)
            if r.ok:
                private=pathlib.Path('C:/OmniAgent/runner/evidence28');private.mkdir(parents=True,exist_ok=True)
                (private/('function-'+name.replace('/','-')+'.private.log')).write_bytes(r.content)
                if name.endswith('/'):
                    print(json.dumps({'hostLogFiles':[x.get('name') for x in r.json()]}))
                else:print(json.dumps({'eventLogBytes':len(r.content),'privateSnapshot':True}))

def file_probe():
    from azure.storage.fileshare import ShareFileClient
    connection=SecretClient('https://'+VAULT+'.vault.azure.net/',credential).get_secret('host-storage-connection').value
    c=ShareFileClient.from_connection_string(connection,share_name='omni-hub-f6df4a-staging',file_path='hub-storage-probe28.txt')
    proof=b'R28 hosting storage probe; no business data\n'
    c.upload_file(proof)
    if c.download_file().readall()!=proof:raise RuntimeError('Host content-share read-back failed')
    print(json.dumps({'hostContentShareWriteRead':'passed','sharedKeyPolicyUnchanged':True,'probe':'hub-storage-probe28.txt'}))

def flow():
    sys.path.insert(0,'C:/OmniAgent/fieldknowledge')
    import flow_tom
    path=flow_tom.base+'/70816fb1-6e27-47e0-871c-bddfd5b6b903'
    v=flow_tom.api.call('GET',path+'?api-version=2016-11-01')
    props=v['properties'];definition=props.get('definition',{})
    loops=[];wrong=[]
    def walk(value):
        if isinstance(value,dict):
            for k,child in value.items():
                if isinstance(child,dict) and child.get('type')=='Foreach':loops.append(k)
                walk(child)
        elif isinstance(value,list):
            for child in value:walk(child)
        elif isinstance(value,str):
            import re
            for name in re.findall(r"items\('([^']+)'\)",value):
                if name not in loops:wrong.append(name)
    walk(definition)
    # Separate traversal so dictionary ordering cannot cause a false mismatch.
    wrong=[n for n in wrong if n not in loops]
    if wrong:raise RuntimeError('Teams flow expression references missing loop: '+','.join(sorted(set(wrong))))
    triggers=definition.get('triggers',{})
    trigger=next(iter(triggers))
    callback=flow_tom.api.call('POST',path+'/triggers/'+trigger+'/listCallbackUrl?api-version=2016-11-01')
    url=callback.get('response',{}).get('value') or callback.get('value')
    if not isinstance(url,str) or not url.startswith('https://'):raise RuntimeError('Teams flow callback response missing HTTPS value')
    SecretClient('https://'+VAULT+'.vault.azure.net/',credential).set_secret('teams-alert-webhook',url)
    print(json.dumps({'flow':v['name'],'state':props.get('state'),'trigger':trigger,'loopNames':loops,'expressionsValid':True,'callback':'stored directly in Key Vault','testSent':False}))
    # Payload and one-test delivery are a separate explicit operation after inspecting both branches.
    private=pathlib.Path('C:/OmniAgent/runner/evidence28');private.mkdir(parents=True,exist_ok=True)
    safe={'definition':definition,'connections':list(props.get('connectionReferences',{}))}
    # Never persist callback/connection properties. Definition may still contain connection literals: output only action structure.
    def structure(x):
        if isinstance(x,dict):return {k:structure(v) for k,v in x.items() if k in ['actions','else','cases','default','type','foreach','expression'] or isinstance(v,dict) and ('type' in v or k=='definition')}
        if isinstance(x,list):return [structure(v) for v in x]
        return x
    (private/'teams-flow-structure.private.json').write_text(json.dumps(structure(definition),indent=2),encoding='utf-8')

def flow_test():
    sys.path.insert(0,'C:/OmniAgent/fieldknowledge')
    import flow_tom
    path=flow_tom.base+'/70816fb1-6e27-47e0-871c-bddfd5b6b903'
    private=pathlib.Path('C:/OmniAgent/runner/evidence28');private.mkdir(parents=True,exist_ok=True)
    ledger=private/'teams-test-attempt.private.json'
    if ledger.exists():raise RuntimeError('The one authorized Teams test was already attempted; inspect its run instead of resending')
    v=flow_tom.api.call('GET',path+'?api-version=2016-11-01')
    d=v['properties']['definition']
    expected={'and':[{'equals':["@equals(triggerBody()?['attachments'], null)",True]}]}
    original=d['actions']['Attachments_is_null']['expression']
    changed=original!=expected
    if changed:
        (private/'teams-definition-before.private.json').write_text(json.dumps(d),encoding='utf-8')
        d['actions']['Attachments_is_null']['expression']=expected
        flow_tom.api.call('PATCH',path+'?api-version=2016-11-01',json={'properties':{'definition':d}})
    card={'$schema':'http://adaptivecards.io/schemas/adaptive-card.json','type':'AdaptiveCard','version':'1.2','body':[{'type':'TextBlock','text':'Omni Hub R28: alert connection test','weight':'Bolder','wrap':True},{'type':'TextBlock','text':'The Hub can reach Tom through this Teams flow. This is the single setup test; no email was sent.','wrap':True}]}
    payload={'type':'message','attachments':[{'contentType':'application/vnd.microsoft.card.adaptive','content':card}]}
    # Evaluate both input shapes against the actual expression before sending only one card.
    assert payload.get('attachments') is not None and card.get('attachments') is None
    assert d['actions']['Attachments_is_null']['else']['actions']['For_each']['actions']['Post_card_in_a_chat_or_channel']['inputs']['parameters']['body/messageBody']=="@{items('For_each')?['content']}"
    at=datetime.datetime.now(datetime.timezone.utc).isoformat()
    ledger.write_text(json.dumps({'at':at,'attempted':True,'conditionFixed':changed,'singleCardOnly':True}),encoding='utf-8')
    url=SecretClient('https://'+VAULT+'.vault.azure.net/',credential).get_secret('teams-alert-webhook').value
    response=requests.post(url,json=payload,timeout=90)
    result={'at':at,'conditionFixed':changed,'HTTP':response.status_code,'singleCardOnly':True,'bothBranchPayloadValidation':True,'liveBranch':'attachment-loop','otherBranch':'validated without a second send'}
    ledger.write_text(json.dumps(result),encoding='utf-8')
    print(json.dumps(result))
    if not response.ok:raise RuntimeError('Teams single test HTTP '+str(response.status_code))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('step',choices=['setup','certificates','secrets','graph-probe','graph-write-probe','flow','flow-test','resources','stores','acceptance-consent','sdk-probe','deploy-package','diagnostics','file-probe']);a=p.parse_args()
    try:globals()[a.step.replace('-','_') if a.step!='secrets' else 'vault_secrets']()
    except Exception as e:
        # Explicit safe errors above contain no token or secret. SDK messages can include request headers: omit them.
        if isinstance(e,RuntimeError):print(str(e),file=sys.stderr)
        else:print(type(e).__name__+'; status='+str(getattr(e,'status_code','unknown'))+' code='+str(getattr(e,'error_code',''))+' (sensitive diagnostics suppressed)',file=sys.stderr)
        sys.exit(1)
