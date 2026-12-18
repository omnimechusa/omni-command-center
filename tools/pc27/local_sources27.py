"""Logical private-source paths. Migration fallback is read-only; writes are local."""
from pathlib import Path,PurePosixPath
import os
from contextlib import contextmanager
from functools import wraps
import time
import json

CHAT='boards/cc/chat-history27'
TEXTS='assistant/texts-all27.json'
LOCAL=Path('C:/OmniAgent/local')

def normal_root():
    return Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'

def relative_path(value):
    value=os.fspath(value)
    if not isinstance(value,str) or '\\' in value or ':' in value or '\x00' in value or '?' in value or '#' in value:
        raise ValueError('A logical relative source path is required')
    parts=value.split('/')
    if not parts or any(p in ('','.','..') for p in parts):raise ValueError('Unsafe logical source path')
    return PurePosixPath(value)

def is_private_source(relative):
    value=str(relative_path(relative))
    return value==CHAT or value.startswith(CHAT+'/') or value==TEXTS

def local_base(root):
    root=Path(root)
    roots=[Path.home()/'OneDrive',Path.home()/'OneDrive - Omni Mechanical Inc',Path.home()/'Omni Mechanical Inc']
    roots.extend(Path(value) for key,value in os.environ.items() if key.casefold().startswith('onedrive') and value)
    synced=any(root.resolve().is_relative_to(base.resolve()) for base in roots)
    if synced or os.path.normcase(str(root.resolve()))==os.path.normcase(str(normal_root().resolve())):
        if not LOCAL.resolve().is_relative_to(Path('C:/OmniAgent').resolve()):raise ValueError('Local source base escaped C:/OmniAgent')
        return LOCAL
    # Isolated source fixtures do not touch the actual production archive.
    return root/'.pc27/local-sources27'

def write_path(root,relative):
    """No existence fallback, mkdir, data copy or IO side effect."""
    relative=str(relative_path(relative));root=Path(root)
    if relative==CHAT or relative.startswith(CHAT+'/'):
        base=local_base(root)/'chat-history27';suffix=relative[len(CHAT):].lstrip('/')
        target=base/suffix if suffix else base
    elif relative==TEXTS:
        base=local_base(root)/'iphone';target=base/'texts-all27.json'
    else:
        base=root;target=root/relative
    if not target.resolve().is_relative_to(base.resolve()):raise ValueError('Source path escaped its mapped root')
    return target

def read_path(root,relative,migration_fallback=True):
    """Only a genuinely absent local file may fall back to the old logical path.

    Permission/hydration/schema failures are not hidden by an alternate version.
    """
    relative=str(relative_path(relative));target=write_path(root,relative)
    if not is_private_source(relative) or not migration_fallback:return target
    try:target.stat();return target
    except FileNotFoundError:pass
    legacy=Path(root)/relative
    try:legacy.stat();return legacy
    except FileNotFoundError:return target

def chat_folder(root):return write_path(root,CHAT)

@contextmanager
def migration_lock(root):
    """Serialize the two archive producers with a scoped local relocation hold.

    No task settings change. A scheduled producer waits, then continues normally.
    The OS releases the lock if either process exits unexpectedly.
    """
    folder=local_base(root);folder.mkdir(parents=True,exist_ok=True)
    with (folder/'private-source-migration27.lock').open('a+b') as handle:
        if handle.seek(0,2)==0:handle.write(b'0');handle.flush()
        handle.seek(0)
        if os.name=='nt':
            import msvcrt
            while True:
                try:msvcrt.locking(handle.fileno(),msvcrt.LK_NBLCK,1);break
                except OSError as error:
                    if error.errno not in (13,36):raise
                    time.sleep(.2)
        else:
            import fcntl
            fcntl.flock(handle.fileno(),fcntl.LOCK_EX)
        try:yield
        finally:
            handle.seek(0)
            if os.name=='nt':msvcrt.locking(handle.fileno(),msvcrt.LK_UNLCK,1)
            else:fcntl.flock(handle.fileno(),fcntl.LOCK_UN)

def archive_writer(function):
    @wraps(function)
    def wrapped(root,*args,**kwargs):
        with migration_lock(root):
            state=local_base(root)/'private-source-relocation27.json'
            if state.is_file() and json.loads(state.read_text(encoding='utf-8')).get('state')!='COMPLETE':
                raise RuntimeError('Private-source relocation is held; see '+str(state))
            return function(root,*args,**kwargs)
    return wrapped
