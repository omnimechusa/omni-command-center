import copy
from datetime import datetime,timedelta
import importlib
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import json
import types
from zoneinfo import ZoneInfo
import fallback_pc_slots28 as slots
PT=ZoneInfo('America/Los_Angeles')
AT=datetime(2026,12,17,5,30,tzinfo=PT)
sys.path.insert(0,'C:/OmniAgent/runner/src')
PC=importlib.import_module('consumer28')

def plan(at=AT):return {'date':at.date().isoformat(),'checked_at':at.isoformat(),
 'jobs':[{'job':'reply-drafts-morning','shift':'morning','has_work':True,'procedure':'gate/procedures/reply-drafts24.txt'},
         {'job':'todo-done-check-judgment','shift':'morning','has_work':True,'procedure':'gate/procedures/todo-done-check.txt'}]}
def policy(enabled=True):return {'reply-drafts':{'eligible':enabled,'slots':slots.SLOTS['reply-drafts'],
 'graceMinutes':10,'certificateSHA256':'a'*64,'task':'fixture','releaseReadiness':{'allowed':True,'reason':'fixture_release_ready'}},
 'todo-done-check-judgment':{'eligible':enabled,'slots':slots.SLOTS['todo-done-check-judgment'],
 'graceMinutes':10,'certificateSHA256':'b'*64,'task':'fixture'}}

class Slots(unittest.TestCase):
 def test_normal_registry_requires_real_enable_certificate_model_and_exact_task_action(self):
  config={'jobs':[{'name':'reply-drafts','journalJob':'reply-drafts','enabled':True,'approvedModel':'fixture-model','blockers':[], 'times':['05:40','12:55','19:05']}]}
  task={'name':'Omni Codex reply-drafts','enabled':True,'runnerAction':True,'runnerJob':'reply-drafts','actionCount':1,'times':['05:40','12:55','19:05']}
  proof={'job':'reply-drafts','model':'fixture-model','substanceMatch':True,'qualityAcceptance':True,'realInputsReviewed':True,'sourceHashes':{'fixture':'a'*64}}
  def read(path):return copy.deepcopy(config if Path(path).name=='jobs.json' else proof)
  def call(*a,**k):return types.SimpleNamespace(returncode=0,stdout=json.dumps([task]))
  with patch.object(slots,'load_json',side_effect=read),patch.object(slots.subprocess,'run',side_effect=call):
   self.assertTrue(slots.snapshot(release_check=lambda gate:{'allowed':True})['reply-drafts']['eligible'])
   task['enabled']=False;self.assertFalse(slots.snapshot()['reply-drafts']['eligible'])
   task['enabled']=True;proof['qualityAcceptance']=False;self.assertFalse(slots.snapshot()['reply-drafts']['eligible'])
   proof['qualityAcceptance']=True;task['runnerJob']='wrong';self.assertFalse(slots.snapshot()['reply-drafts']['eligible'])

 def test_certified_enabled_with_live61_release_closed_is_not_eligible(self):
  config={'jobs':[{'name':'reply-drafts','journalJob':'reply-drafts','enabled':True,'approvedModel':'fixture-model','blockers':[], 'times':['05:40','12:55','19:05'],'releaseGate':{'fixture':'bound'}}]}
  task={'name':'Omni Codex reply-drafts','enabled':True,'runnerAction':True,'runnerJob':'reply-drafts','actionCount':1,'times':['05:40','12:55','19:05']}
  proof={'job':'reply-drafts','model':'fixture-model','substanceMatch':True,'qualityAcceptance':True,'realInputsReviewed':True,'sourceHashes':{'fixture':'a'*64},'clientReleaseGate':{'fixture':'bound'}}
  with patch.object(slots,'load_json',side_effect=lambda p:copy.deepcopy(config if Path(p).name=='jobs.json' else proof)),patch.object(slots.subprocess,'run',return_value=types.SimpleNamespace(returncode=0,stdout=json.dumps([task]))):
   result=slots.snapshot(release_check=lambda gate:{'allowed':False,'liveVersion':61,'reason':'TOM_merge_v62_required_current_client_v61'})['reply-drafts']
  self.assertTrue(result['certifiedEnabled']);self.assertFalse(result['eligible']);self.assertEqual(result['releaseReadiness']['liveVersion'],61)

 def test_release_closed_missing_or_outage_never_reserves_before_slot_or_fakes_START(self):
  for readiness in [None,{'allowed':False,'reason':'live61'},{'allowed':False,'reason':'GET_unavailable'}]:
   pol=policy();pol['reply-drafts']['releaseReadiness']=readiness;journal={'events':[]}
   p,ledger=slots.routing(plan(),pol,{'occurrences':{}},journal,AT,PC)
   reply=p['jobs'][0]
   self.assertTrue(reply['has_work']);self.assertTrue(reply['claude_has_work'])
   self.assertNotIn('reply-drafts',p['pcRouting28']['jobs']);self.assertNotIn('2026-12-17|reply-drafts|05:40',ledger['occurrences'])
   self.assertIn('reply-drafts-morning',slots.remaining(p,journal,'morning',PC));self.assertEqual(journal,{'events':[]})

 def test_release_regression_clears_stale_overlay_without_inventing_missed_PC_handoff(self):
  open_plan,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{'events':[]},AT,PC)
  closed=policy();closed['reply-drafts']['releaseReadiness']={'allowed':False,'reason':'live61'}
  at=AT.replace(minute=55);open_plan['checked_at']=at.isoformat()
  result,_=slots.routing(open_plan,closed,ledger,{'events':[]},at,PC)
  self.assertTrue(result['jobs'][0]['claude_has_work']);self.assertNotIn('delegatedOccurrence',result['jobs'][0])
  self.assertFalse(any('reply-drafts' in row['occurrence'] for row in result['pcHandoffs']))
  self.assertIn('reply-drafts-morning',slots.remaining(result,{'events':[]},'morning',PC))

 def test_release_ready_transition_can_delegate_without_a_claim(self):
  closed=policy();closed['reply-drafts']['releaseReadiness']={'allowed':False,'reason':'live61'}
  p,ledger=slots.routing(plan(),closed,{'occurrences':{}},{'events':[]},AT,PC)
  ready,ledger=slots.routing(p,policy(),ledger,{'events':[]},AT,PC)
  self.assertFalse(ready['jobs'][0]['claude_has_work']);self.assertTrue(ready['jobs'][0]['pcReleaseReadiness']['allowed'])
  self.assertEqual(ledger['occurrences']['2026-12-17|reply-drafts|05:40']['recordType'],'routing-only-not-a-claim')

 def test_shift_before_slots_defers_without_source_false_or_journal_start(self):
  journal={'events':[]};before=copy.deepcopy(journal)
  p,ledger=slots.routing(plan(),policy(),{'occurrences':{}},journal,AT,PC)
  self.assertTrue(all(j['has_work'] and j['claude_has_work'] is False for j in p['jobs']))
  self.assertTrue(all(j['dispatchState']=='delegated-awaiting-PC' for j in p['jobs']))
  self.assertEqual(journal,before);self.assertEqual(slots.remaining(p,journal,'morning',PC),[])
  self.assertEqual(set(ledger['occurrences']),{'2026-12-17|reply-drafts|05:40','2026-12-17|todo-done-check-judgment|05:45'})
  self.assertFalse(any('status' in e or 'claimId' in e for e in ledger['occurrences'].values()))

 def test_disabled_or_uncertified_never_delegates_or_skips(self):
  for pol in [{},policy(False)]:
   p,ledger=slots.routing(plan(),pol,{'occurrences':{}},{},AT,PC)
   self.assertFalse(ledger['occurrences']);self.assertTrue(all('claude_has_work' not in j for j in p['jobs']))
   self.assertEqual(slots.remaining(p,{},'morning',PC),['reply-drafts-morning','todo-done-check-judgment'])

 def test_grace_boundary_and_original_occurrence_handoff(self):
  p,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{},AT,PC)
  almost=AT.replace(hour=5,minute=49,second=59)
  p,_=slots.routing(plan(almost),policy(),ledger,{},almost,PC)
  self.assertFalse(p['pcHandoffs'])
  after=AT.replace(hour=5,minute=50)
  p,_=slots.routing(plan(after),policy(),ledger,{},after,PC)
  self.assertEqual([r['job'] for r in p['pcHandoffs']],['pc-handoff:2026-12-17|reply-drafts|05:40'])
  self.assertEqual(slots.remaining(p,{},'morning',PC),['pc-handoff:2026-12-17|reply-drafts|05:40'])

 def test_failure_before_grace_waits_then_one_existing_retry_handoff(self):
  p,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{},AT,PC)
  key='2026-12-17|reply-drafts|05:40'
  journal={'events':[{'occurrence':key,'job':'reply-drafts','owner':'pc-codex','status':'handoff',
                     'at':AT.replace(minute=41).isoformat()}]}
  now=AT.replace(minute=45)
  p,_=slots.routing(plan(now),policy(),ledger,journal,now,PC)
  self.assertNotIn('pc-handoff:'+key,slots.remaining(p,journal,'morning',PC))
  now=AT.replace(hour=12,minute=50)
  p,_=slots.routing(plan(now),policy(),ledger,journal,now,PC)
  self.assertIn('pc-handoff:'+key,slots.remaining(p,journal,'midday',PC))

 def test_completed_live_PC_suppresses_only_same_original_slot(self):
  p,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{},AT,PC)
  key='2026-12-17|reply-drafts|05:40';now=AT.replace(hour=12,minute=50)
  journal={'events':[{'occurrence':key,'owner':'pc-codex','status':'done','liveVerified':True,'at':now.isoformat()}]}
  p,_=slots.routing(plan(now),policy(),ledger,journal,now,PC)
  self.assertFalse(any(e['occurrence']==key for e in p['pcHandoffs']))
  self.assertTrue(p['jobs'][0]['has_work']);self.assertFalse(p['jobs'][0]['claude_has_work'])

 def test_missing_heartbeat_handoff_claim_is_real_start_and_no_replay(self):
  p,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{},AT,PC)
  now=AT.replace(hour=12,minute=50);p,_=slots.routing(plan(now),policy(),ledger,{},now,PC)
  label='pc-handoff:2026-12-17|reply-drafts|05:40'
  with tempfile.TemporaryDirectory() as tmp:
   path=Path(tmp)/'journal.json'
   slots.claim_handoff_observation(path,label,p,now,PC)
   claim=PC.claim_occurrence(path,label,'2026-12-17','claude',shift='midday',now=now)
   self.assertTrue(claim['claimed']);self.assertEqual(claim['occurrence'],'2026-12-17|reply-drafts|05:40')
   import json
   doc=json.loads(path.read_text());starts=[e for e in doc['events'] if e['status']=='started']
   self.assertEqual(len(starts),1);self.assertEqual(starts[0]['owner'],'claude');self.assertTrue(starts[0]['handoffAttempt'])
   PC.finish_occurrence(path,claim,'claude','failed','fixture',now+timedelta(seconds=1))
   doc=json.loads(path.read_text());p,_=slots.routing(plan(now),policy(),ledger,doc,now,PC)
   self.assertNotIn(label,slots.remaining(p,doc,'midday',PC))

 def test_cross_day_keeps_original_date_and_no_early_or_disabled_fake_history(self):
  p,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{},AT,PC)
  tomorrow=AT+timedelta(days=1)
  p,_=slots.routing(plan(tomorrow),{},ledger,{},tomorrow,PC)
  self.assertIn('pc-handoff:2026-12-17|reply-drafts|05:40',[e['job'] for e in p['pcHandoffs']])

 def test_healthy_heartbeat_with_bounded_lease_waits_then_expiry_hands_off(self):
  _,ledger=slots.routing(plan(),policy(),{'occurrences':{}},{},AT,PC)
  now=AT.replace(minute=51);key='2026-12-17|reply-drafts|05:40'
  journal={'events':[{'occurrence':key,'owner':'pc-codex','status':'started','at':AT.replace(minute=40).isoformat(),
       'heartbeatAt':now.isoformat(),'leaseUntil':AT.replace(minute=55).isoformat()}]}
  p,_=slots.routing(plan(now),policy(),ledger,journal,now,PC)
  self.assertEqual(p['jobs'][0]['dispatchState'],'delegated-PC-working')
  self.assertFalse(any(h['occurrence']==key for h in p['pcHandoffs']))
  expired=AT.replace(minute=56);p,_=slots.routing(plan(expired),policy(),ledger,journal,expired,PC)
  self.assertTrue(any(h['occurrence']==key for h in p['pcHandoffs']))

 def test_midday_evening_wait_and_original_Claude_failure_never_replayed(self):
  for shift,hour,minute in [('midday',12,50),('evening',19,0)]:
   now=AT.replace(hour=hour,minute=minute)
   p={'date':now.date().isoformat(),'checked_at':now.isoformat(),'jobs':[{'job':'reply-drafts-'+shift,'shift':shift,'has_work':True,'procedure':'gate/procedures/reply-drafts24.txt'}]}
   routed,ledger=slots.routing(p,policy(),{'occurrences':{}},{},now,PC)
   self.assertEqual(routed['jobs'][0]['dispatchState'],'delegated-awaiting-PC')
   self.assertEqual(slots.remaining(routed,{},shift,PC),[])
  journal={'days':{'2026-12-17':{'morning':{'jobs':{'reply-drafts-morning':{'status':'failed','at':AT.isoformat()}}}}}}
  self.assertNotIn('reply-drafts-morning',slots.remaining(plan(),journal,'morning',PC))

if __name__=='__main__':unittest.main()
