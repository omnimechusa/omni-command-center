from pathlib import Path
from unittest.mock import Mock
import importlib.util,unittest
spec=importlib.util.spec_from_file_location('filing26',Path(__file__).parent/'pc26/problem_filing26.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Filing(unittest.TestCase):
 def row(self,subject,sender='owner@example.test'):return {'id':'fixture','subject':subject,'from':{'emailAddress':{'address':sender}}}
 def test_narrow_notice_classifier(self):
  for title in ['COM cutover - daily status','Omni PC WATCHDOG - action required','Content watchdog failed','Claude problem - missing session']:self.assertTrue(m.is_problem(self.row(title),'owner@example.test'))
  for title in ['Wrap-up Claude problem','Lead Times - failed','Closeout system error','Invoice overdue','RE: COM cutover - daily status','Customer request','New proposal']:self.assertFalse(m.is_problem(self.row(title),'owner@example.test'))
  self.assertFalse(m.is_problem(self.row('COM cutover - daily status','customer@example.test'),'owner@example.test'))
 def test_dry_run_and_confirmed_move(self):
  mail=Mock();mail.folder.return_value={'id':'inbox'};mail.children.side_effect=lambda _,id:[{'id':'company','displayName':'Company Emails'}] if id=='inbox' else [{'id':'problems','displayName':'Claude Problems'}]
  mail.search_messages.return_value=[self.row('COM cutover - daily status'),self.row('Lead Times - failed')]
  result=m.file_problems(mail,'owner@example.test');self.assertEqual(result['selected'],1);mail.move_message.assert_not_called()
  mail.move_message.return_value={'id':'same-immutable-id','parentFolderId':'problems'};result=m.file_problems(mail,'owner@example.test',True);self.assertEqual(result['confirmedMoves'],1);self.assertEqual(mail.move_message.call_count,1)
 def test_missing_folder_never_moves(self):
  mail=Mock();mail.folder.return_value={'id':'inbox'};mail.children.return_value=[]
  with self.assertRaises(RuntimeError):m.file_problems(mail,'owner@example.test',True)
  mail.move_message.assert_not_called()
