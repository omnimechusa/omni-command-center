"""R24 additions to the existing logged-off PC Parking Ingest task.

Outlook calls are GET only. Never sends mail, writes QBO or calls BuildOps.
"""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from hashlib import sha256
from html import escape
import base64
import importlib.util
import io
import json
import re
import sys

CO = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
HOME = Path('C:/OmniAgent/command-center24')


def read(path, default=None):
    try:
        return json.loads(path.read_text(encoding='utf-8-sig'))
    except (FileNotFoundError, ValueError):
        return default


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + '.r24.tmp')
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding='utf-8')
    temp.replace(path)


def stamp():
    return datetime.now(timezone.utc).isoformat()


def report_kind(subject):
    if re.search(r'time\s*card.*exception|exception.*time\s*card', subject, re.I):
        return 'timecard'
    if re.search(r'daily.*check.?in|check.?in.*daily', subject, re.I):
        return 'daily'
    if re.search(r'thursday.*report|report.*thursday|daily reports weekly', subject, re.I):
        return 'thursday'
    return None


def excel_html(payload):
    import openpyxl
    book = openpyxl.load_workbook(io.BytesIO(payload), read_only=True, data_only=True)
    parts = []
    for sheet in book:
        table = ''.join('<tr>' + ''.join('<td>' + escape(str(v) if v is not None else '') + '</td>'
                         for v in row) + '</tr>' for row in sheet.iter_rows(values_only=True))
        parts.append('<h3>' + escape(sheet.title) + '</h3><div class="tbl"><table>' + table + '</table></div>')
    book.close()
    return ''.join(parts)


def import_reports(graph):
    path = CO / 'boards/reports/items.json'
    before = read(path, {'docs': {}})
    docs = dict(before.get('docs', {}))
    since = (datetime.now(timezone.utc) - timedelta(days=35)).isoformat()
    fields = 'id,subject,from,receivedDateTime,bodyPreview,webLink,hasAttachments'
    seen, added = set(), 0
    # Separate subject queries use Outlook's search index without marking mail read.
    for query in ['"daily check"', '"Thursday"', '"Daily Reports Weekly"', '"timecard exceptions"', '"time card exceptions"']:
        for message in graph.pages('/me/messages', params={'$search': query, '$top': 100, '$select': fields}):
            kind = report_kind(message.get('subject', ''))
            if not kind or message.get('receivedDateTime', '') < since or message['id'] in seen:
                continue
            seen.add(message['id'])
            key = 'mail24-' + sha256(message['id'].encode()).hexdigest()[:24]
            if key in docs:
                continue
            attachments = list(graph.pages('/me/messages/' + message['id'] + '/attachments',
                        params={'$select': 'id,name,contentType,isInline'})) if message.get('hasAttachments') else []
            candidates = [a for a in attachments if re.search(r'\.(xlsx|html?)$', a.get('name', ''), re.I) and not a.get('isInline')]
            saved = []
            for attachment in candidates:
                body = graph.request('GET', '/me/messages/' + message['id'] + '/attachments/' + attachment['id'])
                payload = base64.b64decode(body.get('contentBytes', ''), validate=True)
                if not payload:
                    continue
                filename = sha256(payload).hexdigest() + Path(attachment['name']).suffix.lower()
                target = CO / 'boards/reports/files' / filename
                target.parent.mkdir(parents=True, exist_ok=True)
                if not target.exists():
                    target.write_bytes(payload)
                saved.append((target, payload, attachment['name']))
            row = {'kind': kind, 'subject': message['subject'], 'received': message['receivedDateTime'],
                'from': message.get('from', {}).get('emailAddress', {}).get('address', ''),
                'text': message.get('bodyPreview', ''), 'sourceMessageId': message['id'],
                'mailUrl': message.get('webLink', ''), '_at': stamp(), 'writer': 'PC saved-report GET importer'}
            if saved:
                target, payload, original_name = saved[0]
                row.update(file='Open Construction Projects/Claude outputs/boards/reports/files/' + target.name,
                           fileName=original_name, sha256=sha256(payload).hexdigest())
                if target.suffix == '.xlsx':
                    row['html'] = excel_html(payload)
                else:
                    row['html'] = payload.decode('utf-8-sig', errors='replace')
            # The body-only report still has an actionable source-mail link.
            docs[key] = row
            added += 1
    # Freshness represents a completed mailbox scan; source dates remain intact.
    current = read(path, {'docs': {}})
    current.setdefault('docs', {}).update({k: v for k, v in docs.items() if k not in current.get('docs', {})})
    current.update(updatedAt=stamp(), checkedAt=stamp(), writer='PC saved-report GET importer')
    write(path, current)
    return {'added': added, 'matchingMessages': len(seen), 'rows': len(current['docs'])}


def walk(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk(child)


def idea_candidates(root=CO):
    result = []
    signature = read(root / 'boards/cc/sig.json', {})
    plain = re.sub('<[^>]+>', ' ', signature.get('html', signature.get('signature', '')))
    mobile = re.findall(r'\bM(?:obile)?\s*[-:]\s*(\+?[\d(][\d() .-]{8,20})', plain, re.I)
    own_phones = {re.sub(r'\D', '', p)[-10:] for p in mobile}
    snapshot = read(root / 'assistant/todo-snapshot.json', {})
    for task in walk(snapshot):
        title = task.get('title', '')
        categories = ' '.join(task.get('categories', []))
        if title and re.search(r'\bidea|\bsomeday', title + ' ' + categories, re.I):
            body = task.get('body', {})
            result.append({'title': title, 'text': body.get('content', title) if isinstance(body, dict) else body,
                'source': 'To Do idea/someday', 'sourceId': str(task.get('id', title)),
                'createdAt': task.get('createdDateTime') or task.get('lastModifiedDateTime') or stamp()})
    for item in walk(read(root / 'assistant/texts-new.json', {})):
        # Only explicitly self-addressed texts; never import other people's texts.
        handle = re.sub(r'\D', '', str(item.get('from', '')))[-10:]
        current_self = item.get('isFromMe') is True and (handle in own_phones or str(item.get('from', '')).lower() in ('tcm@omnimechusa.com', 'engineering@omnimechusa.com'))
        if not (current_self or item.get('isSelf') is True or item.get('self') is True or
                item.get('is_from_me') and item.get('to_self') is True):
            continue
        text = item.get('text', item.get('body', ''))
        if isinstance(text, str) and text.strip():
            result.append({'title': text.splitlines()[0][:120], 'text': text,
                'source': 'iPhone self-text', 'sourceId': str(item.get('rowid', item.get('id', text))),
                'createdAt': item.get('time') or stamp()})
    return result


def merge_parking(path, original, proposed):
    # Only insert new records or apply untouched producer fields.
    before = original['docs']
    for attempt in range(4):
        raw = path.read_bytes() if path.exists() else None
        latest = json.loads(raw.decode('utf-8-sig')) if raw else {'docs': {}}
        docs = latest['docs']
        changed = False
        for key, row in proposed['docs'].items():
            if key not in before:
                if key not in docs:
                    docs[key] = row
                    changed = True
            elif key in docs and docs[key] == before[key] and row != before[key]:
                docs[key].update({k:v for k,v in row.items() if before[key].get(k) != v})
                changed = True
        if not changed:
            return False
        latest['updatedAt'] = stamp()
        temp = path.with_suffix('.parking.tmp')
        temp.write_text(json.dumps(latest, ensure_ascii=False, indent=1), encoding='utf8')
        if (path.read_bytes() if path.exists() else None) != raw:
            continue
        temp.replace(path)
        return True
    raise RuntimeError('Parking board changed during ingest. Will retry next pass.')


def parking(graph=None):
    candidates = idea_candidates()
    if graph:
        for m in graph.pages('/me/messages', params={'$search': '"subject:idea"', '$top': 100,
                '$select': 'id,subject,from,toRecipients,ccRecipients,bodyPreview,flag,receivedDateTime'}):
            sender = m.get('from', {}).get('emailAddress', {}).get('address', '').lower()
            to_self = any(r.get('emailAddress', {}).get('address', '').lower() == 'tcm@omnimechusa.com'
                          for r in m.get('toRecipients', []) + m.get('ccRecipients', []))
            if not ('idea' in m.get('subject', '').lower() and
                    (sender == 'tcm@omnimechusa.com' and to_self or m.get('flag', {}).get('flagStatus') == 'flagged')):
                continue
            candidates.append({'title': m['subject'], 'text': m.get('bodyPreview', ''),
                'source': 'Self / flagged idea email', 'sourceId': m['id'], 'createdAt': m.get('receivedDateTime') or stamp()})
    path = CO / 'boards/parking/items.json'
    original = json.loads(path.read_text('utf-8-sig')) if path.exists() else {'docs': {}}
    value = json.loads(json.dumps(original))
    added, withdrawn = 0, 0
    eligible = {row['sourceId'] for row in candidates if row['source'] == 'Self / flagged idea email'}
    if graph:
        for key, prior in value['docs'].items():
            if key.startswith('ingest24-') and prior.get('source') == 'Self / flagged idea email' and not prior.get('sourceVerified24'):
                if prior.get('sourceId') not in eligible and not prior.get('_deleted'):
                    prior.update(_deleted=True, classificationNote='Initial R24 import was not a verified self-addressed or flagged email; retained for audit')
                    withdrawn += 1
                elif prior.get('sourceId') in eligible:
                    prior['sourceVerified24'] = True
    for row in candidates:
        key = 'ingest24-' + sha256((row['source'] + row['sourceId']).encode()).hexdigest()[:24]
        if key not in value['docs']:
            value['docs'][key] = {**row, 'kind': 'personal' if row['source'].startswith('iPhone') else 'business',
                                 'lane': 'idea', 'createdAt': row.get('createdAt') or stamp(), 'sourceVerified24': True}
            added += 1
    if value != original:
        merge_parking(path, original, value)
    return {'added': added, 'sources': len(candidates), 'withdrawnUnverified': withdrawn}



def team_wrap_projection(root=None):
    """Publish operating sections only; never expose the scoring tail to teammates."""
    root = root or CO
    source = root / 'wrapup/wrapup.html'
    text = source.read_text(encoding='utf-8-sig')
    marker = re.search(r'<table\b(?:(?!<table\b).)*?>\s*<tr>\s*<td\b[^>]*>\s*TEAM SCORE\s*</td>', text, re.I | re.S)
    if not marker:
        raise ValueError('Team wrap-up cannot be projected: expected scoring boundary not found')
    # The current generator ends with Team score, How we are scored, then sources.
    # An unknown later section must be reviewed instead of silently dropping work.
    tail = text[marker.start():]
    headings = re.findall(r'letter-spacing:1\.4px[^>]*>(.*?)</td>', tail, re.S)
    if any(not re.search(r'TEAM SCORE|HOW WE.*SCORED', h, re.I) for h in headings):
        raise ValueError('Team wrap-up has an unrecognized section after scoring')
    clean = text[:marker.start()] + '</td></tr></table></div></body></html>'
    if re.search(r'TEAM SCORE|HOW WE.{0,30}SCORED|bonus pool', clean, re.I):
        raise ValueError('Bonus content remains in team projection')
    target = root / 'boards/operations/wrapup-team.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    changed = not target.exists() or target.read_text(encoding='utf-8') != clean
    if changed:
        temp = target.with_suffix('.r24.tmp')
        temp.write_text(clean, encoding='utf-8')
        temp.replace(target)
    meta = {'source': 'wrapup/wrapup.html', 'sourceHash': sha256(text.encode()).hexdigest(),
            'sourceAsOf': datetime.fromtimestamp(source.stat().st_mtime, timezone.utc).isoformat(),
            'checkedAt': stamp(), 'writer': 'Omni Parking Ingest / pc24.py', 'changed': changed}
    write(root / 'boards/operations/wrapup-team-status.json', meta)
    return meta


def chat_due(at, last):
    from zoneinfo import ZoneInfo
    pacific = ZoneInfo('America/Los_Angeles')
    current = at.astimezone(pacific)
    return 5 <= current.hour <= 22 and (
        not last or datetime.fromisoformat(last).astimezone(pacific) < current.replace(minute=0, second=0, microsecond=0))


def run(force=False):
    HOME.mkdir(parents=True, exist_ok=True)
    state_path = HOME / 'state.json'
    state = read(state_path, {})
    at = datetime.now(timezone.utc)
    request = read(CO / 'boards/cc/chat-refresh.json', {})
    due_chat = force or request.get('requestedAt', '') > state.get('chatRequest', '') or chat_due(at, state.get('chatAt'))
    if due_chat:
        spec = importlib.util.spec_from_file_location('chat_export24', HOME / 'chat_export24.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        state['chatExit'] = module.run()
        state['chatAt'], state['chatRequest'] = stamp(), request.get('requestedAt', '')
    elapsed = (at - datetime.fromisoformat(state.get('reportsAt', '2000-01-01T00:00:00+00:00'))).total_seconds()
    if force or elapsed >= 1800:
        sys.path.insert(0, 'C:/OmniAgent/common')
        from mailgraph import open_graph
        try:
            with open_graph(dry_run=True, job='R24 reports/ideas GET importer') as graph:
                state['reports'] = import_reports(graph)
                state['parking'] = parking(graph)
                try:
                    try:
                        from reply_input26 import run as collect_reply_input26
                    except ModuleNotFoundError:
                        from pc26.reply_input26 import run as collect_reply_input26
                    state['replyInput26'] = collect_reply_input26(graph, CO)
                except Exception as error:
                    state['replyInput26'] = {'ok': False, 'error': type(error).__name__}

                try:
                    try:
                        from mailstats26 import run as collect_mailstats26
                    except ModuleNotFoundError:
                        from pc26.mailstats26 import run as collect_mailstats26
                    state['mailStats26'] = collect_mailstats26(graph, CO)
                except Exception as error:
                    state['mailStats26'] = {'ok': False, 'error': type(error).__name__}

            state['reportsAt'], state['reportsOk'] = stamp(), True
            state.pop('error',None)
        except Exception as error:
            state['reportsOk'], state['error'] = False, type(error).__name__
            # No fake source refresh; retain the last-good report data.
    else:
        state['parking'] = parking()
    from desk24 import observation, changes
    observed = observation()
    queue_path = CO / 'boards/cc/inbox.json'
    updates = changes(read(queue_path, {'docs': {}}), state, observed, at.timestamp())
    if updates:
        latest = read(queue_path, {'docs': {}})
        for key, patch in updates.items():
            if latest.get('docs', {}).get(key, {}).get('status') == 'desk-pending':
                latest['docs'][key].update(patch, _at=stamp())
        latest['updatedAt'] = stamp()
        write(queue_path, latest)
    state['desk'] = {'active': observed.get('active', False), 'released': len(updates), 'reason': observed.get('reason', '')}
    state['teamWrap'] = team_wrap_projection()
    # R26: existing PC cadence; no new task, sends or deletes.
    if force or (at - datetime.fromisoformat(state.get('problemFilingAt', '2000-01-01T00:00:00+00:00'))).total_seconds() >= 1800:
        try:
            from problem_filing26 import run as file_problem_notices26
            state['problemFiling'] = file_problem_notices26(apply=True)
            state['problemFilingOk'] = True
        except Exception as error:
            state['problemFilingOk'] = False
            state['problemFilingError'] = type(error).__name__
        state['problemFilingAt'] = stamp()
    try:
        from exception_requests26 import run as aggregate_exception_requests26
    except ModuleNotFoundError:
        from pc26.exception_requests26 import run as aggregate_exception_requests26
    state['exceptionRequests26'] = aggregate_exception_requests26(CO)
    try:
        try:from permit_status26 import run as publish_permit_status26
        except ModuleNotFoundError:from pc26.permit_status26 import run as publish_permit_status26
        state['permitSourceStatus26'] = publish_permit_status26(CO)
    except Exception as error:
        state['permitSourceStatus26'] = {'ok':False,'error':type(error).__name__}
    try:
        try:from operating_requests26 import run as apply_operating_requests26
        except ModuleNotFoundError:from pc26.operating_requests26 import run as apply_operating_requests26
        state['operatingRequests26'] = apply_operating_requests26(CO)
    except Exception as error:
        state['operatingRequests26'] = {'ok':False,'error':type(error).__name__}
    try:
        try:from photo_trace26 import run as index_content_photos26
        except ModuleNotFoundError:from pc26.photo_trace26 import run as index_content_photos26
        state['photoTrace26'] = index_content_photos26(CO)
    except Exception as error:
        state['photoTrace26'] = {'ok':False,'error':type(error).__name__}
    try:
        try:from email_classifier26 import due as classifier_due26, main as classify_inbox26
        except ModuleNotFoundError:from pc26.email_classifier26 import due as classifier_due26, main as classify_inbox26
        classifier_due, classifier_slot = classifier_due26(at,state.get('classifierSlot26'))
        if force or classifier_due:
            state['emailClassifier26'] = classify_inbox26(CO)
            state['classifierSlot26'] = classifier_slot
            state['classifierAt26'] = stamp()
    except Exception as error:
        state['emailClassifier26'] = {'ok':False,'error':type(error).__name__}
    state['checkedAt'] = stamp()
    state['ok'] = bool(state.get('reportsOk')) and state.get('chatExit', 0) == 0
    write(state_path, state)
    write(CO / 'boards/cc/pc-status24.json', state)
    print(json.dumps({k: state[k] for k in ['ok', 'reports', 'parking', 'chatExit'] if k in state}))
    return 0 if state.get('ok') else 2 if state.get('reportsOk') and state.get('chatExit') == 2 else 1


if __name__ == '__main__':
    sys.exit(run('--force' in sys.argv))
