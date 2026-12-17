"""User 21:35 exception: ship proven core, report the one missing audit honestly."""
from pathlib import Path
from storage import atomic
from routine_history28 import is_verified_audit,audit_diagnostics

HISTORY_BLOCKER='Claude enabled-task last-run/length history broker unavailable; broken/dead-run check not certified.'
AUDIT_ID='claude-enabled-trigger-history'
LEGACY_STATUS='unresolved - needs token'
STATUS='unresolved - history audit not certified'
MORNING='TOM IN MORNING: no credential-paste action is verified for this audit. The legacy routine-fire bearer cannot read task history. Engineering must bind the supported read-only history provider and verify an actual complete read; any genuinely required credential belongs only in Key Vault. Do not generate a fire token or create a placeholder for this audit.'


def annotate(diff,candidate,history_audit=None):
    # The optional host seam accepts only a sealed result of a verified live
    # provider read, never serialized JSON with certified/PASS flags. A completed
    # audit can report broken tasks; certified does not mean those tasks are healthy.
    if is_verified_audit(history_audit):
        result=dict(diff)
        result['routineHistoryAudit']=history_audit.as_dict()
        result['routineAuditCertified']=True
        result['blockers']=[b for b in diff.get('blockers',[]) if b!=HISTORY_BLOCKER]
        result['unresolvedChecks']=[c for c in diff.get('unresolvedChecks',[]) if not (
            isinstance(c,dict) and c.get('check')=='enabled-trigger last-run/length audit')]
        result['unresolvedAudits']=[c for c in diff.get('unresolvedAudits',[]) if not (
            isinstance(c,dict) and c.get('id')==AUDIT_ID)]
        # Never promote core qualification/full-procedure flags here. The caller
        # still owns complete-job acceptance and proof binding.
        log=Path(candidate)/'assistant/assistant-log.md'
        if log.exists():
            text=log.read_text('utf-8-sig')
            additions=[line for line in history_audit.journal_lines if line not in text.splitlines()]
            additions.extend(item['line'] for item in history_audit.findings if item['line'] not in text.splitlines())
            if additions:atomic(log,(text+('' if text.endswith('\n') else '\n')+'\n'.join(additions)+'\n').encode('utf-8'))
        return result
    legacy=HISTORY_BLOCKER in diff.get('blockers',[])
    checks=diff.get('unresolvedChecks',[])
    current=[c for c in checks if isinstance(c,dict)
        and c.get('check')=='enabled-trigger last-run/length audit'
        and c.get('status') in (STATUS,LEGACY_STATUS)]
    if not legacy and not (current and diff.get('routineAuditCertified') is False):return diff
    result=dict(diff)
    if history_audit is not None:
        result['routineHistoryAudit']=audit_diagnostics(history_audit)
    result['blockers']=[b for b in diff.get('blockers',[]) if b!=HISTORY_BLOCKER]
    result['unresolvedAudits']=[{'id':AUDIT_ID,'status':STATUS,'step':'enabled-task last-run/duration audit','morningAction':MORNING}]
    if current:
        result['unresolvedAudits'][0]['reasonCodes']=sorted({code for check in current for code in check.get('reasonCodes',[])})
        result['unresolvedAudits'][0]['reason']='; '.join(check.get('reason','') for check in current)
    other=[c for c in checks if c not in current]
    if other:result['unresolvedAudits'].extend({'id':'other-unresolved-check','source':c} for c in other)
    result['coreComplete']=not result['blockers']
    result['complete']=False # The omitted audit never becomes a fake PASS.
    result['auditExceptionPolicy']='User-approved core exception: one unsupported/unverified read-only history audit never certifies task health and does not block proven core judgment.'
    log=Path(candidate)/'assistant/assistant-log.md'
    if log.exists():
        text=log.read_text('utf-8-sig')
        line='To Do audit: '+STATUS+'. '+MORNING
        if line not in text:atomic(log,(text+('' if text.endswith('\n') else '\n')+line+'\n').encode('utf-8'))
    return result


def core_eligible(diff):
    checks=diff.get('unresolvedAudits',[])
    return (diff.get('coreComplete') is True and not diff.get('blockers') and len(checks)==1
        and checks[0].get('id')==AUDIT_ID and checks[0].get('status') in (STATUS,LEGACY_STATUS)
        and bool(checks[0].get('morningAction')))
