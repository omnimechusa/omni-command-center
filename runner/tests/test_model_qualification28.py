"""Private qualification may wait longer; normal budgets/tools stay constrained."""
import json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import model

class QualificationRuntimeTests(unittest.TestCase):
 def stdout(self,tool=False):
  events=[{'type':'item.completed','item':{'type':'agent_message','text':json.dumps({'complete':True})}}]
  if tool:events.insert(0,{'type':'item.completed','item':{'type':'command_execution','command':'synthetic forbidden command'}})
  return ('\n'.join(json.dumps(v) for v in events)+'\n').encode()
 def test_normal_caller_cannot_expand_budget(self):
  with tempfile.TemporaryDirectory() as d,patch.object(model,'runtime') as run:
   with self.assertRaisesRegex(ValueError,'runtime_budget_out_of_range'):model.invoke('fixture','fixture',d,600)
   run.assert_not_called()
 def test_explicit_private_qualification_passes_600_to_actual_runtime(self):
  root=Path('C:/OmniAgent/runner/_test');root.mkdir(parents=True,exist_ok=True)
  with tempfile.TemporaryDirectory(dir=root,prefix='model-budget-unit28-') as d,patch.object(model.shutil,'which',return_value='codex.exe'),patch.object(model,'runtime',return_value=(self.stdout(),b'',0,False)) as run:
   receipt,value=model.invoke('source-only fixture','fixture',d,600,qualification_timeout=True)
   self.assertEqual(run.call_args.args[-1],600);self.assertTrue(receipt['privateQualificationTimeout']);self.assertTrue(value['complete']);self.assertFalse(receipt['paidApi'])
   args=run.call_args.args[0]
   for feature in ['shell_tool','unified_exec','apps','browser_use','computer_use','plugins']:self.assertIn(feature,args)
 def test_extended_budget_requires_scoped_child_and_cannot_exceed_600(self):
  with tempfile.TemporaryDirectory() as d,patch.object(model,'runtime') as run:
   for directory in [d,Path('C:/OmniAgent/runner/_test')]:
    with self.assertRaisesRegex(ValueError,'private_qualification_workspace'):model.invoke('fixture','fixture',directory,600,qualification_timeout=True)
   with self.assertRaisesRegex(ValueError,'runtime_budget_out_of_range'):model.invoke('fixture','fixture','C:/OmniAgent/runner/_test/model-budget-unit28',601,qualification_timeout=True)
   run.assert_not_called()
 def test_tool_attempt_with_600_budget_still_rejected(self):
  root=Path('C:/OmniAgent/runner/_test')
  with tempfile.TemporaryDirectory(dir=root,prefix='model-budget-unit28-') as d,patch.object(model.shutil,'which',return_value='codex.exe'),patch.object(model,'runtime',return_value=(self.stdout(True),b'',0,False)):
   receipt,value=model.invoke('fixture','fixture',d,600,qualification_timeout=True)
   self.assertEqual(receipt['toolEvents'],1);self.assertFalse(value['complete']);self.assertEqual(value['reason'],'codex_failed_or_attempted_tool_use')
 def test_trusted_caller_can_bound_normal_composition_without_private_claim(self):
  with tempfile.TemporaryDirectory() as d,patch.object(model.shutil,'which',return_value='codex.exe'),patch.object(model,'runtime',return_value=(self.stdout(),b'',0,False)) as run:
   receipt,value=model.invoke('fixture','fixture',d,600,caller_timeout_limit=600)
   self.assertTrue(value['complete']);self.assertFalse(receipt['privateQualificationTimeout']);self.assertEqual(receipt['callerTimeoutLimit'],600);self.assertEqual(run.call_args.args[-1],600)
  for bound in [True,601,119]:
   with self.assertRaisesRegex(ValueError,'caller_timeout_limit'):model.invoke('fixture','fixture','unused',600,caller_timeout_limit=bound)

if __name__=='__main__':unittest.main()
