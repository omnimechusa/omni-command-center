from pathlib import Path
from datetime import date,datetime,timezone,timedelta
from unittest.mock import Mock
import importlib.util,json,tempfile,unittest
spec=importlib.util.spec_from_file_location('mailstats26',Path(__file__).parent/'pc26/mailstats26.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class MailStats(unittest.TestCase):
 def test_pacific_dst_day_bounds(self):
  for day,hours in [(date(2026,11,1),25),(date(2026,3,8),23),(date(2026,12,15),24)]:
   a,b=map(datetime.fromisoformat,m.bounds(day));self.assertEqual((b-a).total_seconds()/3600,hours)
 def test_only_gets_current_and_missing_days_and_preserves_other_records(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);p=root/'boards/cc/mailstats.json';p.parent.mkdir(parents=True);today=date(2026,12,15);days={(today-timedelta(days=n)).isoformat():10 for n in range(31)};p.write_text(json.dumps({'docs':{'days':{'days':days},'other':{'keep':True}}}))
   graph=Mock();graph.request.return_value={'@odata.count':12};r=m.run(graph,root,datetime(2026,12,15,20,tzinfo=timezone.utc));self.assertEqual(r['graphReads'],1);self.assertEqual(r['today'],12);self.assertEqual(graph.request.call_args.args[0],'GET');self.assertIn("from/emailAddress/address ne 'tcm@omnimechusa.com'",graph.request.call_args.kwargs['params']['$filter']);self.assertTrue(json.loads(p.read_text())['docs']['other']['keep'])
 def test_invalid_count_does_not_replace_last_good_file(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);p=root/'boards/cc/mailstats.json';p.parent.mkdir(parents=True);p.write_text('{"docs":{}}');before=p.read_bytes();graph=Mock();graph.request.return_value={}
   with self.assertRaises(ValueError):m.run(graph,root)
   self.assertEqual(p.read_bytes(),before)
