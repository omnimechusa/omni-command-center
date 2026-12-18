import unittest,tempfile,pathlib,csv,sys,json,datetime
sys.path.insert(0,str(pathlib.Path(__file__).parent));from service_sources31 import warranty,closeout,write
class Sources(unittest.TestCase):
 def test_missing_period_is_unavailable_not_zero_and_excluded_row_not_counted(self):
  with tempfile.TemporaryDirectory()as tmp:
   base=pathlib.Path(tmp);file=base/'agent/scorecard/work/out/p_ytd/callbacks.csv';file.parent.mkdir(parents=True)
   with file.open('w',newline='')as stream:
    w=csv.DictWriter(stream,fieldnames=['warranty_job','install','hours','cost','materials']);w.writeheader();w.writerows([{'warranty_job':'1','install':'P26101','hours':2,'cost':160,'materials':0},{'warranty_job':'2','install':'(excluded)','hours':10,'cost':800,'materials':0}])
   warranty(base/'root',base/'agent');value=json.loads((base/'root/boards/maint/warranty31.json').read_text());self.assertFalse(value['periods']['month']['available']);self.assertEqual(value['periods']['year']['count'],1);self.assertEqual(value['periods']['year']['cost'],160);self.assertEqual(value['periods']['year']['excluded'],1)
 def test_closeout_paginates_projects_real_folders_preserves_source_percentage(self):
  class Graph:
   def pages(self,path):
    if 'ae8ef132'in path:return iter([{'id':'7','fields':{'JobNo':'26101','Title':'Example','Stage':'Needs Closeout','PctComplete':82.6,'FolderPath':'Needs Closouts/26101 Example'}}])
    if '3b3faa02'in path:return iter([{'id':'i','fields':{'JobNo':'26101','Section':'Maintenance Proposal','Status':'Needed'}}])
    return iter([{'id':'doc','name':'26101 Closeout Documents.pdf','webUrl':'https://omnimechusa.sharepoint.com/doc','file':{}}])
   def get(self,path):return {'id':'folder','webUrl':'https://omnimechusa.sharepoint.com/actual-folder'}
  with tempfile.TemporaryDirectory()as tmp:
   closeout(tmp,Graph());r=json.loads((pathlib.Path(tmp)/'boards/operations/closeout31.json').read_text())['docs']['7'];self.assertEqual(r['progress'],82.6);self.assertTrue(r['maintenanceNeeded']);self.assertEqual(r['package']['id'],'doc');self.assertEqual(r['closeoutFolderUrl'],'https://omnimechusa.sharepoint.com/actual-folder');self.assertNotIn('billing',r)
if __name__=='__main__':unittest.main()
