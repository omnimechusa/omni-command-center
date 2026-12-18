"""Append-only events; PT dates and explicit failure handoff, no history removal."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from storage import update

PT = ZoneInfo('America/Los_Angeles')


def event(job, status, run_id, reason='', now=None, **extra):
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError('aware_timestamp_required')
    return {'job': job, 'shift': 'pc-codex', 'seat': 'pc-codex', 'status': status,
            'at': now.isoformat(), 'date': now.astimezone(PT).date().isoformat(),
            'runId': run_id, 'reason': reason.replace('\n', ' ')[:300], **extra}


def append(path, row):
    def merge(value):
        if isinstance(value, list):
            value.append(row)
        elif isinstance(value, dict):
            events = value.setdefault('events', [])
            if not isinstance(events, list):
                raise ValueError('journal_events_schema_conflict')
            events.append(row)
        else:
            raise ValueError('journal_root_schema_conflict')
    update(path, merge)


def eligibility(events, job, day, slot=None):
    """Required consumer contract. Existing Claude procedures do NOT use it yet.

    Append handoff without erasing failed/started entries. A consumer must atomically
    claim handoffId using this protocol before executing it. No automatic refire.
    """
    rows = [r for r in events if r.get('job') == job and r.get('date') == day
            and (slot is None or r.get('slot') == slot)]
    if not rows:
        return 'unclaimed'
    last = rows[-1]
    if last['status'] == 'handoff':
        return 'claude_handoff_pending'
    if last['status'] == 'handoff_claimed':
        return 'claude_claimed_no_replay'
    return 'suppressed_no_replay'


def handoff(path, job, run_id, reason, now=None):
    row = event(job, 'handoff', run_id, reason, now, handoffId=run_id,
                requiresConsumerUpgrade=True, retryPolicy='no_automatic_replay',
                recoveryJob=job + ':handoff:' + run_id)
    append(path, row)
    return row


def claim_handoff(path, job, day, handoff_id, claimant, now=None):
    def merge(value):
        rows = value if isinstance(value, list) else value.get('events', [])
        relevant = [r for r in rows if r.get('job') == job and r.get('date') == day]
        if not relevant or relevant[-1].get('status') != 'handoff' or relevant[-1].get('handoffId') != handoff_id:
            raise ValueError('handoff_not_available')
        row = event(job, 'handoff_claimed', handoff_id, 'Claimed once by recovery consumer', now,
                    handoffId=handoff_id, claimant=claimant)
        rows.append(row)
        return row
    return update(path, merge)
