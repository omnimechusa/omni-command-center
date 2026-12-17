"""The model proposes JSON only. The Python controller owns all effects."""
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit
from storage import digest, encoded


class Blocked(RuntimeError):
    pass


def inside(root, relative):
    root = Path(root).resolve()
    if '\\' in relative or ':' in relative or any(x in ('', '.', '..') for x in relative.split('/')):
        raise Blocked('unsafe_relative_path')
    target = (root / relative).resolve()
    if not target.is_relative_to(root):
        raise Blocked('path_outside_authorized_root')
    # resolve() also follows directory junctions/symlinks before checking containment.
    return target


def graph_get_allowed(method, url):
    if method.upper() != 'GET':
        raise Blocked('runner_graph_is_read_only')
    parsed = urlsplit(url)
    if parsed.netloc:
        if parsed.scheme != 'https' or parsed.netloc != 'graph.microsoft.com' or not parsed.path.startswith('/v1.0/'):
            raise Blocked('unexpected_graph_host')
        path = parsed.path[5:]
    else:
        path = parsed.path
    path = unquote(path)
    if not re.fullmatch(r'/(?:me|users/(?:tcm|engineering|lucas\.barker)@omnimechusa\.com)/(?:messages|mailFolders|todo/lists|calendarView)(?:/[^?#]*)?', path, re.I):
        raise Blocked('graph_route_not_in_runner_get_allowlist')
    if any(x in path.lower().split('/') for x in ('send', 'sendmail', 'reply', 'replyall', 'forward', 'move', '..')):
        raise Blocked('forbidden_graph_operation')
    return url


def proposal_changes(job, proposal, documents):
    if proposal.get('status') not in ('done', 'failed') or not isinstance(proposal.get('complete'), bool):
        raise Blocked('invalid_model_result')
    changes = proposal.get('changes', [])
    if not isinstance(changes, list):
        raise Blocked('invalid_change_list')
    if proposal['status'] != 'done' or not proposal['complete']:
        if changes:
            raise Blocked('incomplete_result_cannot_publish')
        return {}
    outputs = {}
    for change in changes:
        path = change['path']
        if path not in job['outputs']:
            raise Blocked('output_not_owned_by_job')
        original = documents.get(path)
        if original is None or digest(encoded(original)) != change['expectedSha256']:
            raise Blocked('output_changed_or_not_read')
        # Only record merges: no whole-file replacement, deletion, or arbitrary actions.
        if not isinstance(original, dict) or not isinstance(original.get('docs'), dict):
            raise Blocked('output_requires_specialized_adapter')
        if set(change) != {'path', 'recordId', 'expectedSha256', 'patch'} or not isinstance(change['patch'], dict):
            raise Blocked('invalid_record_merge')
        target = outputs.setdefault(path, json.loads(json.dumps(original)))
        key = change['recordId']
        if not isinstance(key, str) or not key or any(c in key for c in ('\n', '\r', '\x00')):
            raise Blocked('invalid_record_id')
        target['docs'][key] = {**target['docs'].get(key, {}), **change['patch']}
    return outputs


class PCGraph:
    """Adapter for main's existing-auth broker, never handles a token/cache itself.

    provider is the existing PC Graph client's request method. Main owns auth and
    its cache/lock/logging; this adapter refuses all writes before that boundary.
    Hub mode must supply the same GET-only interface after main deploys it.
    """
    def __init__(self, provider=None):
        self.provider = provider

    def get(self, path):
        graph_get_allowed('GET', path)
        if self.provider is None:
            raise Blocked('existing_pc_graph_broker_not_wired_by_infrastructure_owner')
        return self.provider('GET', path)
