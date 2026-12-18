from datetime import datetime,timezone
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'src'))
from cutover import readiness


class CutoverTests(unittest.TestCase):
    def setUp(self):
        self.now=datetime(2026,12,17,4,tzinfo=timezone.utc)
        self.rows=[{'occurrence':day+'|reply-drafts|'+slot,'owner':'pc-codex','status':'done','liveVerified':True,
                    'at':day+'T20:00:00-08:00'} for day in ('2026-12-14','2026-12-15','2026-12-16') for slot in ('05:40','12:55','19:05')]

    def test_all_three_slots_on_three_clean_live_dates_required(self):
        self.assertTrue(readiness({'events':self.rows},'reply-drafts',self.now)['eligible'])
        self.assertFalse(readiness({'events':self.rows[:-1]},'reply-drafts',self.now)['eligible'])

    def test_audit_or_failure_cannot_start_or_complete_clean_period(self):
        audit=[{**r,'liveVerified':False} for r in self.rows]
        self.assertFalse(readiness({'events':audit},'reply-drafts',self.now)['eligible'])
        rows=[*self.rows,{**self.rows[0],'status':'failed','at':'2026-12-14T19:00:00-08:00'}]
        self.assertFalse(readiness({'events':rows},'reply-drafts',self.now)['eligible'])
