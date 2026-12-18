"""Cooperative cross-process locking and loss-detecting atomic JSON updates.

All journal writers must use this protocol or a common Graph ETag protocol before
live cutover. An unrelated writer that ignores both cannot be made safe by a
local rename; no such guarantee is claimed.
"""
import contextlib
import hashlib
import json
import os
import time
import uuid
from pathlib import Path


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


@contextlib.contextmanager
def lock(path, timeout=10):
    path = Path(path)
    # Working lock bytes belong on the PC, never in the synced publication tree.
    sync_roots=[Path(v).resolve() for k,v in os.environ.items() if k.casefold().startswith('onedrive') and v]
    sync_roots.append((Path.home()/'Omni Mechanical Inc').resolve())
    if any(path.resolve().is_relative_to(root) for root in sync_roots):
        key=digest(os.path.normcase(str(path.resolve())).encode())
        path=Path('C:/OmniAgent/runner/locks/shared')/(key+'.lock')
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('a+b') as stream:
        stream.seek(0, 2)
        if stream.tell() == 0:
            stream.write(b'0'); stream.flush()
        deadline = time.monotonic() + timeout
        while True:
            try:
                stream.seek(0)
                if os.name == 'nt':
                    import msvcrt
                    msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
                else:
                    import fcntl
                    fcntl.flock(stream.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except OSError:
                if time.monotonic() >= deadline:
                    raise TimeoutError('shared_lock_timeout') from None
                time.sleep(.04)
        try:
            yield
        finally:
            stream.seek(0)
            if os.name == 'nt':
                msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(stream.fileno(), fcntl.LOCK_UN)


def atomic(path, data):
    path = Path(path)
    from graph_journal28 import is_journal,UnsafeJournalReplace
    if is_journal(path):
        raise UnsafeJournalReplace('direct_journal_atomic_refused_use_remote_mutator_or_tracked_delta')
    path.parent.mkdir(parents=True, exist_ok=True)
    # All working/staging files stay on C root, including publications into
    # OneDrive and repository config edits. The final same-volume rename is atomic.
    stage=Path('C:/OmniAgent/runner/atomic-temp')
    stage.mkdir(parents=True,exist_ok=True)
    temporary = stage / (path.name + '.' + uuid.uuid4().hex + '.pending')
    with temporary.open('xb') as stream:
        stream.write(data); stream.flush(); os.fsync(stream.fileno())
    os.replace(temporary, path)


def update(path, mutate, default=None):
    path = Path(path)
    from graph_journal28 import is_journal,update_authoritative
    if is_journal(path):return update_authoritative(path,mutate,default)
    with lock(path.with_name(path.name + '.runner.lock')):
        for _ in range(3):
            before = path.read_bytes() if path.exists() else None
            value = json.loads(before.decode('utf-8-sig')) if before is not None else (default if default is not None else {})
            normalized_before = encoded(value)
            result = mutate(value)
            current = path.read_bytes() if path.exists() else None
            if current != before:
                continue
            after = encoded(value)
            if after != normalized_before:
                atomic(path, after)
            return result
        raise RuntimeError('concurrent_writer_changed_document')


def read_authoritative(path):
    """Journal reads are remote; ordinary JSON files retain their local shape."""
    from graph_journal28 import is_journal,read_authoritative as remote_read
    if is_journal(path):return remote_read(path)
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))
