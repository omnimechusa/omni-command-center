import importlib.util,pathlib,unittest
spec=importlib.util.spec_from_file_location('advance_fix28',pathlib.Path(__file__).parent/'pc28'/'fix_advance28.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
SOURCE='''def main(outlook=None):
 ol = outlook or Outlook()
 if not load("bids")["docs"]: return resync(True, [])
 resync(True, [])
 return 0
'''
class AdapterTest(unittest.TestCase):
 def test_no_roll_branch_regression(self):
  with self.assertRaises(AssertionError):m.exercise(SOURCE.encode(),False)
  self.assertTrue(m.exercise(m.candidate(SOURCE.encode()),False)['sameAdapter'])
 def test_rolled_branch_regression(self):
  with self.assertRaises(AssertionError):m.exercise(SOURCE.encode(),True)
  self.assertTrue(m.exercise(m.candidate(SOURCE.encode()),True)['sameAdapter'])
 def test_idempotent_and_no_blind_replacement(self):
  fixed=m.candidate(SOURCE.encode());self.assertEqual(m.candidate(fixed),fixed)
  with self.assertRaises(RuntimeError):m.candidate(b'unknown source')
if __name__=='__main__':unittest.main()
