import pathlib,sys,unittest,copy,datetime
sys.path.insert(0,str(pathlib.Path(__file__).parent));from sales_actions31 import change,validate
class SalesRequests31(unittest.TestCase):
 def request(self):
  return {'id':'test','by':'jack@omnimechusa.com','actor':'jack','requestedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'pending','collection':'followups','operations':[{'id':'one','patch':{'status':'waiting'},'before':{'status':{'exists':True,'value':'due'}}}]}
 def test_authorized_edit_preserves_every_other_row_and_field(self):
  before={'docs':{'one':{'status':'due','job':'Keep this'},'other':{'status':'open'}}};after=change(before,self.request(),'jack');self.assertEqual(after['docs']['one']['status'],'waiting');self.assertEqual(after['docs']['one']['job'],'Keep this');self.assertEqual(after['docs']['other'],before['docs']['other']);self.assertEqual(after['docs']['one']['_by'],'jack@omnimechusa.com');self.assertEqual(before['docs']['one']['status'],'due')
 def test_wrong_person_path_or_fields_are_refused(self):
  for mutate in [lambda r:r.update(by='josh.beggs@omnimechusa.com',actor='josh'),lambda r:r.update(collection='../../finance/cash'),lambda r:r['operations'][0]['patch'].update(_deleted=True),lambda r:r['operations'][0]['patch'].update(finance=True)]:
   r=self.request();mutate(r)
   with self.assertRaises(ValueError):validate(r,'jack')
  with self.assertRaises(ValueError):validate(self.request(),'josh')
 def test_newer_source_edit_is_not_overwritten(self):
  with self.assertRaisesRegex(ValueError,'newer'):change({'docs':{'one':{'status':'won'}}},self.request(),'jack')
 def test_structured_fields_cannot_be_corrupted(self):
  r=self.request();r['operations'][0]={'id':'one','patch':{'draft':True},'before':{'draft':{'exists':False}}}
  with self.assertRaises(ValueError):validate(r,'jack')
 def test_conflict_reloads_then_confirms_with_etag(self):
  from sales_actions31 import apply_remote
  class Response:
   def __init__(self,status,data):self.status_code=status;self.data=data
   def json(self):return self.data
  class Graph:
   def __init__(self):self.doc={'docs':{'one':{'status':'due'},'other':{'note':'keep'}}};self.puts=0
   def request(self,method,path,**kw):
    if method=='GET':return Response(200,copy.deepcopy(self.doc)if path.endswith('/content')else{'eTag':'etag-'+str(self.puts)})
    self.puts+=1
    if self.puts==1:self.doc['docs']['other']['note']='concurrent edit';return Response(412,{})
    self.assertion=kw['headers']['If-Match'];import json;self.doc=json.loads(kw['data']);return Response(200,{})
  graph=Graph();self.assertEqual(apply_remote(self.request(),'jack',graph),'applied');self.assertEqual(graph.puts,2);self.assertEqual(graph.assertion,'etag-1');self.assertEqual(graph.doc['docs']['other']['note'],'concurrent edit')
if __name__=='__main__':unittest.main()
