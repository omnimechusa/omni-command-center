"""Two-seat Claude GET exporter. Session secrets live only in Credential Manager.

Run on Tom's PC. Never prints HTTP bodies, cookies or credential values.
"""
from datetime import datetime, timezone
from pathlib import Path
from contextlib import ExitStack
try:
    from pc27.full_history27 import History, archive_log
except ModuleNotFoundError:
    from full_history27 import History, archive_log
import argparse
import json
import os
import sys

SEATS = {'TCM': 'tcm@omnimechusa.com', 'ENG': 'engineering@omnimechusa.com'}
CO = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
HOME = Path('C:/OmniAgent/chatlist')


def now():
    return datetime.now(timezone.utc).isoformat()


def atomic(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + '.r24.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding='utf-8')
    os.replace(temporary, path)


def secret(seat):
    import win32cred
    target = 'Omni/Claude/' + SEATS[seat]
    try:
        raw = win32cred.CredRead(target, win32cred.CRED_TYPE_GENERIC)['CredentialBlob']
        return json.loads(raw.decode('utf-8') if isinstance(raw, bytes) else raw)
    except Exception as error:
        if getattr(error, 'winerror', None) != 1168:
            # An existing credential is never replaced because decoding/access failed.
            raise RuntimeError('saved_credential_unreadable_' + type(error).__name__) from None
        # Migrate the existing explicitly configured session once. Never discover
        # or extract browser/password-manager cookies.
        legacy = {}
        path = HOME / '.env'
        if path.exists():
            for line in path.read_text(encoding='utf-8-sig').splitlines():
                key, sep, value = line.partition('=')
                if sep:
                    legacy[key.strip()] = value.strip().strip('"\'')
        session, org = legacy.get('SESSION_' + seat), legacy.get('ORG_' + seat)
        if not session or not org:
            raise RuntimeError('saved_session_missing') from None
        value = {'sessionKey': session, 'organization': org}
        from credential24 import write_utf8
        write_utf8(target, value, SEATS[seat])
        return value


def text(message):
    if isinstance(message.get('text'), str) and message['text'].strip():
        return message['text']
    return '\n\n'.join(c.get('text', '') for c in message.get('content', [])
                       if c.get('type') == 'text' and not (message.get('sender') == 'assistant' and not c.get('start_timestamp') and c.get('text', '').strip().strip('`').strip() == 'This block is not supported on your current device yet.'))


def exchange(messages):
    # Follow the selected branch before this function; preserve every assistant
    # message since the last human, including successive assistant turns.
    messages = [m for m in messages if m.get('sender', m.get('role')) in ('human', 'assistant')]
    human = max((i for i, m in enumerate(messages)
                 if m.get('sender', m.get('role')) == 'human'), default=-1)
    replies = [text(m) for m in messages[human + 1:]
               if m.get('sender', m.get('role')) == 'assistant' and text(m)]
    return {'human': text(messages[human]) if human >= 0 else '',
            'assistant': '\n\n'.join(replies), 'assistants': replies}


def branch(payload):
    messages = payload.get('chat_messages', payload.get('messages', []))
    if not isinstance(messages, list):
        raise RuntimeError('conversation_shape_changed')
    by_id = {m.get('uuid'): m for m in messages if m.get('uuid')}
    leaf = payload.get('current_leaf_message_uuid')
    if leaf and leaf in by_id:
        selected, seen = [], set()
        while leaf in by_id and leaf not in seen:
            seen.add(leaf)
            m = by_id[leaf]
            selected.append(m)
            leaf = m.get('parent_message_uuid')
        return list(reversed(selected))
    return sorted(messages, key=lambda m: m.get('created_at', ''))


def archived(chat):
    return chat.get('is_archived') or chat.get('archived_at')


def inventory(get, catalog=None):
    opened, closed = {}, set()
    offset = 0
    while True:
        page = get('/chat_conversations?is_archived=false&limit=50&offset=' + str(offset))
        if isinstance(page, dict):
            page = page.get('data', page.get('conversations'))
        if not isinstance(page, list):
            raise RuntimeError('chat_list_shape_changed')
        if not page:
            return opened, closed
        for chat in page:
            key = chat.get('uuid') or chat['id']
            if catalog is not None:
                catalog[key] = chat
            if archived(chat):
                closed.add(key)
                opened.pop(key, None)
            elif key not in closed and (key not in opened or
                                        (chat.get('updated_at') or '') > (opened[key].get('updated_at') or '')):
                opened[key] = chat
        offset += 50


def load_exchange(detail):
    if not isinstance(detail.get('chat_messages', detail.get('messages')), list):
        raise RuntimeError('conversation_shape_changed')
    selected = branch(detail)
    last = exchange(selected)
    if selected and not (last['human'] or last['assistant']):
        raise RuntimeError('conversation_messages_unreadable')
    if any(m.get('truncated') or any(b.get('truncated') for b in m.get('content', [])
                                    if b.get('type') == 'text') for m in selected[-2:]):
        raise RuntimeError('conversation_messages_truncated')
    return last


def collect(seat, get, previous, stats, seeds, removed, history=None):
    email = SEATS[seat]
    saved = {r[0]: r for r in previous if r[4] == email}
    catalog = {}
    opened, closed = inventory(get, catalog)
    projects = get('/projects')
    if isinstance(projects, dict):
        projects = projects.get('data', projects.get('projects', []))
    names = {p['uuid']: p['name'] for p in projects if p.get('uuid') and p.get('name')}
    if history:
        history.register(email, catalog, get)
        for key, chat in catalog.items():
            if key in history.catalog:
                history.catalog[key]['project'] = history.catalog[key]['project'] or names.get(chat.get('project_uuid'), '')
    stats.update(serverOpen=len(opened), detailReads=0, detailFailures=0, missingChecks=0)
    result = []
    for key, chat in opened.items():
        old = saved.get(key)
        updated = chat.get('updated_at') or (old[3] if old else '')
        last = dict(old[7]) if old and len(old) > 7 and isinstance(old[7], dict) else {}
        last.pop('notSeen', None)
        last.pop('taskStatus', None)
        detail = {}
        if not key.startswith('cse_') and (not old or updated != old[3]):
            stats['detailReads'] += 1
            try:
                detail = get('/chat_conversations/' + key + '?tree=True&rendering_mode=messages')
                if archived(detail):
                    closed.add(key)
                    stats['serverOpen'] -= 1
                    continue
                last = load_exchange(detail)
                if history:
                    history.details[key] = detail
            except Exception:
                detail = {}
                last['detailFailed'] = True
                stats['detailFailures'] += 1
        last['createdAt'] = chat.get('created_at') or detail.get('created_at') or last.get('createdAt', '')
        project = chat.get('project') or detail.get('project') or {}
        name = project.get('name') if isinstance(project, dict) else names.get(project)
        name = name or names.get(chat.get('project_uuid')) or ''
        if old and 'project' not in chat and 'project_uuid' not in chat and not name:
            name = old[2]
        result.append([key, chat.get('name') or '', name, updated, email,
                       'personal' if name == 'Personal Command' else '', [email], last])

    for key, old in saved.items():
        if key in closed:
            removed.append((old, 'archived'))
        elif key not in opened and not key.startswith('cse_'):
            stats['missingChecks'] += 1
            try:
                detail = get('/chat_conversations/' + key)
                if archived(detail):
                    removed.append((old, 'archived'))
                    continue
            except FileNotFoundError:
                removed.append((old, '404'))
                continue
            except Exception:
                pass
            result.append(old[:7] + [dict(old[7] if len(old) > 7 else {}, notSeen=True)])
    # Private fallback for Cowork when Recents is unavailable. Never infer
    # a task deletion from its absence on the conversation endpoint.
    tasks = {key: row[1] for key, row in saved.items() if key.startswith('cse_')}
    tasks.update(seeds)
    aliases = {r.get('workspace_session_id') for r in opened.values()}
    for key in aliases:
        tasks.pop(key, None)
    for key, title in tasks.items():
        if key.startswith('cse_') and key not in opened and key not in closed:
            row = saved.get(key, [key, title, '', '', email, '', [email], {}])
            result.append(row[:7] + [dict(row[7], taskStatus='Task - not refreshed')])
    return result, [{'name': name, 'id': key, 'seat': email} for key, name in names.items()]


def fetch_seat(seat, previous, stats, removed, history, stack):
    import requests
    credential = secret(seat)
    org = credential['organization']
    session = stack.enter_context(requests.Session())
    session.cookies.set('sessionKey', credential['sessionKey'], domain='claude.ai')
    def get(suffix):
        response = session.get('https://claude.ai/api/organizations/' + org + suffix,
                               timeout=45, allow_redirects=False)
        if response.status_code in (301, 302, 303, 307, 308, 401):
            raise RuntimeError('session_expired_http_' + str(response.status_code))
        if response.status_code == 403:
            raise RuntimeError('claude_access_denied_403')
        if response.status_code == 404:
            raise FileNotFoundError('claude_http_404')
        if response.status_code != 200:
            raise RuntimeError('claude_http_' + str(response.status_code))
        try:
            return response.json()
        except ValueError:
            raise RuntimeError('relogin_required') from None
    seeds = saved_json(Path(__file__).with_name('chat-tasks47.json'), {}).get(seat, {})
    return collect(seat, get, previous, stats, seeds, removed, history)


def reconcile(previous, previous_projects, previous_meta, current, projects, states):
    # A failed backup seat must not freeze a successful seat or erase its history.
    failed = {seat for seat, state in states.items() if not state['ok']}
    retained = [r for r in previous if len(r) > 4 and r[4] in failed]
    combined = {r[0]: r for r in sorted(retained + current, key=lambda r: r[3])}
    stamps = {seat: state['at'] if state['ok'] else previous_meta.get('seatUpdatedAt', {}).get(seat) or previous_meta.get('updated') for seat, state in states.items()}
    for seat, state in states.items():
        state['sourceAsOf'] = stamps[seat]
        rows = [r for r in combined.values() if r[4] == seat]
        tasks = sum(r[0].startswith('cse_') for r in rows)
        state.update(chats=len(rows) - tasks, tasks=tasks, open=len(rows),
                     keptButNotSeen=sum(bool(r[7].get('notSeen')) for r in rows if len(r) > 7))
    source_stamps = [at for at in stamps.values() if at]
    metadata = {'updated': min(source_stamps) if source_stamps else None, 'seatUpdatedAt': stamps,
                'seatStatus': states, 'complete': not failed, 'lastSuccessfulRefresh': max((s['at'] for s in states.values() if s['ok']), default=None),
                'by': 'PC two-seat GET exporter; failed seats retain last-good rows'}
    merged_projects = projects + [p for p in previous_projects if p.get('seat') in failed]
    return sorted(combined.values(), key=lambda r: r[3], reverse=True), merged_projects, metadata


def saved_json(path, default):
    try:
        return json.loads(path.read_text(encoding='utf-8-sig'))
    except (OSError, ValueError):
        return default


def run():
    with ExitStack() as stack:
        return export(stack)


def export(stack):
    history = History(Path.home()/'OneDrive - Omni Mechanical Inc/Omni Board Private/chat-history', atomic, branch)
    local = Path('C:/OmniAgent/local/proof')
    log = local/'48/removed.jsonl'
    left = saved_json(CO/'boards/cc/chat-left.json', {}).get('items', {})
    path = CO / 'boards/cc/chats.json'
    previous = json.loads(path.read_text('utf-8-sig')) if path.exists() else []
    results, projects, states = [], [], {}
    for seat, email in SEATS.items():
        try:
            stats, removed = {}, []
            chats, ps = fetch_seat(seat, previous, stats, removed, history, stack)
            if removed:
                log.parent.mkdir(parents=True, exist_ok=True)
                with log.open('a', encoding='utf8') as out:
                    for row, reason in removed:
                        print(json.dumps(dict(at=now(), seat=seat, id=row[0], title=row[1], reason=reason, project=row[2], account=row[4],
                                              activity=row[3], left=left.get(row[0], {}).get('left', ''))), file=out)
            results.extend(chats)
            projects.extend(ps)
            states[email] = {'ok': True, 'at': now(), **stats}
        except Exception as error:
            reason = str(error) if isinstance(error, RuntimeError) else type(error).__name__
            states[email] = {'ok': False, 'at': now(), 'reason': reason,
                'action': 'Sign in to claude.ai as ' + email + '; refresh its Omni/Claude credential using save-claude-session24.ps1.'}
    rows, projects, meta = reconcile(previous,
        saved_json(CO / 'boards/cc/projects.json', {}).get('projects', []),
        saved_json(CO / 'boards/cc/chats-meta.json', {}), results, projects, states)
    status = {'updatedAt': now(), 'seats': states, 'writer': 'PC chat_export24.py'}
    if not any(state['ok'] for state in states.values()):
        atomic(CO / 'boards/cc/chat-status24.json', status)
        print('Both seats failed; all last-good chat/project data preserved.')
        return 2
    for name in ['chats.json', 'chats-meta.json']:
        p = CO / 'boards/cc' / name
        backup = HOME / (name + '.bak-r24')
        if p.exists() and not backup.exists():
            backup.write_bytes(p.read_bytes())
    try:
        archive_log(CO/'boards/cc', [local/'47/removed.jsonl', log], history, rows, atomic)
    except (OSError, ValueError):
        print('Archive write pending. The next pull will replay the journal.')
    try:
        print('Private history counts:', history.fill(rows))
    except (OSError, ValueError):
        print('Private history unavailable. Existing copies retained.')
    atomic(CO / 'boards/cc/chats.json', rows)
    atomic(CO / 'boards/cc/projects.json', {'updatedAt': now(), 'projects': projects})
    atomic(CO / 'boards/cc/chats-meta.json', {**meta, 'chats': len(rows)})
    atomic(CO / 'boards/cc/chat-status24.json', status)
    complete = all(state['ok'] for state in states.values())
    print('Chat GET export: ' + str(len(rows)) + ' conversations; ' + ('both seats current' if complete else 'failed seat retained with its original source date'))
    return 0 if complete else 2


if __name__ == '__main__':
    sys.exit(run())
