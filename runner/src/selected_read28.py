"""Installed GET-only selected-drive source helper; stdout contains source bytes.

Uses the deployed common certificate signer, never the mutable source worktree.
"""
import logging
import sys
from urllib.parse import quote

DRIVE='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
PREFIX='Open Construction Projects/Claude outputs/'


def selected_read(path,token_provider=None,session=None):
    # Preserve the existing provision28.selected_read path contract exactly.
    if not isinstance(path,str) or not path.startswith(PREFIX) or any(x in path for x in ['..','\\','?','#']):
        raise ValueError('selected_source_outside_approved_root')
    if token_provider is None:
        from graph_journal_auth28 import graph_token
        token_provider=lambda:graph_token()['access_token']
    if session is None:
        import requests
        session=requests
    url='https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/root:/'+quote(path,safe='/')+':/content'
    result=session.get(url,headers={'Authorization':'Bearer '+token_provider()},timeout=90)
    if not result.ok:raise RuntimeError('selected_source_GET_HTTP_'+str(result.status_code))
    return result.content


if __name__=='__main__':
    logging.disable(logging.CRITICAL)
    try:
        if len(sys.argv)!=2:raise ValueError('one_source_path_required')
        sys.stdout.buffer.write(selected_read(sys.argv[1]))
    except Exception:
        sys.stderr.write('selected_source_GET_unavailable\n')
        raise SystemExit(2)
