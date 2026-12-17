"""Shared PC private-source mapping; no auth, network, source copy or write at import."""
import importlib.util
from pathlib import Path
import sys
from policy import inside

def private_source(relative):
    return relative=='assistant/texts-all27.json' or relative=='boards/cc/chat-history27' or relative.startswith('boards/cc/chat-history27/')

def resolver():
    name='runner_shared_local_sources27'
    if name not in sys.modules:
        candidates=[Path('C:/OmniAgent/command-center24/local_sources27.py'),Path(__file__).resolve().parents[2]/'tools/pc27/local_sources27.py']
        path=next((p for p in candidates if p.is_file()),None)
        if path is None:raise RuntimeError('shared_local_sources27_not_installed')
        spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);sys.modules[name]=module
    return sys.modules[name]

def source_read_path(root,relative,migration_fallback=True):
    validated=inside(root,relative)
    if not private_source(relative):return validated
    return resolver().read_path(root,relative,migration_fallback=migration_fallback)

def source_write_path(root,relative):
    return resolver().write_path(root,relative)
