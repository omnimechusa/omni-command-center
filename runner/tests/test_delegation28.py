from datetime import datetime,timedelta,timezone
import json
from pathlib import Path
import sys
import unittest
import uuid
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'src'))
from consumer28 import claim_occurrence,finish_occurrence,remaining_jobs,pending_handoffs,delegation
from storage import atomic,encoded


class DelegationTests(unittest.TestCase):
    def setUp(self):
        self.path=Path('C:/OmniAgent/runner/_test')/('delegation-'+uuid.uuid4().hex)/'journal.json'
        atomic(self.path,encoded({'days':{'2026-12-17':[]},'other':'keep'}))
        self.at=datetime(2026,12,17,13,30,tzinfo=timezone.utc) # 05:30 PT
        self.key='2026-12-17|reply-drafts|05:40'
        self.routing={'version':1,'jobs':{'reply-drafts':{'enabled':True,'certified':True,'proofSha256':'a'*64,'enabledAt':'2026-12-17T04:00:00Z','graceSeconds':300}}}
        self.plan={'date':'2026-12-17','checked_at':self.at.isoformat(),'jobs':[
            {'job':'reply-drafts-morning','shift':'morning','has_work':True},
            {'job':'todo-done-check','shift':'morning','has_work':True}]}

    def test_only_certified_enabled_job_deferred_with_no_journal_write(self):
        before=self.path.read_bytes();value=json.loads(before)
        self.assertEqual(remaining_jobs(self.plan,value,'morning',self.routing),['todo-done-check'])
        self.assertEqual(delegation(value,self.key,self.at,self.routing),'delegated_awaiting_PC')
        result=claim_occurrence(self.path,'reply-drafts-morning','2026-12-17','claude',shift='morning',now=self.at,routing=self.routing)
        self.assertFalse(result['claimed']);self.assertEqual(self.path.read_bytes(),before)
        self.routing['jobs']['reply-drafts']['enabled']=False
        self.assertEqual(remaining_jobs(self.plan,value,'morning',self.routing),['reply-drafts-morning','todo-done-check'])

    def test_actual_PC_start_after_due_is_first_real_started_row(self):
        at=self.at+timedelta(minutes=10)
        claim=claim_occurrence(self.path,'reply-drafts','2026-12-17','pc-codex',now=at,routing=self.routing)
        value=json.loads(self.path.read_text());rows=value['days']['2026-12-17']
        self.assertTrue(claim['claimed']);self.assertEqual(len(rows),1);self.assertEqual(rows[0]['at'],at.isoformat())
        self.assertEqual(pending_handoffs(value,at+timedelta(minutes=1),self.routing),[])

    def test_missed_PC_grace_exposes_original_occurrence_once_next_shift(self):
        reference=self.at+timedelta(hours=7,minutes=20)
        value=json.loads(self.path.read_text());labels=pending_handoffs(value,reference,self.routing)
        self.assertEqual(labels,['pc-handoff:'+self.key]) # Midday 12:55 not due yet.
        claim=claim_occurrence(self.path,labels[0],'2026-12-17','claude',shift='midday',now=reference,routing=self.routing)
        self.assertTrue(claim['claimed']);self.assertEqual(claim['occurrence'],self.key)
        self.assertEqual(pending_handoffs(json.loads(self.path.read_text()),reference,self.routing),[])
        self.assertEqual(json.loads(self.path.read_text())['days']['2026-12-17'][0]['owner'],'claude')

    def test_PC_failure_handoff_immediate_and_no_duplicate_normal_alias(self):
        at=self.at+timedelta(minutes=10)
        claim=claim_occurrence(self.path,'reply-drafts','2026-12-17','pc-codex',now=at)
        finish_occurrence(self.path,claim,'pc-codex','failed','fixture',at+timedelta(seconds=1))
        plan={**self.plan,'checked_at':(at+timedelta(seconds=2)).isoformat()}
        pending=remaining_jobs(plan,json.loads(self.path.read_text()),'morning',self.routing)
        self.assertEqual(pending,['pc-handoff:'+self.key,'todo-done-check'])


if __name__=='__main__':unittest.main()
