"""Read-only history collection and exact To Do BROKE CHECK math.

Trust boundary: a host-configured normal client verifies its own authenticated,
supported metadata reads out of band. Payload flags, saved JSON and model text
cannot attest a read. This module has no auth, network, CLI, mutation or publisher.
No production provider is configured here; fixture reads are never live proof.
"""
from dataclasses import dataclass, field
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
import re
from zoneinfo import ZoneInfo

PT = ZoneInfo('America/Los_Angeles')
UTC = timezone.utc
_COLLECTED = object()
_ANALYZED = object()
ALLOWED_SOURCE_KINDS = {'configured-claude-native-client', 'documented-claude-history-api'}


class HistoryError(ValueError):
    """Stable error codes only; never include raw payloads or auth material."""


def _time(value):
    if not isinstance(value, str):
        raise HistoryError('timestamp_missing_or_invalid')
    try:
        result = datetime.fromisoformat(value.replace('Z', '+00:00'))
        if result.utcoffset() is None:
            raise ValueError()
        return result.astimezone(UTC)
    except (ValueError, OverflowError):
        raise HistoryError('timestamp_missing_or_invalid') from None


def _now(value):
    if callable(value):
        value = value()
    if not isinstance(value, datetime) or value.utcoffset() is None:
        raise HistoryError('audit_clock_requires_timezone')
    return value.astimezone(UTC)


def _digest(value):
    try:
        return sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()).hexdigest()
    except (TypeError, ValueError):
        raise HistoryError('metadata_not_json') from None


def _text(value):
    text = str(value or '').replace('\r', ' ').replace('\n', ' ')[:1000]
    return re.sub(r'(?i)(?:Bearer\s+\S+|sk-ant-\S+|sessionKey\s*=\s*\S+|[?&]sig=\S+|(?:access_token|refresh_token|token|password|client_secret)\s*[:=]\s*\S+)', '[redacted]', text)


def _id(value):
    return isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,159}', value) is not None


@dataclass(frozen=True)
class AuditPolicy:
    procedure_sha256: str
    lookback_hours: int
    short_seconds: int
    consecutive_days: int
    # Transport freshness, not a threshold invented for the BROKE CHECK.
    max_source_age_seconds: int = 1800


def policy_from_procedure(text, max_source_age_seconds=1800):
    if not isinstance(text, str) or '4. BROKE CHECK:' not in text:
        raise HistoryError('procedure_broke_check_missing')
    section = text.split('4. BROKE CHECK:', 1)[1].split('5. QUIET RULE:', 1)[0]
    hours = re.findall(r'last\s+(\d+)\s+hours', section, re.I)
    seconds = re.search(r'LESS THAN\s+(\d+)\s+SECONDS', section, re.I)
    days = re.search(r'for\s+(\d+)\s+or more days running', section, re.I)
    if not hours or len(set(hours)) != 1 or not seconds or not days:
        raise HistoryError('procedure_thresholds_ambiguous')
    values = [int(hours[0]), int(seconds[1]), int(days[1])]
    if any(v <= 0 for v in values) or not isinstance(max_source_age_seconds, int) or max_source_age_seconds <= 0:
        raise HistoryError('procedure_thresholds_invalid')
    return AuditPolicy(sha256(text.encode()).hexdigest(), *values, max_source_age_seconds)


@dataclass(frozen=True)
class ReadAttestation:
    """Returned ONLY by a trusted host verifier, never parsed from a data page."""
    source_kind: str
    source_id: str
    principal: str
    operation: str
    cursor: object
    task_id: object
    payload_sha256: str
    read_at: str
    authenticated: bool
    supported: bool
    live: bool
    request_sha256: str


@dataclass(frozen=True)
class ProviderPage:
    payload: dict
    receipt: object  # opaque; neither retained nor serialized by this module


@dataclass(frozen=True)
class ReadOnlyProvider:
    """Inject only these existing-client read functions and its host verifier.

    list_triggers(cursor=..., enabled=True, metadata_only=True)
    list_runs(task_id=..., cursor=..., since=..., until=..., metadata_only=True)
    verify_read(receipt, operation=..., cursor=..., task_id=..., payload_sha256=..., request_sha256=...)

    Canonical pages have items[], has_more (bool), next_cursor (str/null), and
    optional total_count. Native binding must explicitly normalize the actual
    pagination contract; absent/partial cursors never imply exhaustion.
    """
    list_triggers: object
    list_runs: object
    verify_read: object


@dataclass(frozen=True)
class CollectedHistory:
    tasks: tuple
    runs: dict
    provenance: tuple
    complete: bool
    live_verified: bool
    errors: tuple
    metadata_sha256: str
    _seal: object = field(repr=False, compare=False)


@dataclass(frozen=True)
class HistoryAudit:
    certified: bool
    source_verified: bool
    enumeration_complete: bool
    healthy: object
    findings: tuple
    unknowns: tuple
    never_run: tuple
    journal_lines: tuple
    counts: dict
    policy: object
    errors: tuple
    _seal: object = field(repr=False, compare=False)
    provenance: tuple = ()

    def as_dict(self):
        return deepcopy({'certified': self.certified, 'sourceVerified': self.source_verified,
            'enumerationComplete': self.enumeration_complete, 'healthy': self.healthy,
            'findings': list(self.findings), 'unknowns': list(self.unknowns),
            'neverRun': list(self.never_run), 'journalLines': list(self.journal_lines),
            'counts': dict(self.counts), 'errors': list(self.errors),
            'provenance': list(self.provenance),
            'policy': vars(self.policy) if self.policy else None})


def is_verified_audit(value):
    return isinstance(value, HistoryAudit) and value._seal is _ANALYZED and value.certified is True


def audit_diagnostics(value):
    if isinstance(value, HistoryAudit) and value._seal is _ANALYZED:
        return value.as_dict()
    return {'certified': False, 'errors': ['untrusted_serialized_audit']}


def collect_history(provider, *, now, policy, max_pages=1000):
    clock = now
    now = _now(clock)
    if type(max_pages) is not int or max_pages <= 0:
        raise HistoryError('provider_page_limit_invalid')
    tasks, runs, provenance, errors = [], {}, [], []
    identity = None
    live_verified = True
    if not isinstance(provider, ReadOnlyProvider) or not all(callable(f) for f in (provider.list_triggers, provider.list_runs, provider.verify_read)):
        return CollectedHistory((), {}, (), False, False, ('supported_read_provider_unavailable',),
            _digest({'tasks': [], 'runs': {}, 'provenance': []}), _COLLECTED)

    def pages(operation, task_id=None):
        nonlocal identity, live_verified
        cursor, seen, found, total = None, set(), [], None
        for _ in range(max_pages):
            kwargs = {'cursor': cursor, 'metadata_only': True}
            if operation == 'list_triggers':
                page = provider.list_triggers(enabled=True, **kwargs)
            else:
                # Three Pacific calendar days, inclusive, for gate-streak math.
                start = datetime.combine(now.astimezone(PT).date() - timedelta(days=policy.consecutive_days), datetime.min.time(), PT)
                page = provider.list_runs(task_id=task_id, since=start.astimezone(UTC).isoformat(), until=now.isoformat(), **kwargs)
            if not isinstance(page, ProviderPage) or not isinstance(page.payload, dict):
                raise HistoryError('provider_page_shape')
            payload = page.payload
            digest = _digest(payload)
            request_digest = _digest({'operation': operation, 'taskId': task_id,
                'args': {**kwargs, **({'enabled': True} if operation == 'list_triggers' else {
                    'since': start.astimezone(UTC).isoformat(), 'until': now.isoformat()})}})
            att = provider.verify_read(page.receipt, operation=operation, cursor=cursor, task_id=task_id,
                payload_sha256=digest, request_sha256=request_digest)
            if not isinstance(att, ReadAttestation):
                raise HistoryError('provider_receipt_not_verified')
            if (att.source_kind not in ALLOWED_SOURCE_KINDS or not att.source_id or not att.principal
                or att.authenticated is not True or att.supported is not True or att.operation != operation
                or att.cursor != cursor or att.task_id != task_id or att.payload_sha256 != digest
                or att.request_sha256 != request_digest):
                raise HistoryError('provider_provenance_mismatch')
            at = _time(att.read_at)
            verified_at = _now(clock)
            if at > verified_at or verified_at-at > timedelta(seconds=policy.max_source_age_seconds):
                raise HistoryError('provider_read_stale_or_future')
            who = (att.source_kind, att.source_id, att.principal)
            if identity is not None and who != identity:
                raise HistoryError('provider_identity_changed')
            identity = who
            live_verified = live_verified and att.live is True
            if set(payload) - {'items', 'has_more', 'next_cursor', 'total_count'} or not isinstance(payload.get('items'), list):
                raise HistoryError('provider_metadata_contract')
            if type(payload.get('has_more')) is not bool or 'next_cursor' not in payload:
                raise HistoryError('provider_pagination_contract')
            next_cursor = payload['next_cursor']
            if payload['has_more']:
                if not isinstance(next_cursor, str) or not next_cursor or next_cursor in seen:
                    raise HistoryError('provider_cursor_missing_or_repeated')
            elif next_cursor is not None:
                raise HistoryError('provider_cursor_after_exhaustion')
            if 'total_count' in payload:
                count = payload['total_count']
                if type(count) is not int or count < 0 or total is not None and total != count:
                    raise HistoryError('provider_total_inconsistent')
                total = count
            found.extend(payload['items'])
            provenance.append({'operation': operation, 'taskId': task_id, 'sourceKind': att.source_kind,
                'sourceId': att.source_id, 'principalSHA256': sha256(att.principal.encode()).hexdigest(),
                'cursorSHA256': sha256(cursor.encode()).hexdigest() if cursor is not None else None,
                'requestSHA256': request_digest, 'payloadSHA256': digest, 'readAt': att.read_at, 'live': att.live is True})
            if not payload['has_more']:
                if total is not None and len(found) != total:
                    raise HistoryError('provider_total_truncated')
                return found
            seen.add(next_cursor)
            cursor = next_cursor
        raise HistoryError('provider_page_limit')

    try:
        tasks = pages('list_triggers')
        ids = set()
        for task in tasks:
            if (not isinstance(task, dict) or set(task)-{'id', 'name', 'enabled', 'last_run', 'last_run_state', 'gate_may_skip'}
                or not {'id', 'name', 'enabled', 'last_run'} <= set(task)
                or not _id(task['id']) or task['id'] in ids
                or not isinstance(task['name'], str) or not task['name'] or task['enabled'] is not True):
                raise HistoryError('enabled_task_metadata_invalid_or_duplicate')
            ids.add(task['id'])
        for task in tasks:
            runs[task['id']] = pages('list_runs', task['id'])
    except HistoryError as error:
        errors.append(str(error))
    except Exception:
        errors.append('provider_read_failed')
    return CollectedHistory(tuple(tasks), runs, tuple(provenance), not errors, live_verified and bool(provenance) and not errors, tuple(errors),
        _digest({'tasks': tasks, 'runs': runs, 'provenance': provenance}), _COLLECTED)


def analyze_history(collection, *, now, policy):
    now = _now(now)
    findings, unknowns, never, journal, errors = [], [], [], [], []
    valid = isinstance(collection, CollectedHistory) and collection._seal is _COLLECTED
    if not valid:
        return HistoryAudit(False, False, False, None, (), (), (), (), {}, policy, ('untrusted_history_input',), _ANALYZED)
    errors.extend(collection.errors)
    if _digest({'tasks': collection.tasks, 'runs': collection.runs, 'provenance': collection.provenance}) != collection.metadata_sha256:
        errors.append('collected_metadata_changed')
    for proof in collection.provenance:
        at = _time(proof['readAt'])
        if at > now or now-at > timedelta(seconds=policy.max_source_age_seconds):
            errors.append('analysis_source_stale_or_future')
    if not collection.complete or errors:
        return HistoryAudit(False, False, False, None, (), (), (), (),
            {'enabledTasks': len(collection.tasks), 'pagesRead': len(collection.provenance)}, policy, tuple(errors), _ANALYZED)
    recent = now - timedelta(hours=policy.lookback_hours)
    short_count = failed_count = 0

    def run_values(run):
        if (not isinstance(run, dict) or set(run)-{'id', 'status', 'fired_at', 'finished_at', 'failure_reason'}
            or not {'id', 'status', 'fired_at', 'finished_at', 'failure_reason'} <= set(run)
            or not _id(run['id'])):
            raise HistoryError('run_metadata_shape')
        if run['failure_reason'] is not None and not isinstance(run['failure_reason'], str):
            raise HistoryError('failure_reason_metadata_shape')
        if run['status'] is not None and (not isinstance(run['status'], str) or not run['status'].strip()):
            raise HistoryError('run_status_invalid')
        start = _time(run['fired_at']) if run['fired_at'] is not None else None
        end = _time(run['finished_at']) if run['finished_at'] is not None else None
        if start and start > now or end and end > now or start and end and end < start:
            raise HistoryError('run_future_or_negative_duration')
        return start, end, (end-start).total_seconds() if start and end else None

    for task in collection.tasks:
        task_id, name = task.get('id'), _text(task.get('name'))
        try:
            state = task.get('last_run_state', 'known' if task.get('last_run') is not None else 'unknown')
            if state not in {'known', 'never', 'unknown'} or task.get('gate_may_skip') is not None and type(task['gate_may_skip']) is not bool:
                raise HistoryError('task_run_state_invalid')
            history = collection.runs.get(task_id)
            if history is None:
                raise HistoryError('task_history_incomplete')
            seen, parsed, days = set(), [], {}
            for run in history:
                start, end, duration = run_values(run)
                if run['id'] in seen:
                    raise HistoryError('duplicate_run_id')
                seen.add(run['id'])
                parsed.append((run, start, end, duration))
                if start is None or end is None:
                    unknowns.append({'taskId': task_id, 'runId': run['id'], 'reason': 'history_run_start_or_finish_unknown'})
                if start:
                    days.setdefault(start.astimezone(PT).date(), []).append(duration)
            last = task.get('last_run')
            if state == 'never':
                if last is not None or history:
                    raise HistoryError('never_run_conflicts_with_history')
                never.append({'taskId': task_id, 'name': name, 'reason': 'never_run_reported_by_provider'})
                continue
            if state == 'unknown' or last is None:
                unknowns.append({'taskId': task_id, 'reason': 'last_run_unknown'})
                continue
            start, end, duration = run_values(last)
            if start is None:
                unknowns.append({'taskId': task_id, 'reason': 'last_run_start_unknown'})
                continue
            if any(at and at > start for _, at, _, _ in parsed):
                raise HistoryError('last_run_not_latest')
            if start < recent:
                continue
            same = [run for run, _, _, _ in parsed if run['id'] == last['id']]
            if len(same) != 1 or same[0] != last:
                raise HistoryError('last_run_missing_or_inconsistent_history')
            status = last['status']
            if status is None:
                unknowns.append({'taskId': task_id, 'reason': 'last_run_status_unknown'})
            elif status != 'SUCCEEDED':
                failed_count += 1
                reason = _text(last['failure_reason']) or 'status '+_text(status)+'; failure reason unavailable'
                findings.append({'taskId': task_id, 'kind': 'failed', 'line': name+': '+reason})
            if duration is None:
                unknowns.append({'taskId': task_id, 'reason': 'last_run_finish_unknown', 'status': _text(status)})
                continue
            if duration < policy.short_seconds:
                short_count += 1
                streak, day = 0, start.astimezone(PT).date()
                while day in days and all(d is not None and d < policy.short_seconds for d in days[day]):
                    streak += 1
                    day -= timedelta(days=1)
                suffix = ' - dead, not a gate skip' if streak >= policy.consecutive_days else (' (gate?)' if task.get('gate_may_skip') is not False else '')
                label = f'{duration:g}'
                findings.append({'taskId': task_id, 'kind': 'dead_run', 'seconds': duration,
                    'consecutiveShortDays': streak, 'line': f'{name}: ran {label}s - did nothing'+suffix})
            # Stable daily observations, keyed by ACTUAL fired date/run id. Repeated
            # audits of one run cannot count as another day. Caller owns CAS/log IO.
            for day, values in sorted(days.items()):
                short = all(d is not None and d < policy.short_seconds for d in values)
                consecutive, observed_day = 0, day
                while observed_day in days and all(d is not None and d < policy.short_seconds for d in days[observed_day]):
                    consecutive += 1
                    observed_day -= timedelta(days=1)
                day_runs = sorted(run['id'] for run, at, _, _ in parsed if at and at.astimezone(PT).date() == day)
                journal.append('ROUTINE-AUDIT28 '+json.dumps({'taskId': task_id, 'day': day.isoformat(), 'allRunsShort': short,
                    'consecutiveShortDays': consecutive, 'runs': day_runs,
                    'sourceSHA256': _digest([run for run, at, _, _ in parsed if at and at.astimezone(PT).date() == day])}, sort_keys=True))
        except HistoryError as error:
            errors.append({'taskId': task_id, 'reason': str(error)})
    complete = collection.complete and not errors and not unknowns
    certified = collection.live_verified and complete
    healthy = False if findings else (None if unknowns or never or errors else True)
    return HistoryAudit(certified, collection.live_verified, collection.complete, healthy, tuple(findings), tuple(unknowns), tuple(never), tuple(journal),
        {'enabledTasks': len(collection.tasks), 'pagesRead': len(collection.provenance), 'failedTasks': failed_count,
         'shortRunTasks': short_count, 'unknownTasks': len({v['taskId'] for v in unknowns}), 'neverRunTasks': len(never)}, policy, tuple(errors), _ANALYZED, collection.provenance)


def collect_and_audit(provider, procedure_text, *, now, max_source_age_seconds=1800, max_pages=1000):
    policy = policy_from_procedure(procedure_text, max_source_age_seconds)
    return analyze_history(collect_history(provider, now=now, policy=policy, max_pages=max_pages), now=now, policy=policy)


def audit_from_sources(sources, *, procedure=None, now=None):
    """Host seam: actual procedure + typed configured provider, never history JSON.

    Sources is the trusted controller's source object. The optional provider is
    injected in code by that controller, not loaded from a model/config payload.
    Keep its typed result on the same object for publication annotation.
    """
    try:
        text = procedure if procedure is not None else sources.text('gate/procedures/todo-done-check.txt')
        audit = collect_and_audit(getattr(sources, 'routine_history_provider', None), text,
            now=now if now is not None else lambda: datetime.now(UTC))
    except HistoryError as error:
        audit = HistoryAudit(False, False, False, None, (), (), (), (), {}, None, (str(error),), _ANALYZED)
    except Exception:
        audit = HistoryAudit(False, False, False, None, (), (), (), (), {}, None, ('procedure_or_provider_read_unavailable',), _ANALYZED)
    sources.routine_history_audit = audit
    return audit
