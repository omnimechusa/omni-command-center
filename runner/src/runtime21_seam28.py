"""Narrow source patch generator for Main/Dewey's runtime21 deployment."""


def patch_runtime21(raw):
    text=raw.decode('utf-8');crlf='\r\n' in text;text=text.replace('\r\n','\n')
    if 'def _journal_store28(' in text:raise ValueError('runtime21_journal_seam_already_installed')
    before="def read(path):return json.loads(Path(path).read_text(encoding='utf-8-sig'))"
    after='''def _journal_store28(path):
 # Exact two logical identities only; ordinary PC reads/writes stay untouched.
 normalize=lambda p:os.path.normcase(os.path.abspath(os.fspath(p)))
 if normalize(path) not in (normalize(OUTPUT/'gate/shift-journal.json'),normalize(AGENT/'runner/_test/cloud-journal28/shift-journal.json')):return None
 import importlib
 directory=str(AGENT/'runner/src')
 if directory not in sys.path:sys.path.insert(0,directory)
 return importlib.import_module('graph_journal28')

def read(path):
 journal=_journal_store28(path)
 if journal:return journal.read_authoritative(path)
 return json.loads(Path(path).read_text(encoding='utf-8-sig'))'''
    if text.count(before)!=1:raise ValueError('runtime21_read_source_changed')
    text=text.replace(before,after)
    before2='def atomic(path,value):\n path=Path(path);content='
    after2='def atomic(path,value):\n journal=_journal_store28(path)\n if journal:return journal.commit_read_delta(path,value)\n path=Path(path);content='
    if text.count(before2)!=1:raise ValueError('runtime21_atomic_source_changed')
    text=text.replace(before2,after2)
    return (text.replace('\n','\r\n') if crlf else text).encode('utf-8')
