import pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from job_money31c import billed
class JobMoneyTests(unittest.TestCase):
 def test_only_posted_exported_exact_gross_totals(self):
  rows=[{'id':'a','jobNumber':'1','status':'posted','totalAmount':'10.15'},{'id':'b','jobNumber':'1','status':'exported','totalAmount':'2.20'},{'id':'c','jobNumber':'1','status':'draft','totalAmount':100},{'id':'d','jobNumber':'1','status':'void','totalAmount':100}]
  self.assertEqual(billed(rows),{'1':12.35})
 def test_duplicate_or_unknown_amount_does_not_create_a_number(self):
  with self.assertRaises(ValueError):billed([{'id':'a'},{'id':'a'}])
  with self.assertRaises(Exception):billed([{'id':'a','jobNumber':'1','status':'posted','totalAmount':None}])
if __name__=='__main__':unittest.main()
