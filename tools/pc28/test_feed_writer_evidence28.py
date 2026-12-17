import ast,unittest
from build_feed_writer_evidence28 import seconds,task_schedule,function_at

class WriterEvidenceTests(unittest.TestCase):
 def test_exact_duration_never_invents_calendar_months(self):
  self.assertEqual(seconds('PT5M'),300);self.assertEqual(seconds('P1DT2H'),93600);self.assertIsNone(seconds('P1M'));self.assertIsNone(seconds(None));self.assertIsNone(seconds('PT0S'))
 def test_calendar_is_verified_without_fake_fixed_interval(self):
  row=task_schedule({'task':'FAKE','folder':'\\'},{'tasks':[{'name':'FAKE','folder':'\\','state':'Ready','triggers':[{'type':'Daily','enabled':True,'start':'2026-12-17T05:25:00-08:00','daysInterval':1,'interval':None}]}]})
  self.assertIsNone(row['intervalSeconds']);self.assertEqual(row['actualTriggers'][0]['daysInterval'],1)
 def test_disabled_trigger_not_used_as_live_repetition(self):
  row=task_schedule({'task':'FAKE','folder':'\\'},{'tasks':[{'name':'FAKE','folder':'\\','state':'Disabled','triggers':[{'enabled':False,'interval':'PT1M'},{'enabled':True,'interval':'PT10M'}]}]})
  self.assertEqual(row['state'],'Disabled');self.assertEqual(row['intervalSeconds'],600)
 def test_function_line_chooses_innermost_definition_without_execution(self):
  tree=ast.parse('def outer():\n def inner():\n  raise RuntimeError()\n return inner\n');self.assertEqual(function_at(tree,3),'inner');self.assertEqual(function_at(tree,4),'outer')
if __name__=='__main__':unittest.main()
