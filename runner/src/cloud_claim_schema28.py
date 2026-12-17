"""Strict, identity-free M365 control requests and closed broker namespaces."""
import datetime as dt,hashlib,json,re,uuid
from pathlib import PurePosixPath
CO='Open Construction Projects/Claude outputs'
PRODUCTION_ROOT=CO+'/dispatch/claims28'
TEST_PREFIX=CO+'/dispatch/test/claims28/'
class RequestRejected(ValueError):pass

def completed_progress_digest(value):
    witness=value.get('completedProgressWitness')
    if 'completedProgressWitness' not in value:
        digest=value.get('completedProgressDigest')
        if not isinstance(digest,str) or not re.fullmatch('[0-9a-f]{64}',digest):raise RequestRejected('renew_requires_digest_or_completed_witness')
        return digest
    if not isinstance(witness,dict) or set(witness)!={'tool','source','resultRef'}:raise RequestRejected('completed_witness_exact_fields_required')
    if not isinstance(witness['tool'],str) or witness['tool'] not in {'read_resource','sharepoint_upload_file','sharepoint_update_file','GetFileContentByPath','CreateFile','GetFileMetadataByPath','read_email','get_email','list_emails','search_emails','validated-result'}:raise RequestRejected('completed_witness_tool_not_allowed')
    source=witness['source'];ref=witness['resultRef']
    if not isinstance(source,str) or not 1<=len(source)<=512 or any(x in source for x in ('..','\\','://','?','#','\r','\n')) or not source.startswith(('Open Construction Projects/','Field Information/','Accounting/','Omni HR/','Company/','message:','resource:')):raise RequestRejected('completed_witness_source_not_bounded_identifier')
    if not isinstance(ref,str) or not re.fullmatch(r'(?:item|message|tool-result|step|validated-result):[A-Za-z0-9][A-Za-z0-9_.:@|+-]{0,255}',ref):raise RequestRejected('completed_witness_result_ref_invalid')
    tail=ref.split(':',1)[1]
    if re.fullmatch(r'[\d:.+TZ_-]+',tail) or re.search(r'(?i)(?:^|[-_:])(?:timer|heartbeat|pid|clock|stream|log)(?:$|[-_:])',tail):raise RequestRejected('completed_witness_time_or_liveness_only')
    digest=hashlib.sha256(canonical_bytes(witness)).hexdigest()
    if 'completedProgressDigest' in value and value['completedProgressDigest']!=digest:raise RequestRejected('completed_witness_digest_conflict')
    return digest
def canonical_bytes(value):return json.dumps(value,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode('utf-8')
def canonical_uuid(value):
    try:return isinstance(value,str) and str(uuid.UUID(value))==value
    except (ValueError,AttributeError):return False
def closed_root(value):
    if value==PRODUCTION_ROOT:return value
    if isinstance(value,str) and value.startswith(TEST_PREFIX) and canonical_uuid(value[len(TEST_PREFIX):]):return value
    raise RequestRejected('broker_root_not_closed_allowlist')
def trusted_principal(metadata,principals):
    creator=metadata.get('createdBy',{}).get('user',{}).get('id')
    modifier=metadata.get('lastModifiedBy',{}).get('user',{}).get('id')
    if not creator or creator!=modifier or creator not in principals:raise RequestRejected('Graph_creator_or_modifier_not_allowed_owner')
    entry=principals[creator]
    if set(entry)!={'upn','actor'} or entry['actor']!='claude' or not re.fullmatch(r'(?i)(?:tcm|engineering)@omnimechusa\.com',entry['upn']):raise RequestRejected('principal_map_not_verified_TCM_or_engineering')
    return {'aadId':creator,'upn':entry['upn'].casefold(),'actor':'claude','identitySource':'Graph_createdBy_and_lastModifiedBy_user_id'}
def parse_request(raw,metadata,principals,now=None):
    now=now or dt.datetime.now(dt.timezone.utc)
    if not isinstance(raw,bytes) or not 1<=len(raw)<=16384:raise RequestRejected('request_size_invalid')
    def no_duplicates(pairs):
        result={}
        for key,value in pairs:
            if key in result:raise RequestRejected('duplicate_JSON_key')
            result[key]=value
        return result
    try:value=json.loads(raw.decode('utf-8-sig'),object_pairs_hook=no_duplicates)
    except (ValueError,UnicodeError) as error:raise RequestRejected('request_JSON_invalid') from None
    if not isinstance(value,dict):raise RequestRejected('request_must_be_object')
    required={'schemaVersion','requestId','op'}
    allowed=required|{'job','scheduledDate','shift','occurrence','leaseSeconds','claimId','claimToken','status','reason','completedProgressSequence','completedProgressDigest','completedProgressWitness','immutableOverallDeadline','completedWorkKind'}
    if not required.issubset(value) or set(value)-allowed or type(value['schemaVersion']) is not int or value['schemaVersion']!=1:raise RequestRejected('request_schema_or_extra_fields_invalid')
    if not canonical_uuid(value['requestId']) or metadata.get('name')!=value['requestId']+'.json':raise RequestRejected('request_ID_not_bound_to_filename')
    if value['op'] not in {'probe','claim','finish','renew'}:raise RequestRejected('operation_not_allowlisted')
    principal=trusted_principal(metadata,principals)
    try:created=dt.datetime.fromisoformat(metadata['createdDateTime'].replace('Z','+00:00'))
    except (KeyError,ValueError,TypeError):raise RequestRejected('trusted_creation_time_missing') from None
    if created.tzinfo is None or not -30<=(now-created).total_seconds()<=600:raise RequestRejected('request_expired_or_future')
    if value['op']=='probe':
        if set(value)!=required:raise RequestRejected('probe_must_not_contain_claim_fields')
    else:
        needed={'job','scheduledDate','shift','occurrence'}
        if not needed.issubset(value):raise RequestRejected('occurrence_fields_required')
        extras={'claim':{'leaseSeconds'},'renew':{'claimId','claimToken','leaseSeconds','completedProgressSequence','completedProgressDigest','completedProgressWitness','immutableOverallDeadline','completedWorkKind'},'finish':{'claimId','claimToken','status','reason'}}[value['op']]
        if set(value)-(required|needed|extras):raise RequestRejected('operation_specific_fields_invalid')
        if not isinstance(value['job'],str) or not 1<=len(value['job'])<=160 or any(c in value['job'] for c in '\r\n/\\'):raise RequestRejected('job_invalid')
        try:
            if dt.date.fromisoformat(value['scheduledDate']).isoformat()!=value['scheduledDate']:raise ValueError()
        except (ValueError,TypeError):raise RequestRejected('scheduled_date_invalid') from None
        if value['shift'] not in {'morning','midday','evening'} or not isinstance(value['occurrence'],str) or len(value['occurrence'])>240 or '\n' in value['occurrence']:raise RequestRejected('shift_or_occurrence_invalid')
        parts=value['occurrence'].split('|')
        if len(parts)!=3 or parts[0]!=value['scheduledDate'] or not all(parts):raise RequestRejected('occurrence_not_bound_to_scheduled_date')
        lease=value.get('leaseSeconds',900)
        if type(lease) is not int or not 60<=lease<=900:raise RequestRejected('lease_must_be_60_through_900_seconds')
        if value['op']=='claim':
            if set(value)&{'claimId','claimToken','status','reason'}:raise RequestRejected('claim_contains_terminal_or_token_fields')
        else:
            if not isinstance(value.get('claimId'),str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,160}',value['claimId']):raise RequestRejected('returned_claim_ID_required')
            if not isinstance(value.get('claimToken'),str) or not 1<=len(value['claimToken'])<=4096:raise RequestRejected('claim_token_required')
            if value['op']=='finish' and value.get('status') not in {'done','failed'}:raise RequestRejected('finish_status_required')
            if value['op']=='renew' and set(value)&{'status','reason'}:raise RequestRejected('renew_contains_terminal_fields')
            if value['op']=='renew':
                if value.get('completedWorkKind') not in {'completed-source','validated-result','completed-unit'}:raise RequestRejected('renew_requires_completed_work_kind')
                if type(value.get('completedProgressSequence')) is not int or not 1<=value['completedProgressSequence']<=1_000_000:raise RequestRejected('renew_requires_new_completed_progress_sequence')
                completed_progress_digest(value)
                try:
                    deadline=dt.datetime.fromisoformat(value['immutableOverallDeadline'].replace('Z','+00:00'))
                    if deadline.tzinfo is None or deadline<=now:raise ValueError()
                except (KeyError,ValueError,TypeError):raise RequestRejected('renew_requires_original_unexpired_overall_deadline') from None
        if 'reason' in value and (not isinstance(value['reason'],str) or len(value['reason'])>300 or any(c in value['reason'] for c in '\r\n')):raise RequestRejected('reason_invalid')
    return value,principal,hashlib.sha256(canonical_bytes(value)).hexdigest()
