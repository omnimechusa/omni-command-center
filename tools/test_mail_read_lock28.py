from contextlib import contextmanager
from pathlib import Path
import sys,types,unittest
from unittest.mock import patch as mock_patch
sys.path.insert(0,str(Path(__file__).parent/'pc28'))
from patch_mail_read_lock28 import patch


class ReadLockTests(unittest.TestCase):
    def setUp(self):
        folder=Path('C:/OmniAgent/common');sys.path.insert(0,str(folder))
        source=(folder/'mailgraph.py').read_text(encoding='utf-8-sig')
        self.module=types.ModuleType('mailgraph_readonly_fixture')
        self.module.__file__=str(folder/'mailgraph.py')
        exec(compile(patch(source),'<patched-mailgraph-definitions>','exec'),self.module.__dict__)
        self.events=[]
        @contextmanager
        def locked(name):
            self.events.append(('enter',name))
            try:yield
            finally:self.events.append(('exit',name))
        self.module.locked=locked
        self.module._token=lambda:'synthetic-token'
        self.module.trial_record=lambda *a,**kw:None
        class Session:
            def __init__(self):self.headers={}
            def __enter__(self):return self
            def __exit__(self,*a):pass
        self.fake_requests=types.SimpleNamespace(Session=Session)

    def test_read_does_not_take_writer_transaction_lock(self):
        with mock_patch.dict(sys.modules,{'requests':self.fake_requests}):
            with self.module.open_graph(dry_run=True) as client:self.assertTrue(client.dry_run)
        self.assertEqual(self.events,[])

    def test_writer_keeps_whole_transaction_lock(self):
        with mock_patch.dict(sys.modules,{'requests':self.fake_requests}):
            with self.module.open_graph(dry_run=False) as client:
                self.assertFalse(client.dry_run)
                self.assertEqual(self.events,[('enter','graph.lock')])
        self.assertEqual(self.events[-1],('exit','graph.lock'))

    def test_shared_token_cache_has_separate_lock(self):
        def token():
            self.assertEqual(self.events,[('enter','auth-cache.lock')]);return 'fixture'
        self.assertEqual(self.module.serialize_token(token)(),'fixture')
        self.assertEqual(self.events[-1],('exit','auth-cache.lock'))

    def test_login_writer_lock_and_existing_functions_preserved(self):
        import ast
        source=Path('C:/OmniAgent/common/mailgraph.py').read_text(encoding='utf-8-sig')
        result=patch(source)
        self.assertIn('with locked("graph.lock"):\n                _token(interactive=True)',result)
        before={n.name for n in ast.walk(ast.parse(source)) if isinstance(n,ast.FunctionDef)}
        after={n.name for n in ast.walk(ast.parse(result)) if isinstance(n,ast.FunctionDef)}
        self.assertTrue(before<=after)
        self.assertEqual(patch(result),result)


if __name__=='__main__':unittest.main()
