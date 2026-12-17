import sys
from pathlib import Path
import unittest
from datetime import date,datetime,timezone
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from todo_pipeline import build,select,next_business
from policy import Blocked


class TodoPipelineTests(unittest.TestCase):
    def setUp(self):
        self.now=datetime(2026,12,17,4,tzinfo=timezone.utc)
        self.task={'taskId':'task','listId':'list','title':'Order fixture and record the price','checks':2}
        self.queue={'tasks':[self.task,{'taskId':'other','listId':'list','title':'Keep me'}],'autoClosed':[{'taskId':'already','nextStepAdded':'Recorded'}],'unrelated':42}
        self.snapshot={'lists':[{'list':{'id':'list','displayName':'Tom Current To Do'},'tasks':[{'id':'task','status':'notStarted','dueDateTime':{'dateTime':'2026-12-16T00:00:00'}}]}]}
        self.context=[{'taskId':'task','listId':'list','task':self.task,'evidence':{'mail:0':{'confirmed':True}},'confirmationError':None}]

    def decision(self,kind='partial',remainder='Record the fixture price'):
        return {'decisions':[{'taskId':'task','listId':'list','decision':kind,'evidence':['mail:0'],'remainder':remainder,'reason':'Vendor confirmed the order; recording the price remains.'}],'complete':True,'blockers':[]}

    def test_partial_completes_with_remainder_and_preserves_other_rows(self):
        q,actions,lines=build(self.queue,self.snapshot,self.decision(),self.context,self.now)
        self.assertEqual([r['taskId'] for r in q['tasks']],['other'])
        self.assertEqual(q['autoClosed'],self.queue['autoClosed'])
        self.assertEqual(q['unrelated'],42)
        self.assertEqual([a['action'] for a in actions],['add','complete'])
        self.assertEqual(actions[0]['due'],'2026-12-17T17:00:00')
        self.assertEqual(self.queue['tasks'][0]['checks'],2)

    def test_job_match_without_confirmed_action_evidence_cannot_complete(self):
        self.context[0]['evidence']['mail:0']['confirmed']=False
        with self.assertRaisesRegex(Blocked,'unconfirmed'):build(self.queue,self.snapshot,self.decision(),self.context,self.now)

    def test_missing_search_confirmation_blocks_even_strong_alias(self):
        self.context[0]['confirmationError']='Search unavailable'
        with self.assertRaisesRegex(Blocked,'required_confirmation'):build(self.queue,self.snapshot,self.decision(),self.context,self.now)

    def test_missing_remainder_and_invented_citation_rejected(self):
        with self.assertRaisesRegex(Blocked,'partial_without'):build(self.queue,self.snapshot,self.decision(remainder=''),self.context,self.now)
        decision=self.decision();decision['decisions'][0]['evidence']=['invented']
        with self.assertRaisesRegex(Blocked,'invented_evidence'):build(self.queue,self.snapshot,decision,self.context,self.now)

    def test_oldest_original_queue_not_rebuilt_from_rolled_live_due(self):
        rows=[{'taskId':str(i),'lastChecked':'2026-12-01'} for i in range(30)]
        selected,fallback=select({'forDate':'2026-12-16','tasks':rows},self.snapshot,date(2026,12,16))
        self.assertFalse(fallback);self.assertEqual(len(selected),25)

    def test_no_proof_only_updates_check_metadata(self):
        d=self.decision('open','');d['decisions'][0]['evidence']=[]
        q,actions,_=build(self.queue,self.snapshot,d,self.context,self.now)
        self.assertFalse(actions);self.assertEqual(q['tasks'][0]['checks'],3)
        self.assertEqual(q['tasks'][0]['lastChecked'],'2026-12-16')

    def test_holidays_and_weekends_are_skipped(self):
        self.assertEqual(next_business(date(2026,12,24)),date(2026,12,28))
        self.assertEqual(next_business(date(2026,11,25)),date(2026,11,30))

    def test_real_long_range_remainder_date_is_preserved(self):
        d=self.decision();d['decisions'][0]['nextDue']='2027-04-15'
        _,actions,_=build(self.queue,self.snapshot,d,self.context,self.now)
        self.assertEqual(actions[0]['due'],'2027-04-15T17:00:00')

    def test_blocked_confirmation_does_not_delay_the_next_real_check(self):
        d=self.decision('blocked','');d['decisions'][0]['evidence']=[]
        q,actions,_=build(self.queue,self.snapshot,d,self.context,self.now)
        self.assertFalse(actions);self.assertEqual(q['tasks'][0]['checks'],2)
        self.assertNotIn('lastChecked',q['tasks'][0])


if __name__=='__main__':unittest.main()
