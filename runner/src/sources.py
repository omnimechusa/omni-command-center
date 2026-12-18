"""Host-only source collection. Never gives the model an auth client or URL tool."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
from urllib.parse import quote

from policy import Blocked, inside, graph_get_allowed
from storage import atomic, digest, encoded


def resolve_local_raw(root,relative):
    """Use main's compatibility resolver; never fall back to the cloud raw tree."""
    folder=Path('C:/OmniAgent/command-center24')
    name='runner_main_raw_state27'
    if name not in sys.modules:
        original=list(sys.path)
        try:
            sys.path.insert(0,str(folder))
            spec=importlib.util.spec_from_file_location(name,folder/'raw_state27.py')
            module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
            sys.modules[name]=module
        finally:sys.path[:]=original
    module=sys.modules[name]
    target=Path(module.resolve_raw(Path(root),relative)).resolve()
    if not target.is_relative_to(Path(module.raw_folder(Path(root))).resolve()):
        raise Blocked('raw27_resolver_outside_local_root')
    return target


def bounded_bytes(path, timeout=10):
    result = subprocess.run([sys.executable, '-B', '-c',
        'import pathlib,sys;sys.stdout.buffer.write(pathlib.Path(sys.argv[1]).read_bytes())', str(path)],
        capture_output=True, timeout=timeout)
    if result.returncode:
        raise OSError('source_unreadable')
    return result.stdout


from local_source_bridge27 import private_source,source_read_path

class Sources:
    def __init__(self, root, workspace, selected_get=None, graph_get=None,raw_resolver=resolve_local_raw):
        self.root = Path(root).resolve()
        self.workspace = Path(workspace).resolve()
        self.selected_get = selected_get
        self.graph_get = graph_get
        self.receipts = {}
        self.cache = {}
        self.raw_resolver=raw_resolver

    def resolve(self,relative):
        validated=inside(self.root,relative)
        return self.raw_resolver(self.root,relative) if relative.startswith('boards/parking/raw27/') else source_read_path(self.root,relative)

    def read(self, relative, required=True):
        if relative in self.cache:
            return self.cache[relative]
        is_raw=relative.startswith('boards/parking/raw27/') or private_source(relative)
        target = self.resolve(relative)
        try:
            raw = bounded_bytes(target)
            origin = ('legacy-private-readonly' if target.resolve()==(self.root/relative).resolve() else 'local-private-source-resolver') if private_source(relative) else 'local-raw27-resolver' if is_raw else 'synced'
        except (OSError, subprocess.TimeoutExpired):
            if self.selected_get and not is_raw:
                try:
                    raw = self.selected_get('Open Construction Projects/Claude outputs/' + relative)
                    origin = 'selected-site-GET'
                except Exception:
                    if required:
                        raise Blocked('source_unavailable:' + relative) from None
                    return None
            elif required:
                raise Blocked('source_unavailable:' + relative) from None
            else:
                return None
        if not isinstance(raw, bytes):
            raise Blocked('source_provider_must_return_bytes')
        self.receipts[relative] = {'sha256': digest(raw), 'bytes': len(raw), 'origin': origin}
        atomic(inside(self.workspace / 'staged/files', relative), raw)
        self.cache[relative] = raw
        return raw

    def json(self, relative, required=True, default=None):
        raw = self.read(relative, required)
        return json.loads(raw.decode('utf-8-sig')) if raw is not None else default

    def text(self, relative):
        return self.read(relative).decode('utf-8-sig')

    def graph(self, path, missing_reason):
        graph_get_allowed('GET', path)
        if not self.graph_get:
            raise Blocked('missing_Graph_GET_provider:' + missing_reason)
        result = self.graph_get(path)
        key = 'graph-' + digest(path.encode())
        raw = encoded(result)
        self.receipts[key] = {'sha256': digest(raw), 'bytes': len(raw), 'origin': 'existing-PC-Graph-GET', 'why': missing_reason}
        atomic(self.workspace / 'staged/graph' / (key + '.json'), raw)
        return result

    def graph_pages(self, path, missing_reason):
        seen = set()
        while path:
            if path in seen:
                raise Blocked('Graph_nextLink_cycle')
            seen.add(path)
            page = self.graph(path, missing_reason)
            for row in page.get('value', []):
                yield row
            path = page.get('@odata.nextLink')


def selected_site_get(path, timeout=30):
    """Installed GET-only worker, existing KV signer; captured raw bytes only."""
    root=Path('C:/OmniAgent/runner')
    module=root/'src/selected_read28.py'
    interpreter=root/'.venv28/Scripts/python.exe'
    if not module.exists() or not interpreter.exists():
        raise Blocked('selected_site_helper_not_present')
    result = subprocess.run([str(interpreter), '-B', str(module), path],
                            capture_output=True, timeout=timeout)
    if result.returncode:
        raise Blocked('selected_site_GET_unavailable')
    return result.stdout


def existing_pc_get(path, timeout=30):
    """Invoke the installed GET-only worker. No credentials in arguments/output."""
    graph_get_allowed('GET', path)
    try:
        result = subprocess.run([sys.executable, '-B', str(Path(__file__).with_name('graph_worker.py')), path],
                                capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise Blocked('existing_PC_Graph_GET_budget_exceeded') from None
    if result.returncode:
        try:
            detail=json.loads(result.stderr.decode('utf-8'))
            reason=detail['exceptionClass']+':'+detail['reason']
            if not __import__('re').fullmatch(r'[A-Za-z0-9_:]+',reason):raise ValueError()
        except (ValueError,KeyError,TypeError):reason='host_transport_error'
        raise Blocked('existing_PC_Graph_GET_unavailable:'+reason)
    return json.loads(result.stdout.decode('utf-8'))
