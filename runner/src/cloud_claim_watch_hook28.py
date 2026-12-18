"""A broker-only pump lives alongside the unchanged existing queue worker."""
import os,subprocess,uuid,json
from pathlib import Path
CONFIG=Path('C:/OmniAgent/runner/cloud-claims28.json')
WORKER=Path('C:/OmniAgent/runner/src/cloud_claim_worker28.py')
PYTHON=Path('C:/OmniAgent/runner/.venv28/Scripts/pythonw.exe')
def start(check=False):
    if check or not CONFIG.is_file():return None
    if json.loads(CONFIG.read_text(encoding='utf-8-sig')).get('enabled') is not True:return None
    if not PYTHON.is_file() or not WORKER.is_file():raise RuntimeError('broker_helper_not_installed')
    directory=Path('C:/OmniAgent/runner/claim-control28');directory.mkdir(parents=True,exist_ok=True)
    stop=directory/(uuid.uuid4().hex+'.stop')
    process=subprocess.Popen([str(PYTHON),'-B',str(WORKER),'--parent',str(os.getpid()),'--stop-file',str(stop)],
        stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    return process,stop
def finish(handle):
    if handle is None:return
    process,stop=handle
    # Do not kill a request whose Graph commit/receipt may be in flight. The
    # private stop signal and parent monitor end this helper cooperatively.
    stop.write_text('stop after current bounded tick\n',encoding='ascii')
    try:process.wait(timeout=2)
    except subprocess.TimeoutExpired:pass
