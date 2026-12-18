"""Exact allowlisted remote journal CAS. No OneDrive journal mirror writes.

Production activation is explicit server configuration. Tokens stay in captured
IPC/process memory. An HTTP 412 retries the decision against a fresh document;
an uncertain PUT never retries blindly. Ordinary nonjournal I/O is not handled.
"""
import copy
from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
import subprocess
import threading
import time
from urllib.parse import quote
import uuid

ROOT=Path('C:/OmniAgent/runner')
CONFIG=ROOT/'journal-store28.json'
PRODUCTION=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/gate/shift-journal.json'
TEST_LOGICAL=ROOT/'_test/cloud-journal28/shift-journal.json'
PREFIX='Open Construction Projects/Claude outputs/'
PRODUCTION_RELATIVE=PREFIX+'gate/shift-journal.json'
DRIVE='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'


class JournalError(RuntimeError):pass
class JournalConflict(JournalError):pass
class JournalUnavailable(JournalError):pass
class JournalTransportError(JournalUnavailable):pass
class JournalCommitUncertain(JournalError):pass
class UnsafeJournalReplace(JournalError):pass


def _key(path):return os.path.normcase(os.path.abspath(os.fspath(path)))
def _sha(raw):return hashlib.sha256(raw).hexdigest()
def _json(value):return (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
def _plain(value):return json.loads(json.dumps(value,ensure_ascii=False))


def server_config():
    try:return json.loads(CONFIG.read_text('utf-8-sig'))
    except FileNotFoundError:return {}
    except Exception:raise JournalUnavailable('journal_server_config_invalid') from None


def _binding(path,config):
    if _key(path)==_key(PRODUCTION):return {'name':'production','relative':PRODUCTION_RELATIVE,'enabled':config.get('productionEnabled') is True}
    test=config.get('test') or {}
    if _key(path)==_key(TEST_LOGICAL):
        if test.get('logicalPath') and _key(test['logicalPath'])!=_key(TEST_LOGICAL):raise JournalUnavailable('test_logical_identity_not_server_fixed')
        relative=test.get('relativePath','')
        tail=relative.removeprefix('dispatch/test/claims28/')
        if not relative.startswith('dispatch/test/claims28/') or not tail or '/' in tail or any(c in tail for c in ('\\','..','?','#','%')) or not tail.endswith('.json'):
            raise JournalUnavailable('test_journal_not_server_allowlisted')
        return {'name':'test','relative':PREFIX+relative,'enabled':test.get('enabled') is True}
    return None


def is_journal(path):
    # Exact production identity is recognized even before activation; never
    # silently fall back to writing its local synced copy.
    return _key(path) in (_key(PRODUCTION),_key(TEST_LOGICAL))


class JournalDict(dict):pass
class JournalList(list):pass


def _tracked(value,etag,binding):
    result=JournalDict(value) if isinstance(value,dict) else JournalList(value) if isinstance(value,list) else None
    if result is None:raise JournalUnavailable('journal_root_must_be_object_or_array')
    result._journal_baseline=_plain(value);result._journal_etag=etag;result._journal_binding=binding
    return result


@dataclass
class Snapshot:
    document:object
    etag:str
    content_sha256:str
    binding:str
    item_id:str


def _etag(value):
    if not isinstance(value,str) or not value or value=='*' or len(value)>1024 or '\r' in value or '\n' in value:raise JournalUnavailable('missing_or_invalid_remote_ETag')
    return value


class TokenProvider:
    def __init__(self):self.token=None;self.expires=0;self.lock=threading.Lock()
    def __call__(self):
        with self.lock:return self._get()
    def _get(self):
        if self.token and time.time()<self.expires-120:return self.token
        try:
            r=subprocess.run([str(ROOT/'.venv28/Scripts/python.exe'),'-B',str(ROOT/'src/graph_journal_auth28.py')],capture_output=True,timeout=90)
            if r.returncode:raise JournalUnavailable('journal_existing_auth_unavailable')
            value=json.loads(r.stdout.decode('utf-8'));self.token=value['access_token'];self.expires=int(value['expires_at'])
            if not isinstance(self.token,str) or self.expires<=time.time()+30:raise ValueError()
            return self.token
        except JournalUnavailable:raise
        except Exception:raise JournalUnavailable('journal_existing_auth_unavailable') from None


_MEMORY_TOKEN=TokenProvider()


class GraphStore:
    def __init__(self,binding,token_provider=None,session=None,cache_root=None,max_attempts=5):
        if not binding.get('enabled'):raise JournalUnavailable('remote_journal_not_activated')
        if binding['relative']!=PRODUCTION_RELATIVE and not binding['relative'].startswith(PREFIX+'dispatch/test/claims28/'):
            raise JournalUnavailable('remote_journal_not_allowlisted')
        if binding['relative']!=PRODUCTION_RELATIVE:
            tail=binding['relative'].removeprefix(PREFIX+'dispatch/test/claims28/')
            if not tail or '/' in tail or any(c in tail for c in ('\\','..','?','#','%')) or not tail.endswith('.json'):raise JournalUnavailable('test_journal_not_allowlisted')
        self.binding=binding;self.token=token_provider or _MEMORY_TOKEN;self.cache_root=cache_root or ROOT/'journal-cache28';self.max_attempts=max_attempts
        if session is None:
            import requests
            session=requests.Session()
        self.session=session
        self.item='https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/root:/'+quote(binding['relative'],safe='/')

    def _request(self,method,url,**kwargs):
        headers={'Authorization':'Bearer '+self.token(),**kwargs.pop('headers',{})}
        try:
            return self.session.request(method,url,headers=headers,timeout=30,**kwargs)
        except JournalError:raise
        except Exception:raise JournalTransportError('journal_transport_unavailable') from None

    def _cache(self,snapshot):
        # Cache is optional, PC-only, and never the authority or the synced path.
        try:
            root=Path(self.cache_root)
            if not root.resolve().is_relative_to(ROOT.resolve()):raise ValueError()
            root.mkdir(parents=True,exist_ok=True)
            target=root/(_sha(self.binding['relative'].encode())+'.json')
            pending=root/(uuid.uuid4().hex+'.pending')
            pending.write_bytes(_json({'etag':snapshot.etag,'contentSha256':snapshot.content_sha256,'document':snapshot.document}))
            os.replace(pending,target)
        except Exception:pass

    def read_snapshot(self):
        for _ in range(self.max_attempts):
            first=self._request('GET',self.item,params={'$select':'id,eTag'})
            if first.status_code!=200:raise JournalUnavailable('journal_metadata_GET_HTTP_'+str(first.status_code))
            try:metadata=first.json();before=_etag(metadata.get('eTag') or first.headers.get('ETag'));item_id=metadata['id']
            except JournalError:raise
            except Exception:raise JournalUnavailable('journal_metadata_invalid') from None
            content=self._request('GET','https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/items/'+quote(item_id,safe='')+'/content')
            if content.status_code!=200:raise JournalUnavailable('journal_content_GET_HTTP_'+str(content.status_code))
            last=self._request('GET',self.item,params={'$select':'id,eTag'})
            if last.status_code!=200:raise JournalUnavailable('journal_metadata_recheck_HTTP_'+str(last.status_code))
            after=_etag(last.json().get('eTag') or last.headers.get('ETag'))
            if before!=after or last.json().get('id')!=item_id:continue
            try:value=json.loads(content.content.decode('utf-8-sig'))
            except Exception:raise JournalUnavailable('remote_journal_JSON_invalid') from None
            snap=Snapshot(_tracked(value,after,self.binding['relative']),after,_sha(content.content),self.binding['relative'],item_id)
            self._cache(snap);return snap
        raise JournalConflict('journal_changed_during_remote_read')

    def update(self,mutate,default=None):
        # Missing remote journal is never recreated from default/local content.
        for _ in range(self.max_attempts):
            before=self.read_snapshot();value=_plain(before.document);result=mutate(value)
            if not isinstance(value,(dict,list)):raise UnsafeJournalReplace('invalid_journal_mutation')
            _assert_history_preserved(before.document,value)
            if value==before.document:return result
            raw=_json(value)
            try:r=self._request('PUT','https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/items/'+quote(before.item_id,safe='')+'/content',headers={'If-Match':before.etag,'Content-Type':'application/json'},data=raw)
            except JournalTransportError:raise JournalCommitUncertain('journal_PUT_outcome_uncertain_no_blind_retry') from None
            if r.status_code==412:continue
            if r.status_code in (401,403):raise JournalUnavailable('journal_PUT_HTTP_'+str(r.status_code))
            if r.status_code not in (200,201):raise JournalCommitUncertain('journal_PUT_outcome_unconfirmed_HTTP_'+str(r.status_code))
            try:
                committed=_etag(r.json().get('eTag') or r.headers.get('ETag'))
                verified=self.read_snapshot()
                if verified.etag==committed and _plain(verified.document)!=value:raise JournalCommitUncertain('journal_commit_content_mismatch')
                # Later legitimate appends may advance the version; they must
                # still contain every event just committed by this transaction.
                _assert_history_preserved(value,verified.document)
            except Exception:raise JournalCommitUncertain('journal_commit_readback_uncertain_no_blind_retry') from None
            self._cache(verified)
            return result
        raise JournalConflict('journal_ETag_conflict_retry_exhausted')


def _assert_history_preserved(before,after,path=()):
    if isinstance(before,dict):
        if not isinstance(after,dict):raise UnsafeJournalReplace('journal_history_root_changed')
        if set(before)-set(after):raise UnsafeJournalReplace('journal_field_deletion_refused')
        for k,v in before.items():
            if k=='events' or k=='days' or path and path[0]=='days':_assert_history_preserved(v,after.get(k),path+(k,))
    elif isinstance(before,list):
        if not isinstance(after,list) or after[:len(before)]!=before:raise UnsafeJournalReplace('journal_history_rewrite_refused')


def _apply_delta(base,proposed,current,path=()):
    if base==proposed:return copy.deepcopy(current)
    history=(path==('events',) or len(path)==2 and path[0]=='days')
    if isinstance(base,list) and isinstance(proposed,list) and (history or not path):
        if proposed[:len(base)]!=base or not isinstance(current,list) or current[:len(base)]!=base:raise UnsafeJournalReplace('journal_append_only_delta_required')
        out=copy.deepcopy(current)
        for row in proposed[len(base):]:
            if row not in out:out.append(copy.deepcopy(row))
        return out
    if isinstance(base,dict) and isinstance(proposed,dict) and isinstance(current,dict):
        if set(base)-set(proposed):raise UnsafeJournalReplace('journal_field_deletion_refused')
        out=copy.deepcopy(current)
        for k,v in proposed.items():
            if k in base:
                if base[k]==v:continue
                if k not in current:raise JournalConflict('journal_delta_field_removed_remotely')
                out[k]=_apply_delta(base[k],v,current[k],path+(k,))
            elif k not in current:out[k]=copy.deepcopy(v)
            elif current[k]!=v:
                empty={} if isinstance(v,dict) else [] if isinstance(v,list) else None
                if empty is None:raise JournalConflict('journal_delta_field_conflict')
                out[k]=_apply_delta(empty,v,current[k],path+(k,))
        return out
    if current!=base and current!=proposed:raise JournalConflict('journal_delta_field_conflict')
    return copy.deepcopy(proposed)


def store_for(path):
    binding=_binding(path,server_config())
    if binding is None:raise JournalUnavailable('path_is_not_server_configured_journal')
    return GraphStore(binding)


def read_snapshot(path):return store_for(path).read_snapshot()
def read_authoritative(path):return read_snapshot(path).document
def update_authoritative(path,mutate,default=None):return store_for(path).update(mutate,default)


def commit_read_delta(path,proposed):
    if not hasattr(proposed,'_journal_baseline'):raise UnsafeJournalReplace('untracked_whole_journal_overwrite_refused')
    store=store_for(path)
    if proposed._journal_binding!=store.binding['relative']:raise UnsafeJournalReplace('journal_binding_changed')
    baseline=proposed._journal_baseline;desired=_plain(proposed)
    _assert_history_preserved(baseline,desired)
    if baseline==desired:return False
    def merge(current):
        value=_apply_delta(baseline,desired,current)
        if isinstance(current,dict):current.clear();current.update(value)
        else:current[:]=value
        return True
    return store.update(merge)
