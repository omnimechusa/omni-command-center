"""FK GET adapter uses the existing PC Python/Graph helper, no auth setup/cache read."""
import json
from pathlib import Path
import re
import subprocess
import sys
from policy import Blocked,graph_get_allowed

def existing_fk_get(path,timeout=30):
    graph_get_allowed('GET',path)
    # SDK proof venv intentionally has no pywin32. Existing normal PC Python
    # already has the DPAPI dependencies required by the unchanged auth helper.
    python=Path(sys.base_prefix)/('python.exe' if sys.platform=='win32' else 'bin/python3')
    if not python.is_file():raise Blocked('FK_normal_PC_Python_unavailable')
    try:
        process=subprocess.run([str(python),'-B',str(Path(__file__).with_name('graph_worker.py')),path],capture_output=True,timeout=timeout)
    except subprocess.TimeoutExpired:raise Blocked('FK_normal_PC_GET_timeout') from None
    if process.returncode:
        try:
            failure=json.loads(process.stderr.decode('utf-8'));reason=failure['exceptionClass']+':'+failure['reason']
            if not re.fullmatch('[A-Za-z0-9_:]+',reason):raise ValueError()
        except (ValueError,KeyError,UnicodeError):reason='normal_helper_transport_failed'
        raise Blocked('FK_normal_PC_GET_unavailable:'+reason)
    return json.loads(process.stdout.decode('utf-8'))
