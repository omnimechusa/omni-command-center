"""Hosted checkout can be D:; synthetic atomic targets must remain on C:."""
import ast
from pathlib import Path,PureWindowsPath
import sys
import unittest
import uuid
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from storage import atomic


class PortableFixtureRoots(unittest.TestCase):
    def test_all_hosted_cross_drive_failures_have_explicit_owned_C_sandboxes(self):
        cases={'test_central28.py':'root','test_consumer28.py':'root','test_publish28.py':'base','test_runner.py':'temp'}
        for filename,attribute in cases.items():
            with self.subTest(file=filename):
                tree=ast.parse(Path(__file__).with_name(filename).read_text('utf-8-sig'))
                setup=next(n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef) and n.name=='setUp')
                values=[n.value for n in ast.walk(setup) if isinstance(n,ast.Assign) and any(isinstance(t,ast.Attribute) and t.attr==attribute for t in n.targets)]
                self.assertEqual(len(values),1)
                self.assertFalse(any(isinstance(n,ast.Name) and n.id=='ROOT' for n in ast.walk(values[0])))
                self.assertIn('C:/OmniAgent/runner/_test',[n.value for n in ast.walk(values[0]) if isinstance(n,ast.Constant)])

    def test_real_atomic_rename_uses_C_fixture_destination_even_for_D_checkout(self):
        # The repository location is deliberately irrelevant to the target.
        hosted_checkout=PureWindowsPath('D:/a/omni-command-center/omni-command-center')
        target=Path('C:/OmniAgent/runner/_test')/('portable-volume-'+uuid.uuid4().hex)/'fixture.json'
        self.assertNotEqual(PureWindowsPath(str(target)).drive,hosted_checkout.drive)
        self.assertEqual(PureWindowsPath(str(target)).drive,PureWindowsPath('C:/OmniAgent/runner/atomic-temp').drive)
        atomic(target,b'{"synthetic":true}\n')
        self.assertEqual(target.read_bytes(),b'{"synthetic":true}\n')
