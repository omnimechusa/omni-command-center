import pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).parent));from action_receipts31 import projections
class ReceiptPrivacy31(unittest.TestCase):
 def test_only_own_actor_and_minimal_results_are_projected(self):
  source={'updatedAt':'2026-12-18T00:00:00Z','docs':{'lucas/one':{'actor':'lucas','status':'applied','finance':'private','body':'must not escape'},'josh/two':{'actor':'josh','status':'rejected','reason':'Newer source edit'},'lucas/spoof':{'actor':'josh','status':'applied'}}}
  result=projections(source);self.assertEqual(set(result['lucas']['docs']),{'one'});self.assertEqual(set(result['josh']['docs']),{'two'});self.assertTrue(result['lucas']['docs']['one']['complete']);self.assertNotIn('finance',str(result));self.assertNotIn('must not escape',str(result));self.assertFalse(result['josh']['docs']['two']['complete'])
if __name__=='__main__':unittest.main()
