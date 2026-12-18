"""Host-only, fail-closed final-buffer validation through one sealed PC runtime.

No model/job/network calls, global hooks, environment bypass or runtime discovery.
The namespace root is logical: the child never opens a business destination.
"""
import hashlib
import json
import os
from pathlib import Path,PurePosixPath
import re
import subprocess
from types import MappingProxyType

from policy import Blocked

TREE_SHA256='497ae029d2fba238984f9032a17d32f3fa74d83bbf5e0080dccca5ce94c9d7f0'
MANIFEST_SHA256='ee714e1240bee812fa14ab779898be37af868c62273dc81bf88644a0c3eebbb9'
RUNTIME=Path('C:/OmniAgent/common/feed-contract28')/TREE_SHA256
PREFIX='Open Construction Projects/Claude outputs/'
NAMESPACE='C:/OmniAgent/local/contract28-validation-namespace'
MAX_FILES=256
MAX_FILE_BYTES=32_000_000
MAX_BATCH_BYTES=64_000_000


def _sha(raw):return hashlib.sha256(raw).hexdigest()


def _verify_runtime():
    """Verify before executing even the interpreter, not just inside the child."""
    try:
        if RUNTIME.name!=TREE_SHA256 or RUNTIME.is_symlink() or os.path.normcase(str(RUNTIME.resolve()))!=os.path.normcase(str(RUNTIME.absolute())):raise ValueError()
        raw=(RUNTIME/'tree-manifest.json').read_bytes()
        if len(raw)>2_000_000:raise ValueError()
        manifest=json.loads(raw);rows=manifest['files']
        if manifest['treeSHA256']!=TREE_SHA256 or _sha(json.dumps(rows,sort_keys=True,separators=(',',':')).encode())!=TREE_SHA256:raise ValueError()
        if _sha((RUNTIME/'hub/schemas/manifest.v1.json').read_bytes())!=MANIFEST_SHA256:raise ValueError()
        actual={p.relative_to(RUNTIME).as_posix() for p in RUNTIME.rglob('*') if p.is_file() and p.name!='tree-manifest.json'}
        if actual!={r['path'] for r in rows}:raise ValueError()
        resolved=RUNTIME.resolve()
        for row in rows:
            relative=PurePosixPath(row['path'])
            if relative.is_absolute() or '..' in relative.parts:raise ValueError()
            path=RUNTIME/relative
            if path.is_symlink() or not path.resolve().is_relative_to(resolved) or path.stat().st_size!=row['bytes'] or _sha(path.read_bytes())!=row['sha256']:raise ValueError()
    except (OSError,ValueError,KeyError,TypeError):
        raise Blocked('feed_contract_runtime_missing_or_integrity_failed') from None


def _freeze(documents):
    if not isinstance(documents,dict) and not isinstance(documents,MappingProxyType):raise Blocked('feed_contract_batch_requires_mapping')
    if not documents or len(documents)>MAX_FILES:raise Blocked('feed_contract_batch_count')
    frozen={};seen=set();size=0
    for path,raw in documents.items():
        if not isinstance(path,str) or ':' in path or '\\' in path or any(p in ('','.','..') for p in path.split('/')):raise Blocked('feed_contract_unsafe_path')
        if path.casefold() in seen:raise Blocked('feed_contract_duplicate_destination')
        if path=='gate/shift-journal.json':raise Blocked('feed_contract_journal_requires_authoritative_protocol')
        if not isinstance(raw,(bytes,bytearray,memoryview)):raise Blocked('feed_contract_final_bytes_required')
        value=bytes(raw);size+=len(value)
        if len(value)>MAX_FILE_BYTES or size>MAX_BATCH_BYTES:raise Blocked('feed_contract_batch_size')
        seen.add(path.casefold());frozen[path]=value
    return MappingProxyType(frozen)


def _validate_runtime(buffers):
    _verify_runtime()
    frames=[]
    for path,raw in buffers.items():
        header={'libraryRoot':NAMESPACE,'path':PREFIX+path,'length':len(raw)}
        frames.extend((json.dumps(header).encode()+b'\n',raw))
    # No inherited credentials/proxies/startup hooks; every executable is absolute.
    env={k:os.environ[k] for k in ('SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC') if k in os.environ}
    try:
        process=subprocess.run([str(RUNTIME/'python/python.exe'),'-I','-B',str(RUNTIME/'tools/pc28/contract_runtime_validate28.py'),'--batch'],input=b''.join(frames),capture_output=True,timeout=min(180,30+8*len(buffers)),env=env,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if process.returncode or len(process.stdout)>2_000_000:raise ValueError()
        answers=[json.loads(line) for line in process.stdout.splitlines()]
        if len(answers)!=len(buffers):raise ValueError()
    except (OSError,ValueError,subprocess.TimeoutExpired):
        raise Blocked('feed_contract_validator_unavailable_or_bad_protocol') from None
    _verify_runtime()
    metadata=[]
    for (path,raw),answer in zip(buffers.items(),answers):
        if answer.get('path')!=PREFIX+path or answer.get('bytes')!=len(raw) or answer.get('sha256')!=_sha(raw):raise Blocked('feed_contract_response_binding_failed')
        if not all(answer.get(k) is True for k in ('ok','registered','feedGuardChecked','feedGuardOK','nodePolicyOK')):
            code=answer.get('node',{}).get('code') or answer.get('status','refused')
            if not isinstance(code,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',code):code='refused'
            raise Blocked('feed_contract_batch_refused:'+path+':'+code)
        node=answer.get('node',{})
        if node.get('ok') is not True or node.get('sha256')!=_sha(raw) or node.get('node')!='20.20.2':raise Blocked('feed_contract_node_binding_failed')
        metadata.append({'path':path,'bytes':len(raw),'sha256':_sha(raw),'contractId':node.get('contract',{}).get('id')})
    return tuple(metadata)


class ContractBatch:
    """Approval is bound to the entire immutable final-byte batch, never a path alone."""
    def __init__(self):self._fingerprint=None;self.metadata=()

    def ensure(self,documents):
        frozen=_freeze(documents)
        fingerprint=_sha(json.dumps(sorted((p,len(raw),_sha(raw)) for p,raw in frozen.items()),separators=(',',':')).encode())
        if fingerprint!=self._fingerprint:
            metadata=_validate_runtime(frozen)
            self.metadata=metadata;self._fingerprint=fingerprint
        return frozen
