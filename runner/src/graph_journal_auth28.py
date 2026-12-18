"""Captured-IPC-only token helper; no repository runtime dependency.

Same existing AzureCliCredential + KV remote RS256 signing flow as provision28.
No secret/key material is downloaded or written. Never run with inherited stdout
to a log; graph_journal28.TokenProvider captures this output in process RAM.
"""
import base64
import hashlib
import json
import logging
import sys
import time
import uuid

TENANT='f84cdcfc-23df-4903-8720-565585fa7f8e'
APP='f6df4acf-9197-40db-a065-b3fe92ac7bb8'
VAULT='omni-hub-kv-f6df4a'


def graph_token():
    import requests
    from azure.identity import AzureCliCredential
    from azure.keyvault.certificates import CertificateClient
    from azure.keyvault.keys.crypto import CryptographyClient,SignatureAlgorithm
    credential=AzureCliCredential()
    cert=CertificateClient('https://'+VAULT+'.vault.azure.net/',credential).get_certificate('hub-graph')
    crypto=CryptographyClient(cert.key_id,credential)
    b64=lambda b:base64.urlsafe_b64encode(b).rstrip(b'=').decode()
    endpoint='https://login.microsoftonline.com/'+TENANT+'/oauth2/v2.0/token';now=int(time.time())
    header=b64(json.dumps({'alg':'RS256','typ':'JWT','x5t':b64(hashlib.sha1(cert.cer).digest())}).encode())
    payload=b64(json.dumps({'aud':endpoint,'iss':APP,'sub':APP,'jti':str(uuid.uuid4()),'nbf':now-60,'exp':now+300}).encode())
    unsigned=header+'.'+payload
    signature=crypto.sign(SignatureAlgorithm.rs256,hashlib.sha256(unsigned.encode()).digest()).signature
    response=requests.post(endpoint,data={'client_id':APP,'scope':'https://graph.microsoft.com/.default','grant_type':'client_credentials','client_assertion_type':'urn:ietf:params:oauth:client-assertion-type:jwt-bearer','client_assertion':unsigned+'.'+b64(signature)},timeout=60)
    if not response.ok:raise RuntimeError('existing_certificate_token_unavailable')
    token=response.json()['access_token']
    claims=json.loads(base64.urlsafe_b64decode(token.split('.')[1]+'==='))
    if set(claims.get('roles',[]))!={'Sites.Selected'} or claims.get('tid')!=TENANT or claims.get('appid',claims.get('azp'))!=APP or claims.get('aud') not in ('00000003-0000-0000-c000-000000000000','https://graph.microsoft.com'):
        raise RuntimeError('selected_site_token_claims_not_expected')
    return {'access_token':token,'expires_at':int(claims['exp'])}


if __name__=='__main__':
    logging.disable(logging.CRITICAL)
    try:sys.stdout.buffer.write(json.dumps(graph_token()).encode('utf-8'))
    except Exception:
        sys.stderr.write('existing_selected_site_auth_unavailable\n');raise SystemExit(2)
