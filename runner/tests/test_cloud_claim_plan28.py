import datetime as dt,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_plan28 import resolve
class PlanTests(unittest.TestCase):
    def test_missing_stale_and_mismatched_sources_fail_open_without_extra_jobs(self):
        now=dt.datetime(2026,12,17,5,30,tzinfo=dt.timezone(dt.timedelta(hours=-8)))
        config={'jobs':[{'job':'FAKE-job','shift':'morning'}],'shifts':{'morning':'05:30'},'jobListSHA256':'a'*64}
        source={'date':now.date().isoformat(),'checked_at':now.isoformat(),'jobListSHA256':config['jobListSHA256'],'jobs':[{'job':'FAKE-job','shift':'morning','has_work':False},{'job':'FAKE-arbitrary','shift':'morning','has_work':True}]}
        self.assertFalse(resolve(config,source,now,lambda j,n:True)['jobs'][0]['has_work'])
        for changes in ({'checked_at':'2000-01-01T00:00:00Z'},{'jobListSHA256':'b'*64},{'date':'2099-01-01'}):
            result=resolve(config,{**source,**changes},now,lambda j,n:True)
            self.assertTrue(result['jobs'][0]['has_work']);self.assertEqual(len(result['jobs']),1)
            self.assertEqual(result['sourcePlanCheckedAt'],changes.get('checked_at',source['checked_at']))
        self.assertTrue(resolve(config,None,now,lambda j,n:True)['jobs'][0]['has_work'])
        self.assertEqual(resolve(config,source,now,lambda j,n:False)['jobs'],[])
if __name__=='__main__':unittest.main()
