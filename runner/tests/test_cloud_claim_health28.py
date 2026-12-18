import datetime as dt,json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_health28 import observe,heartbeat_row,append_pending,SOURCE_ID
class HealthTests(unittest.TestCase):
    def test_failure_retains_actual_good_not_parent_zero_or_observation_clock(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'state.json';now=dt.datetime.now(dt.timezone.utc)
            good=observe({},result={'status':'completed','processed':[],'rejected':[]},authority_confirmed=True,now=now,path=path)
            bad=observe({},error_type='JournalUnavailable',now=now+dt.timedelta(seconds=120),path=path)
            self.assertFalse(bad['ok']);self.assertEqual(bad['lastGood'],good['lastGood'])
            row=heartbeat_row(now=now+dt.timedelta(seconds=125),path=path)
            self.assertFalse(row['ok']);self.assertEqual(row['lastWriterGood'],now.isoformat());self.assertNotIn('sourceTask',row)
            stale=heartbeat_row(now=now+dt.timedelta(seconds=500),path=path);self.assertFalse(stale['ok']);self.assertEqual(stale['lastWriterGood'],now.isoformat())
    def test_empty_poll_without_authority_is_not_last_good(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'state.json';result=observe({},result={'status':'completed'},path=path)
            self.assertFalse(result['ok']);self.assertIsNone(result['lastGood'])
    def test_missing_never_invents_writer_dates(self):
        row=heartbeat_row(path=Path('FAKE-nonexistent-broker-health28.json'))
        self.assertFalse(row['ok']);self.assertIsNone(row['lastWriterRun']);self.assertIsNone(row['lastWriterGood'])
    def test_unknown_source_is_noop_for_existing_collector(self):
        state={};pending=[];append_pending(set(),state,pending,dt.datetime.now(dt.timezone.utc));self.assertEqual(state,{});self.assertEqual(pending,[])
if __name__=='__main__':unittest.main()
