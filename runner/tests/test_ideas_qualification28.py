import copy
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import qualification as q


class IdeasQualification(unittest.TestCase):
    def proof(self):
        classes={'Full chat history':14,'Shared project documents':8,'Parking lot':1}
        return {'actualClaudeComparison':{'baselineRecords':23,'modelReviewedBaselineRecords':23,
            'missingBaselineRecords':[],'sourceClasses':classes,'reviewedSourceClasses':classes},
            'remainingCount':537000,'complete':False,
            'comparison':{p:{'existingBusinessFieldsPreserved':True,'removedIds':[]} for p in
            ('boards/parking/items.json','boards/parking/from-others27.json','boards/parking/suggested27.json')}}

    def test_actual_baseline_match_is_allowed_with_explicit_global_backlog(self):
        self.assertTrue(q.actual_claude_coverage(self.proof()))

    def test_missing_baseline_record_or_business_loss_prevents_qualification(self):
        value=self.proof();value['actualClaudeComparison']['missingBaselineRecords']=['unread']
        self.assertFalse(q.actual_claude_coverage(value))
        value=self.proof();value['comparison']['boards/parking/items.json']['existingBusinessFieldsPreserved']=False
        self.assertFalse(q.actual_claude_coverage(value))

    def test_private_receipts_accept_only_exact_old_and_user_directed_roots(self):
        with patch.object(q,'LOCAL',Path('C:/isolated/runner')),patch.object(q,'PRIVATE',Path('C:/isolated/local/runner')):
            self.assertTrue(q.private_receipt('C:/isolated/local/runner/_test/run/receipt.json'))
            self.assertTrue(q.private_receipt('C:/isolated/runner/_test/run/receipt.json'))
            self.assertFalse(q.private_receipt('C:/isolated/local/runner/_test2/run/receipt.json'))
            self.assertFalse(q.private_receipt('C:/isolated/other/_test/run/receipt.json'))


if __name__=='__main__':unittest.main()
