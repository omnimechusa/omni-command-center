"""Run the real To Do judgment dry run; publish nothing and expose no auth."""
from pathlib import Path
import importlib.util
import json
import subprocess
import sys
from datetime import datetime,timezone
import uuid

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'runner/src'))
from sources import Sources
from todo_pipeline import execute
from policy import Blocked

spec=importlib.util.spec_from_file_location('selected_setup',ROOT/'hub/infra/provision28.py')
infra=importlib.util.module_from_spec(spec);spec.loader.exec_module(infra)
work=ROOT/'runner/_test'/('todo-real-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'-'+uuid.uuid4().hex[:8])
work.mkdir(parents=True)
root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'

def graph_get(path):
    # Reuse the installed PC's interpreter/auth dependencies. Token/cache values
    # remain in the isolated existing GET-only worker, not arguments or logs.
    try:
        result=subprocess.run([str(Path(sys.base_prefix)/'python.exe'),'-B',str(ROOT/'runner/src/graph_worker.py'),path],capture_output=True,timeout=45)
    except subprocess.TimeoutExpired:
        raise Blocked('existing_PC_Graph_GET_timed_out') from None
    if result.returncode:
        try:reason=json.loads(result.stderr.decode('utf-8')).get('reason','existing_PC_Graph_GET_unavailable')
        except (ValueError,UnicodeError):reason='existing_PC_Graph_GET_unavailable'
        raise Blocked(reason)
    return json.loads(result.stdout.decode('utf-8'))

sources=Sources(root,work,selected_get=infra.selected_read,graph_get=graph_get)
try:
    report=execute(sources,work)
except Exception as error:
    report={'job':'todo-done-check','complete':False,'productionWrites':0,'error':str(error) if isinstance(error,Blocked) else type(error).__name__,'sourceReceipts':sources.receipts}
    (work/'receipt.json').write_text(json.dumps(report,indent=2))
print(json.dumps({'workspace':str(work),'report':report},indent=2))
