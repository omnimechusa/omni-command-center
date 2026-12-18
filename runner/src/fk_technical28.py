"""Offline FK coverage and completion-input identity checks.

No collector, model, network, publisher or task entry point. Identity equality is
not model acceptance and never certifies a technical candidate. The trusted host
must still verify runtime/source receipts and run current semantic validators.
"""
from hashlib import sha256
import json
import re

PROCEDURES=('_system/SYNC-PROCEDURE.md','README - Field Knowledge Rules.md','fk-sync.txt')
SHA=re.compile(r'^[a-f0-9]{64}$')


def _hash(value):
    return sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()


def _sha(value):
    return isinstance(value,str) and SHA.fullmatch(value) is not None


def coverage_inventory(units,decisions):
    """Count actual checkpoint outcomes, without changing/reclassifying them."""
    if not isinstance(units,list) or not isinstance(decisions,list):raise ValueError('fk_inventory_shape')
    keys=[u.get('id') for u in units]
    if any(not isinstance(k,str) or not k for k in keys) or len(set(keys))!=len(keys):raise ValueError('fk_unit_identity')
    rows={}
    for d in decisions:
        if d.get('id') not in keys or d['id'] in rows or type(d.get('accepted')) is not bool:raise ValueError('fk_decision_identity')
        rows[d['id']]=d
    result=[]
    for number,u in enumerate(units,1):
        decision=rows.get(u['id']);sources=u.get('sources')
        if not isinstance(sources,list) or any(not isinstance(s.get('text'),str) for s in sources):raise ValueError('fk_source_text_missing')
        state='unattempted' if decision is None else 'accepted_checkpoint' if decision['accepted'] else 'failed_checkpoint'
        result.append({'unit':number,'kind':u.get('kind'),'state':state,'sourceCount':len(sources),
            'sourceCharacters':sum(len(s['text']) for s in sources),'completeChunks':sum((len(s['text'])+63999)//64000 for s in sources),
            'reason':None if decision is None or decision['accepted'] else decision.get('reason','failed_without_reason')})
    return {'total':len(units),'acceptedCheckpoint':sum(r['state']=='accepted_checkpoint' for r in result),
        'failedCheckpoint':sum(r['state']=='failed_checkpoint' for r in result),'unattempted':sum(r['state']=='unattempted' for r in result),
        'rows':result,'technicalQualified':False}


def completion_identity(*,unit,source_records,procedure_records,global_safety,target_preimages,host_context,model,semantic_contract_sha256):
    """Compare complete actual inputs; payload approval/complete flags are ignored.

    host_context must be a host-captured pre-model binding. No fallback invents
    one for old responses. Its prompt hash binds catalog/examples/facts/current
    candidate text, while explicit component hashes explain identity changes.
    Nothing returned by this function grants acceptance or permission to run.
    """
    reasons=[];sources=[];seen=set()
    for source in unit.get('sources',[]):
        key=source.get('id');text=source.get('text');record=source_records.get(key,{})
        if not isinstance(key,str) or key in seen or not isinstance(text,str):raise ValueError('fk_source_identity')
        seen.add(key);text_sha=sha256(text.encode()).hexdigest()
        if record.get('extractedTextSha256')!=text_sha:reasons.append('source_text_fingerprint_unbound')
        if not _sha(record.get('sha256')):reasons.append('source_raw_fingerprint_missing')
        sources.append({'id':key,'textSHA256':text_sha,'rawSHA256':record.get('sha256'),
            'metadata':{k:source.get(k) for k in ('sourceName','sourceModifiedAt','filename','version','subject')}})
    if not sources:reasons.append('source_inventory_empty')
    procedures={name:procedure_records.get(name,{}).get('sha256') for name in PROCEDURES}
    if any(not _sha(value) for value in procedures.values()):reasons.append('procedure_fingerprint_missing')
    if not _sha(global_safety.get('sha256')) or global_safety.get('strongVersionBinding') is not True:reasons.append('global_safety_strong_binding_missing')
    if not isinstance(target_preimages,dict) or any(not isinstance(p,str) or h is not None and not _sha(h) for p,h in (target_preimages or {}).items()):reasons.append('target_preimages_missing_or_invalid')
    if not isinstance(host_context,dict) or host_context.get('origin')!='host-staged-before-model' or not _sha(host_context.get('promptSHA256')):reasons.append('actual_host_prompt_binding_missing')
    if not isinstance(host_context,dict) or host_context.get('globalSafetySHA256')!=global_safety.get('sha256') or not _sha(global_safety.get('sha256')):reasons.append('model_global_safety_context_unbound')
    if not _sha(semantic_contract_sha256):reasons.append('semantic_contract_fingerprint_missing')
    if not isinstance(model,str) or not model:reasons.append('model_identity_missing')
    components={'unit':{k:unit.get(k) for k in ('id','kind','target','delta','correction')},'sources':sources,'procedures':procedures,
        'globalSafety':{k:global_safety.get(k) for k in ('sha256','strongVersionBinding')},'targetPreimages':target_preimages,
        'hostContext':host_context,'model':model,'semanticContractSHA256':semantic_contract_sha256}
    return {'matchable':not reasons,'componentSHA256':{k:_hash(v) for k,v in components.items()},
        'fingerprintSHA256':_hash(components) if not reasons else None,'reasons':sorted(set(reasons)),'technicalQualified':False}


def compare_completion_inputs(previous,current):
    """Only identity eligibility; actual model/runtime/semantic proof stays required."""
    old=completion_identity(**previous);new=completion_identity(**current)
    changed=[name for name in old['componentSHA256'] if old['componentSHA256'][name]!=new['componentSHA256'][name]]
    return {'reuseIdentityEligible':old['matchable'] and new['matchable'] and not changed,
        'changedComponents':changed,'previousBindingReasons':old['reasons'],'currentBindingReasons':new['reasons'],
        'technicalQualified':False,'requiresCurrentHostValidation':True}


def validate_obligation_audit(obligations,value,candidate,*,source_fact_catalog=None):
    """Host validator proposal for an independently reviewed manual composition.

    Each current technical obligation needs exact candidate-line evidence. An
    auditor's complete=true cannot hide a missing fact or active contradiction.
    This validates the audit CONTRACT, not the truth of a model's judgment and
    never qualifies the full job. Business FLAG notices are a separate output.
    """
    if not isinstance(value,dict):return {'auditContractPass':False,'reasons':['manual_audit_shape_invalid'],'technicalQualified':False}
    keys=[r.get('id') for r in obligations]
    if any(not isinstance(k,str) or not k for k in keys) or len(set(keys))!=len(keys):raise ValueError('fk_obligation_identity')
    expected=set(keys);reasons=[];lines=candidate.splitlines(keepends=True)
    reviewed=value.get('reviewedFactIds')
    if value.get('complete') is not True or not isinstance(reviewed,list) or not all(isinstance(k,str) for k in reviewed) or len(reviewed)!=len(keys) or set(reviewed)!=expected:reasons.append('manual_audit_incomplete_fact_inventory')
    rows=value.get('dispositions');by={}
    if not isinstance(rows,list):rows=[];reasons.append('manual_audit_dispositions_missing')
    for row in rows:
        if not isinstance(row,dict):reasons.append('manual_audit_dispositions_invalid');continue
        key=row.get('factId')
        if key not in expected or key in by:reasons.append('manual_audit_unknown_or_duplicate_fact');continue
        by[key]=row
    if set(by)!=expected:reasons.append('manual_audit_missing_fact_disposition')
    for obligation in obligations:
        row=by.get(obligation['id'],{})
        held=row.get('status')=='source_conflict_flagged'
        if row.get('status')!='current_supported' and not held:reasons.append('manual_audit_current_obligation_unsatisfied');continue
        if held:
            partners=row.get('sourceConflictFactIds',[]);catalog=source_fact_catalog if isinstance(source_fact_catalog,dict) else {}
            valid=isinstance(partners,list) and len(partners)>=2 and all(isinstance(k,str) for k in partners) and len(set(partners))==len(partners) and obligation['id'] in partners and all(k in catalog for k in partners)
            valid=valid and all(isinstance(catalog[k],dict) and isinstance(catalog[k].get('fact'),str) and bool(catalog[k]['fact'].strip()) for k in partners)
            if not valid or len({catalog[k].get('fact') for k in partners})<2:
                reasons.append('manual_audit_source_conflict_provenance_missing')
            else:
                proofs=row.get('sourceConflictCandidateEvidence',[])
                preserved=isinstance(proofs,list) and all(isinstance(p,dict) and isinstance(p.get('factId'),str) for p in proofs) and {p['factId'] for p in proofs}==set(partners)
                if not preserved or any(not isinstance(p,dict) or not isinstance(p.get('quote'),str) or not p['quote'].strip() or p['quote'] not in candidate for p in proofs):
                    reasons.append('manual_audit_source_conflict_statements_not_preserved')
        citations=row.get('candidateEvidence')
        if not isinstance(citations,list) or not citations:reasons.append('manual_audit_candidate_evidence_missing');continue
        for cite in citations:
            if not isinstance(cite,dict):reasons.append('manual_audit_candidate_evidence_invalid');continue
            a,b=cite.get('firstLine'),cite.get('lastLine')
            if type(a) is not int or type(b) is not int or not 1<=a<=b<=len(lines) or not ''.join(lines[a-1:b]).strip():reasons.append('manual_audit_candidate_evidence_invalid')
        if held:
            actual='\n'.join(''.join(lines[c['firstLine']-1:c['lastLine']]) for c in citations if isinstance(c,dict) and type(c.get('firstLine')) is int and type(c.get('lastLine')) is int and 1<=c['firstLine']<=c['lastLine']<=len(lines))
            if not re.search(r'\bHOLD\b',actual,re.I) or not re.search(r'\b(?:unresolved|discrepanc\w*|conflict\w*)\b',actual,re.I):reasons.append('manual_audit_source_conflict_not_explicitly_held')
        ids=row.get('sourceIds')
        allowed=set(obligation.get('sourceIds',[]))
        if held and isinstance(row.get('sourceConflictFactIds'),list):allowed.update(catalog[k].get('sourceId') for k in row['sourceConflictFactIds'] if isinstance(k,str) and isinstance(catalog.get(k),dict))
        if not isinstance(ids,list) or not ids or not all(isinstance(k,str) for k in ids) or len(set(ids))!=len(ids) or not set(ids)<=allowed or not set(ids)&set(obligation.get('sourceIds',[])):reasons.append('manual_audit_source_provenance_invalid')
    conflicts=value.get('activeContradictions')
    if not isinstance(conflicts,list):reasons.append('manual_audit_conflict_inventory_missing')
    elif conflicts:reasons.append('manual_audit_active_contradictions_remain')
    return {'auditContractPass':not reasons,'reasons':sorted(set(reasons)),'technicalQualified':False,
        'businessAuditLabelRequiredToBePASS':False,'independentSemanticReviewStillRequired':True}


def mail_coverage_prior_paths(item,value,job_catalog,*,known_library_paths=()):
    """Proposed host-only relevant-prior selection, including no-change results.

    Catalog comes from the captured canonical library. Paths are never inferred
    from an arbitrary model URL. Caller reads/binds these actual bodies before
    invoking a composition/coverage judge; this function does no file or GET IO.
    It does not decide whether a fact is field-relevant or already satisfied.
    """
    def valid(path):
        return isinstance(path,str) and path.startswith(('Jobs/','Company/')) and not any(c in path for c in ('\\',':','\n','\r')) and not any(p in {'','..','.'} for p in path.split('/'))
    paths=set()
    for row in value.get('files',[]):
        path=row.get('path')
        if not valid(path):raise ValueError('fk_coverage_prior_path_invalid')
        paths.add(path)
    target=item.get('target')
    if target is not None:
        if not valid(target):raise ValueError('fk_coverage_prior_path_invalid')
        paths.add(target)
    # Proposed explicit no-change references are not mutation requests. A host
    # must resolve them against its captured library and bind the actual bytes.
    references=value.get('coveragePriorReferences',[])
    if not isinstance(references,list):raise ValueError('fk_coverage_prior_references_invalid')
    known=set(known_library_paths)
    for path in references:
        if not valid(path) or path not in known:raise ValueError('fk_coverage_prior_reference_not_canonical')
        paths.add(path)
    text='\n'.join(str(source.get('subject',''))+'\n'+source.get('text','') for source in item.get('sources',[]))
    for number,path in job_catalog.items():
        if not isinstance(number,str) or not re.fullmatch(r'(?:2\d{4}|9\d{6})',number) or not valid(path) or not path.startswith('Jobs/'):raise ValueError('fk_canonical_job_catalog_invalid')
        if re.search(r'(?<!\d)'+re.escape(number)+r'(?!\d)',text):paths.add(path)
    return sorted(paths)
