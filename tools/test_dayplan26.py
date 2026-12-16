import unittest,sys,copy
from pathlib import Path
from datetime import datetime
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import dayplan26

class Dayplan(unittest.TestCase):
 def test_future_plan_does_not_replace_tonight_or_fake_future_checks(self):
  reference=datetime.fromisoformat('2026-12-15T18:40:00-08:00');saved={}
  def make(config,at,gate):return {'date':at.date().isoformat(),'checked_at':at.isoformat(),'jobs':[{'job':'gated','gate':'content','has_work':False,'blocked':False},{'job':'weekly','days':[1]}]}
  current,future=dayplan26.publish(make({},reference,None),{},reference,None,Path('out'),make,lambda p,v:saved.__setitem__(p.as_posix(),copy.deepcopy(v)))
  self.assertEqual(saved['out/dayplan.json']['date'],'2026-12-15')
  self.assertEqual(future['date'],'2026-12-16');self.assertEqual(future['checked_at'],reference.isoformat())
  self.assertTrue(future['provisional']);self.assertTrue(future['jobs'][0]['has_work']);self.assertEqual(current['nextDayPlan']['path'],'gate/dayplans/2026-12-16.json')
