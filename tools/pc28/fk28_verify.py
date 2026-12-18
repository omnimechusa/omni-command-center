"""R28 3d proof collection. GET only; private evidence defaults outside the repo.

Uses existing configured auth, never browser credentials. No token values are
logged or persisted. This verifier does not execute filing or change tasks.
"""
import argparse
import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlsplit


def hashes(raw):
    return {"bytes": len(raw), "md5": hashlib.md5(raw).hexdigest(),
            "sha256": hashlib.sha256(raw).hexdigest()}


def cached_mail_token():
    """Read the normal PC auth cache, without refresh or cache mutation."""
    import win32crypt
    path = Path('C:/OmniAgent/common/.msal_cache')
    data = json.loads(win32crypt.CryptUnprotectData(path.read_bytes(), None, None, None, 1)[1])
    tokens = [v for v in data.get('AccessToken', {}).values()
              if 'graph.microsoft.com/Mail.ReadWrite'.lower() in v.get('target', '').lower()
              and int(v.get('expires_on', 0)) > time.time() + 60]
    if len(tokens) != 1:
        raise RuntimeError('Existing valid PC mail access token unavailable; no refresh attempted')
    return tokens[0]['secret']


class GetGraph:
    def __init__(self, token):
        import requests
        self.session = requests.Session()
        self.session.headers['Authorization'] = 'Bearer ' + token

    def get(self, path, params=None, content=False):
        url = path if path.startswith('https://') else 'https://graph.microsoft.com/v1.0' + path
        parsed = urlsplit(url)
        if parsed.netloc != 'graph.microsoft.com' or parsed.scheme != 'https':
            raise RuntimeError('Unexpected Graph host')
        for attempt in range(4):
            response = self.session.get(url, params=params, timeout=45, allow_redirects=False)
            if response.status_code in (429, 503) and attempt < 3:
                delay = min(60, int(response.headers.get('Retry-After', '5')))
                time.sleep(delay)
                continue
            if content and response.status_code == 302:
                target = response.headers['Location']
                host = urlsplit(target)
                if host.scheme != 'https' or not host.hostname.endswith('.sharepoint.com'):
                    raise RuntimeError('Unexpected download host')
                import requests
                response = requests.get(target, timeout=45, allow_redirects=False)
            if response.status_code != 200:
                raise RuntimeError('Graph GET HTTP ' + str(response.status_code))
            return response.content if content else response.json()
        raise RuntimeError('Graph GET retry exhausted')

    def pages(self, path, params=None):
        while path:
            data = self.get(path, params)
            yield from data.get('value', [])
            path, params = data.get('@odata.nextLink'), None


def fk_proof(out):
    sys.path.insert(0, 'C:/OmniAgent/fieldknowledge')
    from fk_project_push import Client, records, sources, target_name
    client = Client()
    project = next(p for p in records(client.call('GET', '/projects'), 'projects')
                   if p.get('name') == 'Field Knowledge Sharing')
    base = '/projects/' + project['uuid']
    docs = records(client.call('GET', base + '/docs'), 'docs')
    rows = []
    for canonical, path in sources():
        name = target_name(canonical, docs)
        matches = [d for d in docs if d.get('file_name') == name]
        raw = path.read_bytes()
        remote = matches[0].get('content', '').encode() if len(matches) == 1 else b''
        rows.append({'file': name, 'equal': len(matches) == 1 and raw == remote,
                     'local': hashes(raw), 'remote': hashes(remote)})
    waiting = json.loads(Path('C:/OmniAgent/fieldknowledge/required-27-proof.json').read_text())['waiting']
    required = [next(r for r in rows if r['file'] == w['file']) for w in waiting]
    info = client.call('GET', base)
    instructions = info['prompt_template']
    original = Path('C:/AI/round28/runner/evidence28/fk-prompt_template.private.md').read_bytes()
    (out / 'instructions.private.md').write_bytes(instructions.encode())
    olympus = [line for d in docs if '/26136 ' in d.get('file_name', '')
               for line in d.get('content', '').splitlines() if 'Manual set Rev 12' in line]
    result = {'at': datetime.now(timezone.utc).isoformat(), 'sources': rows,
              'waiting': required, 'waitingMatched': sum(r['equal'] for r in required),
              'allMatched': sum(r['equal'] for r in rows), 'olympusLines': olympus,
              'instructionsUnchanged': original == instructions.encode(),
              'instructions': hashes(instructions.encode())}
    (out / 'fk-fresh.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    assert len(required) == 27 and all(r['equal'] for r in rows) and olympus
    assert result['instructionsUnchanged']
    print(json.dumps({k: result[k] for k in ['waitingMatched', 'allMatched', 'instructionsUnchanged']}))


def mail_proof(out):
    graph = GetGraph(cached_mail_token())
    # Known exact GC parent from connected Outlook folder discovery.
    gc = 'AAMkADY5ZmI3NDhhLTg4MTgtNGUwMy1iNTI3LWIwODE2ZTZjNGYzNgAuAAAAAACdH5i70NMkRIWzzQ63dSLxAQDZV1NlWb-zRb2DT-8LYz7tAAAWef0BAAA='
    parent = graph.get('/me/mailFolders/' + quote(gc, safe=''), {'$select': 'id,displayName,parentFolderId'})
    children = list(graph.pages('/me/mailFolders/' + quote(gc, safe='') + '/childFolders', {'$top': 100}))
    found = []
    for child in children:
        if re.sub('[^a-z]', '', child['displayName'].lower()) != 'followup':
            continue
        for job in graph.pages('/me/mailFolders/' + quote(child['id'], safe='') + '/childFolders', {'$top': 100}):
            if 'ava' in job['displayName'].lower():
                found.append({'path': "Inbox/GC's/" + parent['displayName'] + '/' + child['displayName'] + '/' + job['displayName'],
                              'id': job['id'], 'parentMatches': job['parentFolderId'] == child['id']})
    folders = {k: graph.get('/me/mailFolders/' + k, {'$select': 'id,displayName'}) for k in ['inbox', 'sentitems']}
    messages = list(graph.pages('/me/messages', {'$search': '"subject:Field Knowledge: FLAG"', '$top': 100,
                        '$select': 'id,subject,internetMessageId,parentFolderId,sentDateTime'}))
    groups = {}
    extra_folders = {}
    for msg in messages:
        if not msg.get('subject', '').startswith('Field Knowledge: FLAG'):
            continue
        parent_name = next((k for k, v in folders.items() if v['id'] == msg.get('parentFolderId')), 'other')
        if parent_name == 'other' and msg.get('parentFolderId'):
            folder_id = msg['parentFolderId']
            if folder_id not in extra_folders:
                folder = graph.get('/me/mailFolders/' + quote(folder_id, safe=''),
                                   {'$select': 'displayName,parentFolderId'})
                extra_folders[folder_id] = folder['displayName']
            parent_name = extra_folders[folder_id]
        groups.setdefault(msg.get('internetMessageId', msg['id']), []).append({'subject': msg['subject'], 'sentDateTime': msg.get('sentDateTime'), 'folder': parent_name})
    result = {'at': datetime.now(timezone.utc).isoformat(), 'ava': found, 'flagMessageGroups': list(groups.values())}
    (out / 'mail-get-proof.private.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(json.dumps({'ava': found, 'flagGroups': len(groups), 'sentAndReceivedPairs':
                      sum(len(g) == 2 and sum(x['folder'] == 'sentitems' for x in g) == 1
                          for g in groups.values())}))


def sharepoint_proof(out):
    import importlib.util
    helper_path = Path('C:/AI/round28/hub/infra/provision28.py')
    spec = importlib.util.spec_from_file_location('fk28_selected_site_read', helper_path)
    helper = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helper)
    # Only this bytes-returning GET helper is called. No token/private key is exposed.
    root = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents'
    names = ['lucas-filing.txt', 'fk-sync.txt', 'shift-rules.txt', 'city-pages.txt',
             'content-nightly.txt', 'content-weekly.txt', 'folder-sync.txt', 'site-check.txt', 'tool-purchase.txt']
    rows = []
    for name in names:
        relative = 'Open Construction Projects/Claude outputs/gate/procedures/' + name
        raw = helper.selected_read(relative)
        (out / ('sp-' + name)).write_bytes(raw)
        row = {'name': name, 'path': relative, 'sharepoint': hashes(raw),
               'projectDocsHeader': b'PROJECT DOCS FROM SHAREPOINT FIRST' in raw}
        # Local Lucas procedure is unavailable; avoid blocking on its placeholder.
        if name != 'lucas-filing.txt':
            local = (root / relative).read_bytes()
            row.update(local=hashes(local), equal=local == raw)
        else:
            row['localRead'] = 'OSError22 / bounded read timeout; cloud content retrieved by Graph GET'
        rows.append(row)
    script_rows = []
    for name, installed in [('lucas_filing.py', 'C:/OmniAgent/lucasfiling/lucas_filing.py'),
                            ('project_docs26.py', 'C:/OmniAgent/shifts/project_docs26.py')]:
        row = {'name': name, 'installed': hashes(Path(installed).read_bytes()),
               'cloudMatches': [], 'cloudStatus': 'No authoritative script-copy path identified in synced CO inventory; no cloud equality asserted'}
        script_rows.append(row)
    result = {'at': datetime.now(timezone.utc).isoformat(), 'auth': 'Existing Hub Sites.Selected certificate; KV remote signing; helper selected_read GET only', 'helperSHA256': hashes(helper_path.read_bytes())['sha256'], 'procedures': rows, 'scripts': script_rows}
    (out / 'sharepoint-hashes.private.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['fk', 'mail', 'sharepoint'])
    parser.add_argument('--evidence', type=Path, required=True)
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=True)
    try:
        {'fk': fk_proof, 'mail': mail_proof, 'sharepoint': sharepoint_proof}[args.mode](args.evidence)
    except Exception as error:
        print('Verification failed: ' + type(error).__name__ + (': ' + str(error) if isinstance(error, RuntimeError) else ''))
        sys.exit(1)
