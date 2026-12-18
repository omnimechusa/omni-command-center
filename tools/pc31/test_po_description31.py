import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from po_description31 import describe
class PODescriptionTests(unittest.TestCase):
 def test_quantities_and_all_lines_beat_memo_without_altering_inputs(self):
  raw={'job':'One','vendor':'Vendor','total':31,'description':'Old memo','lines':[{'description':'Daikin condenser','quantity':2},{'name':'lineset','qty':'1.50'},{'description':'pad','quantity':0}]};r=describe(raw)
  self.assertEqual(r['poDescriptionFull'],'2x Daikin condenser; 1.5x lineset; 0x pad');self.assertEqual(raw['description'],'Old memo');self.assertEqual(raw['total'],31)
 def test_memo_fallback_is_full_and_plain(self):
  r=describe({'lines':[],'memo':'<p>Roof &amp; curb</p>'});self.assertEqual(r['poDescriptionFull'],'Roof & curb');self.assertEqual(r['poDescriptionSource'],'BuildOps PO description/memo')
 def test_missing_source_never_uses_job_or_vendor_as_fake_contents(self):
  r=describe({'job':'Daikin plant','vendor':'ACME','total':12});self.assertEqual(r['poDescription'],'');self.assertIn('no line items',r['poDescriptionMissingReason'])
 def test_short_summary_keeps_every_full_line_for_expansion(self):
  r=describe({'lines':[{'description':'Ductwork '*40,'quantity':2},{'description':'Damper','quantity':1}]});self.assertLessEqual(len(r['poDescription']),160);self.assertTrue(r['poDescriptionFull'].endswith('1x Damper'));self.assertEqual(len(r['poLines']),2)
 def test_quantity_false_or_nonfinite_never_prints(self):
  r=describe({'lines':[{'description':'Fan','quantity':'NaN'},{'description':'Pad','quantity':False}]});self.assertEqual(r['poDescriptionFull'],'Fan; Pad')
 def test_nested_line_collection_and_item_supported(self):
  r=describe({'lines':{'items':[{'item':{'name':'Hanger'},'qty':'3'}]}});self.assertEqual(r['poDescriptionFull'],'3x Hanger')
if __name__=='__main__':unittest.main()
