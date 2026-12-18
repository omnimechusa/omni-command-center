"""Existing Key Vault certificate auth; no secret export, credential write or resource setup.

The PC task's system Python uses the already-installed Azure SDK environment in
a hidden child. Its captured stdout pipe is memory-only and is never logged.
"""
import base64,hashlib,json,os,pathlib,subprocess,sys,time,uuid
TENANT='f84cdcfc-23df-4903-8720-565585fa7f8e';APP='f6df4acf-9197-40db-a065-b3fe92ac7bb8';VAULT='https://omni-hub-kv-f6df4a.vault.azure.net/'
def graph_token():
 try:
  from azure.identity import AzureCliCredential
  from azure.keyvault.certificates import CertificateClient
  from azure.keyvault.keys.crypto import CryptographyClient,SignatureAlgorithm
 except ImportError:
  py=pathlib.Path('C:/OmniAgent/runner/.venv28/Scripts/python.exe')
  if not py.exists():raise RuntimeError('Existing Azure SDK environment is unavailable')
  env=dict(os.environ);env['OMNI_SCHEDULED_HIDDEN31']='1';env['PYTHONPATH']='C:/OmniAgent/common/hidden31'+os.pathsep+env.get('PYTHONPATH','')
  result=subprocess.run([str(py),str(pathlib.Path(__file__).resolve()),'--stdout-token31'],capture_output=True,text=True,timeout=120,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0),env=env)
  value=result.stdout.strip()
  if result.returncode or not value.startswith('eyJ')or len(value.split('.'))!=3:raise RuntimeError('Existing certificate authentication failed; no credential was changed')
  return value
 import requests
 credential=AzureCliCredential();cert=CertificateClient(VAULT,credential).get_certificate('hub-graph');crypto=CryptographyClient(cert.key_id,credential);b64=lambda b:base64.urlsafe_b64encode(b).rstrip(b'=').decode();endpoint='https://login.microsoftonline.com/'+TENANT+'/oauth2/v2.0/token';now=int(time.time());header=b64(json.dumps({'alg':'RS256','typ':'JWT','x5t':b64(hashlib.sha1(cert.cer).digest())}).encode());body=b64(json.dumps({'aud':endpoint,'iss':APP,'sub':APP,'jti':str(uuid.uuid4()),'nbf':now-60,'exp':now+300}).encode());unsigned=header+'.'+body;signature=crypto.sign(SignatureAlgorithm.rs256,hashlib.sha256(unsigned.encode()).digest()).signature
 response=requests.post(endpoint,data={'client_id':APP,'scope':'https://graph.microsoft.com/.default','grant_type':'client_credentials','client_assertion_type':'urn:ietf:params:oauth:client-assertion-type:jwt-bearer','client_assertion':unsigned+'.'+b64(signature)},timeout=60)
 if not response.ok:raise RuntimeError('Existing certificate token HTTP '+str(response.status_code))
 return response.json()['access_token']
if __name__=='__main__':
 if sys.argv[1:]!=['--stdout-token31']:raise SystemExit('This helper is called only through its captured in-memory token pipe')
 sys.stdout.write(graph_token())
