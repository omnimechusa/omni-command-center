"""Complete packet collection, folder retrieval, guarded reply merges and substance diff."""
import copy
from datetime import datetime, timezone
from difflib import SequenceMatcher
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import quote

from contracts import validate_reply_batch
from policy import Blocked
from storage import atomic, digest, encoded
from reply_quality import filing_search,is_security_notice,enforce_filing

PACKETS = 'boards/cc/replyq-packets.json'
QUEUE = 'boards/cc/replyq.json'
META = 'boards/cc/replymeta.json'
INPUT = 'boards/cc/reply-input26.json'


def record_hash(value):
    return digest(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode())


class Text(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts = []; self.suppressed = 0
    def handle_starttag(self, tag, attrs):
        if tag in ('head', 'style', 'script'):
            self.suppressed += 1
        if tag == 'br' and not self.suppressed:
            self.parts.append('\n')
    def handle_data(self, value):
        if not self.suppressed:
            self.parts.append(value)
    def handle_endtag(self, tag):
        if tag in ('head', 'style', 'script'):
            self.suppressed = max(0, self.suppressed - 1)
        if tag in ('p', 'div', 'li', 'br'):
            self.parts.append('\n')


def plain(body):
    if isinstance(body, dict):
        if body.get('contentType', '').lower() == 'html':
            parser = Text(); parser.feed(body.get('content', '')); return ''.join(parser.parts)
        return body.get('content', '')
    return body or ''


def finished(record, received):
    if not record or record.get('received', '') < received:
        return False
    return bool(record.get('requiresSecurityReview') or record.get('draft') or record.get('options') or record.get('needsReply') is False
                or record.get('sentText') or record.get('status') in ('sent', 'sentfiled', 'dismissed', 'deleted'))


def manifests(value):
    """Only explicit structured packet-file fields, never instructions inside mail."""
    result = []
    if isinstance(value, dict):
        for key, child in value.items():
            if key.lower() in ('packetpath', 'packetfile', 'packetspath', 'packetfiles', 'packetindex'):
                values = child if isinstance(child, list) else [child]
                result.extend(v for v in values if isinstance(v, str) and v.endswith('.json'))
            elif isinstance(child, (dict, list)):
                result.extend(manifests(child))
    elif isinstance(value, list):
        for child in value:
            result.extend(manifests(child))
    return result


def folders(sources, meta):
    rows = {}
    pages = []
    index = 1
    while True:
        path = 'assistant/mail-folders' + ('' if index == 1 else '-' + str(index)) + '.json'
        page = sources.json(path, required=False)
        if page is None:
            if index != 1:
                raise Blocked('full_folder_inventory_page_missing:' + path)
            break
        pages.append(path)
        for row in page.get('value', []):
            rows[row['id']] = row
        if not page.get('@odata.nextLink'):
            break
        index += 1
    # Existing meta provides current named aliases but does not substitute for a
    # truncated 40-folder inventory when complete paging files are available.
    for row in meta.get('docs', {}).get('folders', {}).get('list', []):
        rows.setdefault(row['id'], {'id': row['id'], 'displayName': row['name'], 'path': row.get('path', row['name'])})
    if not rows:
        for row in sources.graph_pages('/me/mailFolders?$top=999', 'full folder inventory absent'):
            rows[row['id']] = row
        pending = list(rows)
        for folder_id in pending:
            for child in sources.graph_pages('/me/mailFolders/' + folder_id + '/childFolders?$top=999', 'folder child inventory absent'):
                if child['id'] not in rows:
                    rows[child['id']] = child; pending.append(child['id'])
    def name(row):
        if row.get('path'):
            return row['path']
        parts, seen, current = [], set(), row
        while current and current['id'] not in seen:
            seen.add(current['id']); parts.append(current.get('displayName', ''))
            current = rows.get(current.get('parentFolderId'))
        return '/'.join(reversed(parts))
    return {f'F{i:05d}': {'id': row['id'], 'name': row.get('displayName', row.get('name', '')), 'path': name(row)}
            for i, row in enumerate(sorted(rows.values(), key=lambda r: r['id']))}, pages


def candidates(packet, inventory, mapping):
    sender=packet.get('from',{})
    sender=sender.get('email',sender.get('address','')) if isinstance(sender,dict) else sender
    domain=sender.rsplit('@',1)[-1].lower()
    hints=[mapping.get('sender:'+sender.lower()),mapping.get('domain:'+domain)]
    return filing_search(packet,inventory,hints)['candidates'],[h for h in hints if h]


def collect(sources, now=None,refresh_stale=False):
    now = now or datetime.now(timezone.utc)
    queue = sources.json(QUEUE)
    meta = sources.json(META)
    primary = sources.json(PACKETS)
    raw_input = sources.json(INPUT, required=False, default={}) or {}
    inbox_refreshed=False
    try:source_age=(now-datetime.fromisoformat(primary['updatedAt'].replace('Z','+00:00'))).total_seconds()
    except (KeyError,ValueError,TypeError):source_age=None
    if refresh_stale and source_age is not None and source_age>3600 and primary.get('completeInboxRead') is True:
        try:
            route='/me/mailFolders/inbox/messages?$filter='+quote('receivedDateTime ge '+primary['updatedAt'],safe='')+'&$select=id,internetMessageId,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,body,hasAttachments&$top=100'
            fresh=list(sources.graph_pages(route,'complete Inbox delta since packet source snapshot'))
            messages={m['id']:m for m in raw_input.get('messages',[])}
            pending={r['messageId']:r for r in raw_input.get('needsClassificationOrDraft',[])}
            for message in fresh:
                messages[message['id']]=message
                pending[message['id']]={'messageId':message['id'],'internetMessageId':message.get('internetMessageId'),
                    'received':message['receivedDateTime'],'conversationId':message.get('conversationId','')}
            raw_input={**raw_input,'messages':list(messages.values()),'needsClassificationOrDraft':list(pending.values())}
            inbox_refreshed=True
        except (Blocked,OSError,KeyError,ValueError):pass # Named stale blocker below; never invent a refreshed source.
    inventory, folder_pages = folders(sources, meta)
    filing = sources.json('boards/cc/filing-map.json', required=False, default={}) or {}
    mapping = filing.get('mapping', {})
    current = {r.get('imid'): (key, r) for key, r in queue.get('docs', {}).items() if r.get('imid')}
    records = {}
    packet_sources = {}
    indexes = list(dict.fromkeys([PACKETS, *manifests(meta), *manifests(queue), *manifests(raw_input)]))
    for path in indexes:
        document = primary if path == PACKETS else sources.json(path)
        for key, row in document.get('docs', {}).items():
            if row.get('status') == 'waiting':
                if not re.fullmatch(r'[A-Za-z0-9_-]{1,120}', key):
                    raise Blocked('unsafe_packet_identifier')
                records[key] = copy.deepcopy(row); packet_sources[key] = path
    # Include every unclassified newest input thread without reopening packeted mail.
    input_messages = {m.get('id'): m for m in raw_input.get('messages', [])}
    for item in raw_input.get('needsClassificationOrDraft', []):
        imid = item.get('internetMessageId')
        if any(r.get('imid') == imid for r in records.values()) or finished(current.get(imid, (None, None))[1], item.get('received', '')):
            continue
        message = input_messages.get(item.get('messageId'))
        if not message:
            message = sources.graph('/me/messages/' + item['messageId'], 'unclassified input has no full packet/body')
        key = 'pc26-' + digest((imid or message['id']).encode())[:24]
        from_row = message.get('from', {}).get('emailAddress', {})
        records[key] = {'id': key, 'imid': imid, 'gid': message['id'], 'conversationId': message.get('conversationId', item.get('conversationId', '')),
            'subject': message.get('subject', ''), 'body': plain(message.get('body')), 'from': {'name': from_row.get('name', ''), 'email': from_row.get('address', '')},
            'received': message.get('receivedDateTime', item.get('received', '')), 'to': [r.get('emailAddress', {}).get('address', '') for r in message.get('toRecipients', [])],
            'cc': [r.get('emailAddress', {}).get('address', '') for r in message.get('ccRecipients', [])], 'prior': [], 'attachments': [], 'status': 'waiting', 'sourceHash': record_hash(message)}
        packet_sources[key] = INPUT
    # Only the newest message per thread gets a new reply. Preserve aliases and
    # explain them in coverage, never silently drop a waiting packet.
    latest = {}
    for key, row in records.items():
        identity = row.get('conversationId') or row.get('imid') or key
        prior = latest.get(identity)
        if prior is None or records[prior].get('received', '') < row.get('received', ''):
            latest[identity] = key
    packets, skipped, blockers = [], [], []
    for key, packet in sorted(records.items(), key=lambda kv: kv[1].get('received', '')):
        identity = packet.get('conversationId') or packet.get('imid') or key
        if latest[identity] != key:
            skipped.append({'packetId': key, 'reason': 'superseded_by_newest_in_thread', 'newest': latest[identity]}); continue
        match_id, match = current.get(packet.get('imid'), (None, None))
        if finished(match, packet.get('received', '')):
            skipped.append({'packetId': key, 'reason': 'already_reconciled_exact_message'}); continue
        required = [packet_sources[key] + '#' + key]
        contexts, missing = {}, []
        for field in ('detailPath', 'sourceDetailPath'):
            reference = packet.get(field) or (match or {}).get(field)
            if reference:
                required.append(reference)
                try:
                    value = sources.json(reference) if reference.endswith('.json') else sources.text(reference)
                    contexts[reference] = value
                    if field == 'detailPath':
                        if value.get('imid') != packet.get('imid') or value.get('sourceHash') != packet.get('sourceHash'):
                            raise Blocked('full_packet_detail_identity_or_hash_mismatch')
                        packet = {**packet, **value}
                except (Blocked, OSError, ValueError) as error:
                    missing.append(str(error))
        if packet.get('abridged') and not packet.get('detailPath'):
            missing.append('abridged_packet_missing_detailPath')
        if packet.get('contextRequired') and not packet.get('sourceDetailPath'):
            missing.append('contextRequired_without_sourceDetailPath')
        packet['body'] = plain(packet.get('body'))
        if not packet['body'].strip():
            try:
                route = '/me/messages/' + packet['gid'] + '?$select=id,internetMessageId,receivedDateTime,body,hasAttachments,subject'
                message = sources.graph(route, 'packet_has_no_full_newest_body:' + key)
                if message.get('internetMessageId') != packet.get('imid'):
                    raise Blocked('Graph_missing_body_identity_mismatch')
                packet['body'] = plain(message.get('body'))
                contexts['Graph GET missing body:' + key] = message
                required.append('Graph GET missing body:' + key)
                if not packet['body'].strip() and message.get('hasAttachments'):
                    missing.append('attachment_only_message_requires_full_attachment_source')
            except (Blocked, KeyError, OSError, ValueError) as error:
                missing.append('newest_message_body_unavailable:' + (str(error) if isinstance(error,Blocked) else type(error).__name__))
        if sources.graph_get and (packet.get('prior') or re.search(r'attached (?:flyer|invitation|schedule)',packet['body'],re.I)):
            try:
                from reply_evidence import exact_thread,original_flyer
                thread=exact_thread(sources,packet)
                if thread:
                    packet['fullThread']=thread;tag='Graph full exact conversation:'+key
                    contexts[tag]=thread;required.append(tag)
                if re.search(r'attached (?:flyer|invitation|schedule)',packet['body'],re.I):
                    for flyer in original_flyer(sources,packet):
                        contexts[flyer['sourceTag']]=flyer;required.append(flyer['sourceTag'])
            except Blocked as error:missing.append(str(error))
        choices, history = candidates(packet, inventory, mapping)
        entry = {'packetId': key, 'packet': packet, 'contexts': contexts, 'folderCandidates': choices,
                 'filingHistory': history, 'requiredSources': required,
                 'reviewableSources': [required[0], *contexts],
                 'baselineId': match_id, 'baselineHash': record_hash(match), 'sourcePacketFile': packet_sources[key],
                 'missingSources': missing}
        entry['securityActionRequired']=is_security_notice(packet)
        packets.append(entry)
        blockers.extend(key + ':' + reason for reason in missing)
        atomic(sources.workspace / 'staged/packets' / (key + '.json'), encoded(entry))
    if primary.get('completeInboxRead') is not True:
        blockers.append('packet_source_completeInboxRead_not_true')
    source_stamp = primary.get('updatedAt')
    try:
        age = (now - datetime.fromisoformat(source_stamp.replace('Z', '+00:00'))).total_seconds()
        if age > 3600 and not inbox_refreshed: blockers.append('packet_classification_stamp_older_than_60_minutes_live_delta_unavailable')
    except (ValueError, TypeError):
        blockers.append('packet_source_stamp_invalid')
    return {'packets': packets, 'waitingIds': list(records), 'skipped': skipped, 'blockers': blockers,
            'queue': queue, 'meta': meta, 'packetDocument': primary, 'folderInventory': inventory,
            'folderPages': folder_pages, 'now': now.isoformat(),
            'sourceAsOf':now.isoformat() if inbox_refreshed else primary.get('updatedAt')}


def render_reply(body, signature):
    if re.search(r'<script|\son[a-z]+\s*=', signature, re.I):
        raise Blocked('unsafe_signature_source')
    html = ''.join('<p>' + escape(p).replace('\n', '<br>') + '</p>' for p in body.split('\n\n') if p)
    return '<!doctype html><meta charset="utf-8"><body>' + html + signature + '</body>'


def substance(reference, candidate):
    differences = []
    if reference.get('needsReply') != candidate.get('needsReply'): differences.append('reply_obligation_changed')
    old_folder = reference.get('folder', {}).get('id')
    if old_folder and old_folder != candidate.get('folder', {}).get('id'): differences.append('filing_destination_changed')
    old = reference.get('draft', '')
    new = candidate.get('draft', '')
    if reference.get('needsReply') and old:
        numbers = lambda s: set(re.findall(r'\b\d+(?:[.,:/-]\d+)*\b', s))
        if numbers(old) != numbers(new): differences.append('factual_numbers_or_dates_changed')
        normalize = lambda s: ' '.join(re.findall(r'[a-z0-9]+', s.lower()))
        ack = lambda s: bool(re.fullmatch(r'(?:yes |understood |awesome |of course |sounds good )?(?:thank you|thanks)(?: [a-z]+)?', normalize(s)))
        if normalize(old) != normalize(new) and not (ack(old) and ack(new)):
            differences.append('answer_or_conditions_require_substance_review')
    return {'match': not differences, 'differences': differences,
            'material': [d for d in differences if d != 'answer_or_conditions_require_substance_review'],
            'unresolved': [d for d in differences if d == 'answer_or_conditions_require_substance_review']}


def merge_candidate(collection, rows, current_queue, current_packets, model_name, signature, folder_inventory, current_meta=None):
    """Record CAS: reread production inputs, but write only the isolated candidate."""
    q, packets, meta = copy.deepcopy(current_queue), copy.deepcopy(current_packets), copy.deepcopy(current_meta if current_meta is not None else collection['meta'])
    by_id = {p['packetId']: p for p in collection['packets']}
    by_imid = {r.get('imid'): (key, r) for key, r in current_queue.get('docs', {}).items() if r.get('imid')}
    evidence, conflicts, changed_ids = [], [], []
    for row in rows:
        source = by_id[row['packetId']]; packet = source['packet']
        row=enforce_filing(row,source,folder_inventory)
        live_id, live_record = by_imid.get(packet.get('imid'), (None, None))
        live_packet = current_packets.get('docs', {}).get(row['packetId'])
        if source['baselineId'] != live_id or source['baselineHash'] != record_hash(live_record):
            conflicts.append(row['packetId'] + ':reply_record_CAS_changed'); continue
        if source['sourcePacketFile'] == PACKETS and (not live_packet or live_packet.get('sourceHash') != packet.get('sourceHash') or live_packet.get('status') != 'waiting'):
            conflicts.append(row['packetId'] + ':packet_source_CAS_changed'); continue
        security=source.get('securityActionRequired',False)
        if source['missingSources'] or (row['blockers'] and not security):
            conflicts.append(row['packetId'] + ':source_or_model_blocked'); continue
        key = live_id or row['packetId']
        folder = folder_inventory.get(row['folderKey'])
        if security:
            folder=next((f for f in folder_inventory.values() if f['path']=='Inbox/Company Emails'),None)
        if not folder and row['folderKey']:
            conflicts.append(row['packetId'] + ':filing_destination_unknown'); continue
        if live_record and any(live_record.get(k) for k in ('sentText', 'userEditedAt', 'editedAt', 'draftReceipt', 'draftId')):
            conflicts.append(row['packetId'] + ':protected_Tom_edit_or_receipt'); continue
        record = {**(live_record or {}), 'imid': packet['imid'], 'msgId': packet.get('gid', ''),
                  'conversationId': packet.get('conversationId'), 'subject': packet.get('subject', ''),
                  'from': packet.get('from', {}).get('email', ''), 'fromName': packet.get('from', {}).get('name', ''),
                  'received': packet['received'], 'body': packet['body'], 'gist': row['gist'], 'summary': row['gist'],
                  'needsReply': row['needsReply'], 'draft': row['draft'], 'options': row['options'], 'questions': row['questions'],
                  'folderWhy': row['folderWhy'],
                  'status': 'open', 'draftedBy': 'pc-codex/' + model_name, 'draftedAt': collection['now'],
                  'updatedAt': collection['now'], 'createdAt': (live_record or {}).get('createdAt', collection['now']),
                  'sourceReviewed': row['sourcesReviewed'], 'sourceHash': packet.get('sourceHash')}
        if folder:record['folder']={'id':folder['id'],'name':folder['name']}
        else:
            record.pop('folder',None)
            record.pop('alts',None)
        if security:
            message='ACTIONABLE SECURITY: review the Office365 DLP notification and sharing permissions. A policy match is reported; actual exposure is unconfirmed.'
            record.update(body='Notification details retained privately for security review.',gist=message,summary=message,
                needsReply=True,draft='',options=[],questions=[],classification='actionable-security',requiresSecurityReview=True,
                outboundDraftAllowed=False,securityReview={'status':'needs-owner-review','exposureStatus':'unconfirmed','privateBodyPublished':False})
            for field in ('bodyHtml','htmlBody','rawBody','originalBody','preview','sourceDetailPath','detailPath'):record.pop(field,None)
            record['folderWhy']='Security notification requires owner review; no personal filing or automatic clearing.'
        q.setdefault('docs', {})[key] = record
        if live_packet:
            packets['docs'][row['packetId']] = {**live_packet, 'status': 'review-needed' if security else 'drafted' if row['needsReply'] else 'no-reply'}
            if security:
                packets['docs'][row['packetId']].update(body='Notification details retained privately for security review.',requiresSecurityReview=True)
                for field in ('bodyHtml','htmlBody','rawBody','originalBody','preview','detailPath','sourceDetailPath','prior','attachments'):
                    packets['docs'][row['packetId']].pop(field,None)
        changed_ids.append(key)
        evidence.append({'packetId': row['packetId'], 'recordId': key, 'noInventedFolderId': True,
                         'sourceHashPreserved': True, 'referenceAvailable': bool(live_record),
                         'signatureSha256': digest(signature.encode()),
                         'comparison': substance(live_record, record) if live_record else {'match': False, 'differences': ['new_source_not_in_last_Claude_output']}})
    accepted={e['packetId'] for e in evidence}
    for skipped in collection['skipped']:
        if skipped['reason']!='superseded_by_newest_in_thread' or skipped['newest'] not in accepted:continue
        key=skipped['packetId'];old=collection['packetDocument'].get('docs',{}).get(key)
        live=packets.get('docs',{}).get(key)
        if not old:continue # Older unclassified input does not have a packet doc.
        if not live or live.get('status')!='waiting' or live.get('sourceHash')!=old.get('sourceHash'):
            conflicts.append(key+':superseded_packet_CAS_changed');continue
        packets['docs'][key]={**live,'status':'superseded','supersededBy':skipped['newest']}
    remaining = [key for key, value in packets.get('docs', {}).items() if value.get('status') == 'waiting']
    if changed_ids:
        q['updatedAt'] = collection['now']
        meta['updatedAt'] = collection['now']
    packets['waiting'] = len(remaining)
    meta.setdefault('docs', {})['status'] = {**meta.get('docs', {}).get('status', {}),
        'lastRun': collection['now'], 'lastRunBy': 'pc-codex', 'threadCount': len(rows),
        'draftCount': sum(q['docs'][key].get('needsReply') is True for key in changed_ids),
        'complete': not remaining and not conflicts and not collection['blockers'],
        'remainingIds': remaining, 'remainingCount': len(remaining), 'blockedSources': collection['blockers'] + conflicts}
    status=meta['docs']['status']
    status['remaining']=len(remaining)
    status['remainingMessageIds']=remaining
    status['blockedSource']='; '.join(status['blockedSources']) if status['blockedSources'] else None
    status['sourceAsOf']=collection.get('sourceAsOf',collection['packetDocument'].get('updatedAt'))
    status['note']='pc-codex reviewed '+str(len(rows))+' newest threads; '+str(len(evidence))+' merged with record CAS.'
    return {QUEUE: q, PACKETS: packets, META: meta}, evidence, conflicts
