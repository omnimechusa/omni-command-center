import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_budget28 import backfill_budget
from fk_safety28 import safety_evidence
class BackfillAndSafetyTests(unittest.TestCase):
    def test_actual_volume_extends_initial_backfill_without_waiving_any_unit(self):
        units=[{'sources':[{'text':'X'*64001}]} for _ in range(103)]
        result=backfill_budget(units,600)
        self.assertEqual(result['actualUnits'],103);self.assertEqual(result['completeSourceChunks'],206)
        self.assertGreater(result['allowedSeconds'],5400);self.assertLessEqual(result['allowedSeconds'],21600);self.assertTrue(result['doesNotWaiveUnitAcceptance'])
        self.assertTrue(backfill_budget(units*10,600)['ceilingReached'])
    def test_provided_document_is_never_treated_as_approved_or_reupload_needed(self):
        rows=safety_evidence([{'job':'FAKE1','sources':[{'relative':'FAKE1/Safety/FAKE approved SSSP.pdf','bytes':100,'approved':True}]},{'job':'FAKE2','sources':[]}])
        self.assertTrue(rows[0]['provided']);self.assertEqual(rows[0]['approvalStatus'],'not_established');self.assertIsNone(rows[0]['decisionRequired']);self.assertFalse(rows[0]['requestReuploadOfExistingSource'])
        self.assertFalse(rows[1]['provided']);self.assertIn('before work starts',rows[1]['decisionRequired'])
if __name__=='__main__':unittest.main()
