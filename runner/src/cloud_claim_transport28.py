"""Closed-path Graph file ingress/receipts plus shared-consumer CAS operations.

Auth/journal CAS are imported from Locke's installed graph_journal28. No local
OneDrive journal access, task execution, arbitrary endpoint or secret is exposed.
"""
import copy,datetime as dt,hashlib,hmac,importlib.util,json,os,re,sys,types,uuid
from pathlib import Path
from urllib.parse import quote,urlparse
from cloud_claim_schema28 import CO,PRODUCTION_ROOT,canonical_uuid,RequestRejected,canonical_bytes,completed_progress_digest
import graph_journal28 as journal
import consumer28 as consumer
BASE='https://graph.microsoft.com/v1.0/drives/'+journal.DRIVE
class Transport:
    def __init__(self,config):
        self.config=config;self.root=config['root'];self.token=journal.TokenProvider()
        import requests
        self.session=requests.Session()
        from cloud_claim_sign28 import ReceiptSigner
        self.capabilitySigner=ReceiptSigner()
        if config.get('folderSetupOnly') is True:self.store=None
        elif self.root==PRODUCTION_ROOT:self.store=journal.store_for(journal.PRODUCTION)
        else:self.store=journal.GraphStore({'name':'broker-isolated-test','relative':config['journalPath'],'enabled':True},token_provider=self.token)
        self.cache=Path('C:/OmniAgent/runner/claim-control28')/(hashlib.sha256(self.root.encode()).hexdigest()+'.handled.json')
        try:self.seen=json.loads(self.cache.read_text(encoding='utf-8'))
        except FileNotFoundError:self.seen={}
    def graph(self,method,path,**kwargs):
        if not path.startswith('/') or any(c in path for c in ('\r','\n')):raise RequestRejected('Graph_path_invalid')
        headers={'Authorization':'Bearer '+self.token(),**kwargs.pop('headers',{})}
        return self.session.request(method,BASE+path,headers=headers,timeout=20,allow_redirects=False,**kwargs)
    def item(self,path):
        if not (path==self.config['journalPath'] or path==self.root or path.startswith(self.root+'/')):raise RequestRejected('file_path_not_broker_allowlist')
        response=self.graph('GET','/root:/'+quote(path,safe='/'))
        if response.status_code==404:return None
        if response.status_code!=200:raise RuntimeError('broker_Graph_metadata_unavailable')
        return response.json()
    def content(self,item):
        response=self.graph('GET','/items/'+quote(item['id'],safe='')+'/content')
        if response.status_code==302:
            location=response.headers.get('Location','');parsed=urlparse(location)
            if parsed.scheme!='https' or parsed.hostname!='omnimechusa.sharepoint.com' or parsed.username or parsed.password:raise RequestRejected('download_redirect_not_selected_site')
            response=self.session.get(location,timeout=20,allow_redirects=False)
        if response.status_code!=200:raise RuntimeError('broker_Graph_content_unavailable')
        return response.content
    def ensure_folder(self,path):
        if not (path==self.root or path.startswith(self.root+'/')):raise RequestRejected('folder_path_not_broker_allowlist')
        parent=self.item(path)
        if parent:return parent
        parts=path.split('/');prefix=CO;current=self.graph('GET','/root:/'+quote(CO,safe='/')).json()
        for name in parts[len(CO.split('/')):]:
            prefix+='/'+name
            r=self.graph('GET','/root:/'+quote(prefix,safe='/'))
            if r.status_code==404:
                r=self.graph('POST','/items/'+quote(current['id'],safe='')+'/children',json={'name':name,'folder':{},'@microsoft.graph.conflictBehavior':'fail'})
                if r.status_code==409:r=self.graph('GET','/root:/'+quote(prefix,safe='/'))
            if r.status_code not in (200,201) or 'folder' not in r.json():raise RuntimeError('broker_folder_creation_not_confirmed')
            current=r.json()
        return current
    def list_requests(self,root,limit):
        if root!=self.root:raise RequestRejected('request_root_mismatch')
        folder=self.item(root+'/requests')
        if folder is None:return []
        path='/items/'+quote(folder['id'],safe='')+'/children';result=[];pages=set()
        while path and len(result)<limit:
            if path in pages:raise RequestRejected('request_pagination_cycle')
            pages.add(path);r=self.graph('GET',path,params={'$top':'200','$select':'id,name,eTag,size,createdBy,lastModifiedBy,createdDateTime,parentReference'})
            if r.status_code!=200:raise RuntimeError('broker_request_LIST_unavailable')
            page=r.json()
            for item in page['value']:
                if not item.get('name','').endswith('.json') or self.seen.get(item.get('id'))==item.get('eTag'):continue
                result.append(item)
                if len(result)>=limit:break
            nextlink=page.get('@odata.nextLink')
            if nextlink and not nextlink.startswith(BASE+'/'):raise RequestRejected('request_pagination_not_selected_drive')
            path=nextlink[len(BASE):] if nextlink else None
        return result
    def read_request(self,metadata):
        if metadata.get('size',16385)>16384:raise RequestRejected('request_size_invalid')
        r=self.graph('GET','/items/'+quote(metadata['id'],safe=''))
        if r.status_code!=200:raise RuntimeError('request_metadata_unavailable')
        before=r.json()
        if before.get('eTag')!=metadata.get('eTag'):raise RequestRejected('request_changed_before_read')
        raw=self.content(before);r=self.graph('GET','/items/'+quote(metadata['id'],safe=''))
        if r.status_code!=200 or r.json().get('eTag')!=before.get('eTag'):raise RequestRejected('request_changed_during_read')
        return raw,r.json()
    def read_receipt(self,root,identity):
        if root!=self.root or not canonical_uuid(identity):raise RequestRejected('receipt_path_invalid')
        item=self.item(root+'/receipts/'+identity+'.json')
        return json.loads(self.content(item).decode('utf-8-sig')) if item else None
    def create_receipt(self,root,identity,envelope):
        if root!=self.root or not canonical_uuid(identity):raise RequestRejected('receipt_path_invalid')
        self.ensure_folder(root+'/receipts');path=root+'/receipts/'+identity+'.json'
        # Explicit fail-on-conflict session also protects the final commit race.
        # Never depend on undocumented create-only semantics of simple PUT.
        r=self.graph('POST','/root:/'+quote(path,safe='/')+':/createUploadSession',json={'item':{'@microsoft.graph.conflictBehavior':'fail','name':identity+'.json'}})
        if r.status_code in (409,412):
            if self.read_receipt(root,identity)==envelope:return
            raise RequestRejected('immutable_receipt_conflict')
        if r.status_code!=200:raise RuntimeError('receipt_session_unavailable')
        location=r.json()['uploadUrl'];parsed=urlparse(location)
        if parsed.scheme!='https' or parsed.hostname!='omnimechusa.sharepoint.com' or parsed.username or parsed.password:raise RequestRejected('receipt_upload_not_selected_site')
        raw=canonical_bytes(envelope)
        # Upload URL is a short-lived capability: RAM only, never log it, and
        # never forward the Graph bearer header to this request.
        r=self.session.put(location,headers={'Content-Length':str(len(raw)),'Content-Range':f'bytes 0-{len(raw)-1}/{len(raw)}'},data=raw,timeout=20,allow_redirects=False)
        if r.status_code in (409,412):
            if self.read_receipt(root,identity)==envelope:return
            raise RequestRejected('immutable_receipt_conflict')
        if r.status_code not in (200,201):raise RuntimeError('receipt_create_outcome_uncertain_no_blind_retry')
    def mark_handled(self,metadata):
        self.seen[metadata['id']]=metadata.get('eTag');self.cache.parent.mkdir(parents=True,exist_ok=True)
        temporary=self.cache.with_name(uuid.uuid4().hex+'.pending');temporary.write_text(json.dumps(self.seen),encoding='utf-8');os.replace(temporary,self.cache)
    def probe(self,config):
        snap=self.store.read_snapshot()
        return {'journalWritten':False,'journalETag':snap.etag,'journalSHA256':snap.content_sha256,'GraphAuthority':True,'localJournalMirrorWritten':False}
    def _server_plan(self,request,now):
        if self.root!=PRODUCTION_ROOT:
            plan=self.config.get('testPlan')
            if not plan:raise RequestRejected('isolated_test_plan_not_configured')
            return plan
        # Source work fails open while the actual authoritative JOB LIST still
        # binds every admissible job/date. Never invent input freshness.
        rules=self.graph('GET','/root:/'+quote(CO+'/gate/procedures/shift-rules.txt',safe='/'))
        if rules.status_code!=200:raise RequestRejected('authoritative_JOB_LIST_unavailable')
        text=self.content(rules.json()).decode('utf-8-sig')
        spec=importlib.util.spec_from_file_location('cloud_gate_parser28','C:/OmniAgent/shifts/fallback_gates28.py')
        parser=importlib.util.module_from_spec(spec);spec.loader.exec_module(parser)
        prior=json.loads(Path('C:/OmniAgent/shifts/shifts-config.json').read_text('utf-8-sig'))
        config=parser.parse_rules(text,prior)
        row=self.graph('GET','/root:/'+quote(CO+'/gate/dayplan.json',safe='/'))
        source={}
        if row.status_code==200:
            try:source=json.loads(self.content(row.json()).decode('utf-8-sig'))
            except (ValueError,UnicodeError):source={}
        from cloud_claim_plan28 import resolve
        return resolve(config,source,now.astimezone(consumer.PT),parser.applicable)
    @staticmethod
    def _consume(function,document,*args,**kwargs):
        # Rebind only this invocation's dependency. The original consumer code
        # and module globals are unchanged; no shared monkeypatch race exists.
        globals_=dict(function.__globals__);globals_['update']=lambda path,mutate,default=None:mutate(document)
        method=types.FunctionType(function.__code__,globals_,function.__name__,function.__defaults__,function.__closure__)
        method.__kwdefaults__=function.__kwdefaults__
        return method(*args,**kwargs)
    @staticmethod
    def _now():return dt.datetime.now(dt.timezone.utc)
    def _routing_context(self):
        spec=importlib.util.spec_from_file_location('cloud_slots28','C:/OmniAgent/shifts/fallback_pc_slots28.py')
        slots=importlib.util.module_from_spec(spec);spec.loader.exec_module(slots)
        policy=slots.snapshot()
        try:ledger=slots.load_json(slots.LEDGER)
        except FileNotFoundError:ledger={'occurrences':{}}
        if not isinstance(ledger,dict) or not isinstance(ledger.get('occurrences'),dict):raise RequestRejected('central_routing_ledger_invalid')
        return slots,policy,ledger
    def execute(self,request,principal,fingerprint,config):
        now=self._now();plan=None;slots=None;policy=None;ledger=None
        if request['op']=='claim':
            plan=self._server_plan(request,now)
            due=[r for r in plan['jobs'] if r['job']==request['job'] and r['shift']==request['shift']]
            handoff=request['job'].startswith('pc-handoff:')
            if not due and not handoff:raise RequestRejected('job_not_in_actual_Claude_JOB_LIST_or_handoff')
            if not handoff and request['scheduledDate']!=plan.get('date'):raise RequestRejected('ordinary_claim_not_current_actual_dayplan_date')
            if self.root==PRODUCTION_ROOT:
                # Reuse the deployed central admission/release implementation.
                # Snapshot performs read-only task/proof/public-release checks
                # outside the retriable CAS callback. No network inside mutate.
                slots,policy,ledger=self._routing_context()
        key=consumer.occurrence(request['job'],request['scheduledDate'],shift=request['shift'],at=now)
        if key!=request['occurrence']:raise RequestRejected('caller_occurrence_not_canonical')
        if request['op']=='claim' and self.root==PRODUCTION_ROOT:
            hour,minute=map(int,plan['shifts'][request['shift']].split(':'));local=now.astimezone(consumer.PT)
            if (local.hour,local.minute)<(hour,minute):raise RequestRejected('shift_anchor_not_due')
        # Deterministic remote RSA capability for idempotent retries. Only its
        # digest and signing key identity enter the journal, never its raw value.
        nonce=None;capability_key=None
        if request['op']=='claim':
            signed=self.capabilitySigner.sign(canonical_bytes({'domain':'R28-cloud-claim-capability-v1','namespace':self.root,'aadId':principal['aadId'],'requestSHA256':fingerprint,'requestId':request['requestId']}))
            nonce=hashlib.sha256(signed['value'].encode('ascii')).hexdigest();capability_key=signed['keyId']
        def mutate(document):
            now=self._now() # Re-evaluate expiry for EACH actual CAS attempt.
            records=document.setdefault('cloudClaims28',{'requests':{},'claims':{}});old=records['requests'].get(request['requestId'])
            if old:
                if old['requestSHA256']!=fingerprint or old['aadId']!=principal['aadId']:raise RequestRejected('request_ID_conflict_in_authoritative_journal')
                result=copy.deepcopy(old['result'])
                if result.get('claimed'):
                    authority=records['claims'][result['claimId']]
                    if authority.get('capabilityKeyId')!=capability_key or not hmac.compare_digest(authority['tokenSHA256'],hashlib.sha256(nonce.encode()).hexdigest()):raise RequestRejected('claim_capability_key_changed_retry_not_authorized')
                    result['claimToken']=nonce
                return result
            if request['op']=='claim':
                routed=plan
                if slots is not None:
                    prior_ledger=records.get('routingLedger',ledger)
                    routed,next_ledger=slots.routing(plan,policy,prior_ledger,document,now,pc=consumer)
                    records['routingLedger']=next_ledger
                    if request['job'] not in slots.remaining(routed,document,request['shift'],pc=consumer):
                        result={'claimed':False,'reason':'central_routing_not_Claude_eligible','occurrence':key}
                        records['requests'][request['requestId']]={'requestSHA256':fingerprint,'aadId':principal['aadId'],'result':copy.deepcopy(result)}
                        return result
                elif request['job'].startswith('pc-handoff:'):
                    if request['job'] not in consumer.pending_handoffs(document,now,plan.get('pcRouting28')):raise RequestRejected('handoff_not_authoritative_pending_occurrence')
                elif not any(r.get('has_work') is True for r in due):raise RequestRejected('actual_dayplan_has_no_source_work')
                result=self._consume(consumer.claim_occurrence,document,None,request['job'],request['scheduledDate'],'claude',shift=request['shift'],run_id=request['requestId'],now=now,lease_seconds=request.get('leaseSeconds',900),routing=routed.get('pcRouting28'))
                if result.get('claimed'):
                    deadline=now+dt.timedelta(seconds=min(7200,max(900,int(config.get('overallBudgetSeconds',3600)))))
                    result.update(claimToken=nonce,immutableOverallDeadline=deadline.isoformat(),completedProgressSequence=0)
                    records['claims'][result['claimId']]={'aadId':principal['aadId'],'upn':principal['upn'],'occurrence':key,'tokenSHA256':hashlib.sha256(nonce.encode()).hexdigest(),'capabilityKeyId':capability_key,'immutableOverallDeadline':deadline.isoformat(),'completedProgressSequence':0,'completedProgressDigest':None}
            else:
                authority=records['claims'].get(request['claimId'])
                if not authority or authority['aadId']!=principal['aadId'] or authority['occurrence']!=key or not hmac.compare_digest(authority['tokenSHA256'],hashlib.sha256(request.get('claimToken','').encode()).hexdigest()):raise RequestRejected('claim_token_or_principal_or_occurrence_mismatch')
                claim={'claimId':request['claimId'],'occurrence':key}
                try:consumer.authorize_write(document,claim,'claude',now)
                except ValueError as error:
                    if str(error)=='no_current_write_claim':raise RequestRejected('claim_lost_expired_or_terminal') from None
                    raise
                if request['op']=='finish':result=self._consume(consumer.finish_occurrence,document,None,claim,'claude',request['status'],request.get('reason',''),now)
                else:
                    # Progress-bearing owner attestation, not a clock heartbeat.
                    if request['immutableOverallDeadline']!=authority['immutableOverallDeadline'] or dt.datetime.fromisoformat(authority['immutableOverallDeadline'])<=now:raise RequestRejected('immutable_overall_deadline_changed_or_expired')
                    progress_digest=completed_progress_digest(request)
                    if request['completedProgressSequence']!=authority['completedProgressSequence']+1 or progress_digest==authority['completedProgressDigest']:raise RequestRejected('renewal_without_exact_next_completed_progress')
                    if 'completedProgressWitness' in request:
                        seen=authority.setdefault('completedWitnessDigests',[])
                        if progress_digest in seen or len(seen)>=512:raise RequestRejected('completed_witness_replayed_or_bound_exceeded')
                        seen.append(progress_digest)
                    if request.get('completedWorkKind') not in {'completed-source','validated-result','completed-unit'}:raise RequestRejected('renewal_not_completed_work')
                    until=min(now+dt.timedelta(seconds=request.get('leaseSeconds',900)),dt.datetime.fromisoformat(authority['immutableOverallDeadline']))
                    prior=consumer.latest(document,key);row={**prior,'status':'claimed','at':now.isoformat(),'heartbeatAt':now.isoformat(),'leaseUntil':until.isoformat(),'reason':'owner_completed_progress_renewal'}
                    consumer.append_row(document,row);authority.update(completedProgressSequence=request['completedProgressSequence'],completedProgressDigest=progress_digest)
                    result={'renewed':True,'claimId':claim['claimId'],'occurrence':key,'leaseUntil':until.isoformat(),'immutableOverallDeadline':authority['immutableOverallDeadline'],'completedProgressSequence':authority['completedProgressSequence']}
            recorded=copy.deepcopy(result);recorded.pop('claimToken',None)
            records['requests'][request['requestId']]={'requestSHA256':fingerprint,'aadId':principal['aadId'],'result':recorded}
            return result
        try:return self.store.update(mutate)
        except journal.JournalCommitUncertain:
            # A lost/409 response is NEVER retried blindly. Read fresh remote
            # authority: recover this immutable request, or observe a competing
            # winning claim. Otherwise retain the uncertain failure and fence.
            snapshot=self.store.read_snapshot();document=snapshot.document
            record=document.get('cloudClaims28',{}).get('requests',{}).get(request['requestId'])
            if record:
                if record['requestSHA256']!=fingerprint or record['aadId']!=principal['aadId']:raise RequestRejected('uncertain_request_conflicting_remote_identity')
                result=copy.deepcopy(record['result'])
                if result.get('claimed'):
                    authority=document['cloudClaims28']['claims'][result['claimId']]
                    if authority.get('capabilityKeyId')!=capability_key or not hmac.compare_digest(authority['tokenSHA256'],hashlib.sha256(nonce.encode()).hexdigest()):raise RequestRejected('uncertain_claim_capability_not_bound')
                    result['claimToken']=nonce
                return result
            if request['op']=='claim':
                fresh=dt.datetime.now(dt.timezone.utc);prior=consumer.latest(document,key)
                state=consumer.disposition(document,key,'claude',fresh)
                if prior and prior.get('claimId')!=request['requestId'] and (state.startswith('working_') or state=='done_this_occurrence'):
                    return {'claimed':False,'occurrence':key,'reason':state,'recoveredByAuthoritativeRead':True,'journalETag':snapshot.etag}
            raise
def make_broker_transport(config):return Transport(config)
