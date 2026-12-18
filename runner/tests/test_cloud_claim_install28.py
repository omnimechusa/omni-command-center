"""Compile/structure proof only: never invokes the real queue worker."""
import ast,importlib.util,sys,unittest
from pathlib import Path
path=Path(__file__).resolve().parents[2]/'tools/pc28/install_cloud_claim28.py'
spec=importlib.util.spec_from_file_location('cloud_install_test28',path);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class InstallTests(unittest.TestCase):
    def test_preserves_original_run_block_and_bootstrap(self):
        source=b'''# BOOTSTRAP-PRESERVED\r\nif __name__ == '__main__':\r\n    args = parser.parse_args()\r\n    with (HERE / 'watch.lock').open('a+b') as lock:\r\n        run(args.check)\r\n'''
        result=mod.patch(source);tree=ast.parse(result)
        self.assertTrue(result.startswith(b'# BOOTSTRAP-PRESERVED\r\n'));self.assertNotIn(b'\n',result.replace(b'\r\n',b''))
        calls=[n for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=='run']
        self.assertEqual(len(calls),1);self.assertIn(b'if not args.check:',result);self.assertIn(b'finally:',result)
        with self.assertRaises(ValueError):mod.patch(result)
    def test_unknown_shape_fails_closed(self):
        with self.assertRaises(ValueError):mod.patch(b'print("no expected watcher")\n')
if __name__=='__main__':unittest.main()
