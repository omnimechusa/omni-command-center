"""Two-seat Claude GET exporter. Session secrets live only in Credential Manager.

Run on Tom's PC. Never prints HTTP bodies, cookies or credential values.
"""
from datetime import datetime, timezone, timedelta
from pathlib import Path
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
                       if c.get('type') == 'text')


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


def fetch_seat(seat):
    import requests
    credential = secret(seat)
    org = credential['organization']
    with requests.Session() as session:
        session.cookies.set('sessionKey', credential['sessionKey'], domain='claude.ai')
        def get(suffix):
            response = session.get('https://claude.ai/api/organizations/' + org + suffix,
                                   timeout=45, allow_redirects=False)
            if response.status_code in (301, 302, 303, 307, 308, 401):
                raise RuntimeError('session_expired_http_' + str(response.status_code))
            if response.status_code == 403:
                raise RuntimeError('claude_access_denied_403')
            if response.status_code != 200:
                raise RuntimeError('claude_http_' + str(response.status_code))
            try:
                return response.json()
            except ValueError:
                raise RuntimeError('relogin_required') from None
        chats = get('/chat_conversations')
        projects = get('/projects')
        if isinstance(chats, dict):
            chats = chats.get('data', chats.get('conversations'))
        if not isinstance(chats, list):
            raise RuntimeError('chat_list_shape_changed')
        if isinstance(projects, dict):
            projects = projects.get('data', projects.get('projects', []))
        project_names = {p.get('uuid'): p.get('name', '') for p in projects if isinstance(p, dict)}
        result = []
        cutoff = datetime.now(timezone.utc) - timedelta(days=14)
        for chat in chats:
            if chat.get('is_archived') or chat.get('archived_at'):
                continue
            updated = chat.get('updated_at', '')
            if not updated or datetime.fromisoformat(updated.replace('Z', '+00:00')) < cutoff:
                continue
            detail = get('/chat_conversations/' + chat['uuid'] + '?tree=True&rendering_mode=messages')
            project = chat.get('project') or detail.get('project') or {}
            name = project.get('name', '') if isinstance(project, dict) else project_names.get(project, '')
            name = name or project_names.get(chat.get('project_uuid'), '')
            selected = branch(detail)
            last = exchange(selected)
            if selected and not (last['human'] or last['assistant']):
                raise RuntimeError('conversation_messages_unreadable')
            if any(m.get('truncated') or any(b.get('truncated') for b in m.get('content', [])
                                           if b.get('type') == 'text') for m in selected[-2:]):
                raise RuntimeError('conversation_messages_truncated')
            result.append([chat['uuid'], chat.get('name', ''), name, updated,
                           SEATS[seat], 'personal' if name == 'Personal Command' else '',
                           [SEATS[seat]], last])
        return result, [{'name': p.get('name'), 'id': p.get('uuid'), 'seat': SEATS[seat]}
                        for p in projects if p.get('name') and p.get('uuid')]


def run():
    results, projects, states = [], [], {}
    for seat, email in SEATS.items():
        try:
            chats, ps = fetch_seat(seat)
            results.extend(chats)
            projects.extend(ps)
            states[email] = {'ok': True, 'at': now(), 'chats': len(chats)}
        except Exception as error:
            reason = str(error) if isinstance(error, RuntimeError) else type(error).__name__
            states[email] = {'ok': False, 'at': now(), 'reason': reason,
                'action': 'Sign in to claude.ai as ' + email + '; refresh its Omni/Claude credential using save-claude-session24.ps1.'}
    status = {'updatedAt': now(), 'seats': states, 'writer': 'PC chat_export24.py'}
    atomic(CO / 'boards/cc/chat-status24.json', status)
    # Never stamp a stale aggregate as fresh when either seat failed.
    if not all(s['ok'] for s in states.values()):
        print('Chats preserved; seats needing re-login: ' + ', '.join(e for e, s in states.items() if not s['ok']))
        return 2
    by_id = {}
    for row in sorted(results, key=lambda r: r[3], reverse=True):
        by_id.setdefault(row[0], row)
    rows = sorted(by_id.values(), key=lambda r: r[3], reverse=True)
    for name in ['chats.json', 'chats-meta.json']:
        p = CO / 'boards/cc' / name
        backup = HOME / (name + '.bak-r24')
        if p.exists() and not backup.exists():
            backup.write_bytes(p.read_bytes())
    atomic(CO / 'boards/cc/chats.json', rows)
    atomic(CO / 'boards/cc/projects.json', {'updatedAt': now(), 'projects': projects})
    atomic(CO / 'boards/cc/chats-meta.json', {'updated': now(), 'chats': len(rows),
        'seatUpdatedAt': {e: s['at'] for e, s in states.items()}, 'by': 'PC two-seat GET exporter'})
    print('Chat GET export verified: ' + str(len(rows)) + ' conversations with messages')
    return 0


if __name__ == '__main__':
    sys.exit(run())
