"""Pure local Ideas source/scope adapter. No model, network or publication imports."""
import copy
from collections import Counter, OrderedDict
from datetime import datetime, timezone
import gzip, hashlib, html, importlib.util, io, json, re, sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl
from policy import Blocked, inside
from storage import atomic, digest, encoded
from local_source_bridge27 import source_read_path
RAW_PREFIX = 'boards/parking/raw27/'
CHAT_PREFIX = 'boards/cc/chat-history27/'

def sha(value):
    return digest(encoded(value))


def redact(value):
    """Do not pass credential fields/obvious credentials to Codex or source HTML."""
    if isinstance(value, dict):
        return {k: '[REDACTED]' if re.search(r'password|secret|token|sessionkey|cookie|authorization', k, re.I)
                else redact(v) for k, v in value.items()}
    if isinstance(value, list):
        return [redact(v) for v in value]
    if isinstance(value, str):
        value = re.sub(r'https?://[^\s<>"\']+', lambda m: '[REDACTED CREDENTIAL URL]' if
                       re.search(r'(?i)(?:[?&](?:[^=&]*(?:token|password|secret|session|api.?key)[^=&]*)=|https?://[^/]*@)', m[0])
                       else m[0], value)
        value = re.sub(r'\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b', '[REDACTED]', value)
        value = re.sub(r'(?i)\b(password|sessionKey|api[_-]?key|(?:access|refresh|id)[_-]?token|client[_-]?secret|secret|connection[_-]?string)\s*[:=]\s*[^\s<>"\']+', r'\1=[REDACTED]', value)
        value = re.sub(r'(?i)\bBearer\s+[A-Za-z0-9_.~+/-]+=*', 'Bearer [REDACTED]', value)
        value = re.sub(r'-----BEGIN [^-]*PRIVATE KEY-----.*?-----END [^-]*PRIVATE KEY-----', '[REDACTED PRIVATE KEY]', value, flags=re.S)
        value = re.sub(r'(?i)((?:verification|security|one.time|login)\s+code\s*(?:is|:)?\s*)\d{4,8}', r'\1[REDACTED]', value)
        return value
    return value


def text_values(value):
    if isinstance(value, dict):
        return '\n'.join(text_values(v) for v in value.values())
    if isinstance(value, list):
        return '\n'.join(text_values(v) for v in value)
    return value if isinstance(value, str) else ''


def real_link(*values):
    for value in values:
        if not isinstance(value, str):
            continue
        try:
            p = urlsplit(value)
            if p.scheme != 'https' or not p.netloc or p.username or p.password:
                continue
            if any(s in value.lower() for s in ('/raw27/', '/chat-history27/', 'texts-all27.json')):
                continue
            if any(re.search(r'token|password|secret|session|key', k, re.I) for k, _ in parse_qsl(p.query)):
                continue
            return value
        except ValueError:
            pass
    return None


def source_dates(meta, record):
    """Backup collection time is never an original Apple Note activity date."""
    if meta.get('source') != 'Apple Notes':
        return {'sourceDate': meta.get('sourceDate')}
    modified, created = record.get('updatedAt'), record.get('createdAt')
    def actual(value):
        try:
            parsed = datetime.fromisoformat(value.replace('Z','+00:00'))
            return value if parsed.tzinfo else None
        except (AttributeError, ValueError, TypeError):
            return None
    modified, created = actual(modified), actual(created)
    original = modified or created
    backup = record.get('backupAsOf')
    explanation = (None if original else 'Original note creation/modification date unavailable; '+
                   ('backup snapshot '+str(backup)+' only (not source activity).' if backup else 'backup date also unavailable.'))
    return {'sourceDate': original or explanation,
            'sourceDateKind': 'note_modified' if modified else 'note_created' if created else 'backup_snapshot',
            'dateKind': 'note_modified' if modified else 'note_created' if created else 'backup_snapshot',
            'sourceCreatedAt': created, 'sourceModifiedAt': modified,
            'sourceOriginalDateUnavailable': not bool(original), 'backupAsOf': backup,
            'sourceDateNote': explanation}


def dated_annotation(source, now):
    result = {k:v for k,v in source.items() if k in ('sourceDateKind','dateKind','sourceCreatedAt',
              'sourceModifiedAt','sourceOriginalDateUnavailable','backupAsOf','sourceDateNote')}
    try:
        if source.get('sourceDateKind') in ('note_modified','note_created'):
            result['sourceAgeDaysAtReview'] = (now-datetime.fromisoformat(source['sourceDate'].replace('Z','+00:00'))).days
            result['sourceAgeAsOf'] = now.isoformat()
    except (TypeError,ValueError):
        pass
    return result


SCOPE_VERSION = 'R24-I2-R27-J1-user-scope-20261216-v3'
IDEA_TAG = re.compile(r'\b(?:ideas?|someday|parked|parking|back[ -]?burner)\b|\bwhat if\b|\b(?:we|i) (?:should|could|want to)\b|\bi(?:\x27d| would) like to\b|\bneed to (?:build|develop|create|improve)\b', re.I)
REQUEST_TAG = re.compile(r'\b(?:can|could|would|will) you\b|\bplease (?:help|call|review|check|send|look|build|consider)\b|\b(?:tom|thomas)\b.{0,48}\b(?:please|need|can|could|would|will)\b', re.I)


def normalize_handle(value):
    value = str(value or '').strip().casefold()
    value = re.sub(r'^(?:mailto:|tel:|p:|e:)', '', value)
    if '@' in value:
        return value
    digits = re.sub(r'\D', '', value)
    if digits and re.fullmatch(r'[+\d\s().-]+', value):
        return digits[1:] if len(digits)==11 and digits.startswith('1') else digits
    return value


def scope_profile(path=None):
    """Only explicitly approved/locally verified identity, never all sent SMS."""
    result = {'version':SCOPE_VERSION, 'ownHandles':['4254432093','tcm@omnimechusa.com'],
              'ownerEmails':['tcm@omnimechusa.com'], 'possibleOwnHandles':[], 'requestedCalendarIds':[]}
    if path is None and Path('C:/OmniAgent/local/runner/ideas-scope-identities.json').is_file():
        path=Path('C:/OmniAgent/local/runner/ideas-scope-identities.json')
    if path:
        value=json.loads(Path(path).read_text(encoding='utf-8'))
        if not value.get('approvedSignaturePhoneVerified'):
            raise Blocked('scope_identity_signature_not_verified')
        account={normalize_handle(r['handle']) for r in value.get('appleAliases',[])
                 if r.get('sourceField')=='message.account' and r.get('outgoingMessages',0)>0}
        # destination_caller_id alone is not independent proof of an own alias.
        possible={normalize_handle(r['handle']) for r in value.get('appleAliases',[])}-account
        result['ownHandles']=sorted(set(result['ownHandles'])|account)
        result['ownerEmails']=sorted(set(result['ownerEmails'])|{a for a in account if '@' in a})
        result['possibleOwnHandles']=sorted(possible-set(result['ownHandles']))
        result['identityEvidenceSha256']=sha(value)
    return result


def address(value):
    if isinstance(value,dict):
        value=value.get('emailAddress',value)
        return normalize_handle(value.get('address','')) if isinstance(value,dict) else normalize_handle(value)
    return normalize_handle(value)


def authored_mail_text(record):
    """Literal reply-container/header boundaries, not a semantic mail filter."""
    body=record.get('body',{})
    body=body.get('content','') if isinstance(body,dict) else str(body or '')
    boundaries=[m.start() for pattern in (
        r'<blockquote\b',r'<[^>]+\bid\s*=\s*[\x22\x27]?divRplyFwdMsg\b',
        r'<[^>]+\bclass\s*=\s*[\x22\x27][^\x22\x27]*gmail_quote\b',
        r'(?m)^\s*-{2,}\s*(?:Original Message|Forwarded message)\s*-{2,}',
        r'(?m)^\s*From:\s*[^\r\n]+\r?\n\s*(?:Sent|Date):')
        for m in re.finditer(pattern,body,re.I)]
    if boundaries:body=body[:min(boundaries)]
    # Search displayed authored text, not CSS declarations/HTML attribute URLs.
    body=re.sub(r'<(?:style|script)\b[^>]*>.*?</(?:style|script)>',' ',body,flags=re.I|re.S)
    body=html.unescape(re.sub(r'<[^>]*>',' ',body))
    return str(record.get('subject') or '')+'\n'+body


def source_scope(source, record, profile, payload=None):
    """Mechanical INPUT scope/search only. No idea/ignore/Business judgment."""
    own={normalize_handle(v) for v in profile['ownHandles']}
    emails={normalize_handle(v) for v in profile['ownerEmails']}
    def metadata_scope(state,reason,**tags):
        return {'state':state,'reason':reason,'signalSearch':'not_required_for_this_metadata_scope',**tags}
    if source=='Parking lot':return metadata_scope('eligible','standing_parking_document')
    if source=='Apple Notes':return metadata_scope('eligible','all_notes_explicit_R27J1')
    if source in ('iPhone texts','Full iPhone texts'):
        counterpart=normalize_handle(record.get('from'))
        if counterpart in own:
            return metadata_scope('eligible','self_text_exact_verified_counterparty',direction=record.get('isFromMe'))
        if counterpart in {normalize_handle(v) for v in profile.get('possibleOwnHandles',[])}:
            return metadata_scope('pending_eligible','possible_self_alias_not_independently_verified')
    if source.startswith('Email '):
        sender=address(record.get('from')); recipients={address(r) for r in record.get('toRecipients',[]) if r}
        if record.get('flag',{}).get('flagStatus')=='flagged':
            return metadata_scope('eligible','explicit_mail_flag',packet='ideas')
        if sender in emails and recipients&emails:
            return metadata_scope('eligible','sent_to_self_exact_addresses',packet='ideas')
        if not sender:
            return metadata_scope('pending_eligible','email_sender_unavailable_for_scope')
        if sender not in emails and not sender.endswith('@omnimechusa.com'):
            return metadata_scope('excluded','mail_not_flagged_self_or_tom_idea_request')
    text=(authored_mail_text(record) if source.startswith('Email ') else
          '\n'.join(str(record.get(k) or '') for k in ('title','subject','text','listName'))+'\n'+text_values(record.get('body',{})))
    idea=bool(IDEA_TAG.search(text));request=bool(REQUEST_TAG.search(text))
    def result(state,reason,**tags):
        return {'state':state,'reason':reason,'ideaSignal':idea,'requestSignal':request,**tags}
    if source=='Parking lot':return result('eligible','standing_parking_document')
    if source=='Apple Notes':return result('eligible','all_notes_explicit_R27J1')
    if source in ('iPhone texts','Full iPhone texts'):
        counterpart=normalize_handle(record.get('from'))
        if counterpart in own:
            return result('eligible','self_text_exact_verified_counterparty',direction=record.get('isFromMe'))
        if counterpart in {normalize_handle(v) for v in profile.get('possibleOwnHandles',[])}:
            return result('pending_eligible','possible_self_alias_not_independently_verified')
        # A message from the owner to a customer is NOT a self-text. Preserve
        # explicitly signaled broader human ideas/requests separately for main.
        short_code=counterpart.isdigit() and len(counterpart)<7
        if (idea or request) and not short_code:
            return result('pending_eligible','broader_human_sms_signal_outside_explicit_self_scope')
        return result('excluded','nonself_sms_outside_R24I2',automatedShortCode=short_code)
    if source.startswith('Email '):
        sender=address(record.get('from'))
        recipients={address(r) for r in record.get('toRecipients',[]) if r}
        flagged=record.get('flag',{}).get('flagStatus')=='flagged'
        if flagged:return result('eligible','explicit_mail_flag',packet='ideas')
        if sender in emails and recipients&emails:
            return result('eligible','sent_to_self_exact_addresses',packet='ideas')
        if sender in emails and (idea or request):
            return result('eligible','tom_authored_idea_request_search_hit',packet='ideas')
        team=sender.endswith('@omnimechusa.com') and sender not in emails
        if team and (idea or request):
            return result('eligible' if recipients&emails or source=='Email Inbox' else 'pending_eligible',
                          'team_request_to_owner' if recipients&emails or source=='Email Inbox' else 'team_request_recipient_unproven',packet='from_others')
        return result('excluded','mail_not_flagged_self_or_tom_idea_request')
    if source=='All To Do lists':
        tagged=bool(re.search(r'\b(?:ideas?|someday)\b',text+'\n'+text_values(record.get('categories',[])),re.I))
        return result('eligible' if tagged else 'excluded','todo_idea_someday_tag' if tagged else 'todo_scanned_without_idea_someday_tag')
    if source in ('Full chat history','Shared project documents'):
        if payload is None:return result('pending_eligible','full_history_payload_unavailable')
        whole=text_values(payload)
        hit=bool(IDEA_TAG.search(whole))
        return result('eligible' if hit else 'context_only','full_history_search_hit_with_complete_context' if hit else 'whole_history_scanned_no_literal_candidate_signal')
    if source=='Calendar':
        selected=str(record.get('id')) in set(profile.get('requestedCalendarIds',[]))
        return result('eligible' if selected else 'context_only','calendar_explicitly_requested' if selected else 'calendar_retained_for_requested_context')
    if source in ('Teams','Team board changes'):
        return result('eligible' if idea or request else 'context_only','team_board_request_signal' if idea or request else 'team_board_retained_context',packet='from_others')
    return result('pending_eligible','source_family_scope_not_yet_resolved')


SCOPE_PROGRESS31=None

def scan_input_scope(raw, profile, cache_path=None):
    """Read every indexed local source for scope; never increment examinedIds."""
    files={}
    for ident,meta in raw.canonical.items():
        files.setdefault(meta['path'],[]).append((ident,meta))
    records,counts,reasons,missing={},Counter(),Counter(),[]
    per_source={}; payloads={}; payloads_hashed=set(); total_bytes=0
    cached={}; new_cache={}; cache_hits=0;policy_hash=sha(profile);calendar_migration=False
    if cache_path:
        cache_path=Path(cache_path).resolve()
        if cache_path.is_relative_to(raw.root):raise Blocked('scope_cache_cannot_be_in_business_root')
        try:
            with gzip.open(cache_path,'rt',encoding='utf-8') as stream:old=json.load(stream)
            if old.get('policyHash')==policy_hash:cached=old.get('files',{})
            elif profile.get('version')=='R24-I2-R27-J1-user-scope-20261216-v3' and old.get('policyHash')==sha({**profile,'version':'R24-I2-R27-J1-user-scope-20261216-v2'}):
                # v3 changes ONLY Calendar admission to explicit requested IDs.
                # Rehash every file/dependency; rerun all Calendar scope rules.
                cached=old.get('files',{});calendar_migration=True
        except (OSError,ValueError):pass
    for number,(relative,entries) in enumerate(files.items()):
        dependencies={};previous=cached.get(relative,{})
        try:
            path=raw.raw_path(relative); data=path.read_bytes();total_bytes+=len(data)
            file_hash=digest(data)
            same=previous.get('sha256')==file_hash and set(previous.get('records',{}))=={k for k,_ in entries}
            if calendar_migration and any(meta['source']=='Calendar' for _,meta in entries):same=False
            if same:
                for dependency,expected in previous.get('dependencies',{}).items():
                    target=raw.cached_payload(dependency);blob=target.read_bytes();total_bytes+=len(blob)
                    payloads_hashed.add(str(target))
                    if digest(blob)!=expected:same=False;break
            if same:
                decisions=previous['records'];cache_hits+=1
                for ident,meta in entries:
                    decision=decisions[ident];records[ident]=decision;counts[decision['state']]+=1;reasons[decision['reason']]+=1
                    per_source.setdefault(meta['source'],Counter())[decision['state']]+=1
                new_cache[relative]=previous
                if SCOPE_PROGRESS31:SCOPE_PROGRESS31(relative,"cache",{'sha256':file_hash,'records':len(entries)})
                continue
            batch=json.loads(data)
        except (OSError,ValueError,Blocked):
            batch={};file_hash=None;missing.append({'path':relative,'reason':'scope_batch_unavailable'})
        decisions={}
        for ident,meta in entries:
            row=batch.get('records',{}).get(meta['recordKey']) if meta.get('recordKey') else batch
            if not isinstance(row,dict) or not row:
                decision={'state':'pending_eligible','reason':'raw_record_unavailable_for_scope'}
                missing.append({'recordId':ident,'reason':'raw_record_unavailable_for_scope'})
            else:
                payload=None
                if meta['source'] in ('Full chat history','Shared project documents'):
                    try:
                        target=raw.cached_payload(row['path']);name=str(target)
                        if name not in payloads:
                            blob=target.read_bytes();total_bytes+=len(blob);payloads[name]=(json.loads(blob),digest(blob))
                            payloads_hashed.add(name)
                        payload,payload_hash=payloads[name];dependencies[row['path']]=payload_hash
                    except (OSError,KeyError,ValueError,Blocked):
                        missing.append({'recordId':ident,'reason':'scope_full_payload_unavailable'})
                decision=source_scope(meta['source'],row,profile,payload)
            records[ident]=decision;counts[decision['state']]+=1;reasons[decision['reason']]+=1
            decisions[ident]=decision
            if SCOPE_PROGRESS31 and len(decisions)%128==0:SCOPE_PROGRESS31(relative,ident,decision)
            per_source.setdefault(meta['source'],Counter())[decision['state']]+=1
        if file_hash and not any(r['state']=='pending_eligible' and 'unavailable' in r['reason'] for r in decisions.values()):
            new_cache[relative]={'sha256':file_hash,'records':decisions,'dependencies':dependencies}
        if SCOPE_PROGRESS31:SCOPE_PROGRESS31(relative,"file-complete",{'sha256':file_hash,'records':len(decisions)})
        if (number+1)%150==0:
            print(json.dumps({'scopeFiles':number+1,'scopeRecords':len(records),'AIExaminedAdded':0}),flush=True)
    if cache_path:
        atomic(cache_path,gzip.compress(encoded({'policyHash':policy_hash,'files':new_cache}),compresslevel=3))
    return {'version':SCOPE_VERSION,'asOf':datetime.now(timezone.utc).isoformat(),'policyHash':policy_hash,
            'canonicalRecords':len(raw.canonical),'counts':dict(counts),'reasons':dict(reasons),
            'perSource':{k:dict(v) for k,v in per_source.items()},'records':records,
            'scanComplete':not missing,'missing':missing,'rawBytesRead':total_bytes,
            'fullPayloadFilesRead':len(payloads_hashed),'AIExaminedAdded':0,'rawPreserved':True,
            'scopeCacheFilesReusedAfterCurrentByteHashCheck':cache_hits,'sourceFiles':len(files),
            'calendarOnlyPolicyMigrationFromV2':calendar_migration}


class LocalRaw:
    """Complete gzip/linked metadata; batches cached once, never copied to cloud."""
    def __init__(self, output_root, resolver=None, raw_root=None, metadata_path=None, path_map=None):
        self.root = Path(output_root).resolve()
        if resolver is None:
            location = Path('C:/OmniAgent/command-center24/raw_state27.py')
            spec = importlib.util.spec_from_file_location('ideas_raw_resolver27', location)
            resolver = importlib.util.module_from_spec(spec)
            original = list(sys.path)
            try:
                sys.path.insert(0, str(location.parent))
                spec.loader.exec_module(resolver)  # definitions only; never calls writers
            finally:
                sys.path[:] = original
        self.resolver = resolver
        self.raw = Path(raw_root or resolver.raw_folder(self.root)).resolve()
        self.metadata_path = Path(metadata_path or resolver.local_path(self.root)).resolve()
        self.path_map = dict(path_map or {})
        self.batches = OrderedDict()
        self.reads = {}
        self.manifest = self._json(inside(self.raw, 'index.json'))
        self.page_counts = Counter()
        linked = {}
        # Traverse EVERY linked page, regardless of the 100-record priority window.
        for index in self.manifest.get('indexes', []):
            page, seen = index.get('firstPage'), set()
            while page:
                if page in seen:
                    raise Blocked('raw_index_cycle')
                seen.add(page)
                data = self._json(self.raw_path(page))
                linked.update(data['items'])
                self.page_counts[index['source']] += 1
                page = data.get('next')
            if len(seen) != index.get('pages', len(seen)):
                raise Blocked('raw_index_page_count_mismatch')
        if self.metadata_path.exists():
            with self.metadata_path.open('rb') as compressed:
                checksum, size = hashlib.sha256(), 0
                while chunk := compressed.read(1024*1024):
                    checksum.update(chunk); size += len(chunk)
                compressed.seek(0)
                with gzip.GzipFile(fileobj=compressed) as unzipped:
                    self.metadata = json.load(io.TextIOWrapper(unzipped, encoding='utf-8'))
            self.reads[str(self.metadata_path)] = {'bytes': size, 'sha256': checksum.hexdigest(),
                                                  'kind': 'complete-local-gzip'}
            self.items = self.metadata.get('items', {})
            # Metadata writer can be between atomic page/manifest/gzip updates.
            if any(k not in self.items or self.items[k] != v for k, v in linked.items()):
                raise Blocked('raw_indexes_and_gzip_disagree_retry_snapshot')
        else:
            self.metadata, self.items = self.manifest, linked
        if self.manifest.get('itemCount') not in (None, len(self.items)):
            raise Blocked('raw_manifest_gzip_count_mismatch')
        self.canonical = {k: v for k, v in self.items.items() if not v.get('supersededAlias')}
        if set(linked) != set(self.canonical):
            raise Blocked('raw_indexes_do_not_cover_all_canonical_metadata')
        self.source_counts = Counter(v['source'] for v in self.canonical.values())

    def raw_path(self, relative):
        if not relative.startswith(RAW_PREFIX):
            raise Blocked('raw_path_not_in_local_namespace')
        return inside(self.raw, relative[len(RAW_PREFIX):])

    def _json(self, path):
        data = Path(path).read_bytes()
        self.reads[str(path)] = {'sha256': digest(data), 'bytes': len(data), 'kind': 'local-source'}
        return json.loads(data.decode('utf-8-sig'))

    def cached_payload(self, relative):
        # Explicit mappings take precedence when main relocates full chat/doc caches.
        for prefix, directory in sorted(self.path_map.items(), key=lambda p: -len(p[0])):
            if relative.startswith(prefix):
                return inside(directory, relative[len(prefix):])
        if not relative.startswith(CHAT_PREFIX):
            raise Blocked('unmapped_full_payload_path')
        local = source_read_path(self.root,relative,migration_fallback=False)
        if local.is_file():
            return local
        resident = inside(self.root, relative)
        # Existing resident cached bytes may be read, but never hydrate OneDrive
        # placeholders or ask claude.ai to recover a missing tree/document.
        attrs = getattr(resident.stat(), 'st_file_attributes', 0)
        if attrs & (0x1000 | 0x40000 | 0x400000):
            raise Blocked('full_payload_is_cloud_placeholder')
        return resident

    def record(self, ident, *, historical=False):
        # Current continuation skips superseded aliases. Actual published
        # Claude receipts may name them: comparison must read their real full
        # retained payload, never silently drop or relabel a historical ID.
        meta = self.items.get(ident) if historical else self.canonical.get(ident)
        if meta is None:raise KeyError(ident)
        path = self.raw_path(meta['path'])
        key = str(path)
        if key not in self.batches:
            self.batches[key] = self._json(path)
            while len(self.batches) > 4:
                self.batches.popitem(last=False)
        batch = self.batches[key]
        record = batch.get('records', {}).get(meta['recordKey']) if meta.get('recordKey') else batch
        if not isinstance(record, dict):
            raise Blocked('raw_record_not_found:' + ident)
        record = copy.deepcopy(record)
        payload = None
        if meta['source'] in ('Full chat history', 'Shared project documents'):
            if not record.get('path'):
                raise Blocked('full_payload_reference_missing:' + ident)
            payload = self._json(self.cached_payload(record['path']))
        safe = redact({'record': record, 'fullPayload': payload})
        dates = source_dates(meta, record)
        return {'recordId': ident, 'source': meta['source'], **dates,
                'content': safe, 'sourceHash': sha({'content':safe,'dateProvenance':dates}) if meta['source']=='Apple Notes' else sha(safe),
                'sourceLink': real_link(record.get('webLink'), record.get('sourceLink'), meta.get('sourceLink'))}

    def pending(self, review):
        examined = set(review.get('examinedIds', [])) - set(review.get('deferredIds', []))
        priority = [k for k in self.manifest.get('items', {}) if k in self.canonical and k not in examined]
        priority_set = set(priority)
        rest = sorted((k for k in self.canonical if k not in examined and k not in priority_set),
                      key=lambda k: (str(self.canonical[k].get('sourceDate') or ''), k))
        return priority + rest
