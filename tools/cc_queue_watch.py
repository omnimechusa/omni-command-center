"""Token-free queue watcher. Never claim a request until a runner is configured."""
import argparse
from datetime import datetime, timezone
import json
import msvcrt
import os
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
BOARD = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc'

def log(message):
    with (HERE / 'watch.log').open('a', encoding='utf-8') as stream:
        stream.write(datetime.now(timezone.utc).isoformat() + ' ' + message + '\n')

def run(check=False):
    paths = sorted((BOARD / 'queue').glob('*.json')) if (BOARD / 'queue').is_dir() else []
    # The current phone app writes this versioned collection, not the queue directory.
    paths.append(BOARD / 'inbox.json')
    pending = []
    for path in paths:
        if not path.exists():
            continue
        document = json.loads(path.read_text(encoding='utf-8-sig'))
        docs = document.get('docs', {})
        for key, row in docs.items():
            if row.get('status') in ('pending', 'new') and not any(row.get(k) for k in ('claimedAt', '_deleted', '_mergedInto')):
                pending.append((path, key))
    config = HERE / 'runner.json'
    command = json.loads(config.read_text(encoding='utf-8-sig')).get('command') if config.exists() else None
    log(f'check={check} pending={len(pending)} runner={bool(command)}')
    if check or not pending:
        return
    if not isinstance(command, list) or not command or not Path(command[0]).is_file():
        log('blocked: no verified queue runner command; requests left unclaimed')
        return
    for path, key in pending:
        original = path.read_bytes()
        document = json.loads(original.decode('utf-8-sig'))
        row = document['docs'][key]
        if row.get('status') not in ('new', 'pending') or row.get('claimedAt'):
            continue
        row.update(status='claimed', claimedAt=datetime.now(timezone.utc).isoformat())
        fd, temporary = tempfile.mkstemp(dir=path.parent, suffix='.tmp')
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as stream:
                json.dump(document, stream, ensure_ascii=False)
            if path.read_bytes() != original:
                log('queue changed; retry next run')
                continue
            os.replace(temporary, path)
            try:
                process = subprocess.Popen(command + ['--request-id', key], creationflags=subprocess.CREATE_NO_WINDOW)
                log(f'claimed {key} pid={process.pid}')
            except OSError:
                log(f'launch failed for {key}; claim retained for manual recovery')
                raise
        finally:
            Path(temporary).unlink(missing_ok=True)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--once', action='store_true')
    args = parser.parse_args()
    with (HERE / 'watch.lock').open('a+b') as lock:
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            raise SystemExit(0)
        try:
            run(args.check)
        except Exception as error:
            log(type(error).__name__ + ': watcher failed')
            raise SystemExit(1)
