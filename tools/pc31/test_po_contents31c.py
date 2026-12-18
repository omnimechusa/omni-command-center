import pathlib,sys,tempfile,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from po_contents31c import enrich
from po_description31 import describe
class POContentsTests(unittest.TestCase):
 def test_real_lines_beat_empty_public_lines_and_memo_with_no_prices_published(self):
  with tempfile.TemporaryDirectory()as folder:
   rows=[{'id':'one','version':1,'lines':[],'description':'Old memo'}];calls=[]
   def get(row):calls.append(1);return {'id':'one','purchaseOrderLines':[{'parentId':'one','description':'Daikin stat','itemName':'Equipment','quantity':2,'unitCost':555}]}
   result,state=enrich(rows,getter=get,cache_path=pathlib.Path(folder)/'cache.json');self.assertEqual(describe(result[0])['poDescriptionFull'],'2x Daikin stat');self.assertNotIn('unitCost',result[0]['purchaseOrderLines'][0]);self.assertEqual(rows[0]['lines'],[])
   enrich(rows,getter=get,cache_path=pathlib.Path(folder)/'cache.json');self.assertEqual(len(calls),1)
 def test_foreign_lines_refused_and_last_good_retained_on_failure(self):
  with tempfile.TemporaryDirectory()as folder:
   path=pathlib.Path(folder)/'cache.json';row={'id':'one','version':1};enrich([row],getter=lambda r:{'id':'one','purchaseOrderLines':[{'parentId':'one','description':'Fan'}]},cache_path=path)
   result,state=enrich([{**row,'version':2}],getter=lambda r:{'id':'one','purchaseOrderLines':[{'parentId':'other','description':'Wrong'}]},cache_path=path);self.assertEqual(describe(result[0])['poDescriptionFull'],'Fan');self.assertIn('another order',result[0]['poLineRefreshError']);self.assertEqual(state['errors'],1)
if __name__=='__main__':unittest.main()
