"""Keep mail mutation locking; separate token locking from read-only work."""
import ast
from datetime import datetime,timezone
from hashlib import sha256
import json,os
from pathlib import Path
import uuid


def patch(source):
    if '# R28 read-only transport lock separation' in source:return source
    assert source.count('def _token(interactive=False):')==1
    assert source.count('with locked("graph.lock"):')==2 # reader/writer context + unchanged login
    source=source.replace('from contextlib import contextmanager','from contextlib import contextmanager,nullcontext\nfrom functools import wraps',1)
    marker='''# R28 read-only transport lock separation
def serialize_token(function):
    @wraps(function)
    def wrapped(*args,**kwargs):
        with locked("auth-cache.lock"):
            return function(*args,**kwargs)
    return wrapped


@serialize_token
'''
    source=source.replace('def _token(interactive=False):',marker+'def _token(interactive=False):',1)
    source=source.replace('''    # One lock for all mailboxes also prevents overlap between scripts with
    # intersecting mailbox sets and serializes cache refresh.''','''    # Mutating jobs retain their full mailbox critical section. GET-only jobs
    # do not wait behind a whole folder scan; _token serializes auth/cache work
    # independently for both readers and writers.''',1)
    source=source.replace('with locked("graph.lock"):', 'with (nullcontext() if dry_run else locked("graph.lock")):',1)
    ast.parse(source)
    return source


def install():
    target=Path('C:/OmniAgent/common/mailgraph.py')
    before=target.read_bytes();after=patch(before.decode('utf-8-sig')).encode('utf-8')
    if after==before:return {'changed':False}
    backup=Path('C:/OmniAgent/round28-backups')/('mailgraph-before-read-lock-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.py')
    backup.parent.mkdir(parents=True,exist_ok=True);backup.write_bytes(before)
    if target.read_bytes()!=before:raise RuntimeError('Shared transport changed during review')
    temporary=target.with_name(target.name+'.'+uuid.uuid4().hex+'.pending')
    temporary.write_bytes(after);os.replace(temporary,target)
    receipt={'changed':True,'path':str(target),'backup':str(backup),'beforeSHA256':sha256(before).hexdigest(),'afterSHA256':sha256(after).hexdigest(),'writerLockRetained':True,'readOnlyNoMailboxLock':True,'tokenCacheSerialized':True,'credentialsReplaced':False,'scopesChanged':False,'taskDefinitionsChanged':False}
    Path('C:/OmniAgent/local/mail-read-lock-install28.json').write_text(json.dumps(receipt,indent=2))
    return receipt


if __name__=='__main__':print(json.dumps(install(),indent=2))
