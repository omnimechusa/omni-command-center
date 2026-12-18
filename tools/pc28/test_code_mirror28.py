import ast,datetime,json,pathlib,re,tempfile,unittest
from unittest.mock import patch
import code_mirror_checks28 as m

class Checks(unittest.TestCase):
 def test_actual_quiescence_pattern_matches_target_commands_not_coo(self):
  tree=ast.parse(pathlib.Path(m.__file__).read_text());function=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='quiescence');script=next(n.value.value for n in function.body if isinstance(n,ast.Assign) and isinstance(n.value,ast.Constant) and isinstance(n.value.value,str));pattern=re.search(r"-match '([^']+)'",script)[1]
  for command in [r'pythonw.exe C:\Users\Tom\AppData\Local\OmniJobBoard\runner.py',r'python.exe C:\Users\Tom\AppData\Local\OmniJobBoard\photo_pull.py',r'cmd.exe /c C:\Users\Tom\AppData\Local\OmniJobBoard\run-photo-pull-scheduled.cmd','python photo_refresh27.py']:self.assertRegex(command,pattern)
  self.assertIsNone(re.search(pattern,r'python C:\OmniAgent\dispatch\run_task30.py'))
 def test_code_only_scan_finds_synthetic_secret_without_logging_values(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/raw27-fix') as d:
   path=pathlib.Path(d)/'fixture.py';path.write_text("client_secret='fixture-not-a-real-credential'\n");result=m.credential_shapes(path);self.assertEqual(result['findings'],[{'line':1,'rule':'sensitive_named_literal'}]);self.assertNotIn('fixture-not-a-real-credential',json.dumps(result));bad=path.with_suffix('.env');bad.write_text('do not inspect')
   with self.assertRaises(RuntimeError):m.credential_shapes(bad)
 def test_environment_reference_is_not_a_literal_secret(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/raw27-fix') as d:
   p=pathlib.Path(d)/'fixture.py';p.write_text("import os\nclient_secret=os.environ['CLIENT_SECRET']\n");self.assertEqual(m.credential_shapes(p)['findings'],[])
 def test_server_timestamp_preserves_100ns_no_fictional_future_stamp(self):
  self.assertEqual(m.server_ns('2026-12-17T10:11:12.1234567Z')%1_000_000_000,123456700);self.assertEqual(m.server_ns('2026-12-17T02:11:12.1234567-08:00'),m.server_ns('2026-12-17T10:11:12.1234567Z'))
 def test_same_code_mtime_alignment_uses_exact_server_time_and_preserves_bytes(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/raw27-fix') as d:
   root=pathlib.Path(d);installed=root/'installed.py';source=root/'source.py';review=root/'review.py';new=b'# synthetic reviewed code\n';old=b'# synthetic old source\n';installed.write_bytes(new);source.write_bytes(old);review.write_bytes(new);sha=m.sha(new);path='Accounting/Tom/JobBoard Runner/runner.py';candidate={'remotePath':path,'expectedInstalledSHA256':sha,'installedPath':str(installed),'localSyncedSource':str(source),'localSyncedBeforeSHA256':m.sha(old),'member':'runner.py'};plan=root/'plan.json';plan.write_text(json.dumps({'conditionalPromotionCandidates':[candidate]}));(root/'prepared.json').write_text(json.dumps({'rows':[{'remotePath':path,'reviewedCopy':str(review)}]}))
   with patch.object(m,'ROOT',root),patch.object(m,'PLAN',plan):result=m.align({'remotePath':path,'expectedSHA256':sha,'serverTimestamp':'2026-12-17T10:11:12.1234567Z','serverTimestampSource':'synthetic Graph fixture'})
   self.assertEqual(installed.read_bytes(),new);self.assertEqual(source.read_bytes(),new);self.assertEqual(installed.stat().st_mtime_ns,m.server_ns('2026-12-17T10:11:12.1234567Z'));self.assertEqual(source.stat().st_mtime_ns,installed.stat().st_mtime_ns);self.assertFalse(result['updaterWouldRestartForThisIdenticalCode']);self.assertFalse(result['installedCodeBytesChanged'])

if __name__=='__main__':unittest.main()
