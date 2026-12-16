import unittest,sys,tempfile,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import bug_reports26 as bugs
class BugReports(unittest.TestCase):
 def test_only_explicit_reports_newest_per_thread_and_new_message_resurfaces(self):
  with tempfile.TemporaryDirectory() as directory:
   old={'id':'old','subject':'CC bug - own mail','conversationId':'one','receivedDateTime':'2026-12-14T12:00:00Z','bodyPreview':'Original report'}
   newer={**old,'id':'new','receivedDateTime':'2026-12-15T12:00:00Z','bodyPreview':'Still broken'}
   tagged={'id':'tagged','subject':'Board feedback','categories':['CC bug'],'conversationId':'two','receivedDateTime':'2026-12-15T11:00:00Z'}
   first=bugs.project([old],directory,'2026-12-15T12:00:00Z');path=Path(directory)/'boards/cc/bug-reports26.json';first_id=next(iter(json.loads(path.read_text())['docs']))
   result=bugs.project([old,newer,tagged,{'id':'normal','subject':'Job wrap-up','receivedDateTime':'2026-12-15T12:00:00Z'}],directory,'2026-12-15T13:00:00Z');rows=json.loads(path.read_text())['docs'];self.assertEqual(result['reports'],2);self.assertNotIn(first_id,rows);self.assertEqual({r['sourceMessageId'] for r in rows.values()},{'new','tagged'});self.assertTrue(all(r['status']=='needs-tom' for r in rows.values()));self.assertEqual(result['graphWrites'],0)
 def test_successful_empty_read_is_not_a_failed_or_stale_feed(self):
  with tempfile.TemporaryDirectory() as directory:
   bugs.project([],directory,'2026-12-15T13:00:00Z');value=json.loads((Path(directory)/'boards/cc/bug-reports26.json').read_text());self.assertTrue(value['completeInboxRead']);self.assertEqual(value['docs'],{})
