"""Actual central consumer: latest event per PT scheduled occurrence, first claim wins.

Used by runner AND the supplied central shifts.py patch. No procedure/JOB LIST
changes, task creation, network, Claude firing, or history rewriting here.
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import copy
import uuid
import re

from journal import PT
from storage import update

SLOTS = {
    'reply-drafts': {'morning': '05:40', 'midday': '12:55', 'evening': '19:05'},
    'field-knowledge-delta': {'midday': '12:55', 'evening': '19:05'},
    'lucas-filing': {'evening': '19:10'},
    'todo-done-check-judgment': {'morning': '05:45'},
    'ideas-judgment-r27': {'evening': '19:15'}}


def dispatch_state(document, day, shift):
    """Separate dispatcher state without destroying list-shaped job history."""
    state = document.setdefault('dispatch', {}).setdefault(day, {})
    if shift not in state:
        legacy = document.get('days', {}).get(day, {})
        if isinstance(legacy, dict) and isinstance(legacy.get(shift), dict):
            state[shift] = copy.deepcopy(legacy[shift])
        elif isinstance(legacy, list) and any(r.get('shift') == shift for r in legacy):
            ended = any(r.get('shift') == shift and r.get('status') == 'ended' for r in legacy)
            state[shift] = {'attempts': 1, 'status': 'ended' if ended else 'fired', 'jobs': {}}
        else:
            state[shift] = {'attempts': 0, 'jobs': {}}
    return state[shift]


def canonical(job):
    if job.startswith('pc-handoff:'):
        return job.split('|')[1]
    if job.startswith('reply-drafts-'):
        return 'reply-drafts'
    return {'lucas-filing-backstop': 'lucas-filing', 'todo-done-check': 'todo-done-check-judgment'}.get(job, job)


def occurrence(job, day, shift=None, slot=None, at=None):
    if job.startswith('pc-handoff:'):
        key = job[len('pc-handoff:'):]
        parts = key.split('|')
        if len(parts) != 3 or parts[1] not in SLOTS:
            raise ValueError('invalid_handoff_occurrence')
        datetime.fromisoformat(parts[0])
        return key
    name = canonical(job)
    if job.startswith('reply-drafts-'):
        shift = job.rsplit('-', 1)[-1]
    choices = SLOTS.get(name)
    if slot is None and choices:
        if shift in choices:
            slot = choices[shift]
        elif len(choices) == 1:
            slot = next(iter(choices.values()))
        elif at is not None:
            local = at.astimezone(PT).strftime('%H:%M')
            due = [t for t in choices.values() if t <= local]
            if not due:
                raise ValueError('scheduled_occurrence_not_due')
            slot = max(due)
        else:
            raise ValueError('scheduled_slot_or_shift_required')
    return day + '|' + name + '|' + (slot or shift or 'unscheduled')


def all_events(document):
    if isinstance(document, list):
        return list(document)
    rows = list(document.get('events', []))
    for day, value in document.get('days', {}).items():
        if isinstance(value, list):
            rows.extend({**row, 'date': row.get('date', day)} for row in value)
        elif isinstance(value, dict):
            # Read legacy snapshots without modifying or erasing them.
            for shift, state in value.items():
                if isinstance(state, dict):
                    for job, row in state.get('jobs', {}).items():
                        if isinstance(row, dict):
                            rows.append({**row, 'job': job, 'shift': shift, 'date': day})
    return rows


def row_occurrence(row):
    if row.get('occurrence'):
        return row['occurrence']
    if not row.get('job'):
        return None
    try:
        at = datetime.fromisoformat(row['at'].replace('Z', '+00:00'))
        if at.tzinfo is None:
            return None
        day = row.get('date') or at.astimezone(PT).date().isoformat()
        return occurrence(row['job'], day, row.get('shift'), row.get('slot'), at)
    except (KeyError, ValueError, TypeError):
        return None


def latest(document, key):
    rows = [r for r in all_events(document) if row_occurrence(r) == key]
    def timestamp(row):
        try:
            return datetime.fromisoformat(row['at'].replace('Z', '+00:00')).timestamp()
        except (ValueError, KeyError, TypeError):
            return 0
    return max(enumerate(rows), key=lambda pair: (timestamp(pair[1]), pair[0]))[1] if rows else None


def disposition(document, key, actor, now=None):
    now = now or datetime.now(timezone.utc)
    row = latest(document, key)
    if row is None:
        return 'claimable'
    status = row.get('status')
    if status in ('failed', 'handoff'):
        if row.get('owner')=='claude' and row.get('handoffAttempt'):
            return 'failed_Claude_recovery_report_requires_attention'
        return 'claimable_failed_handoff' if actor == 'claude' else 'failed_reserved_for_Claude'
    if status == 'done':
        return 'done_this_occurrence'
    if status in ('started', 'claimed', 'handoff_claimed'):
        end = row.get('leaseUntil')
        if end:
            try:
                if datetime.fromisoformat(end.replace('Z', '+00:00')) <= now:
                    if row.get('owner')=='claude' and row.get('handoffAttempt'):return 'expired_Claude_recovery_requires_attention'
                    return 'claimable_expired_handoff' if actor == 'claude' else 'expired_reserved_for_Claude'
            except ValueError:
                pass
        return 'working_' + row.get('owner', 'claude')
    return 'claimable'


def append_row(document, row):
    if isinstance(document, list):
        document.append(row)
    elif isinstance(document.get('days', {}).get(row['date']), list):
        document['days'][row['date']].append(row)
    else:
        document.setdefault('events', []).append(row)


def claim_occurrence(path, job, day, actor, shift=None, slot=None, run_id=None, now=None, lease_seconds=420,routing=None,gate_context=None):
    if actor not in ('pc-codex', 'claude') or not 1 <= lease_seconds <= 900:
        raise ValueError('invalid_claim_actor_or_budget')
    now = now or datetime.now(timezone.utc)
    key = occurrence(job, day, shift, slot, now)
    run_id = run_id or uuid.uuid4().hex
    def merge(document):
        if actor=='claude' and not job.startswith('pc-handoff:') and delegation(document,key,now,routing)=='delegated_awaiting_PC':
            return {'claimed':False,'reason':'delegated_awaiting_PC','occurrence':key}
        if actor=='pc-codex':
            for old in all_events(document):
                if old.get('status') not in ('started','claimed','handoff_claimed') or old.get('occurrence') or not old.get('job'):
                    continue
                name=canonical(old['job'])
                if name!=canonical(job):continue
                old_day=old.get('date')
                try:old_day=old_day or datetime.fromisoformat(old['at'].replace('Z','+00:00')).astimezone(PT).date().isoformat()
                except (KeyError,ValueError,TypeError):pass
                ambiguous=row_occurrence(old) is None or (len(SLOTS.get(name,{}))>1 and old.get('shift') not in SLOTS[name] and old['job']==name)
                if ambiguous and old_day in (None,day):
                    peers=[r for r in all_events(document) if r.get('job')==old['job'] and r.get('shift')==old.get('shift') and r.get('date')==old.get('date')]
                    def order(r):
                        try:return datetime.fromisoformat(r['at'].replace('Z','+00:00')).timestamp()
                        except (KeyError,ValueError,TypeError):return 0
                    newest=max(enumerate(peers),key=lambda pair:(order(pair[1]),pair[0]))[1]
                    if newest.get('status') in ('done','failed','handoff'):continue
                    return {'claimed':False,'reason':'working_unknown_legacy_occurrence','occurrence':key}
        previous = latest(document, key)
        state = disposition(document, key, actor, now)
        if previous and previous.get('claimId') == run_id and previous.get('owner') == actor and state.startswith('working_'):
            return {'claimed': True, 'idempotent': True, 'claimId': run_id, 'occurrence': key}
        if not state.startswith('claimable'):
            return {'claimed': False, 'reason': state, 'occurrence': key}
        if state == 'claimable_expired_handoff':
            append_row(document, {'job': canonical(job), 'date': day, 'shift': 'pc-codex', 'seat': 'pc-codex',
                'at': now.isoformat(), 'status': 'failed', 'occurrence': key,
                'claimId': previous.get('claimId'), 'reason': 'bounded_lease_expired_write_authority_revoked'})
        row = {'job': canonical(job), 'date': now.astimezone(PT).date().isoformat(),
            'scheduledDate': key.split('|')[0], 'shift': 'pc-codex' if actor == 'pc-codex' else shift,
            'seat': actor, 'owner': actor, 'at': now.isoformat(), 'status': 'started',
            'occurrence': key, 'claimId': run_id, 'runId': run_id,
            'handoffAttempt': actor=='claude' and (state!='claimable' or job.startswith('pc-handoff:')),
            'leaseUntil': (now + timedelta(seconds=lease_seconds)).isoformat(),
            'reason': 'failed_job_Claude_handoff_claim' if state != 'claimable' else 'first_claim'}
        if gate_context and isinstance(gate_context.get('gateInput28'),dict):row['gateInput28']=copy.deepcopy(gate_context['gateInput28'])
        append_row(document, row)
        return {'claimed': True, 'claimId': run_id, 'occurrence': key, 'leaseUntil': row['leaseUntil']}
    return update(path, merge)


def finish_occurrence(path, claim, actor, status, reason='', now=None, live_verified=False,publication_recovery=None,source_audit=None,quiet_lines=None):
    if status not in ('done', 'failed'):
        raise ValueError('invalid_terminal_status')
    now = now or datetime.now(timezone.utc)
    def merge(document):
        prior = latest(document, claim['occurrence'])
        if not prior or prior.get('claimId') != claim['claimId'] or prior.get('owner') != actor or not disposition(document, claim['occurrence'], actor, now).startswith('working_'):
            raise ValueError('claim_lost_expired_or_already_terminal')
        row = {**prior, 'at': now.isoformat(), 'status': status, 'reason': reason.replace('\n', ' ')[:300],
               'liveVerified': bool(live_verified and status=='done' and actor=='pc-codex')}
        if publication_recovery:row['publicationRecovery']=publication_recovery
        if source_audit is not None:row['sourceAudit']=source_audit
        if quiet_lines is not None:row['quietLines']=quiet_lines
        append_row(document, row)
        if status == 'failed' and actor=='pc-codex':
            append_row(document, {**row, 'status': 'handoff', 'handoffTo': 'claude', 'retryPolicy': 'next_Claude_first_claim_only'})
        return row
    return update(path, merge)


def authorize_write(document, claim, actor, now=None):
    row = latest(document, claim['occurrence'])
    if not row or row.get('claimId') != claim['claimId'] or row.get('owner') != actor or not disposition(document, claim['occurrence'], actor, now).startswith('working_'):
        raise ValueError('no_current_write_claim')
    return True


def routing_entry(routing,name):
    entry=(routing or {}).get('jobs',{}).get(name,{})
    if entry.get('enabled') is True and entry.get('certified') is True and re.fullmatch(r'[a-fA-F0-9]{64}',entry.get('proofSha256','')):
        return entry
    return None


def due_at(key):
    day,name,slot=key.split('|')
    return datetime.fromisoformat(day+'T'+slot).replace(tzinfo=PT)


def delegation(document,key,reference,routing=None):
    """Routing reservation is computed, NEVER an invented started/claim row."""
    name=key.split('|')[1];entry=routing_entry(routing,name)
    if not entry or latest(document,key) is not None:return None
    try:
        due=due_at(key);enabled=datetime.fromisoformat(entry['enabledAt'].replace('Z','+00:00'))
        if due<enabled or reference<enabled:return None
        if name!='ideas-judgment-r27' and due.weekday()>=5:return None
        grace=int(entry.get('graceSeconds',300))
        if not 30<=grace<=1800:return None
        return 'delegated_awaiting_PC' if reference<due+timedelta(seconds=grace) else 'PC_missed_start_recovery_due'
    except (ValueError,KeyError,TypeError):return None


def remaining_jobs(plan, document, shift,routing=None):
    reference = datetime.fromisoformat(plan['checked_at']).astimezone(PT)
    pending = pending_handoffs(document, reference,routing)
    recovery_keys={p[len('pc-handoff:'):] for p in pending}
    for job in plan['jobs']:
        if job['shift'] != shift or not job['has_work']:
            continue
        key = occurrence(job['job'], plan['date'], shift=shift, at=reference)
        if key in recovery_keys or delegation(document,key,reference,routing)=='delegated_awaiting_PC':continue
        if disposition(document, key, 'claude', reference).startswith('claimable'):
            pending.append(job['job'])
    return pending


def pending_handoffs(document, reference=None,routing=None):
    """Carry a failed PC occurrence into the NEXT existing Claude shift.

    The unique recovery label preserves the original slot/date. Claiming it removes
    it from this list immediately; a later Claude failure is reported as failed,
    not automatically refired by the PC. No new scheduled Claude task is created.
    """
    reference = reference or datetime.now(timezone.utc)
    keys = {row['occurrence'] for row in all_events(document) if row.get('occurrence')}
    ready = []
    for key in sorted(keys):
        row = latest(document, key)
        if row.get('owner') == 'pc-codex' and disposition(document, key, 'claude', reference).startswith('claimable'):
            ready.append('pc-handoff:' + key)
    # Observe missed starts after grace without fabricating a PC execution row.
    for name in SLOTS:
        entry=routing_entry(routing,name)
        if not entry:continue
        try:day=datetime.fromisoformat(entry['enabledAt'].replace('Z','+00:00')).astimezone(PT).date()
        except (KeyError,ValueError,TypeError):continue
        while day<=reference.astimezone(PT).date():
            for slot in SLOTS[name].values():
                key=occurrence(name,day.isoformat(),slot=slot)
                if delegation(document,key,reference,routing)=='PC_missed_start_recovery_due':ready.append('pc-handoff:'+key)
            day+=timedelta(days=1)
    return sorted(set(ready))
