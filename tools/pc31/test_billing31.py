import unittest,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent));from billing31 import periods,aggregate,pull
class Billing(unittest.TestCase):
 def test_year_boundary_paid_invoices_customer_payments_and_direct_sales(self):
  w=periods('2027-01-05');self.assertEqual(w['previous']['start'],'2026-12-01');r=aggregate([{'Id':'i','TxnDate':'2027-01-03','TotalAmt':110,'Balance':0},{'Id':'old','TxnDate':'2026-12-10','TotalAmt':220}],[{'Id':'p','TxnDate':'2027-01-04','TotalAmt':'30.01'}],[{'Id':'s','TxnDate':'2027-01-04','TotalAmt':'20.02'}],w,'now');self.assertEqual(r['periods']['current']['billings'],110);self.assertEqual(r['periods']['previous']['billings'],220);self.assertEqual(r['periods']['current']['cashReceived'],50.03)
 def test_no_missing_amount_is_invented_and_future_dates_are_excluded(self):
  with self.assertRaises(ValueError):aggregate([{'Id':'i','TxnDate':'2026-12-02'}],[],[],periods('2026-12-17'),'now')
  r=aggregate([{'Id':'i','TxnDate':'2026-12-25','TotalAmt':10}],[],[],periods('2026-12-17'),'now');self.assertEqual(r['periods']['current']['billings'],0)
 def test_query_has_no_unpaid_balance_filter_or_nonread_method(self):
  calls=[]
  def query(access,realm,entity,where):calls.append((entity,where));return[]
  pull('memory-only','realm',query,'2026-12-17','now');self.assertEqual([c[0]for c in calls],['Invoice','Payment','SalesReceipt']);self.assertTrue(all('Balance'not in c[1]for c in calls))
 def test_duplicate_pagination_is_not_double_counted(self):
  row={'Id':'i','TxnDate':'2026-12-01','TotalAmt':1};r=aggregate([row,row],[],[],periods('2026-12-17'),'now');self.assertEqual(r['periods']['current']['billings'],1)
if __name__=='__main__':unittest.main()
