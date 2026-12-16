import unittest,sys
from pathlib import Path
from datetime import datetime
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
from shift_rules26 import parse,applicable

SOURCE='''==== JOB LIST (test) ====
MORNING (5:30 AM daily)
 1. Mon-Fri permit-check ........ permit-check.txt
 2. Tue sop-sync ................ sop-sync.txt
 3. Thu closeout-weekly then closeout-builder in the same run ... closeout-weekly.txt, closeout-builder.txt
 4. Jan/Apr/Jul/Oct 5th quarterly-financing .. quarterly-financing.txt
MIDDAY (12:50 PM Mon-Fri)
 0. Mon/Tue/Wed FIRST wrapup-mon-wed .... wrapup-mtw.txt
 1. Mon-Fri bid-refresh ........ bid-refresh.txt
EVENING (7:00 PM daily)
 0. Thu FIRST wrapup-thu (wrapup-thu.txt, build); Fri FIRST wrapup-fri (wrapup-fri.txt, send)
 1. Mon-Fri bid-refresh-evening .... bid-refresh.txt in EVENING MODE
 2. Sun-Thu content-nightly .... content-nightly.txt
 3. Mon-Fri folder-manual-watch .... folder-sync.txt
 4. Thu tool-purchase .... tool-purchase.txt
NOT SCHEDULED: queue runner
'''
class ShiftRules(unittest.TestCase):
 def test_wednesday_includes_new_daily_and_evening_refresh(self):
  config=parse(SOURCE,{'jobs':[{'job':'folder-manual-watch','gate':'folder-sync','days':[0,2,4]}]})
  jobs=[j['job'] for j in config['jobs'] if applicable(j,datetime(2026,12,16))]
  self.assertEqual(jobs,['permit-check','wrapup-mon-wed','bid-refresh','bid-refresh-evening','content-nightly','folder-manual-watch'])
  self.assertEqual(next(j for j in config['jobs'] if j['job']=='folder-manual-watch')['days'],[0,1,2,3,4])
  self.assertEqual(config['shifts'],{'morning':'05:30','midday':'12:50','evening':'19:00'})
 def test_quarterly_fifth_and_thursday_compound_order(self):
  config=parse(SOURCE,{'jobs':[]})
  quarter=next(j for j in config['jobs'] if j['job']=='quarterly-financing')
  self.assertTrue(applicable(quarter,datetime(2027,1,5)));self.assertFalse(applicable(quarter,datetime(2027,2,5)));self.assertFalse(applicable(quarter,datetime(2027,4,6)))
  thursday=[j['job'] for j in config['jobs'] if j['shift']=='morning' and applicable(j,datetime(2026,12,17))]
  self.assertEqual(thursday,['permit-check','closeout-weekly','closeout-builder'])
 def test_sunday_range_and_broken_source_fail_closed_for_writer(self):
  config=parse(SOURCE,{'jobs':[]});job=next(j for j in config['jobs'] if j['job']=='content-nightly')
  self.assertTrue(applicable(job,datetime(2026,12,20)));self.assertFalse(applicable(job,datetime(2026,12,18)))
  with self.assertRaises(ValueError):parse('No JOB LIST',{})
  with self.assertRaises(ValueError):parse(SOURCE.replace('Mon-Fri permit-check','Every day permit-check'),{})
