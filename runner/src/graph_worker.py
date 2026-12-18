"""Existing PC Graph auth, GET only. Host process, never loaded into Codex.

No interactive login/new credentials. Existing auth owns its normal locked
OAuth refresh/cache maintenance under the same account/grant. No token escapes
this host process. This is routine transport maintenance, not credential setup.
"""
import json
from pathlib import Path
import sys
import re

sys.dont_write_bytecode = True
from policy import graph_get_allowed, Blocked


def main():
    path = sys.argv[1]
    graph_get_allowed('GET', path)
    sys.path.insert(0, 'C:/OmniAgent/common')
    import mailgraph
    # Keep runner logging inside its root. Do not mutate the installed module.
    mailgraph.trial_record = lambda *a, **k: None
    with mailgraph.open_graph(dry_run=True) as client:
        value = client.request('GET', path)
    # Windows pipe defaults can be cp1252; mail bodies contain Unicode/emoji.
    # The host decoder already expects UTF-8. Do not fail a successful Graph GET
    # while serializing its result to the private host pipe.
    sys.stdout.buffer.write(json.dumps(value, ensure_ascii=False).encode('utf-8'))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # Never emit request headers, token values, auth stdout or service bodies.
        message=str(error)
        hit=re.search(r'HTTP\s+(\d{3})',message)
        reason=('Graph_HTTP_'+hit.group(1)) if hit else (
            'existing_account_requires_owner_sign_in' if type(error).__name__=='LoginRequired' else
            'shared_mail_lock_timeout' if 'lock' in message.lower() and 'tim' in message.lower() else
            'Graph_connection_failed' if 'connection failed' in message.lower() else
            'existing_identity_or_cache_transport_error' if 'cache' in message.lower() or 'identity' in message.lower() else
            'host_GET_transport_failed')
        sys.stderr.write(json.dumps({'exceptionClass':type(error).__name__,'reason':reason}))
        raise SystemExit(2)
