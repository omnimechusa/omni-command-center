"""Host-only conditional shared-file publisher. Never callable by the model.

Three-file WAL, per-file CAS and current occurrence authorization. A conflict
does NOT roll back over another writer. Partial publication is reported and
reconciled from its WAL; it is never called an atomic three-file commit.
"""
import json
from pathlib import Path

from consumer28 import authorize_write
from policy import Blocked, inside
from replies import QUEUE, PACKETS, META
from storage import atomic, digest, encoded, lock,read_authoritative
from feed_contract28 import ContractBatch

ALLOWED = {QUEUE, PACKETS, META}


def _paired_ack_provider(documents,provider,runtime_guard=None,ack_progress=None):
    actions={json.loads(raw.decode('utf-8-sig')).get('action') for rel,raw in documents.items() if rel.startswith('assistant/todo-actions/')}
    if not {'add','complete'}.issubset(actions):return None
    if provider is None and callable(runtime_guard):
        try:
            from todo_action_ack28 import HostAckProvider
            provider=HostAckProvider(documents,Path('C:/OmniAgent/runner/acknowledgements/todo-actions28'),runtime_guard=runtime_guard,progress=ack_progress)
        except Exception:provider=None
    try:ready=provider is not None and callable(provider.available) and callable(provider.wait_for_add) and provider.available() is True
    except Exception:ready=False
    if not ready:raise Blocked('todo_paired_actions_host_ack_unavailable_zero_writes')
    return provider


def _verified_add_ack(provider,relative,raw,runtime_guard):
    try:
        proof=provider.wait_for_add(relative_path=relative,raw_body=raw,runtime_guard=runtime_guard)
        valid=isinstance(proof,dict) and proof.get('verified') is True and proof.get('flowAddSucceeded') is True and proof.get('graphTaskMatched') is True
        valid=valid and proof.get('requestSHA256')==digest(raw)==proof.get('getContentSHA256')
        valid=valid and isinstance(proof.get('createdTaskId'),str) and bool(proof['createdTaskId']) and proof['createdTaskId']==proof.get('graphTaskId')
        valid=valid and isinstance(proof.get('flowRunId'),str) and bool(proof['flowRunId'])
        if not valid:raise ValueError('unverified acknowledgement')
        if not isinstance(proof.get('cleanupPending'),bool) or not isinstance(proof.get('ackWAL'),str) or not proof['ackWAL']:raise ValueError('acknowledgement recovery evidence missing')
        return {k:proof[k] for k in ('requestSHA256','getContentSHA256','createdTaskId','flowRunId','cleanupPending','ackWAL','sourceSnapshots') if k in proof}
    except Exception:raise Blocked('todo_ADD_ack_unverified_no_COMPLETE_reconcile_WAL') from None


def receipt_buffers(workspace,job,receipt,claim):
    """Read-only final destination/byte plan, including deterministic action IDs."""
    proof=receipt['diff']
    if proof.get('journalOnly'):return {},{}
    workspace=Path(workspace)
    paths=proof.get('outputPaths') or list(job['outputs'])
    if not paths:raise Blocked('no_concrete_candidate_outputs')
    candidate=Path(receipt.get('candidateRoot') or workspace/'_test/candidate')
    def allowed(rel):
        if rel in job['outputs']:return True
        if job['name']=='todo-done-check':
            return rel in ('assistant/assistant-log.md','assistant/pending-todos.md') or bool(__import__('re').fullmatch(r'assistant/todo-actions/[A-Za-z0-9_.-]+\.json',rel))
        if job['name']=='ideas-judgment-r27':return bool(__import__('re').fullmatch(r'boards/parking/source-details27/[A-Za-z0-9_.-]+\.html',rel))
        return False
    documents={};expected={}
    for rel in paths:
        if not allowed(rel):raise Blocked('specialized_output_not_authorized:'+rel)
        raw=inside(candidate,rel).read_bytes()
        if rel.endswith('.json'):
            value=json.loads(raw.decode('utf-8-sig'))
            if rel.startswith('assistant/todo-actions/') and value.get('action') not in ('add','complete'):
                raise Blocked('todo_action_not_authorized')
            if job['name']=='todo-done-check' and rel.startswith('assistant/todo-actions/'):
                # The same occurrence+task+decision always has the same path.
                # Do not propagate model-run UUID filenames into production.
                action=value['action'];rank='00' if action=='add' else '10'
                identity=digest(encoded({'occurrence':claim['occurrence'],'action':value}))[:32]
                slot=claim['occurrence'].replace('|','-').replace(':','')
                rel='assistant/todo-actions/'+slot+'-'+rank+'-'+action+'-'+identity+'.json'
        documents[rel]=raw
        entry=receipt.get('sourceHashes',{}).get(rel,{})
        expected[rel]=proof.get('fileCAS',{}).get(rel,entry.get('sha256') if isinstance(entry,dict) else None)
    return documents,expected


def publish_receipt(root,workspace,job,receipt,journal_path,claim,runtime_guard=None,runtime_progress=None,host_ack_provider=None,ack_progress=None):
    """Publish only specialized validated output paths, with per-file CAS/WAL."""
    proof=receipt['diff']
    if runtime_guard:runtime_guard()
    full=proof.get('qualityAcceptance') and proof.get('substanceMatch')
    partial=job['name']=='ideas-judgment-r27' and proof.get('recordQualityAcceptance') is True and proof.get('recordSubstanceMatch') is True and proof.get('publicationReady') is True
    if not full and not partial:
        raise Blocked('candidate_has_not_passed_substance_gate')
    if proof.get('externalPublicationRequired'):raise Blocked('FK_requires_main_trusted_publisher_outside_CO')
    root=Path(root);workspace=Path(workspace)
    if proof.get('journalOnly'):
        authorize_write(read_authoritative(journal_path),claim,'pc-codex')
        return {'status':'source_checked_journal_only','committed':[]}
    documents,expected=receipt_buffers(workspace,job,receipt,claim)
    contracts=ContractBatch();documents=contracts.ensure(documents)
    acknowledger=_paired_ack_provider(documents,host_ack_provider,runtime_guard,ack_progress)
    required_adds={rel for rel,raw in documents.items() if rel.startswith('assistant/todo-actions/') and json.loads(raw.decode('utf-8-sig'))['action']=='add'} if acknowledger else set()
    ledger=workspace/'publish/transaction.json'
    state={'status':'prepared','job':job['name'],'businessRoot':str(root.resolve()),'occurrence':claim['occurrence'],'claimId':claim['claimId'],'committed':[],
        'expectedHashes':expected,'afterHashes':{p:digest(b) for p,b in documents.items()}}
    def verify(rel):
        target=inside(root,rel)
        current=digest(target.read_bytes()) if target.exists() else None
        if current!=expected[rel]:raise Blocked('specialized_output_CAS_changed:'+rel)
    with lock(root/'gate/pc-codex-publish.lock'):
        authorize_write(read_authoritative(journal_path),claim,'pc-codex')
        index=None
        if job['name']=='todo-done-check':
            # Persistent per-occurrence index survives a new run/workspace and
            # action consumption. Never infer that a missing action was unrun.
            index=Path('C:/OmniAgent/runner/transactions')/(digest((str(root.resolve())+'|'+claim['occurrence']).encode())+'.json')
            actions={rel:digest(raw) for rel,raw in documents.items() if rel.startswith('assistant/todo-actions/')}
            for previous in index.parent.glob('*.json'):
                if previous==index:continue
                other=json.loads(previous.read_text(encoding='utf-8'))
                if other.get('job')=='todo-done-check' and other.get('businessRoot')==str(root.resolve()) and other.get('status')!='committed_readback_verified':
                    raise Blocked('todo_prior_uncertain_commit_inspect_WAL:'+other['wal']+';actions='+','.join(other.get('actionHashes',{})))
            if index.exists():
                prior=json.loads(index.read_text(encoding='utf-8'))
                if prior.get('status')=='committed_readback_verified' and prior.get('actionHashes')==actions:
                    return {'status':'already_committed_this_occurrence_no_republish','committed':prior.get('committed',[]),'wal':prior['wal']}
                raise Blocked('todo_uncertain_or_different_occurrence_commit_inspect_WAL:'+prior['wal']+';actions='+','.join(prior.get('actionHashes',{})))
            state.update(actionHashes=actions,wal=str(ledger),recovery='Inspect action files/consumer receipts; NEVER blindly create another ADD or rerun Claude decision')
        for rel in documents:verify(rel)
        documents=contracts.ensure(documents)
        _paired_ack_provider(documents,acknowledger)
        atomic(ledger,encoded(state))
        if index:atomic(index,encoded(state))
        try:
            def order(rel):
                if job['name']=='ideas-judgment-r27':
                    return (0 if rel.startswith('boards/parking/source-details27/') else 2 if rel=='boards/parking/review27.json' else 1,rel)
                if job['name']!='todo-done-check':return (0,rel)
                if rel.startswith('assistant/todo-actions/'):
                    action=json.loads(documents[rel].decode('utf-8-sig'))['action']
                    return (0 if action=='add' else 1,rel)
                return (4 if rel=='assistant/todo-donecheck-queue.json' else 3,rel)
            for rel in sorted(documents,key=order):
                raw=documents[rel]
                if acknowledger and rel.startswith('assistant/todo-actions/') and json.loads(raw.decode('utf-8-sig'))['action']=='complete' and not required_adds.issubset(state.get('acknowledgedAdds',{})):
                    raise Blocked('todo_COMPLETE_requires_all_ADD_acknowledgements')
                authorize_write(read_authoritative(journal_path),claim,'pc-codex')
                verify(rel);target=inside(root,rel)
                if target.exists():atomic(inside(workspace/'publish/before',rel),target.read_bytes())
                if runtime_guard:runtime_guard()
                documents=contracts.ensure(documents)
                if acknowledger and callable(getattr(acknowledger,'before_add',None)) and rel.startswith('assistant/todo-actions/') and json.loads(raw.decode('utf-8-sig'))['action']=='add':
                    acknowledger.before_add(relative_path=rel,raw_body=raw)
                atomic(target,raw)
                if target.read_bytes()!=raw:raise Blocked('specialized_output_readback_mismatch')
                state['committed'].append(rel);atomic(ledger,encoded(state))
                if index:atomic(index,encoded(state))
                if acknowledger and rel.startswith('assistant/todo-actions/') and json.loads(raw.decode('utf-8-sig'))['action']=='add':
                    try:evidence=_verified_add_ack(acknowledger,rel,raw,runtime_guard)
                    except Blocked:
                        state['acknowledgementFailure']={'path':rel,'code':'todo_ADD_ack_unverified_no_COMPLETE_reconcile_WAL'}
                        session=getattr(acknowledger,'session',None)
                        if session is not None and callable(getattr(session,'file',None)):
                            state['acknowledgementFailure']['ackWAL']=str(session.file(json.loads(raw.decode('utf-8-sig'))))
                        raise
                    state.setdefault('acknowledgedAdds',{})[rel]=evidence
                    atomic(ledger,encoded(state))
                    if index:atomic(index,encoded(state))
                if runtime_progress:runtime_progress(digest(rel.encode()+b'\0'+raw))
            state['status']='committed_readback_verified';atomic(ledger,encoded(state))
            if index:atomic(index,encoded(state))
        except Exception:
            state['status']='failed_requires_WAL_reconciliation_no_blind_rollback';atomic(ledger,encoded(state))
            if index:atomic(index,encoded(state))
            raise Blocked('publication_uncertain_inspect_WAL:'+str(ledger)+';committed='+','.join(state['committed'])) from None
    return state


def publish_reply(root, workspace, documents, expected_hashes, proof, journal_path, claim,runtime_guard=None,runtime_progress=None):
    if not proof.get('qualityAcceptance') or not proof.get('substanceMatch'):
        raise Blocked('candidate_has_not_passed_substance_gate')
    if set(documents) != ALLOWED or set(expected_hashes) != ALLOWED:
        raise Blocked('reply_publish_path_set_not_authorized')
    contracts=ContractBatch();buffers=contracts.ensure({rel:encoded(value) for rel,value in documents.items()})
    root, workspace = Path(root), Path(workspace)
    targets = {rel: inside(root, rel) for rel in ALLOWED}
    ledger = workspace/'publish/transaction.json'
    def check_sources():
        for rel,expected in proof.get('sourceCAS',{}).items():
            if rel in ALLOWED:continue # Output CAS is checked separately below.
            if digest(inside(root,rel).read_bytes()) != expected:
                raise Blocked('reply_publish_staged_source_changed')
    with lock(root/'gate/pc-codex-publish.lock'):
        authorize_write(read_authoritative(journal_path), claim, 'pc-codex')
        check_sources()
        originals = {rel: p.read_bytes() for rel,p in targets.items()}
        if any(digest(raw) != expected_hashes[rel] for rel,raw in originals.items()):
            raise Blocked('reply_publish_source_CAS_changed_before_commit')
        buffers=contracts.ensure(buffers)
        for rel,raw in originals.items():
            atomic(inside(workspace/'publish/before',rel),raw)
        state={'status':'prepared','claimId':claim['claimId'],'occurrence':claim['occurrence'],
               'expectedHashes':expected_hashes,'afterHashes':{rel:digest(raw) for rel,raw in buffers.items()},'committed':[]}
        atomic(ledger,encoded(state))
        try:
            for rel in (QUEUE,PACKETS,META):
                authorize_write(read_authoritative(journal_path),claim,'pc-codex')
                check_sources()
                if digest(targets[rel].read_bytes()) != expected_hashes[rel]:
                    raise Blocked('reply_publish_concurrent_writer_reconcile_WAL')
                if runtime_guard:runtime_guard()
                buffers=contracts.ensure(buffers)
                atomic(targets[rel],buffers[rel])
                if json.loads(targets[rel].read_text(encoding='utf-8')) != json.loads(buffers[rel].decode('utf-8')):
                    raise Blocked('reply_publish_readback_mismatch')
                state['committed'].append(rel);atomic(ledger,encoded(state))
                if runtime_progress:runtime_progress(digest(rel.encode()+b'\0'+buffers[rel]))
            state['status']='committed_readback_verified';atomic(ledger,encoded(state))
        except Exception:
            state['status']='failed_requires_WAL_reconciliation_no_blind_rollback';atomic(ledger,encoded(state));raise
    return state
