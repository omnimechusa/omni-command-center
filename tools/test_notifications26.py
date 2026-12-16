from contextlib import nullcontext
from pathlib import Path
from unittest.mock import MagicMock,patch
import importlib.util,json,sys,tempfile,types,unittest

spec=importlib.util.spec_from_file_location('notices26',Path(__file__).parent/'pc26/job_notifications.py')
n=importlib.util.module_from_spec(spec);spec.loader.exec_module(n)
class DailyProblemCap(unittest.TestCase):
 def test_changed_problem_does_not_reset_the_day(self):
  self.assertFalse(n.email_due({'last_sent_date':'2026-12-15'}, {'new':'failure'},'2026-12-15'))
  self.assertTrue(n.email_due({'last_sent_date':'2026-12-15'}, {},'2026-12-16'))
 def test_cross_job_cap_and_crash_are_fail_closed(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp);graph=MagicMock();fake=types.SimpleNamespace(locked=lambda _:nullcontext(),open_graph=graph,MAILBOX='synthetic@example.test')
   with patch.dict(sys.modules,{'mailgraph':fake}),patch.object(n,'OUTPUT',root/'outputs'),patch.object(n,'DAILY_CAP_PATH',root/'global.json'):
    self.assertTrue(n.notify('a','Problem','one',email=True,state_path=root/'a.json'))
    self.assertFalse(n.notify('b','Different problem','two',email=True,state_path=root/'b.json'))
    self.assertEqual(graph.return_value.__enter__.return_value.send_mail.call_count,1)
    (root/'global.json').write_text('bad')
    self.assertFalse(n.notify('c','Problem','three',email=True,state_path=root/'c.json'))
 def test_failed_delivery_consumes_attempt_and_default_never_sends(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp);graph=MagicMock();fake=types.SimpleNamespace(locked=lambda _:nullcontext(),open_graph=graph,MAILBOX='synthetic@example.test')
   with patch.dict(sys.modules,{'mailgraph':fake}),patch.object(n,'OUTPUT',root/'outputs'),patch.object(n,'DAILY_CAP_PATH',root/'global.json'):
    self.assertFalse(n.notify('a','Problem','one'));graph.assert_not_called()
    graph.return_value.__enter__.return_value.send_mail.side_effect=RuntimeError('offline')
    with self.assertRaises(RuntimeError):n.notify('a','Problem','one',email=True,state_path=root/'a.json')
    self.assertFalse(n.notify('b','Problem','two',email=True,state_path=root/'b.json'))
    self.assertEqual(graph.return_value.__enter__.return_value.send_mail.call_count,1)
