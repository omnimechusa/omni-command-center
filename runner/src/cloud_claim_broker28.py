"""M365 file RPC: verified creator, bounded ops, signed immutable receipts.

Transport owns Graph CAS and auth. This module never mirrors the CO journal or
executes a business job/model. Probe never calls a claim or journal mutation.
"""
import datetime as dt,hashlib,json,re
from cloud_claim_schema28 import CO,PRODUCTION_ROOT,closed_root,canonical_bytes,canonical_uuid,parse_request,RequestRejected
VERSION='R28-CLOUD-CLAIM-FILE-RPC-V1'
class Broker:
    def __init__(self,config,transport,signer,verifier):
        self.config=config;self.transport=transport;self.signer=signer;self.verifier=verifier
        self.root=closed_root(config['root'])
        journal=config.get('journalPath','')
        valid_journal=journal==CO+'/gate/shift-journal.json' if self.root==PRODUCTION_ROOT else bool(re.fullmatch(re.escape(CO+'/dispatch/test/claims28/')+r'[A-Za-z0-9_-]{1,120}\.json',journal))
        if not valid_journal:raise RequestRejected('journal_path_not_bound_to_broker_namespace')
        if not isinstance(config.get('principals'),dict) or not config['principals']:raise RequestRejected('verified_principal_map_required')
        if not all(canonical_uuid(key) for key in config['principals']):raise RequestRejected('principal_keys_must_be_AAD_UUIDs')
        limit=config.get('maxRequests',8)
        if type(limit) is not int or not 1<=limit<=20:raise RequestRejected('request_batch_limit_invalid')
        self.limit=limit
    def _receipt(self,request,principal,fingerprint,result,status):
        payload={'schemaVersion':1,'brokerVersion':VERSION,'requestId':request['requestId'],'requestSHA256':fingerprint,
          'operation':request['op'],'processedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'verifiedActor':principal,
          'status':status,'result':result,'namespace':self.root,'production':self.root==PRODUCTION_ROOT}
        encoded=canonical_bytes(payload);signature=self.signer(encoded)
        if not isinstance(signature,dict) or set(signature)!={'algorithm','keyId','value'} or signature['algorithm']!='RS256':raise RequestRejected('receipt_signature_schema_invalid')
        if not self.verifier(encoded,signature):raise RequestRejected('receipt_signature_not_verified')
        return {'schemaVersion':1,'payload':payload,'signature':signature}
    def handle(self,metadata):
        raw,bound_metadata=self.transport.read_request(metadata)
        request,principal,fingerprint=parse_request(raw,bound_metadata,self.config['principals'])
        if bound_metadata.get('id')!=metadata.get('id') or bound_metadata.get('eTag')!=metadata.get('eTag'):raise RequestRejected('request_changed_during_read')
        previous=self.transport.read_receipt(self.root,request['requestId'])
        if previous is not None:
            if set(previous)!={'schemaVersion','payload','signature'} or not self.verifier(canonical_bytes(previous['payload']),previous['signature']):raise RequestRejected('existing_receipt_not_verified')
            payload=previous['payload']
            if payload.get('requestSHA256')!=fingerprint or payload.get('verifiedActor',{}).get('aadId')!=principal['aadId'] or payload.get('namespace')!=self.root:raise RequestRejected('immutable_request_ID_reused_with_different_request_or_actor')
            return {'requestId':request['requestId'],'status':'existing_verified_receipt','operation':request['op']}
        allowed=self.config.get('allowedOps',['probe','claim','finish','renew'])
        if not isinstance(allowed,list) or not allowed or any(op not in {'probe','claim','finish','renew'} for op in allowed):raise RequestRejected('server_operation_allowlist_invalid')
        denied=False
        if request['op'] not in allowed:
            result={'allowed':False,'reason':'operation_not_enabled_by_server'};denied=True
        elif request['op']=='probe':
            result=self.transport.probe(self.config)
            if not isinstance(result,dict) or result.get('journalWritten') is not False:raise RequestRejected('probe_must_prove_no_journal_write')
        else:
            # Transport must bind ID/hash, actor, occurrence and result in ONE
            # Graph-CAS transaction before acknowledging. Tokens pass unchanged.
            try:result=self.transport.execute(request,principal,fingerprint,self.config)
            except RequestRejected as error:
                result={'allowed':False,'reason':str(error)};denied=True
        if not isinstance(result,dict):raise RequestRejected('transport_result_not_object')
        status='denied' if denied or result.get('claimed') is False else 'probe-ok' if request['op']=='probe' else 'processed'
        envelope=self._receipt(request,principal,fingerprint,result,status)
        self.transport.create_receipt(self.root,request['requestId'],envelope)
        # Create-only acknowledgment must itself be read back and verified.
        readback=self.transport.read_receipt(self.root,request['requestId'])
        if readback!=envelope or not self.verifier(canonical_bytes(readback['payload']),readback['signature']):raise RequestRejected('immutable_receipt_readback_failed')
        return {'requestId':request['requestId'],'status':status,'operation':request['op'],'verifiedActorUPN':principal['upn']}
    def tick(self):
        if self.config.get('enabled') is not True:return {'status':'disabled','processed':[],'rejected':[]}
        rows=self.transport.list_requests(self.root,self.limit)
        if not isinstance(rows,list) or len(rows)>self.limit:raise RequestRejected('transport_request_batch_invalid')
        result={'status':'completed','processed':[],'rejected':[],'brokerVersion':VERSION}
        for metadata in rows:
            try:
                result['processed'].append(self.handle(metadata))
                if hasattr(self.transport,'mark_handled'):self.transport.mark_handled(metadata)
            except RequestRejected as error:
                # No body, claim token or arbitrary metadata enters diagnostics.
                result['rejected'].append({'itemId':metadata.get('id'),'reason':str(error)})
                if hasattr(self.transport,'mark_handled'):self.transport.mark_handled(metadata)
        return result
