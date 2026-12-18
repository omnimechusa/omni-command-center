import importlib.util,json,os,pathlib,subprocess,tempfile,unittest
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('hidden31',pathlib.Path(__file__).with_name('hidden_launch31.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class HiddenLaunch31(unittest.TestCase):
 def original(self,**kwargs):
  with tempfile.TemporaryDirectory(prefix='hidden31-test-') as d:
   p=pathlib.Path(d)/'spec.json';p.write_text(json.dumps(kwargs));return m.original(p)
 def test_null_arguments_are_empty_not_an_error(self):
  args,cwd=self.original(execute='C:/Windows/System32/cmd.exe',arguments=None,workingDirectory=None)
  self.assertEqual(len(args),1);self.assertTrue(cwd.lower().endswith('system32'))
 def test_quoted_batch_path_with_null_args_is_preserved(self):
  args,cwd=self.original(execute='"C:/Path With Spaces/job.cmd"',arguments=None,workingDirectory=None)
  self.assertIn('/d /s /c ""C:/Path With Spaces/job.cmd" "',args)
 def test_working_directory_and_argument_environment_expansion(self):
  with patch.dict(os.environ,{'R31_TEST_ROOT':'C:/Exact Folder'}):
   args,cwd=self.original(execute='C:/Windows/System32/cmd.exe',arguments='/c echo "%R31_TEST_ROOT%"',workingDirectory='%R31_TEST_ROOT%')
   self.assertEqual(cwd,'C:/Exact Folder');self.assertEqual(args[-1],'C:/Exact Folder')
 def test_batch_child_failure_is_a_real_exit_code(self):
  with tempfile.TemporaryDirectory(prefix='hidden31-cmd-')as d:
   file=pathlib.Path(d)/'has spaces.cmd';file.write_text('@echo off\nexit /b 7\n')
   args,_=self.original(execute=str(file),arguments=None,workingDirectory=None)
   r=subprocess.run(args,capture_output=True,creationflags=subprocess.CREATE_NO_WINDOW)
   self.assertEqual(r.returncode,7)
if __name__=='__main__':unittest.main()
