"""RemoteTrigger metadata adapter; no authentication, model or mutation calls.

Host read/verify functions must come from its normal live MCP client. Saved JSON
is useful for diagnosis only, never an authentication/scope attestation. Native
session status and timestamps are deliberately not routine execution fields.
"""
from dataclasses import dataclass
import json
from routine_history28 import HistoryError, ProviderPage, ReadOnlyProvider


@dataclass(frozen=True)
class NativePage:
    output: dict
    receipt: object


def native_body(output):
    if not isinstance(output, dict) or output.get('status') != 200 or type(output.get('status')) is not int:
        raise HistoryError('native_read_http_or_envelope_invalid')
    try:
        body = json.loads(output['json'])
    except (ValueError, KeyError, TypeError):
        raise HistoryError('native_read_json_invalid') from None
    if not isinstance(body, dict) or not isinstance(body.get('data'), list):
        raise HistoryError('native_read_data_invalid')
    return body


def pagination(body, action):
    if action not in {'list', 'list_runs'}:
        raise HistoryError('native_read_action_not_allowed')
    if 'next_cursor' not in body:
        raise HistoryError('native_cursor_missing')
    cursor = body['next_cursor']
    if cursor is not None and (not isinstance(cursor, str) or not cursor):
        raise HistoryError('native_cursor_invalid')
    # Actual list_runs omits has_more; its explicit null cursor exhausts the page.
    more = body.get('has_more', cursor is not None) if action == 'list_runs' else body.get('has_more')
    if type(more) is not bool or more != (cursor is not None):
        raise HistoryError('native_pagination_inconsistent')
    return more, cursor


def last_run(row):
    if row is None:
        return None
    if not isinstance(row, dict) or not isinstance(row.get('session_id'), str):
        raise HistoryError('native_last_run_invalid')
    required = {'status', 'fired_at', 'finished_at', 'failure_reason'}
    if not required <= row.keys():
        raise HistoryError('native_last_run_fields_missing')
    status = row['status']
    if isinstance(status, str) and status.startswith('ROUTINE_RUN_STATUS_'):
        status = status[len('ROUTINE_RUN_STATUS_'):]
    # UNSPECIFIED is not a reported failure/success; preserve it as unknown.
    if status == 'UNSPECIFIED':
        status = None
    reason = row['failure_reason']
    if reason == 'ROUTINE_RUN_FAILURE_REASON_UNSPECIFIED':
        reason = None
    return {'id': row['session_id'], 'status': status, 'fired_at': row['fired_at'],
        'finished_at': row['finished_at'], 'failure_reason': reason}


def task_metadata(row):
    if not isinstance(row, dict) or not {'id','name','enabled'} <= row.keys() or type(row['enabled']) is not bool:
        raise HistoryError('native_task_metadata_invalid')
    # Never infer "never ran" from null last_run/empty session listing.
    return {'id': row['id'], 'name': row['name'], 'enabled': row['enabled'],
        'last_run': last_run(row.get('last_run'))}


def session_metadata(row, task):
    if not isinstance(row, dict) or not isinstance(row.get('id'), str):
        raise HistoryError('native_session_metadata_invalid')
    latest = task.get('last_run')
    if latest is not None and latest['id'] == row['id']:
        return dict(latest)
    # "active", created_at and last_event_at describe a retained session, not
    # routine SUCCEEDED/fired_at/finished_at. No duration or success invention.
    return {'id': row['id'], 'status': None, 'fired_at': None,
        'finished_at': None, 'failure_reason': None}


class NativeRoutineAdapter:
    """Bind host-authenticated native reads to the existing sealed audit pipeline.

    read(action=..., cursor=..., trigger_id=...) -> NativePage. verify is the
    trusted host verifier from ReadOnlyProvider's contract, not a payload flag.
    Surface coverage must be established by the host; an unspecified surface
    does not establish unified Chat/Cowork/Code completeness.
    """
    def __init__(self, read, verify, *, principal, expected_principal, surfaces_verified=False):
        self.read, self.verify = read, verify
        self.principal, self.expected = principal, expected_principal
        self.surfaces_verified = surfaces_verified
        self.tasks, self.seen = {}, {}

    def scope(self):
        if not self.expected or not isinstance(self.principal,str) or self.principal.casefold() != self.expected.casefold():
            raise HistoryError('native_account_scope_mismatch')
        if self.surfaces_verified is not True:
            raise HistoryError('native_unified_surface_scope_unverified')

    def page(self, action, cursor, task_id=None):
        self.scope()
        if action not in {'list','list_runs'}:
            raise HistoryError('native_read_action_not_allowed')
        args = {'action': action}
        if cursor is not None:
            args['cursor'] = cursor
        if task_id is not None:
            args['trigger_id'] = task_id
        native = self.read(**args)
        if not isinstance(native, NativePage):
            raise HistoryError('native_host_read_required')
        body = native_body(native.output)
        more, following = pagination(body, action)
        if action == 'list':
            rows = [task_metadata(row) for row in body['data']]
        else:
            if task_id not in self.tasks:
                raise HistoryError('native_history_task_unknown')
            rows = [session_metadata(row, self.tasks[task_id]) for row in body['data']]
        key = (action, task_id)
        if cursor is None:
            self.seen[key] = set()
        seen = self.seen.setdefault(key,set())
        for row in rows:
            identity = row['id']
            if not isinstance(identity,str) or not identity or identity in seen:
                raise HistoryError('native_listing_id_missing_or_repeated')
            seen.add(identity)
            if action == 'list':
                self.tasks[identity] = row
        if action == 'list':
            rows = [row for row in rows if row['enabled']]
        return ProviderPage({'items': rows, 'has_more': more, 'next_cursor': following}, native.receipt)

    def triggers(self, *, cursor, enabled, metadata_only):
        if enabled is not True or metadata_only is not True:
            raise HistoryError('native_metadata_only_required')
        return self.page('list',cursor)

    def runs(self, *, task_id, cursor, since, until, metadata_only):
        if metadata_only is not True:
            raise HistoryError('native_metadata_only_required')
        # Native API has no documented time filter. Read every page, preserving
        # every unknown observation; policy applies its own real timestamps.
        return self.page('list_runs',cursor,task_id)

    def provider(self):
        return ReadOnlyProvider(self.triggers,self.runs,self.verify)
