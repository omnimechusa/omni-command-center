"""Existing new-KV remote certificate signing only; no private key/secret export."""
import base64,hashlib
class ReceiptSigner:
    def __init__(self):self.crypto=None;self.key_id=None;self.algorithm=None
    def _ready(self):
        if self.crypto is None:
            from graph_journal_auth28 import VAULT
            from azure.identity import AzureCliCredential
            from azure.keyvault.certificates import CertificateClient
            from azure.keyvault.keys.crypto import CryptographyClient,SignatureAlgorithm
            credential=AzureCliCredential()
            certificate=CertificateClient('https://'+VAULT+'.vault.azure.net/',credential).get_certificate('hub-graph')
            self.key_id=certificate.key_id;self.crypto=CryptographyClient(self.key_id,credential);self.algorithm=SignatureAlgorithm.rs256
    def sign(self,data):
        self._ready();signature=self.crypto.sign(self.algorithm,hashlib.sha256(data).digest()).signature
        return {'algorithm':'RS256','keyId':self.key_id,'value':base64.urlsafe_b64encode(signature).rstrip(b'=').decode('ascii')}
    def verify(self,data,signature):
        self._ready()
        if set(signature)!={'algorithm','keyId','value'} or signature['algorithm']!='RS256' or signature['keyId']!=self.key_id:return False
        try:value=base64.urlsafe_b64decode(signature['value']+'='*(-len(signature['value'])%4))
        except Exception:return False
        return bool(self.crypto.verify(self.algorithm,hashlib.sha256(data).digest(),value).is_valid)
