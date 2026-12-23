"""Bounded GET history, using the exporter’s existing sessions and paged catalog."""
from collections import defaultdict, deque
from pathlib import Path
import json
import re
import time

ID = re.compile(r'[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}')
TAG = re.compile(r'[✓✔✅]\ufe0f?\s*(?:ENG|TCM)\s*\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?', re.I)
PREFIX = re.compile(r'^(?:(?:hold superseded|done|holding)\s*[-–—]|\d{1,2}-\d{1,2}-\d{2}\b)\s*', re.I)
MARKER = re.compile(r'\b(?:OLD chat|CATCH-UP from|HANDOVER|carried over from|Continued from)\b[ \t:*“"‘’\x27–—-]*', re.I)
LINK = re.compile(r'(?<![\w.-])(?:https?://)?claude\.ai/chat/(' + ID.pattern + r')\b', re.I)


def job(title):
    s = re.sub(r'\(\s*old\s*[-–—]\s*see new chat\s*\)', '', TAG.sub('', title or ''), flags=re.I).strip()
    while PREFIX.match(s):
        s = PREFIX.sub('', s)
    key = re.sub(r'[\W_]+', ' ', s.lower()).strip()
    if re.match(r'^(?:new chat$|untitled$|old unfinished work\b|ideas from archived chats\b)', key):
        return ''
    return key


def messages(selected):
    rows = []
    for msg in selected:
        role = msg.get('sender') or msg.get('role')
        if role not in ('human', 'assistant'):
            continue
        blocks = msg.get('content') or []
        if msg.get('truncated') or any(b.get('truncated') for b in blocks if b.get('type') == 'text'):
            raise ValueError('truncated conversation')
        body = '\n\n'.join(b['text'] for b in blocks if b.get('type') == 'text' and b.get('text')) if blocks else msg.get('text')
        if not body or not body.strip() or body.strip(' \n\x60') == 'This block is not supported on your current device yet.':
            continue
        rows.append({'role': role, 'at': msg.get('created_at') or msg.get('updated_at'), 'text': body})
    if not rows and selected:
        raise ValueError('no readable text')
    return rows


def references(rows, titles):
    found = set()
    for msg in rows[:4]:
        body = msg['text']
        found.update(k.lower() for k in LINK.findall(body))
        for match in MARKER.finditer(body):
            tail = body[match.end():].lstrip()
            for name in sorted(titles, key=len, reverse=True):
                if tail.startswith(name) and re.match(r'^(?:$|[\r\n”"’\x27]|[.:,;)\]*](?:\s|$))', tail[len(name):]):
                    found.update(titles[name])
                    break
    return sorted(found)


def load(path, default):
    return json.loads(path.read_text('utf-8-sig')) if path.exists() else default


class History:
    def __init__(self, folder, write, branch):
        self.folder, self.write, self.branch = folder, write, branch
        self.path = folder/'index.json'
        self.saved = load(self.path, {}).get('chats', {})
        self.catalog, self.clients, self.details = {}, {}, {}

    def register(self, email, listing, get):
        self.clients[email] = get
        for k, r in listing.items():
            if ID.fullmatch(k):
                self.catalog[k] = dict(title=r.get('name') or '(untitled)', account=email,
                                       created=r.get('created_at') or '', activity=r.get('updated_at') or '',
                                       project=(r.get('project') or {}).get('name', '') if isinstance(r.get('project'), dict) else '')

    def fill(self, rows, limit=12):
        catalog = {**self.saved, **self.catalog}
        current = [r[0] for r in rows if ID.fullmatch(r[0])]
        for r in rows:
            if r[0] in current:
                catalog.setdefault(r[0], dict(title=r[1], account=r[4], activity=r[3], created=''))
        groups, titles = defaultdict(set), defaultdict(set)
        for k, info in catalog.items():
            name = info['title']
            if job(name):
                groups[job(name)].add(k)
                titles[name].add(k)
        pending, seen, stats = deque(current), set(), dict(read=0, cached=0, pending=0, failed=0)
        deadline = time.monotonic()+40
        while pending:
            k = pending.popleft()
            if k in seen or not ID.fullmatch(k):
                continue
            seen.add(k)
            info = catalog[k]
            entry = {**self.saved.get(k, {}), **info}
            self.saved[k] = entry
            path = self.folder/(k+'.json')
            needs = entry.get('version') != info['activity'] or not path.exists()
            if entry.get('gone') and k not in self.catalog:
                stats['failed'] += 1
            elif not needs:
                stats['cached'] += 1
            elif k not in self.details and (stats['read'] >= limit or time.monotonic() >= deadline):
                stats['pending'] += 1
            else:
                try:
                    if k in self.details:
                        detail = self.details.pop(k)
                    else:
                        stats['read'] += 1
                        detail = self.clients[info['account']]('/chat_conversations/'+k+'?tree=True&rendering_mode=messages')
                    if not isinstance(detail.get('chat_messages', detail.get('messages')), list):
                        raise ValueError('missing messages')
                    text = messages(self.branch(detail))
                    refs = references(text, titles)
                    self.write(path, dict(id=k, updatedAt=info['activity'], messages=text))
                    entry.update(version=info['activity'], refs=refs, count=len(text), failed=False, gone=False)
                except Exception as error:
                    entry['gone'] = isinstance(error, FileNotFoundError)
                    entry['failed'] = True
                    stats['failed'] += 1
            pending.extend(sorted(groups.get(job(info['title']), ())))
            for target in entry.get('refs', []):
                if not ID.fullmatch(target):
                    continue
                catalog.setdefault(target, dict(title=target, account=info['account'], created='', activity=''))
                pending.append(target)
        for k in seen:
            entry = self.saved[k]
            entry['previous'] = sorted((groups.get(job(entry['title']), set()) | set(entry.get('refs', []))) - {k})
        self.write(self.path, {'chats': self.saved})
        return stats


def archive_log(cc, journal, history, rows, write):
    """The local append-only journal also serves as the retry queue."""
    path = cc/'chats-archived.json'
    log = load(path, {'items': []})
    known = {v['id'] for v in log['items']}
    left = load(cc/'chat-left.json', {}).get('items', {})
    for source in journal:
        if not source.exists():
            continue
        for line in source.read_text('utf-8-sig').splitlines():
            event = json.loads(line)
            key = event['id']
            if key in known or event['reason'] not in ('archived','404'):
                continue
            info = history.catalog.get(key) or history.saved.get(key, {})
            log['items'].append(dict(id=key, title=event['title'], project=event.get('project') or info.get('project',''),
                account=event.get('account') or info.get('account') or event['seat'], lastActivity=event.get('activity') or info.get('activity',''),
                seen=event['at'], left=event.get('left', left.get(key, {}).get('left',''))))
            known.add(key)
    log['reopened'] = sorted(known & {r[0] for r in rows})
    if log != load(path, None):
        write(path, log)
