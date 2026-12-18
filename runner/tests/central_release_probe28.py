"""Explicit central-owner integration probe; --source chooses proposed or installed code."""
import argparse
import copy
from datetime import datetime
import importlib.util
import json
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import patch
from zoneinfo import ZoneInfo

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import consumer28 as pc

AT=datetime(2026,12,17,5,30,tzinfo=ZoneInfo('America/Los_Angeles'))
slots=None


class CentralReleaseProbe(unittest.TestCase):
    def setUp(self):
        gate={'minimumVersion':62,'versionUrl':'fixture-read-only','assetSha256':{'fixture':'a'*64}}
        self.job={'name':'reply-drafts','journalJob':'reply-drafts','enabled':True,'approvedModel':'fixture','blockers':[],
            'times':['05:40','12:55','19:05'],'releaseGate':gate}
        self.proof={'job':'reply-drafts','model':'fixture','substanceMatch':True,'qualityAcceptance':True,
            'realInputsReviewed':True,'sourceHashes':{'fixture':'b'*64},'clientReleaseGate':gate}
        self.task={'name':'Omni Codex reply-drafts','enabled':True,'runnerAction':True,'runnerJob':'reply-drafts',
            'actionCount':1,'times':self.job['times']}
        self.plan={'date':'2026-12-17','checked_at':AT.isoformat(),'jobs':[
            {'job':'reply-drafts-morning','shift':'morning','has_work':True,'procedure':'gate/procedures/reply-drafts24.txt'}]}

    def policy(self,allowed):
        def load(path):return copy.deepcopy({'jobs':[self.job]} if Path(path).name=='jobs.json' else self.proof)
        with patch.object(slots,'load_json',side_effect=load),patch.object(slots.subprocess,'run',return_value=types.SimpleNamespace(returncode=0,stdout=json.dumps([self.task]))), \
            patch('reply_release28.check_release',return_value={'allowed':allowed,'liveVersion':62 if allowed else 61,'reason':'fixture-open' if allowed else 'fixture-v61'}) as check:
            result=slots.snapshot()
        return result,check

    def test_current_release_closed_disqualifies_metadata_admission(self):
        policy,check=self.policy(False)
        entry=policy['reply-drafts'];self.assertFalse(entry['eligible']);self.assertTrue(entry['reason'])
        readiness=entry.get('releaseReadiness',entry.get('releaseGate',{}))
        self.assertIs(readiness.get('allowed'),False)
        check.assert_called_once_with(self.job['releaseGate'])

    def test_closed_at_0530_keeps_original_Claude_job_not_future_PC_reservation(self):
        policy,_=self.policy(False);journal={'events':[]};before=copy.deepcopy(journal)
        result,ledger=slots.routing(self.plan,policy,{'occurrences':{}},journal,AT,pc)
        self.assertEqual(slots.remaining(result,journal,'morning',pc),['reply-drafts-morning'])
        self.assertFalse(ledger['occurrences']);self.assertFalse(result['pcDeferredOccurrences'])
        self.assertTrue(result['jobs'][0]['has_work']);self.assertEqual(journal,before)

    def test_open_release_keeps_normal_future_0540_reservation_without_START(self):
        policy,_=self.policy(True);journal={'events':[]}
        result,ledger=slots.routing(self.plan,policy,{'occurrences':{}},journal,AT,pc)
        self.assertEqual(slots.remaining(result,journal,'morning',pc),[])
        self.assertEqual(result['pcDeferredOccurrences'],['2026-12-17|reply-drafts|05:40'])
        self.assertEqual(result['jobs'][0]['dispatchState'],'delegated-awaiting-PC')
        self.assertEqual(journal,{'events':[]})
        self.assertTrue(all('claimId' not in r and 'status' not in r for r in ledger['occurrences'].values()))

    def test_closed_release_does_not_reuse_previously_reserved_future_ledger(self):
        open_policy,_=self.policy(True)
        _,old_ledger=slots.routing(self.plan,open_policy,{'occurrences':{}},{'events':[]},AT,pc)
        closed,_=self.policy(False);journal={'events':[]}
        result,_=slots.routing(self.plan,closed,old_ledger,journal,AT,pc)
        self.assertEqual(slots.remaining(result,journal,'morning',pc),['reply-drafts-morning'])
        self.assertFalse(result['pcDeferredOccurrences']);self.assertFalse(result['pcRouting28']['jobs'])
        self.assertEqual(journal,{'events':[]})

    def test_config_proof_gate_mismatch_refuses_without_GET(self):
        self.proof['clientReleaseGate']={'different':True}
        policy,check=self.policy(True)
        self.assertFalse(policy['reply-drafts']['eligible']);check.assert_not_called()

    def test_unreadable_release_never_certifies(self):
        def load(path):return copy.deepcopy({'jobs':[self.job]} if Path(path).name=='jobs.json' else self.proof)
        with patch.object(slots,'load_json',side_effect=load),patch.object(slots.subprocess,'run',return_value=types.SimpleNamespace(returncode=0,stdout=json.dumps([self.task]))),patch('reply_release28.check_release',side_effect=TimeoutError):
            policy=slots.snapshot()
        self.assertFalse(policy['reply-drafts']['eligible'])


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--source',required=True);args=parser.parse_args()
    spec=importlib.util.spec_from_file_location('central_release_source_under_test',args.source)
    slots=importlib.util.module_from_spec(spec);spec.loader.exec_module(slots)
    result=unittest.TextTestRunner(verbosity=1).run(unittest.defaultTestLoader.loadTestsFromTestCase(CentralReleaseProbe))
    raise SystemExit(0 if result.wasSuccessful() else 1)
