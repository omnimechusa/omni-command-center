from pathlib import Path
import sys,unittest
sys.path.insert(0,str(Path(__file__).parent))
from chat_export24 import reconcile,text
class ChatReconcile(unittest.TestCase):
 def test_one_seat_failure_preserves_only_that_seats_last_good(self):
  t='tcm@omnimechusa.com';e='engineering@omnimechusa.com';old=[['t','Old','Work','2026-12-14',t],['e','Backup','Work','2026-12-14',e]];new=[['t','Fresh','Work','2026-12-15',t]]
  states={t:{'ok':True,'at':'2026-12-15T12:00:00Z'},e:{'ok':False,'at':'2026-12-15T12:00:00Z','reason':'403'}}
  rows,projects,meta=reconcile(old,[{'name':'Backup project','seat':e}],{'updated':'2026-12-14T12:00:00Z'},new,[],states)
  self.assertEqual({r[0]:r[1] for r in rows},{'t':'Fresh','e':'Backup'});self.assertEqual(projects[0]['seat'],e)
  self.assertFalse(meta['complete']);self.assertEqual(meta['updated'],'2026-12-14T12:00:00Z');self.assertEqual(meta['seatUpdatedAt'][t],'2026-12-15T12:00:00Z');self.assertEqual(states[e]['sourceAsOf'],'2026-12-14T12:00:00Z')

 def test_service_placeholder_blocks_are_not_assistant_replies(self):
  placeholder='\n```\nThis block is not supported on your current device yet.\n```\n'
  self.assertEqual(text({'sender':'assistant','content':[{'type':'text','text':placeholder},{'type':'text','text':'Complete real reply','start_timestamp':'2026-12-15'}]}),'Complete real reply')
  self.assertEqual(text({'sender':'human','content':[{'type':'text','text':placeholder}]}),placeholder)
