"""Scheduled status is file/board first. Email requires explicit opt-in.
At most one explicitly enabled problem email attempt per local day across jobs.
Changed findings remain visible in files and the board without another email. No HTML is left in the watched outbox.
"""
from datetime import datetime
import hashlib
from html import escape
import json
import os
from pathlib import Path
import tempfile

OUTPUT = (Path(os.environ.get('OMNI_SYNC_ROOT') or Path.home() / 'Omni Mechanical Inc' / 'OmniMech - Documents')
          / 'Open Construction Projects' / 'Claude outputs')

def atomic_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, suffix='.tmp', delete=False) as stream:
        temporary=Path(stream.name)
        json.dump(value, stream, indent=2, ensure_ascii=True)
        stream.write('\n')
    try: temporary.replace(path)
    finally: temporary.unlink(missing_ok=True)

def blocked_hash(blocked):
    return hashlib.sha256(json.dumps(blocked,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()).hexdigest()

DAILY_CAP_PATH = Path(__file__).parent/'problem-email-daily-state26.json'

def email_due(previous, blocked, today):
    return previous.get('last_sent_date') != today

def publish(job, state):
    now=datetime.now().astimezone().isoformat()
    value={**state, 'updatedAt':now}
    if value.get('ok') is False and not value.get('error'):
        value['error']='; '.join(key+': '+str(reason) for key,reason in value.get('blocked',{}).items())
    for directory in (OUTPUT/job, OUTPUT/'boards'/'cc'/'job-status'/job):
        atomic_json(directory/'status.json',value)
    with (OUTPUT/job/'log.md').open('a',encoding='utf-8') as stream:
        stream.write('\n### '+now+'\n\n'+json.dumps(state,ensure_ascii=True,sort_keys=True)+'\n')
    return value

def notify(job, subject, body, *, blocked=None, email=False, state_path=None):
    blocked=blocked if blocked is not None else {'reason':body}
    publish(job, {'ok':not bool(blocked),'subject':subject,'error':body if blocked else '', 'blocked':blocked})
    if not email: return False
    # Reserve the global daily attempt under the shared lock, before delivery.
    # A crash or failed delivery cannot cause repeated attempts/mail storms.
    from mailgraph import locked, open_graph, MAILBOX
    state_path=state_path or Path(__file__).parent/(job+'-notification-state.json')
    with locked('job-notifications.lock'):
        try: previous=json.loads(state_path.read_text(encoding='utf-8'))
        except FileNotFoundError: previous={}
        except (ValueError,OSError): return False  # fail closed on an unreadable cap
        today=datetime.now().astimezone().date().isoformat()
        if not email_due(previous,blocked,today): return False
        try: daily=json.loads(DAILY_CAP_PATH.read_text(encoding='utf-8'))
        except FileNotFoundError: daily={}
        except (ValueError,OSError): return False
        if not email_due(daily,blocked,today): return False
        atomic_json(DAILY_CAP_PATH,{'last_sent_date':today,'job':job,'attemptReserved':True})
        with open_graph(dry_run=False) as mail:
            mail.send_mail([MAILBOX],subject,'<pre>'+escape(body)+'</pre>')
        atomic_json(state_path,{'last_sent_date':today,'last_blocked_hash':blocked_hash(blocked)})
        return True
