"""Pure renewable-PC central-health regressions; no jobs, tasks or I/O."""
import copy,importlib.util,sys,unittest
from datetime import datetime,timedelta,timezone
from pathlib import Path
import fallback_pc_slots28 as slots
def cases(module):
    now=datetime(2026,12,17,18,tzinfo=timezone.utc);beat=now-timedelta(minutes=5)
    row={'owner':'pc-codex','status':'claimed','claimId':'FAKE-claim','at':beat.isoformat(),'heartbeatAt':beat.isoformat(),'leaseUntil':(beat+timedelta(minutes=15)).isoformat(),'overallDeadline':(beat+timedelta(hours=6)).isoformat(),'completedProgressSequence':1,'completedProgressDigest':'a'*64,'completedWorkKind':'completed-unit'}
    entry={'slotAt':(now-timedelta(hours=2)).isoformat()}
    results=[]
    for name,patch,expected in [
      ('healthyLongProgressClaim',{},True),
      ('expiredLease',{'leaseUntil':(now-timedelta(seconds=1)).isoformat()},False),
      ('expiredDeadline',{'overallDeadline':(now-timedelta(seconds=1)).isoformat()},False),
      ('timerNotProgress',{'completedWorkKind':'clock'},False),
      ('missingProof',{'completedProgressDigest':None},False),
      ('leaseOver900',{'leaseUntil':(beat+timedelta(seconds=901)).isoformat()},False),
      ('initialNoFakeProgress',{'status':'started','completedProgressSequence':0,'completedProgressDigest':None,'completedWorkKind':None},True),
      ('twoHourJob',{'overallDeadline':(beat+timedelta(hours=2)).isoformat()},True),
      ('fourHourJob',{'overallDeadline':(beat+timedelta(hours=4)).isoformat()},True),
      ('overSixHours',{'overallDeadline':(beat+timedelta(hours=6,seconds=1)).isoformat()},False),
      ('futureHeartbeat',{'heartbeatAt':(now+timedelta(seconds=1)).isoformat()},False),
      ('missingClaimId',{'claimId':None},False),
      ('boolProgress',{'completedProgressSequence':True},False)]:
        actual=module.healthy_pc({**row,**patch},entry,now);results.append({'case':name,'pass':actual is expected})
    legacy={k:v for k,v in row.items() if k!='overallDeadline'};legacy['heartbeatAt']=(now-timedelta(seconds=30)).isoformat();legacy['leaseUntil']=(now+timedelta(seconds=60)).isoformat()
    results.append({'case':'legacyShortClaimPreserved','pass':module.healthy_pc(legacy,{'slotAt':now.isoformat()},now) is True})
    return results
class CentralHealthTests(unittest.TestCase):
    def test_proposal_and_expanded_failure_cases(self):
        for result in cases(slots):
            with self.subTest(case=result['case']):self.assertTrue(result['pass'])
if __name__=='__main__':unittest.main()
